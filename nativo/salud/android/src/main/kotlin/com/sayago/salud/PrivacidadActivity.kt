package com.sayago.salud

import android.app.Activity
import android.os.Bundle
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/** La abre Health Connect desde sus propios ajustes, sin sesión: dice qué se hace con los datos. El mismo texto que en `src/dominio/consentimiento.ts` (lo comprueba una prueba). */
class PrivacidadActivity : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b); val d = resources.displayMetrics.density; val m = (20 * d).toInt()
        val c = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(m, m * 2, m, m * 2); gravity = Gravity.START }
        fun pon(t: String, s: Float, fuerte: Boolean = false) = c.addView(TextView(this).apply { text = t; textSize = s; setPadding(0, 0, 0, (if (fuerte) 4 * d else 16 * d).toInt()); if (fuerte) setTypeface(typeface, android.graphics.Typeface.BOLD) })
        pon("SAYAGO y Health Connect", 24f, true); val t = resources.getStringArray(R.array.sayago_salud_privacidad); for (i in t.indices step 2) { pon(t[i], 17f, true); pon(t[i + 1], 16f) }
        setContentView(ScrollView(this).apply { fitsSystemWindows = true; addView(c) })
    }
}
