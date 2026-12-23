/** Texto que acepta cada cliente. Si cambia una coma, sube la versión: se volverá a pedir. */
export const VERSION_CONSENTIMIENTO = '1'
export const CONSENTIMIENTO = {
  resumen: 'SAYAGO guarda datos sobre tu cuerpo y tu salud para que tu preparador pueda llevar tu asesoría. Necesitamos tu permiso expreso.',
  puntos: [
    ['Qué se guarda', 'Tu ficha, tus entrenos, peso, pasos, comidas marcadas, revisiones semanales (energía, sueño, molestias), tareas, objetivos y los mensajes con tu preparador.'],
    ['Para qué', 'Solo para planificar y seguir tu entrenamiento y tu alimentación. No se venden, no se usan para publicidad y la app no hace diagnósticos médicos.'],
    ['Quién lo ve', 'Tú y tu preparador, que es el responsable de estos datos. Ningún otro cliente. Se alojan en Supabase, que los trata por encargo.'],
    ['Durante cuánto', 'Mientras dure tu asesoría o hasta que los borres.'],
    ['Tus derechos', 'Desde Ajustes puedes descargar todos tus datos, retirar este permiso o borrar tu cuenta cuando quieras. Si retiras el permiso, tu preparador deja de ver tus datos en ese momento.'],
  ],
  casilla: 'He leído lo anterior, soy mayor de edad y acepto que SAYAGO y mi preparador traten mis datos de salud para mi asesoría.',
} as const
export async function huellaConsentimiento() {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(CONSENTIMIENTO)))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
}
