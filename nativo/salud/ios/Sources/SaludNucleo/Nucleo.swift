import Foundation

/// Las cuentas que no dependen del sistema. El mismo comportamiento que `Nucleo.kt`: las dos pasan los casos de `nativo/salud/casos`.
public struct Tramo: Equatable, Sendable {
    public let ini: Date, fin: Date, fase: String, app: String
    public init(ini: Date, fin: Date, fase: String, app: String) { self.ini = ini; self.fin = fin; self.fase = fase; self.app = app }
}
public struct Noche: Sendable { public let fecha: String, v: [String: Double], ini: Date, fin: Date, tramos: [Tramo] }

public enum Nucleo {
    static let dormido: Set<String> = ["dormido", "profundo", "rem", "ligero"], fases = ["profundo", "rem", "ligero"]
    /// Un desvelo más corto que esto sigue siendo la misma noche
    static let corte: TimeInterval = 2 * 3600

    public static func calendario(_ zona: TimeZone = .current) -> Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = zona; return c }
    public static func fecha(_ d: Date, _ cal: Calendar) -> String { let c = cal.dateComponents([.year, .month, .day], from: d); return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!) }
    public static func inicio(_ f: String, _ cal: Calendar) -> Date? {
        let p = f.split(separator: "-").compactMap { Int($0) }; guard p.count == 3 else { return nil }
        return cal.date(from: DateComponents(year: p[0], month: p[1], day: p[2])).map { cal.startOfDay(for: $0) }
    }
    /// Un día dura 23, 24 o 25 horas: se avanza por calendario, nunca sumando segundos
    public static func siguiente(_ d: Date, _ cal: Calendar) -> Date { cal.startOfDay(for: cal.date(byAdding: .day, value: 1, to: d)!) }

    static func union(_ xs: [Tramo]) -> TimeInterval {
        var total: TimeInterval = 0, hasta = Date.distantPast
        for t in xs.sorted(by: { $0.ini < $1.ini }) where t.fin > hasta { total += t.fin.timeIntervalSince(max(t.ini, hasta)); hasta = t.fin }
        return total
    }
    static func horas(_ s: TimeInterval) -> Double { (s / 36).rounded() / 100 }

    /// Junta los tramos en noches y las pone en el día en que uno se despierta. De cada noche habla una sola fuente: sumar el reloj y el móvil contaría dos veces.
    public static func sueno(_ todos: [Tramo], _ cal: Calendar) -> [Noche] {
        let ts = todos.filter { dormido.contains($0.fase) && $0.fin > $0.ini }.sorted { $0.ini < $1.ini }
        var grupos: [[Tramo]] = [], fin = Date.distantPast
        for t in ts { if grupos.isEmpty || t.ini.timeIntervalSince(fin) > corte { grupos.append([t]); fin = t.fin } else { grupos[grupos.count - 1].append(t); fin = max(fin, t.fin) } }
        return grupos.map { g in
            let mejor = Dictionary(grouping: g, by: \.app).sorted { a, b in
                let fa = a.value.contains { fases.contains($0.fase) }, fb = b.value.contains { fases.contains($0.fase) }
                if fa != fb { return fa }; let ua = union(a.value), ub = union(b.value); return ua != ub ? ua > ub : a.key < b.key
            }[0].value
            var v = ["sueno": horas(union(mejor))]
            for f in fases { let u = union(mejor.filter { $0.fase == f }); if u > 0 { v[f] = horas(u) } }
            let ini = mejor.map(\.ini).min()!, fin = mejor.map(\.fin).max()!
            return Noche(fecha: fecha(fin, cal), v: v, ini: ini, fin: fin, tramos: mejor)
        }
    }
    /// Lo que se ha dormido cada día, con la siesta
    public static func suenoPorDia(_ ns: [Noche]) -> [String: [String: Double]] {
        ns.reduce(into: [:]) { r, n in r[n.fecha, default: [:]].merge(n.v) { (($0 + $1) * 100).rounded() / 100 } }
    }
}
