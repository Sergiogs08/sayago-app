package com.sayago.salud

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.HealthConnectFeatures
import androidx.health.connect.client.aggregate.AggregateMetric
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.BasalMetabolicRateRecord
import androidx.health.connect.client.records.BodyFatRecord
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.HeartRateVariabilityRmssdRecord
import androidx.health.connect.client.records.HydrationRecord
import androidx.health.connect.client.records.LeanBodyMassRecord
import androidx.health.connect.client.records.NutritionRecord
import androidx.health.connect.client.records.Record
import androidx.health.connect.client.records.RestingHeartRateRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.Vo2MaxRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.health.connect.client.units.Energy
import androidx.health.connect.client.units.Length
import androidx.health.connect.client.units.Mass
import androidx.health.connect.client.units.Volume
import java.time.Instant
import java.time.LocalDate
import java.time.Period
import java.time.ZoneId
import kotlin.math.roundToLong
import kotlin.reflect.KClass
import org.json.JSONArray
import org.json.JSONObject

/** Lee de Health Connect y devuelve resúmenes por día. Nunca escribe ni pide permiso para escribir. No registra nada: son datos de salud. */
class Lector(private val ctx: Context) {
    companion object {
        const val FONDO = HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND
        private val de: Map<String, List<KClass<out Record>>> = mapOf(
            "pasos" to listOf(StepsRecord::class), "distancia" to listOf(DistanceRecord::class), "activas" to listOf(ActiveCaloriesBurnedRecord::class), "basal" to listOf(BasalMetabolicRateRecord::class),
            "fcr" to listOf(RestingHeartRateRecord::class), "hrv" to listOf(HeartRateVariabilityRmssdRecord::class), "vo2" to listOf(Vo2MaxRecord::class), "comida" to listOf(NutritionRecord::class), "agua" to listOf(HydrationRecord::class),
            "grasa" to listOf(BodyFatRecord::class), "magra" to listOf(LeanBodyMassRecord::class), "peso" to listOf(WeightRecord::class), "sueno" to listOf(SleepSessionRecord::class),
            "entrenos" to listOf(ExerciseSessionRecord::class, HeartRateRecord::class, DistanceRecord::class, ActiveCaloriesBurnedRecord::class), "fcs" to listOf(HeartRateRecord::class, SleepSessionRecord::class),
        )
        /** Las sumas y medias que calcula Health Connect: ya decide qué fuente manda cuando hay varias, y no cuenta dos veces */
        private val sumas: Map<String, List<Pair<String, AggregateMetric<*>>>> = mapOf(
            "pasos" to listOf("pasos" to StepsRecord.COUNT_TOTAL), "distancia" to listOf("distancia" to DistanceRecord.DISTANCE_TOTAL), "activas" to listOf("activas" to ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL), "basal" to listOf("basal" to BasalMetabolicRateRecord.BASAL_CALORIES_TOTAL),
            "fcr" to listOf("fcr" to RestingHeartRateRecord.BPM_AVG), "agua" to listOf("agua" to HydrationRecord.VOLUME_TOTAL),
            "comida" to listOf("kcal" to NutritionRecord.ENERGY_TOTAL, "p" to NutritionRecord.PROTEIN_TOTAL, "h" to NutritionRecord.TOTAL_CARBOHYDRATE_TOTAL, "g" to NutritionRecord.TOTAL_FAT_TOTAL, "fib" to NutritionRecord.DIETARY_FIBER_TOTAL),
        )
        /** Solo los permisos de lo que se ha marcado: no se pide nada de más */
        fun permisos(metricas: List<String>): Set<String> = metricas.flatMap { de[it].orEmpty() }.map { HealthPermission.getReadPermission(it) }.toSet()
    }
    val hay: Int get() = HealthConnectClient.getSdkStatus(ctx)
    private val cliente by lazy { HealthConnectClient.getOrCreate(ctx) }
    fun fondoPosible() = hay == HealthConnectClient.SDK_AVAILABLE && cliente.features.getFeatureStatus(HealthConnectFeatures.FEATURE_READ_HEALTH_DATA_IN_BACKGROUND) == HealthConnectFeatures.FEATURE_STATUS_AVAILABLE
    suspend fun tengo(): Set<String> = cliente.permissionController.getGrantedPermissions()
    /** Basta con el dato principal: un entreno sin permiso para el pulso sigue siendo un entreno */
    fun concedidas(metricas: List<String>, tengo: Set<String>) = metricas.filter { m -> de[m]?.firstOrNull()?.let { HealthPermission.getReadPermission(it) in tengo } == true && (m != "fcs" || permisos(listOf("fcs")).all { it in tengo }) }

    private fun num(x: Any?): Double? = when (x) { is Long -> x.toDouble(); is Double -> x; is Length -> x.inKilometers; is Energy -> x.inKilocalories; is Mass -> x.inGrams; is Volume -> x.inLiters; else -> null }
    private fun dos(x: Double) = (x * 100).roundToLong() / 100.0
    private fun app(p: String): String = try { ctx.packageManager.run { getApplicationLabel(getApplicationInfo(p, 0)).toString() } } catch (e: Exception) { p }

    private suspend fun <T : Record> todos(c: KClass<T>, filtro: TimeRangeFilter): List<T> {
        val r = mutableListOf<T>(); var pag: String? = null
        do { val q = cliente.readRecords(ReadRecordsRequest(c, filtro, pageToken = pag)); r += q.records; pag = q.pageToken } while (pag != null)
        return r
    }

    suspend fun leer(desde: String, hasta: String, pedidas: List<String>, ahora: Instant = Instant.now(), zona: ZoneId = ZoneId.systemDefault()): JSONArray {
        val tengo = tengo(); val metricas = concedidas(pedidas, tengo)
        val a = LocalDate.parse(desde); val b = LocalDate.parse(hasta).plusDays(1); if (!a.isBefore(b)) return JSONArray()
        val ini = Nucleo.inicio(desde, zona); val fin = Nucleo.siguiente(hasta, zona); val rango = TimeRangeFilter.between(ini, fin)
        val v = sortedMapOf<String, MutableMap<String, Double>>(); val entrenos = mutableMapOf<String, JSONArray>(); val origen = mutableMapOf<String, MutableSet<String>>()
        fun pon(f: String, k: String, n: Double, o: String?) { if (n > 0) { v.getOrPut(f) { mutableMapOf() }[k] = dos(n); o?.let { origen.getOrPut(f) { sortedSetOf() } += app(it) } } }

        for (m in metricas) sumas[m]?.let { ms ->
            for (g in cliente.aggregateGroupByPeriod(AggregateGroupByPeriodRequest(ms.map { it.second }.toSet(), TimeRangeFilter.between(a.atStartOfDay(), b.atStartOfDay()), Period.ofDays(1)))) {
                // sin origen no hay registros: Health Connect puede devolver un gasto en reposo calculado de la nada
                if (g.result.dataOrigins.isEmpty()) continue
                val f = g.startTime.toLocalDate().toString(); for ((k, q) in ms) num(g.result[q])?.let { n -> pon(f, k, n, null); for (o in g.result.dataOrigins) pon(f, k, n, o.packageName) }
            }
        }
        // medias de un día: solo de lo medido ese día
        suspend fun <T : Record> media(m: String, c: KClass<T>, cuando: (T) -> Instant, n: (T) -> Double) { if (m in metricas) for ((f, xs) in todos(c, rango).groupBy { Nucleo.fecha(cuando(it), zona) }) pon(f, m, xs.map(n).average(), xs.first().metadata.dataOrigin.packageName) }
        media("hrv", HeartRateVariabilityRmssdRecord::class, { it.time }) { it.heartRateVariabilityMillis }
        media("vo2", Vo2MaxRecord::class, { it.time }) { it.vo2MillilitersPerMinuteKilogram }
        media("grasa", BodyFatRecord::class, { it.time }) { it.percentage.value }
        media("magra", LeanBodyMassRecord::class, { it.time }) { it.mass.inKilograms }
        // el primer peso del día: es el que se hace en ayunas
        if ("peso" in metricas) for ((f, xs) in todos(WeightRecord::class, rango).groupBy { Nucleo.fecha(it.time, zona) }) { val p = xs.minBy { it.time }; pon(f, "peso", p.weight.inKilograms, p.metadata.dataOrigin.packageName) }

        if ("sueno" in metricas || "fcs" in metricas) {
            // desde el día anterior: la primera noche empieza antes del primer día
            val ts = todos(SleepSessionRecord::class, TimeRangeFilter.between(Nucleo.inicio(a.minusDays(1).toString(), zona), fin)).flatMap { s ->
                val o = s.metadata.dataOrigin.packageName
                if (s.stages.isEmpty()) listOf(Tramo(s.startTime, s.endTime, "dormido", o)) else s.stages.map { Tramo(it.startTime, it.endTime, fase(it.stage), o) }
            }
            val noches = Nucleo.sueno(ts, zona).filter { it.fecha in desde..hasta }
            if ("sueno" in metricas) { for ((f, q) in Nucleo.suenoPorDia(noches)) for ((k, n) in q) pon(f, k, n, null); for (n in noches) for (t in n.tramos) origen.getOrPut(n.fecha) { sortedSetOf() } += app(t.app) }
            if ("fcs" in metricas) for ((f, ns) in noches.groupBy { it.fecha }) { val n = ns.maxBy { it.fin.toEpochMilli() - it.ini.toEpochMilli() }; pulso(n.ini, n.fin)?.let { pon(f, "fcs", it, null) } }
        }
        if ("entrenos" in metricas) for (w in todos(ExerciseSessionRecord::class, rango)) {
            val f = Nucleo.fecha(w.startTime, zona); val o = app(w.metadata.dataOrigin.packageName); val dentro = TimeRangeFilter.between(w.startTime, w.endTime)
            val pausas = w.segments.filter { it.segmentType == androidx.health.connect.client.records.ExerciseSegment.EXERCISE_SEGMENT_TYPE_PAUSE }.sumOf { it.endTime.toEpochMilli() - it.startTime.toEpochMilli() }
            val e = JSONObject().put("tipo", tipo(w.exerciseType)).put("ini", w.startTime.toEpochMilli()).put("fin", w.endTime.toEpochMilli()).put("min", ((w.endTime.toEpochMilli() - w.startTime.toEpochMilli() - pausas) / 60000.0).roundToLong()).put("app", o)
            // solo lo que apuntó la misma app: si no, se sumaría lo del móvil en el bolsillo
            suspend fun total(m: AggregateMetric<*>, c: KClass<out Record>) = if (HealthPermission.getReadPermission(c) in tengo) num(cliente.aggregate(AggregateRequest(setOf(m), dentro, setOf(w.metadata.dataOrigin)))[m])?.takeIf { it > 0 } else null
            total(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL, ActiveCaloriesBurnedRecord::class)?.let { e.put("kcal", it.roundToLong()) }
            total(DistanceRecord.DISTANCE_TOTAL, DistanceRecord::class)?.let { e.put("km", dos(it)) }
            if (HealthPermission.getReadPermission(HeartRateRecord::class) in tengo) pulso(w.startTime, w.endTime)?.let { e.put("fc", it) }
            entrenos.getOrPut(f) { JSONArray() }.put(e); origen.getOrPut(f) { sortedSetOf() } += o
        }

        val r = JSONArray()
        for (f in (v.keys + entrenos.keys).toSortedSet()) if (f in desde..hasta) {
            val d = JSONObject().put("fecha", f).put("v", JSONObject(v[f].orEmpty() as Map<*, *>)).put("completo", ahora >= Nucleo.siguiente(f, zona))
            entrenos[f]?.let { d.put("entrenos", it) }; if (v[f]?.containsKey("hrv") == true) d.put("hrvm", "rmssd")
            origen[f]?.let { d.put("origen", JSONArray(it.take(12).map { q -> q.take(80) })) }; r.put(d)
        }
        return r
    }
    private suspend fun pulso(a: Instant, b: Instant): Double? = cliente.aggregate(AggregateRequest(setOf(HeartRateRecord.BPM_AVG), TimeRangeFilter.between(a, b)))[HeartRateRecord.BPM_AVG]?.toDouble()
    private fun fase(s: Int) = when (s) { SleepSessionRecord.STAGE_TYPE_DEEP -> "profundo"; SleepSessionRecord.STAGE_TYPE_REM -> "rem"; SleepSessionRecord.STAGE_TYPE_LIGHT -> "ligero"; SleepSessionRecord.STAGE_TYPE_SLEEPING -> "dormido"; else -> "despierto" }
    private fun tipo(t: Int) = when (t) {
        ExerciseSessionRecord.EXERCISE_TYPE_WALKING -> "caminar"
        ExerciseSessionRecord.EXERCISE_TYPE_RUNNING, ExerciseSessionRecord.EXERCISE_TYPE_RUNNING_TREADMILL -> "correr"
        ExerciseSessionRecord.EXERCISE_TYPE_BIKING, ExerciseSessionRecord.EXERCISE_TYPE_BIKING_STATIONARY -> "bici"
        ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_POOL, ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_OPEN_WATER -> "nadar"
        ExerciseSessionRecord.EXERCISE_TYPE_ROWING, ExerciseSessionRecord.EXERCISE_TYPE_ROWING_MACHINE, ExerciseSessionRecord.EXERCISE_TYPE_PADDLING -> "remo"
        ExerciseSessionRecord.EXERCISE_TYPE_ELLIPTICAL -> "eliptica"
        ExerciseSessionRecord.EXERCISE_TYPE_STAIR_CLIMBING, ExerciseSessionRecord.EXERCISE_TYPE_STAIR_CLIMBING_MACHINE -> "escaleras"
        ExerciseSessionRecord.EXERCISE_TYPE_HIKING -> "senderismo"
        ExerciseSessionRecord.EXERCISE_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING -> "intervalos"
        ExerciseSessionRecord.EXERCISE_TYPE_SKATING, ExerciseSessionRecord.EXERCISE_TYPE_ICE_SKATING -> "patines"
        ExerciseSessionRecord.EXERCISE_TYPE_SKIING, ExerciseSessionRecord.EXERCISE_TYPE_SNOWBOARDING -> "esqui"
        ExerciseSessionRecord.EXERCISE_TYPE_DANCING -> "baile"
        ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING, ExerciseSessionRecord.EXERCISE_TYPE_WEIGHTLIFTING, ExerciseSessionRecord.EXERCISE_TYPE_CALISTHENICS -> "fuerza"
        ExerciseSessionRecord.EXERCISE_TYPE_YOGA, ExerciseSessionRecord.EXERCISE_TYPE_PILATES, ExerciseSessionRecord.EXERCISE_TYPE_STRETCHING -> "movilidad"
        ExerciseSessionRecord.EXERCISE_TYPE_SOCCER, ExerciseSessionRecord.EXERCISE_TYPE_BASKETBALL, ExerciseSessionRecord.EXERCISE_TYPE_TENNIS, ExerciseSessionRecord.EXERCISE_TYPE_VOLLEYBALL, ExerciseSessionRecord.EXERCISE_TYPE_HANDBALL, ExerciseSessionRecord.EXERCISE_TYPE_RUGBY, ExerciseSessionRecord.EXERCISE_TYPE_BADMINTON, ExerciseSessionRecord.EXERCISE_TYPE_SQUASH, ExerciseSessionRecord.EXERCISE_TYPE_TABLE_TENNIS -> "deporte"
        ExerciseSessionRecord.EXERCISE_TYPE_BOXING, ExerciseSessionRecord.EXERCISE_TYPE_MARTIAL_ARTS -> "combate"
        else -> "otro"
    }
}
