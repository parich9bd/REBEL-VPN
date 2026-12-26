import SwiftUI
import Charts
import RebelCore

private let downloadRed = Color(red: 1, green: 59 / 255, blue: 48 / 255)
private let uploadSilver = Color(red: 0.75, green: 0.77, blue: 0.80)

struct TrafficView: View {
    @ObservedObject var statistics: VPNStatistics
    private func bytes(_ value: UInt64) -> String { ByteCountFormatter.string(fromByteCount: Int64(clamping: value), countStyle: .binary) }
    private func speed(_ value: Double?) -> String { value.map { bytes(UInt64(max(0, $0))) + "/s" } ?? "Unavailable" }
    private var duration: String {
        guard let seconds = statistics.observedDuration else { return "Unavailable" }
        let total = Int(seconds)
        return String(format: "%02d:%02d:%02d", total / 3600, (total / 60) % 60, total % 60)
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("LIVE TRAFFIC").font(.caption.weight(.semibold)).tracking(1.5).foregroundStyle(.secondary)
            HStack(spacing: 24) {
                metric("DOWNLOAD", speed(statistics.available ? statistics.history.samples.last?.download : nil), downloadRed)
                metric("UPLOAD", speed(statistics.available ? statistics.history.samples.last?.upload : nil), uploadSilver)
                metric("OBSERVED DURATION", duration, .white)
            }
            if statistics.available {
                Chart(statistics.history.samples) { sample in
                    LineMark(x: .value("Time", sample.time), y: .value("Bytes per second", sample.download), series: .value("Direction", "Download"))
                        .foregroundStyle(downloadRed).interpolationMethod(.monotone)
                    LineMark(x: .value("Time", sample.time), y: .value("Bytes per second", sample.upload), series: .value("Direction", "Upload"))
                        .foregroundStyle(uploadSilver).interpolationMethod(.monotone)
                }
                .chartXScale(domain: Date().addingTimeInterval(-60)...Date())
                .chartXAxis(.hidden)
                .chartYAxis { AxisMarks(position: .leading) { _ in AxisGridLine().foregroundStyle(.white.opacity(0.08)); AxisValueLabel().foregroundStyle(.secondary) } }
                .frame(height: 130)
                Text("Observed since monitoring began: ↓ \(bytes(statistics.history.downloaded))  ·  ↑ \(bytes(statistics.history.uploaded))")
                    .font(.caption).foregroundStyle(.secondary)
            } else {
                Text("Traffic unavailable until macOS identifies the active OpenVPN tunnel interface.")
                    .font(.caption).foregroundStyle(.secondary).frame(maxWidth: .infinity, minHeight: 110, alignment: .leading)
            }
            Text("Interface counters measure observed tunnel traffic, not independently verified exit or DNS.").font(.caption2).foregroundStyle(.secondary)
        }.padding(20).background(Color.black, in: RoundedRectangle(cornerRadius: 18)).overlay(RoundedRectangle(cornerRadius: 18).stroke(.white.opacity(0.1)))
    }
    private func metric(_ title: String, _ value: String, _ color: Color) -> some View {
        VStack(alignment: .leading, spacing: 6) { Text(title).font(.caption2).foregroundStyle(.secondary); Text(value).font(.system(.headline, design: .monospaced)).foregroundStyle(color) }.frame(maxWidth: .infinity, alignment: .leading)
    }
}
