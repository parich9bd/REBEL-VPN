import Foundation

public struct OpenVPNConnectService: Identifiable, Equatable {
    public let id: String
    public let name: String
    public let status: String

    public static func parse(_ output: String) -> [Self] {
        let pattern = #"^\s*\*\s+\(([^)]+)\)\s+([0-9A-Fa-f-]{36})\s+VPN\s+\(org\.openvpn\.client\.app\)\s+\"(.*?)\"?\s+\[VPN:org\.openvpn\.client\.app\]\s*$"#
        guard let regex = try? NSRegularExpression(pattern: pattern) else { return [] }
        return output.components(separatedBy: .newlines).compactMap { line in
            let range = NSRange(line.startIndex..., in: line)
            guard let match = regex.firstMatch(in: line, range: range),
                  let state = Range(match.range(at: 1), in: line),
                  let id = Range(match.range(at: 2), in: line),
                  let name = Range(match.range(at: 3), in: line),
                  UUID(uuidString: String(line[id])) != nil else { return nil }
            return Self(id: String(line[id]), name: String(line[name]), status: String(line[state]))
        }
    }
}
