import Capacitor
import Foundation
import SaludNucleo
import UIKit

@objc(SaludPlugin)
public class SaludPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SaludPlugin"
    public let jsName = "Salud"
    public let pluginMethods: [CAPPluginMethod] = ["estado", "permisos", "pedir", "leer", "fondo", "apagar", "abrirAjustes"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }
    private func metricas(_ c: CAPPluginCall) -> [String] { (c.getArray("metricas") ?? []).compactMap { $0 as? String } }

    @objc func estado(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["de": "apple", "disponible": Lector.uno.hay ? "si" : "no", "fondo": true, "aparato": UIDevice.current.model]) }
    }
    @objc func permisos(_ call: CAPPluginCall) {
        let m = metricas(call); Task { let falta = await Lector.uno.falta(m); call.resolve(["concedidas": NSNull(), "falta": falta, "fondo": true]) }
    }
    @objc func pedir(_ call: CAPPluginCall) {
        let m = metricas(call); guard Lector.uno.hay, !m.isEmpty else { return call.reject("Apple Salud no está disponible en este dispositivo.", "NO_HAY") }
        Task { do { try await Lector.uno.pedir(m); call.resolve(["concedidas": NSNull(), "fondo": true]) } catch { call.reject("No se ha podido pedir el permiso.", "PERMISO") } }
    }
    @objc func leer(_ call: CAPPluginCall) {
        guard let a = call.getString("desde"), let b = call.getString("hasta") else { return call.reject("Faltan las fechas.") }
        let m = metricas(call)
        // el motivo va con un código, sin nada de lo leído
        Task { do { call.resolve(["dias": try await Lector.uno.leer(desde: a, hasta: b, metricas: m), "zona": TimeZone.current.identifier]) } catch { call.reject("Apple Salud no ha respondido.", "LECTURA") } }
    }
    @objc func fondo(_ call: CAPPluginCall) {
        guard let u = call.getString("url"), u.hasPrefix("https://"), let c = call.getString("clave"), let l = call.getString("llave") else { return call.reject("Faltan datos.") }
        Fondo.uno.para(); let ok = Llavero.pon(Envio(url: u, clave: c, llave: l, metricas: metricas(call))); if ok { Fondo.uno.arranca() }
        call.resolve(["activo": ok])
    }
    @objc func apagar(_ call: CAPPluginCall) { Fondo.uno.para(); call.resolve() }
    @objc func abrirAjustes(_ call: CAPPluginCall) {
        // los permisos de lectura se cambian en la app Salud: Perfil, Apps
        DispatchQueue.main.async { UIApplication.shared.open(URL(string: "x-apple-health://")!) { ok in if ok { call.resolve() } else { UIApplication.shared.open(URL(string: UIApplication.openSettingsURLString)!) { _ in call.resolve() } } } }
    }
}
