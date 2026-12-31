> **Aparcado el 31/12/2026.** Sergio ha decidido no publicar en las tiendas: la app es privada y se instala por enlace. Se conserva por si cambia.

# Textos para las tiendas

Borradores. No se ha enviado nada. Lo marcado con ⚖️ necesita a un profesional antes de publicar.

## Para qué se pide cada dato (Google Play, declaración de apps de salud)

Categoría: actividad física, sueño, nutrición y control del peso. **No es un producto sanitario.** Solo lectura.

| Permiso | Para qué |
|---|---|
| Pasos y distancia | Ver la actividad diaria frente al objetivo que pone su preparador |
| Peso, grasa y masa magra | Media semanal, con la que se ajusta la dieta |
| Sueño | Valorar el descanso al ajustar el entreno |
| Ejercicio y pulso | Contar el cardio hecho fuera de la app |
| Pulso en reposo y variabilidad | Comparar la recuperación de la persona consigo misma |
| Calorías activas y gasto en reposo | Contexto; nunca cambian la dieta solas |
| VO₂ máx. | Forma física a largo plazo |
| Nutrición e hidratación | No apuntar dos veces lo que ya se registra en otra app |
| Lectura en segundo plano | Tener el diario al día sin abrir la app. Se acepta aparte |

## Notas para la revisión de Apple

> SAYAGO es la app de seguimiento de un preparador físico y sus clientes. Lee de Apple Salud solo los datos que el cliente marca uno a uno en Mi perfil, Salud y dispositivos. Guarda un resumen por día. El cliente decide aparte si los comparte con su preparador. No escribe en Apple Salud. No hay publicidad, analítica de terceros ni venta de datos, y no se guardan en iCloud. Para verlo: entra con la cuenta de demostración, abre Mi perfil, Salud y dispositivos.

Hace falta una cuenta de prueba con datos ficticios para el revisor.

## Privacidad

- **Apple, «Privacidad de la app»:** salud, forma física, nombre, correo, fotos o vídeos, audio, contenido del usuario e identificador. Vinculados a la persona, para que funcione la app, sin seguimiento. Coincide con `ios/App/App/PrivacyInfo.xcprivacy`.
- **Google, «Seguridad de los datos»:** los mismos. Cifrados en tránsito, con borrado desde la app.
- **Política:** <https://sayago-app.vercel.app/privacidad>. En Google tiene que ser la misma que la de la ficha.

## Pendiente de validar ⚖️

- Evaluación de impacto (artículo 35 del RGPD): datos de salud de forma habitual.
- Contratos de encargo con Supabase y Vercel, y la transferencia fuera de la UE.
- El texto del permiso (`src/dominio/consentimiento.ts`, versión 1) y los 13 meses de conservación.
- Que las comparaciones consigo mismo no la conviertan en producto sanitario (Reglamento 2017/745).
- La cuenta de Apple como empresa o a título personal: el nombre sale en la tienda.
