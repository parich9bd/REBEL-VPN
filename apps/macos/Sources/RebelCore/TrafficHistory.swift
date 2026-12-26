import Foundation

public struct TrafficSample: Identifiable, Equatable, Sendable {
    public let time: Date
    public let download: Double
    public let upload: Double
    public var id: Date { time }
}

/// Counts only deltas observed while the same verified interface is monitored.
public struct TrafficHistory: Sendable {
    public private(set) var samples: [TrafficSample] = []
    public private(set) var downloaded: UInt64 = 0
    public private(set) var uploaded: UInt64 = 0
    private var previous: (interface: String, received: UInt64, sent: UInt64, time: Date)?
    public init() {}
    public mutating func reset() { self = Self() }
    public mutating func record(interface: String, received: UInt64, sent: UInt64, at time: Date) {
        guard let last = previous, last.interface == interface, time > last.time,
              received >= last.received, sent >= last.sent else {
            reset(); previous = (interface, received, sent, time); return
        }
        let inbound = received - last.received, outbound = sent - last.sent
        downloaded += inbound; uploaded += outbound
        let elapsed = time.timeIntervalSince(last.time)
        samples.append(TrafficSample(time: time, download: Double(inbound) / elapsed, upload: Double(outbound) / elapsed))
        samples.removeAll { time.timeIntervalSince($0.time) > 60 }
        previous = (interface, received, sent, time)
    }
}
