/** Quién responde de los datos. Lo rellena el preparador en Ajustes: nunca va escrito en el código, que es público. */
export interface Responsable { nombre: string; correo: string; domicilio: string | null }
/** Textos que acepta cada cliente. Al aceptar se guarda su huella, la versión y el responsable de ese momento. */
export const VERSION_CONSENTIMIENTO = '7'
/** Desde qué versión se cubre cada cosa. Quien aceptó una anterior conserva lo que ya tenía y solo le falta lo nuevo. */
export const DESDE = { ampliado: 5, tecnica: 6 } as const
export const CONSENTIMIENTO = {
  resumen: 'SAYAGO guarda datos sobre tu cuerpo y tu salud para que tu preparador pueda llevar tu asesoría. Necesitamos tu permiso expreso.',
  puntos: [
    ['Qué se guarda', 'Tu ficha y el cuestionario inicial (qué buscas, tus horarios, y las lesiones, alergias o problemas de salud que quieras contar), tus entrenos, tu diario (peso, agua, pasos, sueño, lo que comes y cómo te encuentras), tus medidas corporales y pliegues, revisiones semanales, tareas, objetivos y los mensajes con tu preparador, con los vídeos, fotos y notas de voz que tú decidas enviarle. También las fotos de control de tu cuerpo, solo si tú las subes, y los vídeos de técnica que grabes, con las correcciones, indicaciones de voz y revisiones que tu preparador haga sobre ellos.'],
    ['Para qué', 'Solo para planificar y seguir tu entrenamiento y tu alimentación. No se venden, no se usan para publicidad y la app no hace diagnósticos médicos.'],
    ['Quién lo ve', 'Tú y tu preparador. Ningún otro cliente. Se alojan en Supabase, que los trata por encargo. Si tu preparador ya llevaba tu seguimiento en una hoja, puede pasar esos datos a la app.'],
    ['Durante cuánto', 'Mientras dure tu asesoría o hasta que los borres. Los vídeos, fotos y audios del chat, 60 días como mucho. Las fotos de control y los vídeos de técnica, hasta que los borres tú o termine la asesoría: sirven para comparar cómo lo hacías y cómo lo haces.'],
    ['Tus derechos', 'Desde Ajustes puedes descargar todos tus datos, retirar este permiso o borrar tu cuenta cuando quieras. Si retiras el permiso, tu preparador deja de ver tus datos en ese momento.'],
  ],
  casilla: 'He leído lo anterior y la política de privacidad, soy mayor de edad y acepto que mi preparador trate mis datos de salud para mi asesoría.',
} as const
/** Borrador para que lo revise quien lleve la protección de datos del preparador */
export const PRIVACIDAD = [
  ['Qué datos se tratan', 'Tu nombre y tu correo; tu ficha y tus respuestas al cuestionario inicial, con las lesiones, alergias o problemas de salud que decidas contar; tus entrenos, tu diario (peso, agua, pasos, sueño, cardio, lo que marcas o apuntas que comes y cómo te encuentras), medidas corporales y pliegues, revisiones semanales, tareas y objetivos; las fotos de control que decidas subir; los vídeos de técnica que grabes, con las valoraciones, dibujos y explicaciones de voz o imagen de tu preparador; y los mensajes con tu preparador, con los vídeos, fotos y notas de voz que decidas enviarle. Si conectas Apple Salud o Health Connect, un resumen de cada día con los datos que elijas uno a uno: nunca lecturas sueltas ni tu ubicación. En las imágenes se te puede reconocer. Muchos de estos datos, como el peso, las medidas, las lesiones o las molestias, son datos de salud. Tu preparador puede traer a la app los que ya tuviera en sus hojas de seguimiento.'],
  ['Para qué y con qué base', 'Para llevar tu asesoría de entrenamiento y nutrición. La base es tu consentimiento explícito (artículos 6.1.a y 9.2.a del Reglamento General de Protección de Datos). Sin él no se guarda ningún dato de salud y no se puede prestar la asesoría en la app.'],
  ['Quién los recibe', 'Tu preparador. Como encargados técnicos, Supabase aloja la base de datos y los archivos, y Vercel sirve la página web. Si activas los avisos en el móvil, Apple, Google, Mozilla o Microsoft (según tu navegador) entregan un aviso cifrado que no pueden leer y que nunca lleva datos de salud. No se ceden ni se venden a nadie más, salvo obligación legal.'],
  ['Transferencias fuera de la Unión Europea', 'Supabase y Vercel son empresas internacionales. Si algún dato se tratara fuera de la Unión Europea, sería con las garantías recogidas en sus contratos de tratamiento de datos.'],
  ['Cuánto tiempo', 'Mientras dure la asesoría. Los vídeos, fotos y notas de voz del chat se borran a los 60 días, o antes si los borras tú. Las fotos de control se guardan aparte, para poder comparar, hasta que las borres o termine la asesoría. Los vídeos de técnica y sus correcciones se guardan igual: puedes borrar cada uno cuando quieras, y tu preparador puede liberar los antiguos. Si borras tu cuenta, tus datos se eliminan de la base en ese momento. Las copias de seguridad que ya tuviera tu preparador se eliminan al renovarlas.'],
  ['Tus derechos', 'Puedes acceder a tus datos, corregirlos, borrarlos, llevártelos, limitar su uso u oponerte, y retirar tu permiso cuando quieras sin que afecte a lo anterior. Casi todo lo haces tú desde Ajustes; para el resto, escribe al correo del responsable. Si crees que no se han respetado, puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).'],
  ['Apple Salud y Health Connect', 'Es opcional y tiene su propio permiso, que puedes cambiar o retirar en Salud y dispositivos sin perder lo demás. La app solo lee lo que marques y nunca escribe en ellas. Eliges aparte si lo ve tu preparador. No se usa para publicidad, no se vende, no se cede a terceros ni a servicios de inteligencia artificial, y no sale en los informes de fallos. Los resúmenes se borran solos a los 13 meses, o antes si lo pides ahí mismo.'],
  ['Decisiones automáticas', 'La app señala tendencias en tus registros, pero las decisiones las toma tu preparador. Los vídeos de técnica los mira él: ningún programa los valora ni saca de ellos conclusiones de salud. No se elaboran perfiles con fines comerciales.'],
  ['Cookies', 'No hay cookies de publicidad ni de análisis. La app guarda en tu dispositivo tu sesión, tus ajustes y lo que registras, para funcionar sin conexión. Se borra al cerrar sesión.'],
  ['Edad', 'La app es para mayores de 18 años.'],
] as const
export async function huellaConsentimiento() {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([CONSENTIMIENTO, PRIVACIDAD])))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
}

/** Permiso aparte para lo que mandan el móvil y el reloj. Se guarda con su versión, su huella, qué datos y si los ve el preparador. */
export const VERSION_SALUD = '1'
export const CONSENTIMIENTO_SALUD = {
  resumen: 'Tu móvil puede rellenar por ti los pasos, el peso, el sueño y lo demás que elijas. Es opcional: sin conectarlo, la app funciona igual.',
  puntos: [
    ['Qué se lee', 'Solo lo que marques. Se guarda un resumen por día, nunca lecturas sueltas ni dónde has estado. La app no escribe nada en Apple Salud ni en Health Connect.'],
    ['Para qué', 'Para que no tengas que apuntarlo y para que tu plan se ajuste a lo que haces de verdad. No sirve para diagnosticar nada.'],
    ['Quién lo ve', 'Tú. Tu preparador, solo si lo aceptas. Nadie más: ni publicidad, ni terceros, ni servicios de inteligencia artificial.'],
    ['Durante cuánto', '13 meses, para poder comparar con el año anterior. Después se borra solo. Puedes borrarlo antes cuando quieras.'],
    ['Si cambias de idea', 'En Salud y dispositivos quitas un dato, dejas de compartirlo con tu preparador, desconectas el móvil o borras lo recogido.'],
  ],
  casilla: 'Acepto que SAYAGO lea de mi móvil los datos que he marcado para llevar mi asesoría.',
  compartir: 'Acepto que mi preparador vea estos datos.',
} as const
export async function huellaSalud() {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(CONSENTIMIENTO_SALUD)))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
}
