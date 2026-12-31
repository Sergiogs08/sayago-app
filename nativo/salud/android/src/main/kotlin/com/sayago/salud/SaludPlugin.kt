package com.sayago.salud

import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.time.ZoneId
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

@CapacitorPlugin(name = "Salud")
class SaludPlugin : Plugin() {
    private val hilo = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val contrato = PermissionController.createRequestPermissionResultContract()
    private val lector by lazy { Lector(context.applicationContext) }
    private fun metricas(c: PluginCall): List<String> = c.getArray("metricas", JSArray())!!.toList<String>()
    /** El motivo va con un código, sin nada de lo leído */
    private fun haz(c: PluginCall, f: suspend () -> JSObject) { hilo.launch { try { c.resolve(f()) } catch (e: SecurityException) { c.reject("Health Connect no da permiso.", "PERMISO") } catch (e: Exception) { c.reject("Health Connect no ha respondido.", "LECTURA") } } }

    @PluginMethod fun estado(call: PluginCall) = call.resolve(JSObject().put("de", "android").put("disponible", when (lector.hay) { HealthConnectClient.SDK_AVAILABLE -> "si"; HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "actualizar"; else -> "no" }).put("fondo", lector.fondoPosible()).put("aparato", "${Build.MANUFACTURER.replaceFirstChar { it.uppercase() }} ${Build.MODEL}".take(80)))
    private suspend fun dice(m: List<String>): JSObject { val t = lector.tengo(); return JSObject().put("concedidas", JSArray(lector.concedidas(m, t))).put("falta", !t.containsAll(Lector.permisos(m))).put("fondo", Lector.FONDO in t) }
    @PluginMethod fun permisos(call: PluginCall) = haz(call) { dice(metricas(call)) }
    @PluginMethod fun pedir(call: PluginCall) {
        val m = metricas(call); if (lector.hay != HealthConnectClient.SDK_AVAILABLE || m.isEmpty()) return call.reject("Health Connect no está disponible en este dispositivo.", "NO_HAY")
        val pide = Lector.permisos(m) + if (call.getBoolean("fondo", false) == true && lector.fondoPosible()) setOf(Lector.FONDO) else emptySet()
        startActivityForResult(call, contrato.createIntent(context, pide), "alPedir")
    }
    @ActivityCallback private fun alPedir(call: PluginCall?, r: ActivityResult) { call?.let { c -> haz(c) { dice(metricas(c)) } } }
    @PluginMethod fun leer(call: PluginCall) {
        val a = call.getString("desde"); val b = call.getString("hasta"); if (a == null || b == null) return call.reject("Faltan las fechas.")
        haz(call) { JSObject().put("dias", lector.leer(a, b, metricas(call))).put("zona", ZoneId.systemDefault().id) }
    }
    @PluginMethod fun fondo(call: PluginCall) {
        val u = call.getString("url"); val c = call.getString("clave"); val l = call.getString("llave"); if (u == null || !u.startsWith("https://") || c == null || l == null) return call.reject("Faltan datos.")
        haz(call) {
            val si = lector.fondoPosible() && Lector.FONDO in lector.tengo(); Fondo.para(context)
            if (si) { Llavero(context).pon(JSONObject().put("url", u).put("clave", c).put("llave", l).put("metricas", JSONArray(metricas(call)))); Fondo.arranca(context) }
            JSObject().put("activo", si)
        }
    }
    @PluginMethod fun apagar(call: PluginCall) { Fondo.para(context); call.resolve() }
    @PluginMethod fun abrirAjustes(call: PluginCall) {
        // si falta o es antiguo, a su ficha en Google Play; si está, a sus permisos
        val i = if (lector.hay == HealthConnectClient.SDK_AVAILABLE) HealthConnectClient.getHealthConnectManageDataIntent(context) else Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.apps.healthdata&url=healthconnect%3A%2F%2Fonboarding"))
        try { activity.startActivity(i); call.resolve() } catch (e: Exception) { call.reject("No se ha podido abrir Health Connect.", "NO_HAY") }
    }
    override fun handleOnDestroy() { hilo.cancel() }
}
