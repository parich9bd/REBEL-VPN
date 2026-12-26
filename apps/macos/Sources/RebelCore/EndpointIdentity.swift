import Foundation

/// Approximate location of a server endpoint, never a measured VPN exit.
public struct EndpointIdentity: Codable, Equatable, Sendable {
    public let number: Int
    public let countryCode: String?
    public let country: String?
    public let city: String?

    public init(number: Int, countryCode: String? = nil, country: String? = nil, city: String? = nil) {
        self.number = number
        self.countryCode = countryCode
        self.country = country
        self.city = city
    }

    public var displayName: String {
        let label = String(format: "REBEL %02d", number)
        guard let code = countryCode?.uppercased(), code.utf8.count == 2,
              code.utf8.allSatisfy({ (65...90).contains($0) }),
              let country, !country.isEmpty, let city, !city.isEmpty else {
            return "Unknown location · \(label)"
        }
        let flag = String(String.UnicodeScalarView(code.unicodeScalars.compactMap { UnicodeScalar(127397 + $0.value) }))
        return "\(flag) \(country) · \(city) · \(label)"
    }
}
