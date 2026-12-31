# Publicar y volver atrás

Nada de esto se hace sin el permiso expreso de Sergio.

## Qué hay ahora publicado

- Antes de eso, web: rama `claude/awesome-shannon-q0fj7m`, versión `e375b5b` (después, solo una lección de Academy y documentación), publicada el 31/12/2026 con permiso de Sergio (*Decidir*, reglas y avisos, *Salud y dispositivos*, textos). Comprobado en la web real a 390 y 1440 px: abre sin errores, es instalable y funciona sin conexión. La anterior del 30/12 es `33eba70`.
- Base real: 21 migraciones registradas. Las dos últimas, `decidir` (`20270101000001_decidir.sql`) y `salud` (`20270102000001_salud.sql`), aplicadas el 31/12/2026 con permiso de Sergio. No repetir. Sus funciones tienen la misma huella que en la base de pruebas, y los 186 registros y 29 mensajes no cambiaron. Copias previas en los esquemas `respaldo_20261231` y `respaldo_20261231b`: llevan datos de salud, hay que borrarlas cuando la versión esté asentada.
- Copia previa dentro de la base: esquema `respaldo_20261230`, sin acceso desde la app. Lleva datos de salud: borrarla, junto con `respaldo_20261229`, cuando la versión esté asentada.

## Biblioteca de rutinas, publicada el 31/12/2026 por encargo de Sergio

- Web: `73dc432`. La anterior era `5ef26d1`: promoverla en Vercel vuelve atrás.
- Base real: migración `biblioteca` aplicada. **No repetir.** Vuelta atrás: `supabase/reversion/20270105_biblioteca.sql`.
- Carga: 278 referencias en la cuenta del preparador (237 listas, 17 por repasar, 23 repetidas y 1 sin contenido), con la misma huella que lo preparado. Los registros, planes y mensajes no cambiaron. La puerta temporal quedó cerrada.
- **No se ha entrado con la cuenta real:** se comprobó por lectura en la base y con un recorrido en la base local con el mismo contenido.

## Publicada el 31/12/2026 con permiso de Sergio

- Web: `5ef26d1`, en `claude/awesome-shannon-q0fj7m`. La anterior era `c89fec0`: promoverla en Vercel vuelve atrás.
- Base real: `instalacion` y `clave_obligada` aplicadas, en ese orden, con la web en medio. **No repetir.** Sus funciones tienen la misma huella que en la base de pruebas y los 187 registros y 29 mensajes no cambiaron. Vuelta atrás: `supabase/reversion/20270103_clave_obligada.sql` y `supabase/reversion/20270104_instalacion.sql`.
- Copia previa: esquema `respaldo_20261231c`, sin acceso desde la app. Lleva datos de salud: borrarla, con las demás, cuando la versión esté asentada.
- Comprobado en la web real a 390 y 1440 px, sin sesión: abre sin errores, funciona sin conexión, rechaza un código falso y no enseña la demostración. **No se ha entrado con ninguna cuenta real.**

## 1. La migración de «Ver juntos» (ya aplicada)

Comprobado en la base real: las dos reglas existen, sin sesión no se puede usar y un canal con otro nombre se rechaza.

| | |
|---|---|
| Archivo | `supabase/migrations/20261231000001_directo.sql` |
| Qué crea | Una función, `privado.en_directo(text)`, y dos reglas sobre `realtime.messages`: «oigo mi directo» y «hablo en mi directo» |
| Qué toca de lo que ya hay | Nada. No crea ni cambia tablas, no mueve ni lee datos de clientes |
| Requisitos | Que existan `privado.accede` y `privado.permiso`: las dos están ya en la base real |
| Quién entra en el canal | Solo la persona y su preparador, y solo con el permiso de los vídeos de técnica |
| Qué pasa si se publica sin ella | Todo funciona menos «Ver juntos», que no llega a conectar |
| Qué pasa si se aplica y no se publica | Nada: la versión publicada no usa ese canal |
| Probada en | La base local, con la prueba «ver una serie juntos» de `tests/servidor.test.ts` y `tests/e2e/juntos.mjs` |

**No usar `supabase db push` contra la base real.** Las migraciones se aplicaron allí con otra numeración (por ejemplo, `estudio` figura como `20261229185547` y en el repositorio es `20261229120000`). Un `db push` las daría por pendientes e intentaría repetirlas. Se aplica solo este archivo, con ese nombre.

Para volver atrás:

```sql
drop policy if exists "oigo mi directo" on realtime.messages;
drop policy if exists "hablo en mi directo" on realtime.messages;
drop function if exists privado.en_directo(text);
```

No se pierde ningún dato: por el canal no se guarda nada.

## 2. Publicar la web

1. Comprobar que nadie ha subido nada a la rama publicada desde la última publicada. Si lo ha hecho, traerlo antes a la rama de trabajo y repetir las pruebas.
2. `npm run build`, `npx vitest run` y `node tests/e2e/publicada.mjs` en verde.
3. Subir la rama de trabajo a la publicada, sin forzar.
4. Abrir la web publicada con una cuenta de prueba: entrar, abrir Hoy, Entreno, Nutrición y Mensajes, y como preparador Radar, una ficha y Planificar.

Quien tenga la app instalada ve el aviso «Hay una versión nueva» y decide cuándo entrar. Nunca se recarga sola a mitad de una serie.

**Límite de compilaciones.** El plan gratuito de Vercel admite un número limitado al día y cada subida a cualquier rama gasta una. El 30/12/2026 rechazó la de producción (`9b8ac1f`, `2a3f224`, `6fde73f`) con «build-rate-limit»: entró media hora después, con `d487cb3`. Antes de publicar, no gastarlas: `vercel.json` ya apaga las de la rama de trabajo. «Subido» no es «publicado»: se comprueba en la web real.

## 3. Volver atrás

En Vercel, en la lista de despliegues, elegir el de `2c277fc` y promoverlo. La migración `deporte` no hace falta quitarla. Para volver a antes de la fase de excelencia, el de `972d76b`. Es inmediato y no toca la base de datos.

Comprobado el 30/12/2026, leyendo con el validador de `972d76b` lo que guarda la versión nueva:

| Dato nuevo | En la versión anterior |
|---|---|
| 1.764 registros de muestra: entrenos, dietas, medidas y revisiones | Se leen todos |
| Vista elegida para un cliente, opción cambiada en una comida, lección unida a una tarea | El registro se lee. Si alguien lo edita mientras tanto, se pierde solo ese detalle |
| Guías propias de Academy | No aparecen. Vuelven al publicar otra vez la versión nueva |

## 4. Pendiente de decisión, sin prisa

- Activar en Supabase el aviso de contraseñas filtradas. Es un ajuste del panel y puede depender del plan contratado.
- Borrar la copia `respaldo_20261229` de la base real cuando ya no haga falta.
- Un repetidor de pago para la voz en «Ver juntos» si alguna red bloquea la conexión directa.
