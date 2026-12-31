import Foundation
import HealthKit
import Security
import SaludNucleo

/// Lo que hace falta para mandar resúmenes con la app cerrada. Va en el llavero, solo en este dispositivo, y no sale en las copias de iCloud.
struct Envio: Codable { var url: String, clave: String, llave: String, metricas: [String] }
enum Llavero {
    private static let base: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "com.sayago.app.salud", kSecAttrAccount as String: "envio"]
    static func lee() -> Envio? {
        var q = base, r: CFTypeRef?; q[kSecReturnData as String] = true
        guard SecItemCopyMatching(q as CFDictionary, &r) == errSecSuccess, let d = r as? Data else { return nil }
        return try? JSONDecoder().decode(Envio.self, from: d)
    }
    @discardableResult static func pon(_ e: Envio?) -> Bool {
        SecItemDelete(base as CFDictionary); guard let e, let d = try? JSONEncoder().encode(e) else { return e == nil }
        var q = base; q[kSecValueData as String] = d; q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return SecItemAdd(q as CFDictionary, nil) == errSecSuccess
    }
}

/// Apple Salud despierta a la app cuando hay algo nuevo, y se manda lo de los tres últimos días.
/// Con el móvil bloqueado los datos están cifrados y no se pueden leer: se deja para la siguiente vez.
public final class Fondo {
    public static let uno = Fondo()
    private var consultas: [HKObserverQuery] = [], ultima = Date.distantPast
    private let fila = DispatchQueue(label: "com.sayago.app.salud")

    /// Hay que llamarlo al arrancar la app, antes de que el sistema entregue los avisos
    public func arranca() {
        guard Lector.uno.hay, let e = Llavero.lee() else { return }
        fila.sync {
            guard consultas.isEmpty else { return }
            for t in Lector.uno.vigilados(e.metricas) {
                // pase lo que pase se avisa de que se ha terminado: si no, el sistema deja de despertar a la app
                let q = HKObserverQuery(sampleType: t, predicate: nil) { [weak self] _, listo, error in
                    guard error == nil, let self else { return listo() }
                    Task { await self.manda(); listo() }
                }
                consultas.append(q); Lector.uno.tienda.execute(q)
                Lector.uno.tienda.enableBackgroundDelivery(for: t, frequency: .hourly) { _, _ in }
            }
        }
    }
    func para() {
        fila.sync { consultas.forEach(Lector.uno.tienda.stop); consultas = [] }
        Lector.uno.tienda.disableAllBackgroundDelivery { _, _ in }
        Llavero.pon(nil)
    }
    /// Varios tipos cambian a la vez al terminar un entreno: con una vez cada cinco minutos basta
    private func toca() -> Bool { fila.sync { guard Date().timeIntervalSince(ultima) > 300 else { return false }; ultima = Date(); return true } }
    private func manda() async {
        guard toca(), let e = Llavero.lee(), let url = URL(string: e.url + "/rest/v1/rpc/salud_subir") else { return }
        let cal = Nucleo.calendario(), hoy = Date(), desde = Nucleo.fecha(cal.date(byAdding: .day, value: -2, to: hoy)!, cal)
        do {
            var dias = try await Lector.uno.leer(desde: desde, hasta: Nucleo.fecha(hoy, cal), metricas: e.metricas); guard !dias.isEmpty else { return }
            for i in dias.indices { dias[i]["zona"] = cal.timeZone.identifier }
            var r = URLRequest(url: url, timeoutInterval: 20); r.httpMethod = "POST"
            r.setValue("application/json", forHTTPHeaderField: "Content-Type"); r.setValue(e.clave, forHTTPHeaderField: "apikey")
            r.httpBody = try JSONSerialization.data(withJSONObject: ["llave": e.llave, "dias": dias])
            let (_, resp) = try await URLSession(configuration: .ephemeral).data(for: r)
            // la llave ya no vale (otro móvil, permiso retirado): se deja de leer
            if let h = resp as? HTTPURLResponse, h.statusCode == 401 || h.statusCode == 403 { para() }
        } catch { fila.sync { ultima = .distantPast } } // sin red o con el móvil bloqueado: la próxima vez
    }
}

/// Para que la app lo ponga en marcha al arrancar sin depender del complemento: la llama por su nombre (`AppDelegate.swift`)
@objc(SaludArranque) public final class SaludArranque: NSObject { @objc public static func arranca() { Fondo.uno.arranca() } }
