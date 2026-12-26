import Foundation
import Darwin

/// Owns exactly one child process and its private runtime directory. It never
/// searches by executable name or PID supplied by a caller, so cancellation
/// cannot target another process. This is deliberately generic and is tested
/// with `/bin/sh`; it does not grant network privileges.
public final class OwnedProcessSession: @unchecked Sendable {
  public enum Result: Equatable { case exited(Int32), cancelled, launchFailed }

  private let lock = NSLock()
  private let cleanup: () -> Void
  private let completion: (Result) -> Void
  private var child: Process?
  private var finished = false

  public init(cleanup: @escaping () -> Void, completion: @escaping (Result) -> Void) {
    self.cleanup = cleanup
    self.completion = completion
  }

  public var isRunning: Bool {
    lock.lock(); defer { lock.unlock() }
    return child?.isRunning == true
  }

  public func launch(executable: URL, arguments: [String], standardOutput: Any? = nil, standardError: Any? = nil) throws {
    guard executable.path.hasPrefix("/") else { throw ProfileError.invalid }
    let process = Process()
    process.executableURL = executable
    process.arguments = arguments
    process.standardOutput = standardOutput
    process.standardError = standardError
    process.terminationHandler = { [weak self, weak process] terminated in
      guard let process else { return }
      self?.finish(process: process, result: .exited(terminated.terminationStatus))
    }
    lock.lock()
    guard child == nil, !finished else { lock.unlock(); throw ProfileError.invalid }
    child = process
    lock.unlock()
    do { try process.run() }
    catch {
      finish(process: process, result: .launchFailed)
      throw error
    }
  }

  /// Sends signals only to the Process object retained at launch. Completion
  /// and cleanup run once, whether SIGTERM succeeds, the child exits itself,
  /// or bounded SIGKILL is required.
  public func cancel(after gracePeriod: TimeInterval = 5) {
    lock.lock()
    guard let process = child, !finished else { lock.unlock(); return }
    lock.unlock()
    process.terminate()
    DispatchQueue.global().asyncAfter(deadline: .now() + gracePeriod) { [weak self, weak process] in
      guard let self, let process else { return }
      self.lock.lock()
      let shouldKill = self.child === process && !self.finished && process.isRunning
      self.lock.unlock()
      if shouldKill { Darwin.kill(process.processIdentifier, SIGKILL) }
    }
  }

  private func finish(process: Process, result: Result) {
    lock.lock()
    guard child === process, !finished else { lock.unlock(); return }
    finished = true
    child = nil
    lock.unlock()
    cleanup()
    completion(result)
  }
}
