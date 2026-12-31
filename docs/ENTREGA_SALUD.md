# Apple Salud y Health Connect: entrega

31 de diciembre de 2026. Encargo íntegro: `docs/DIRECTIVA_SALUD.md`.

**No se ha probado con datos de un móvil de verdad.** Están hechos y probados el servidor, la app y tu panel. La lectura de HealthKit y Health Connect está escrita, pero solo se puede validar en un iPhone y en un Android.

## Qué hay

| Para quién | Qué |
|---|---|
| Cliente | *Mi perfil*, *Salud y dispositivos*: conectar dato a dato, sincronizar, ver cuatro semanas de un vistazo, cambiar lo que comparte, desconectar y borrar |
| Cliente | En *Tu día*, los huecos se rellenan solos y dicen de dónde salen. Lo escrito a mano manda siempre; si no coincide, ve los dos números |
| Cliente, en la web | Explica que se conecta desde la app instalada. No hay botón que no funcione |
| Tú | Sus pasos, su peso, su sueño y su cardio cuentan en las medias, la revisión y las propuestas |
| Tú | En *Decidir* y *Revisar*, «Su móvil»: 7, 14 y 28 días junto a su franja habitual, qué ha cambiado, con qué límites y qué no llega |
| Tú | En el Radar, el filtro *Sin datos del móvil* |

15 datos posibles: pasos, peso, sueño con fases, entrenamientos (duración, distancia, pulso y calorías), pulso en reposo, distancia, calorías activas, gasto en reposo, variabilidad del pulso, pulso durmiendo, VO₂ máx., comida, agua, grasa y masa magra. Ninguno viene marcado.

## Cómo está hecho

- **Una sola app.** La web y las de iPhone y Android son el mismo código. Capacitor 9 la mete en cada tienda. La web, la PWA y Vercel siguen igual.
- **Puentes propios** en Swift y Kotlin (`nativo/salud`), solo de lectura. El complemento mantenido que existe pide también permisos de escritura y no manda nada con la app cerrada.
- **Un resumen por día**, nunca lecturas sueltas ni ubicación. Va en un registro aparte del diario.
- **Las sumas las hace Apple o Google**, que ya reparten entre móvil y reloj. El sueño lo cuenta una sola fuente por noche, y va al día en que uno se despierta.
- **Al abrir la app** relee los tres últimos días, y los 28 una vez al día o si se pulsa. Solo guarda lo que cambia: así corrige lo editado o borrado en origen.
- **Con la app cerrada**, si se acepta: el móvil manda los tres últimos días con una llave que solo sirve para eso. iOS y Android deciden cuándo.
- **En el servidor**, permiso propio con versión y huella, límites por dato y reparto por persona. Al dejar de compartir desaparece también de tus dispositivos. No entra en las copias de seguridad. Se borra solo a los 13 meses.

Migración `20270102000001_salud.sql`; vuelta atrás, `supabase/reversion/20270102_salud.sql`. Solo añade.

## Pruebas

| Qué | Resultado |
|---|---|
| Rellenar el diario, duplicados, zonas horarias, avisos | 19 pruebas |
| Motor de sincronización: sin reloj, con reloj, báscula, permisos parciales y quitados, días vacíos, sin red, fallos, cambio de móvil, borrado | 18 pruebas |
| Permisos en el servidor: aislamiento, cambio de preparador, llave, copias, borrado, caducidad | 10 pruebas |
| Sueño y días en Swift y en Kotlin, con los mismos 10 casos | Pasan los dos |
| Recorridos en la app, a 390 y 1440 px | 4 |
| Recorrido con servidor: cliente, preparador y dos móviles | 1 |

El móvil de esas pruebas es de mentira, y solo existe en la compilación de pruebas.

**Compilación real** (GitHub, 31/12/2026, `.github/workflows/moviles.yml`): la app de iPhone compila con Xcode 26.6 y el HealthKit de verdad. La de Android compila, pasa sus pruebas y la revisión de Google. Se repite sola al tocar esa parte. No firma ni publica nada.

**Publicado** en la web y en la base real el 31/12/2026, con copia previa. En la web, *Salud y dispositivos* explica que hace falta la app.

## Sin validar: hace falta un móvil

- Que HealthKit y Health Connect devuelvan lo esperado con datos reales.
- Las lecturas con la app cerrada y lo que gastan de batería.
- Cámara, vídeo y notas de voz dentro de la app instalada.
- La hoja de compartir al descargar tus datos.

## Lo que te toca a ti

1. **Decidir el identificador** antes de publicar: ahora es `com.sayago.app`, y después no se puede cambiar.
2. **iPhone:** cuenta de desarrollador de Apple (99 $ al año) y un Mac con Xcode 27.
3. **Android:** cuenta de Google Play (25 $, una vez) y Android Studio. Para probar en tu móvil no hace falta la cuenta.
4. **Revisión legal** de los textos (`docs/TIENDAS.md`).

No hay más costes: la base de datos y la web siguen en sus planes actuales.

## Primera prueba en Android

1. Instala Node 24 y Android Studio. Descarga el repositorio.
2. `npm ci`, `npm run build`, `npx cap sync android`, `npx cap open android`.
3. En el móvil, activa las opciones de desarrollador y la depuración por USB. Conéctalo y pulsa ▶.
4. Comprueba en *Ajustes*, *Health Connect* que tu reloj o Google Fit escribe pasos.
5. En SAYAGO, entra con un cliente de prueba: *Mi perfil*, *Salud y dispositivos*. Marca solo *Pasos* y conecta.
6. Compara los pasos de ayer con los de Health Connect. Tienen que coincidir.

## Primera prueba en iPhone

1. En un Mac con Xcode 27 y Node 24: `npm ci`, `npm run build`, `npx cap sync ios`, `npx cap open ios`.
2. En *Signing & Capabilities*, elige tu equipo. HealthKit y su entrega en segundo plano ya están puestos.
3. Conecta el iPhone y pulsa ▶. El simulador no tiene tus datos.
4. En SAYAGO, conecta marcando *Pasos* y *Sueño*. Acepta en la hoja de Apple Salud.
5. Compara los pasos y el sueño de ayer con la app Salud.
6. Quita el permiso (Salud, tu foto, Apps, SAYAGO) y sincroniza: tiene que decir que no llegan, sin borrar nada.

## Límites

- iOS no dice si se ha negado la lectura. La app avisa de que no llega nada y explica las dos causas.
- Con el iPhone bloqueado no se puede leer: espera a la vez siguiente.
- La app instalada todavía no recibe avisos. En la web siguen igual.
- La variabilidad del pulso se mide distinto en iPhone y en Android. Al cambiar de móvil se empieza de cero.
- La app instalada pesa unos 90 MB, por la figura en 3D y la cámara.
