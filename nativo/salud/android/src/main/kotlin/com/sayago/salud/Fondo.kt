package com.sayago.salud

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.net.HttpURLConnection
import java.net.URL
import java.security.KeyStore
import java.time.LocalDate
import java.time.ZoneId
import java.util.concurrent.TimeUnit
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

/** Lo que hace falta para mandar resúmenes con la app cerrada, cifrado con una llave que no sale del dispositivo. No entra en las copias de Google. */
class Llavero(ctx: Context) {
    private val caja = ctx.getSharedPreferences("sayago-salud", Context.MODE_PRIVATE)
    private fun clave(): SecretKey {
        val a = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }; (a.getKey("sayago-salud", null) as? SecretKey)?.let { return it }
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply { init(KeyGenParameterSpec.Builder("sayago-salud", KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build()) }.generateKey()
    }
    fun pon(o: JSONObject?) {
        if (o == null) { caja.edit().clear().apply(); return }
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, clave()) }
        caja.edit().putString("iv", Base64.encodeToString(c.iv, Base64.NO_WRAP)).putString("v", Base64.encodeToString(c.doFinal(o.toString().toByteArray()), Base64.NO_WRAP)).apply()
    }
    /** Si no se puede descifrar (copia restaurada en otro móvil), es como si no hubiera nada */
    fun lee(): JSONObject? = try {
        val iv = Base64.decode(caja.getString("iv", null)!!, Base64.NO_WRAP); val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.DECRYPT_MODE, clave(), GCMParameterSpec(128, iv)) }
        JSONObject(String(c.doFinal(Base64.decode(caja.getString("v", null)!!, Base64.NO_WRAP))))
    } catch (e: Exception) { null }
}

/** Cada seis horas, con red y sin la batería baja, manda lo de los tres últimos días. Android decide el momento exacto. */
class Fondo(ctx: Context, p: WorkerParameters) : CoroutineWorker(ctx, p) {
    companion object {
        private const val NOMBRE = "sayago-salud"
        fun arranca(ctx: Context) {
            val r = PeriodicWorkRequestBuilder<Fondo>(6, TimeUnit.HOURS).setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).setRequiresBatteryNotLow(true).build()).setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 15, TimeUnit.MINUTES).build()
            WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(NOMBRE, ExistingPeriodicWorkPolicy.UPDATE, r)
        }
        fun para(ctx: Context) { WorkManager.getInstance(ctx).cancelUniqueWork(NOMBRE); Llavero(ctx).pon(null) }
    }
    override suspend fun doWork(): Result {
        val e = Llavero(applicationContext).lee() ?: return Result.success().also { WorkManager.getInstance(applicationContext).cancelUniqueWork(NOMBRE) }
        return try {
            val l = Lector(applicationContext); if (!l.fondoPosible() || Lector.FONDO !in l.tengo()) return Result.success() // permiso retirado: se espera a que la app se abra
            val zona = ZoneId.systemDefault(); val hoy = LocalDate.now(zona); val m = e.getJSONArray("metricas")
            val dias = l.leer(hoy.minusDays(2).toString(), hoy.toString(), (0 until m.length()).map { m.getString(it) }); if (dias.length() == 0) return Result.success()
            for (i in 0 until dias.length()) dias.getJSONObject(i).put("zona", zona.id)
            when (manda(e, dias)) { in 200..299 -> Result.success(); 401, 403 -> { para(applicationContext); Result.success() } /* la llave ya no vale: otro móvil o permiso retirado */ else -> reintenta() }
        } catch (x: Exception) { reintenta() }
    }
    private fun reintenta() = if (runAttemptCount < 3) Result.retry() else Result.success()
    private suspend fun manda(e: JSONObject, dias: JSONArray): Int = withContext(Dispatchers.IO) {
        val c = URL(e.getString("url") + "/rest/v1/rpc/salud_subir").openConnection() as HttpURLConnection
        try {
            c.requestMethod = "POST"; c.connectTimeout = 15000; c.readTimeout = 20000; c.doOutput = true; c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("apikey", e.getString("clave"))
            c.outputStream.use { it.write(JSONObject().put("llave", e.getString("llave")).put("dias", dias).toString().toByteArray()) }; c.responseCode
        } finally { c.disconnect() }
    }
}
