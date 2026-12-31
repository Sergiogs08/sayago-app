package com.sayago.salud

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlin.math.max
import kotlin.math.roundToLong

/** Las cuentas que no dependen del sistema. El mismo comportamiento que `Nucleo.swift`: las dos pasan los casos de `nativo/salud/casos`. */
data class Tramo(val ini: Instant, val fin: Instant, val fase: String, val app: String)
data class Noche(val fecha: String, val v: Map<String, Double>, val ini: Instant, val fin: Instant, val tramos: List<Tramo>)

object Nucleo {
    private val dormido = setOf("dormido", "profundo", "rem", "ligero")
    private val fases = listOf("profundo", "rem", "ligero")
    /** Un desvelo más corto que esto sigue siendo la misma noche */
    private const val CORTE = 2 * 3600_000L

    fun fecha(t: Instant, zona: ZoneId): String = t.atZone(zona).toLocalDate().toString()
    fun inicio(f: String, zona: ZoneId): Instant = LocalDate.parse(f).atStartOfDay(zona).toInstant()
    /** Un día dura 23, 24 o 25 horas: se avanza por calendario, nunca sumando segundos */
    fun siguiente(f: String, zona: ZoneId): Instant = LocalDate.parse(f).plusDays(1).atStartOfDay(zona).toInstant()

    private fun union(xs: List<Tramo>): Long {
        var total = 0L; var hasta = Long.MIN_VALUE
        for (t in xs.sortedBy { it.ini }) { val a = t.ini.toEpochMilli(); val b = t.fin.toEpochMilli(); if (b > hasta) { total += b - max(a, hasta); hasta = b } }
        return total
    }
    private fun horas(ms: Long) = (ms / 36_000.0).roundToLong() / 100.0

    /** Junta los tramos en noches y las pone en el día en que uno se despierta. De cada noche habla una sola fuente: sumar el reloj y el móvil contaría dos veces. */
    fun sueno(todos: List<Tramo>, zona: ZoneId): List<Noche> {
        val grupos = mutableListOf<MutableList<Tramo>>(); var fin = Long.MIN_VALUE
        for (t in todos.filter { it.fase in dormido && it.fin > it.ini }.sortedBy { it.ini }) {
            if (grupos.isEmpty() || t.ini.toEpochMilli() - fin > CORTE) { grupos += mutableListOf(t); fin = t.fin.toEpochMilli() } else { grupos.last() += t; fin = max(fin, t.fin.toEpochMilli()) }
        }
        return grupos.map { g ->
            val mejor = g.groupBy { it.app }.entries.sortedWith(compareByDescending<Map.Entry<String, List<Tramo>>> { e -> e.value.any { it.fase in fases } }.thenByDescending { union(it.value) }.thenBy { it.key }).first().value
            val v = mutableMapOf("sueno" to horas(union(mejor)))
            for (f in fases) { val u = union(mejor.filter { it.fase == f }); if (u > 0) v[f] = horas(u) }
            val b = mejor.maxOf { it.fin }
            Noche(fecha(b, zona), v, mejor.minOf { it.ini }, b, mejor)
        }
    }
    /** Lo que se ha dormido cada día, con la siesta */
    fun suenoPorDia(ns: List<Noche>): Map<String, Map<String, Double>> =
        ns.groupBy { it.fecha }.mapValues { (_, q) -> q.flatMap { it.v.entries }.groupBy({ it.key }, { it.value }).mapValues { (_, x) -> (x.sum() * 100).roundToLong() / 100.0 } }
}
