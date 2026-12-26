import Foundation
import Testing
@testable import RebelAppleCore

private final class RecordingPacketWriter: PacketWriter, @unchecked Sendable {
  var batches: [[IPPacket]] = []
  var closeCount = 0
  func write(_ packets: [IPPacket]) throws { batches.append(packets) }
  func close() { closeCount += 1 }
}

private func ipv4UDP(sourcePort: UInt16 = 53000, destinationPort: UInt16 = 53) -> IPPacket {
  var bytes = [UInt8](repeating: 0, count: 28)
  bytes[0] = 0x45
  bytes[2] = 0
  bytes[3] = 28
  bytes[9] = 17
  bytes[20] = UInt8(sourcePort >> 8)
  bytes[21] = UInt8(sourcePort & 0xff)
  bytes[22] = UInt8(destinationPort >> 8)
  bytes[23] = UInt8(destinationPort & 0xff)
  bytes[24] = 0
  bytes[25] = 8
  return IPPacket(data: Data(bytes), family: .ipv4)
}

@Test func dnsUdpPacketIsClassifiedWithoutTransformation() throws {
  let packet = ipv4UDP()
  let inspection = try PacketInspector.inspect(packet)
  #expect(inspection.transport == .udp)
  #expect(inspection.isDNS)
  #expect(packet.data.count == 28)
}

@Test func slicedDataAndNoninitialFragmentsAreSafe() throws {
  let packet = ipv4UDP()
  var prefixed = Data([0, 0])
  prefixed.append(packet.data)
  let sliced = IPPacket(data: prefixed.dropFirst(2), family: .ipv4)
  #expect(try PacketInspector.inspect(sliced).isDNS)
  var fragmented = packet.data
  fragmented[7] = 1
  #expect(try !PacketInspector.inspect(IPPacket(data: fragmented, family: .ipv4)).isDNS)
}

@Test func malformedPacketsAndFamilyMismatchesFailClosed() {
  #expect(throws: PacketProcessingError.malformedPacket) {
    try PacketInspector.inspect(IPPacket(data: Data([0x45]), family: .ipv4))
  }
  #expect(throws: PacketProcessingError.malformedPacket) {
    try PacketInspector.inspect(IPPacket(data: ipv4UDP().data, family: .ipv6))
  }
}

@Test func pumpRejectsWritesUntilStartedAndCleansUpOnce() async throws {
  let writer = RecordingPacketWriter()
  let pump = PacketBatchPump(writer: writer)
  let packet = ipv4UDP(destinationPort: 443)
  do {
    _ = try await pump.forward([packet])
    Issue.record("Packet pump accepted a write before start")
  } catch let error as PacketProcessingError {
    #expect(error == .notRunning)
  }
  try await pump.start()
  let inspections = try await pump.forward([packet])
  #expect(inspections == [PacketInspection(transport: .udp, isDNS: false)])
  await pump.stop()
  await pump.stop()
  #expect(writer.batches == [[packet]])
  #expect(writer.closeCount == 1)
  do {
    _ = try await pump.forward([packet])
    Issue.record("Packet pump accepted a write after stop")
  } catch let error as PacketProcessingError {
    #expect(error == .notRunning)
  }
}

@Test func pumpHonoursCancellationBeforeWriting() async throws {
  let writer = RecordingPacketWriter()
  let pump = PacketBatchPump(writer: writer)
  try await pump.start()
  do {
    _ = try await pump.forward([ipv4UDP()], isCancelled: { true })
    Issue.record("Packet pump wrote a cancelled batch")
  } catch is CancellationError {
    #expect(writer.batches.isEmpty)
  }
}
