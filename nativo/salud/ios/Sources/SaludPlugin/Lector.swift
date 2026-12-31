import Foundation
import HealthKit
import SaludNucleo
import UIKit

/// Lee de Apple Salud y devuelve resúmenes por día. Nunca escribe. No registra nada en la consola: son datos de salud.
final class Lector {
    static let uno = Lector()
    let tienda = HKHealthStore()
    var hay: Bool { HKHealthStore.isHealthDataAvailable() }

    private enum Modo { case suma, media }
    /// Una cantidad por día. Las sumas las hace Apple Salud (`HKStatisticsCollectionQuery`): ya reparte entre iPhone y reloj sin contar dos veces.
    private struct Cantidad { let id: HKQuantityTypeIdentifier, unidad: HKUnit, modo: Modo, por: Double; init(_ id: HKQuantityTypeIdentifier, _ u: HKUnit, _ m: Modo, por: Double = 1) { self.id = id; unidad = u; modo = m; self.por = por } }
    private static let latidos = HKUnit.count().unitDivided(by: .minute())
    private static let cantidades: [String: [(clave: String, q: Cantidad)]] = [
        "pasos": [("pasos", .init(.stepCount, .count(), .suma))],
        "distancia": [("distancia", .init(.distanceWalkingRunning, .meterUnit(with: .kilo), .suma))],
        "activas": [("activas", .init(.activeEnergyBurned, .kilocalorie(), .suma))],
        "basal": [("basal", .init(.basalEnergyBurned, .kilocalorie(), .suma))],
        "fcr": [("fcr", .init(.restingHeartRate, latidos, .media))],
        "hrv": [("hrv", .init(.heartRateVariabilitySDNN, .secondUnit(with: .milli), .media))],
        "vo2": [("vo2", .init(.vo2Max, HKUnit(from: "ml/kg*min"), .media))],
        "comida": [("kcal", .init(.dietaryEnergyConsumed, .kilocalorie(), .suma)), ("p", .init(.dietaryProtein, .gram(), .suma)), ("h", .init(.dietaryCarbohydrates, .gram(), .suma)), ("g", .init(.dietaryFatTotal, .gram(), .suma)), ("fib", .init(.dietaryFiber, .gram(), .suma))],
        "agua": [("agua", .init(.dietaryWater, .liter(), .suma))],
        "grasa": [("grasa", .init(.bodyFatPercentage, .percent(), .media, por: 100))],
        "magra": [("magra", .init(.leanBodyMass, .gramUnit(with: .kilo), .media))]
    ]

    /// Solo los tipos de lo que se ha marcado: no se pide nada de más
    func tipos(_ metricas: [String]) -> Set<HKObjectType> {
        var r = Set<HKObjectType>()
        for m in metricas {
            for c in Self.cantidades[m] ?? [] { r.insert(HKQuantityType(c.q.id)) }
            switch m {
            case "peso": r.insert(HKQuantityType(.bodyMass))
            case "sueno": r.insert(HKCategoryType(.sleepAnalysis))
            case "entrenos": r.formUnion([HKObjectType.workoutType(), HKQuantityType(.heartRate), HKQuantityType(.activeEnergyBurned), HKQuantityType(.distanceWalkingRunning), HKQuantityType(.distanceCycling), HKQuantityType(.distanceSwimming)] as [HKObjectType])
            case "fcs": r.formUnion([HKCategoryType(.sleepAnalysis), HKQuantityType(.heartRate)] as [HKObjectType])
            default: break
            }
        }
        return r
    }
    /// Los que despiertan a la app cuando cambian. El pulso no: cambia cada pocos minutos y gastaría batería para nada.
    func vigilados(_ metricas: [String]) -> [HKSampleType] {
        tipos(metricas).compactMap { $0 as? HKSampleType }.filter { ![HKQuantityType(.heartRate), HKQuantityType(.activeEnergyBurned), HKQuantityType(.basalEnergyBurned)].contains($0) }
    }

    func pedir(_ metricas: [String]) async throws { try await tienda.requestAuthorization(toShare: [], read: tipos(metricas)) }
    /// Si queda algo que preguntar. Apple no deja saber si se ha negado la lectura.
    func falta(_ metricas: [String]) async -> Bool { (try? await tienda.statusForAuthorizationRequest(toShare: [], read: tipos(metricas))) == .shouldRequest }

    func leer(desde: String, hasta: String, metricas: [String], ahora: Date = Date()) async throws -> [[String: Any]] {
        let cal = Nucleo.calendario()
        guard let ini = Nucleo.inicio(desde, cal), let ult = Nucleo.inicio(hasta, cal), ini <= ult else { return [] }
        let fin = Nucleo.siguiente(ult, cal), rango = HKQuery.predicateForSamples(withStart: ini, end: fin, options: .strictStartDate)
        var v: [String: [String: Double]] = [:], entrenos: [String: [[String: Any]]] = [:], origen: [String: Set<String>] = [:]

        for m in metricas { for (clave, q) in Self.cantidades[m] ?? [] {
            let d = HKStatisticsCollectionQueryDescriptor(predicate: .quantitySample(type: HKQuantityType(q.id), predicate: rango), options: [q.modo == .suma ? .cumulativeSum : .discreteAverage, .separateBySource], anchorDate: ini, intervalComponents: DateComponents(day: 1))
            let r = try await d.result(for: tienda)
            r.enumerateStatistics(from: ini, to: fin.addingTimeInterval(-1)) { s, _ in
                // sin muestras no hay cantidad: el día se queda sin dato, nunca a cero
                guard let c = q.modo == .suma ? s.sumQuantity() : s.averageQuantity() else { return }
                let f = Nucleo.fecha(s.startDate, cal), n = c.doubleValue(for: q.unidad) * q.por
                guard n > 0 else { return }
                v[f, default: [:]][clave] = (n * 100).rounded() / 100
                for o in s.sources ?? [] { origen[f, default: []].insert(o.name) }
            }
        } }
        if metricas.contains("peso") {
            // el primero del día: es el que se hace en ayunas
            let d = HKSampleQueryDescriptor(predicates: [.quantitySample(type: HKQuantityType(.bodyMass), predicate: rango)], sortDescriptors: [SortDescriptor(\.startDate)])
            for s in try await d.result(for: tienda) { let f = Nucleo.fecha(s.startDate, cal); if v[f]?["peso"] == nil { v[f, default: [:]]["peso"] = (s.quantity.doubleValue(for: .gramUnit(with: .kilo)) * 100).rounded() / 100; origen[f, default: []].insert(s.sourceRevision.source.name) } }
        }
        if metricas.contains("sueno") || metricas.contains("fcs") {
            // desde el día anterior: la primera noche empieza antes del primer día
            let antes = cal.date(byAdding: .day, value: -1, to: ini)!, p = HKQuery.predicateForSamples(withStart: antes, end: fin)
            let d = HKSampleQueryDescriptor(predicates: [.categorySample(type: HKCategoryType(.sleepAnalysis), predicate: p)], sortDescriptors: [SortDescriptor(\.startDate)])
            let ts = try await d.result(for: tienda).map { Tramo(ini: $0.startDate, fin: $0.endDate, fase: Self.fase($0.value), app: $0.sourceRevision.source.name) }
            let noches = Nucleo.sueno(ts, cal).filter { $0.fecha >= desde && $0.fecha <= hasta }
            if metricas.contains("sueno") { for (f, q) in Nucleo.suenoPorDia(noches) { v[f, default: [:]].merge(q) { $1 } }; for n in noches { origen[n.fecha, default: []].formUnion(n.tramos.map(\.app)) } }
            if metricas.contains("fcs") {
                // la noche más larga de cada día
                for (f, ns) in Dictionary(grouping: noches, by: \.fecha) { let n = ns.max { $0.fin.timeIntervalSince($0.ini) < $1.fin.timeIntervalSince($1.ini) }!; if let k = try await pulso(n.ini, n.fin) { v[f, default: [:]]["fcs"] = k } }
            }
        }
        if metricas.contains("entrenos") {
            let d = HKSampleQueryDescriptor(predicates: [.workout(rango)], sortDescriptors: [SortDescriptor(\.startDate)])
            for w in try await d.result(for: tienda) {
                let f = Nucleo.fecha(w.startDate, cal)
                var e: [String: Any] = ["tipo": Self.tipo(w.workoutActivityType), "ini": Self.ms(w.startDate), "fin": Self.ms(w.endDate), "min": (w.duration / 60).rounded(), "app": w.sourceRevision.source.name]
                if let k = w.statistics(for: HKQuantityType(.activeEnergyBurned))?.sumQuantity()?.doubleValue(for: .kilocalorie()), k > 0 { e["kcal"] = k.rounded() }
                for id in [HKQuantityTypeIdentifier.distanceWalkingRunning, .distanceCycling, .distanceSwimming] { if let k = w.statistics(for: HKQuantityType(id))?.sumQuantity()?.doubleValue(for: .meterUnit(with: .kilo)), k > 0 { e["km"] = (k * 100).rounded() / 100; break } }
                let suyo = w.statistics(for: HKQuantityType(.heartRate))?.averageQuantity()?.doubleValue(for: Self.latidos)
                if let k = suyo { e["fc"] = k.rounded() } else if let k = try await pulso(w.startDate, w.endDate) { e["fc"] = k }
                entrenos[f, default: []].append(e); origen[f, default: []].insert(w.sourceRevision.source.name)
            }
        }
        return Set(v.keys).union(entrenos.keys).filter { $0 >= desde && $0 <= hasta }.sorted().map { f in
            var r: [String: Any] = ["fecha": f, "v": v[f] ?? [:], "completo": ahora >= Nucleo.siguiente(Nucleo.inicio(f, cal)!, cal)]
            if let e = entrenos[f] { r["entrenos"] = e }; if v[f]?["hrv"] != nil { r["hrvm"] = "sdnn" }
            if let o = origen[f] { r["origen"] = Array(o.sorted().prefix(12)).map { String($0.prefix(80)) } }
            return r
        }
    }
    private func pulso(_ a: Date, _ b: Date) async throws -> Double? {
        let d = HKStatisticsQueryDescriptor(predicate: .quantitySample(type: HKQuantityType(.heartRate), predicate: HKQuery.predicateForSamples(withStart: a, end: b)), options: .discreteAverage)
        do { return try await d.result(for: tienda)?.averageQuantity()?.doubleValue(for: Self.latidos).rounded() } catch let e as HKError where e.code == .errorNoData { return nil }
    }
    private static func ms(_ d: Date) -> Double { (d.timeIntervalSince1970 * 1000).rounded() }
    private static func fase(_ v: Int) -> String {
        switch HKCategoryValueSleepAnalysis(rawValue: v) {
        case .asleepDeep: return "profundo"
        case .asleepREM: return "rem"
        case .asleepCore: return "ligero"
        case .asleepUnspecified: return "dormido"
        default: return "despierto" // en la cama o despierto no es dormir
        }
    }
    private static func tipo(_ t: HKWorkoutActivityType) -> String {
        switch t {
        case .walking: return "caminar"
        case .running: return "correr"
        case .cycling, .handCycling: return "bici"
        case .swimming, .waterFitness: return "nadar"
        case .rowing, .paddleSports: return "remo"
        case .elliptical: return "eliptica"
        case .stairClimbing, .stairs, .stepTraining: return "escaleras"
        case .hiking: return "senderismo"
        case .mixedCardio, .fitnessGaming: return "cardio"
        case .highIntensityIntervalTraining: return "intervalos"
        case .skatingSports: return "patines"
        case .downhillSkiing, .crossCountrySkiing, .snowboarding, .snowSports: return "esqui"
        case .cardioDance, .socialDance: return "baile"
        case .jumpRope: return "comba"
        case .traditionalStrengthTraining, .functionalStrengthTraining, .crossTraining, .coreTraining: return "fuerza"
        case .yoga, .pilates, .flexibility, .mindAndBody, .cooldown, .preparationAndRecovery: return "movilidad"
        case .soccer, .basketball, .tennis, .racquetball, .pickleball, .volleyball, .handball, .rugby, .badminton, .squash, .tableTennis, .hockey: return "deporte"
        case .boxing, .kickboxing, .martialArts, .wrestling: return "combate"
        default: return "otro"
        }
    }
}
