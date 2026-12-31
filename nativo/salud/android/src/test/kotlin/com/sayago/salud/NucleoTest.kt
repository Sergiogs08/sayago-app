package com.sayago.salud

import java.io.File
import java.time.Instant
import java.time.ZoneId
import org.json.JSONArray
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class NucleoTest {
    @Test fun casosCompartidos() {
        val ruta = System.getenv("CASOS") ?: "../casos"
        val casos = JSONArray(File(ruta, "sueno.json").readText()); assertTrue(casos.length() >= 10)
        for (i in 0 until casos.length()) {
            val c = casos.getJSONObject(i); val zona = ZoneId.of(c.getString("zona")); val ts = c.getJSONArray("tramos")
            val r = Nucleo.suenoPorDia(Nucleo.sueno((0 until ts.length()).map { k -> val t = ts.getJSONArray(k); Tramo(Instant.parse(t.getString(0)), Instant.parse(t.getString(1)), t.getString(2), t.getString(3)) }, zona))
            val e = c.getJSONObject("espera"); val espera = e.keys().asSequence().toSet().associateWith { f -> val q = e.getJSONObject(f); q.keys().asSequence().toSet().associateWith { k -> q.getDouble(k) } }
            assertEquals(c.getString("nombre"), espera, r)
        }
    }
    @Test fun losDiasSeRecorrenPorCalendario() {
        val z = ZoneId.of("Europe/Madrid")
        for ((f, h) in listOf("2026-10-25" to 25L, "2026-03-29" to 23L, "2026-12-31" to 24L)) assertEquals(f, h * 3600, Nucleo.siguiente(f, z).epochSecond - Nucleo.inicio(f, z).epochSecond)
        assertEquals("2027-01-01", Nucleo.fecha(Nucleo.siguiente("2026-12-31", z), z))
    }
}
