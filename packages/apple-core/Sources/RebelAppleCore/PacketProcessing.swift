import Foundation

/// A raw IP packet. This is intentionally transport-neutral: it does
/// not create a TUN device, modify routes, or imply a working VPN tunnel.
public struct IPPacket: Sendable, Equatable {
  public let data: Data
  public let family: PacketAddressFamily

  public init(data: Data, family: PacketAddressFamily) {
    self.data = Data(data)
    self.family = family
  }
}

/// Values used by `NEPacketTunnelFlow` for IPv4 and IPv6 packets.
public enum PacketAddressFamily: Int32, Sendable, Equatable {
  case ipv4 = 2
  case ipv6 = 30
}

public enum PacketProcessingError: Error, Equatable, Sendable {
  case malformedPacket
  case unsupportedAddressFamily
  case invalidLifecycle
  case notRunning
}

public enum IPTransport: Sendable, Equatable {
  case tcp
  case udp
  case other(UInt8)
}

public struct PacketInspection: Sendable, Equatable {
  public let transport: IPTransport
  public let isDNS: Bool
}

/// Performs conservative structural checks before a future Packet Tunnel bridge
/// passes a packet to an engine. It does not parse TCP payloads, resolve DNS, or
/// implement packet forwarding.
public enum PacketInspector {
  public static func inspect(_ packet: IPPacket) throws -> PacketInspection {
    guard let first = packet.data.first else { throw PacketProcessingError.malformedPacket }
    switch packet.family {
    case .ipv4:
      guard first >> 4 == 4, packet.data.count >= 20 else { throw PacketProcessingError.malformedPacket }
      let headerLength = Int(first & 0x0f) * 4
      let totalLength = Int(packet.data[2]) << 8 | Int(packet.data[3])
      guard headerLength >= 20, headerLength <= packet.data.count,
            totalLength >= headerLength, totalLength == packet.data.count else {
        throw PacketProcessingError.malformedPacket
      }
      let fragmentOffset = (Int(packet.data[6] & 0x1f) << 8) | Int(packet.data[7])
      return inspection(protocolByte: packet.data[9], transportOffset: headerLength, data: packet.data, canInspectPorts: fragmentOffset == 0)
    case .ipv6:
      guard first >> 4 == 6, packet.data.count >= 40 else { throw PacketProcessingError.malformedPacket }
      let payloadLength = Int(packet.data[4]) << 8 | Int(packet.data[5])
      guard payloadLength > 0, payloadLength + 40 == packet.data.count else {
        throw PacketProcessingError.malformedPacket
      }
      // Extension headers are deliberately not interpreted here. A selected
      // engine owns their semantics; only a direct UDP/TCP next-header is tagged.
      return inspection(protocolByte: packet.data[6], transportOffset: 40, data: packet.data)
    }
  }

  private static func inspection(protocolByte: UInt8, transportOffset: Int, data: Data, canInspectPorts: Bool = true) -> PacketInspection {
    let transport: IPTransport
    switch protocolByte {
    case 6: transport = .tcp
    case 17: transport = .udp
    default: transport = .other(protocolByte)
    }
    let isDNS: Bool
    if canInspectPorts, protocolByte == 17, data.count >= transportOffset + 8 {
      let sourcePort = Int(data[transportOffset]) << 8 | Int(data[transportOffset + 1])
      let destinationPort = Int(data[transportOffset + 2]) << 8 | Int(data[transportOffset + 3])
      let udpLength = Int(data[transportOffset + 4]) << 8 | Int(data[transportOffset + 5])
      isDNS = udpLength >= 8 && udpLength == data.count - transportOffset && (sourcePort == 53 || destinationPort == 53)
    } else {
      isDNS = false
    }
    return PacketInspection(transport: transport, isDNS: isDNS)
  }
}

/// Minimal dependency-inversion boundary for a future `NEPacketTunnelFlow`
/// adapter. The adapter must be supplied by an entitled provider target.
public protocol PacketWriter: Sendable {
  func write(_ packets: [IPPacket]) throws
  func close()
}

public enum PacketPumpState: Sendable, Equatable { case idle, running, stopped }

/// Serialises validation, cancellation checks, and writer cleanup without
/// owning a socket, a process, or any system networking configuration.
public actor PacketBatchPump {
  private let writer: any PacketWriter
  public private(set) var state: PacketPumpState = .idle

  public init(writer: any PacketWriter) { self.writer = writer }

  public func start() throws {
    guard state == .idle else { throw PacketProcessingError.invalidLifecycle }
    state = .running
  }

  @discardableResult
  public func forward(
    _ packets: [IPPacket],
    isCancelled: @Sendable () -> Bool = { Task.isCancelled }
  ) throws -> [PacketInspection] {
    guard state == .running else { throw PacketProcessingError.notRunning }
    if isCancelled() { throw CancellationError() }
    let inspections = try packets.map(PacketInspector.inspect)
    if isCancelled() { throw CancellationError() }
    try writer.write(packets)
    return inspections
  }

  public func stop() {
    guard state == .running else { return }
    writer.close()
    state = .stopped
  }
}
