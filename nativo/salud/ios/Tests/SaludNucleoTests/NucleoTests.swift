import XCTest
@testable import SaludNucleo

final class NucleoTests: XCTestCase {
    struct Caso: Decodable { let nombre: String, zona: String, tramos: [[String]], espera: [String: [String: Double]] }
    func testCasosCompartidos() throws {
        let ruta = ProcessInfo.processInfo.environment["CASOS"] ?? URL(fileURLWithPath: #filePath).deletingLastPathComponent().appendingPathComponent("../../../casos").path
        let casos = try JSONDecoder().decode([Caso].self, from: Data(contentsOf: URL(fileURLWithPath: ruta + "/sueno.json"))), iso = ISO8601DateFormatter()
        XCTAssertGreaterThanOrEqual(casos.count, 10)
        for c in casos {
            let cal = Nucleo.calendario(TimeZone(identifier: c.zona)!)
            let r = Nucleo.suenoPorDia(Nucleo.sueno(c.tramos.map { Tramo(ini: iso.date(from: $0[0])!, fin: iso.date(from: $0[1])!, fase: $0[2], app: $0[3]) }, cal))
            XCTAssertEqual(r, c.espera, c.nombre)
        }
    }
    func testLosDiasSeRecorrenPorCalendario() {
        let cal = Nucleo.calendario(TimeZone(identifier: "Europe/Madrid")!)
        for (f, horas, sig) in [("2026-10-25", 25.0, "2026-10-26"), ("2026-03-29", 23.0, "2026-03-30"), ("2026-12-31", 24.0, "2027-01-01")] {
            let a = Nucleo.inicio(f, cal)!, b = Nucleo.siguiente(a, cal)
            XCTAssertEqual(b.timeIntervalSince(a) / 3600, horas, f); XCTAssertEqual(Nucleo.fecha(a, cal), f); XCTAssertEqual(Nucleo.fecha(b, cal), sig)
        }
        XCTAssertNil(Nucleo.inicio("mal", cal))
    }
}
