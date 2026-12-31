# Publicar y volver atrás

Nada de esto se hace sin el permiso expreso de Sergio.

## Qué hay ahora publicado

- Web: rama `claude/awesome-shannon-q0fj7m`, versión `e375b5b` (después, solo una lección de Academy y documentación), publicada el 31/12/2026 con permiso de Sergio (*Decidir*, reglas y avisos, *Salud y dispositivos*, textos). Comprobado en la web real a 390 y 1440 px: abre sin errores, es instalable y funciona sin conexión. La anterior del 30/12 es `33eba70`.
- Base real: 21 migraciones registradas. Las dos últimas, `decidir` (`20270101000001_decidir.sql`) y `salud` (`20270102000001_salud.sql`), aplicadas el 31/12/2026 con permiso de Sergio. No repetir. Sus funciones tienen la misma huella que en la base de pruebas, y los 186 registros y 29 mensajes no cambiaron. Copias previas en los esquemas `respaldo_20261231` y `respaldo_20261231b`: llevan datos de salud, hay que borrarlas cuando la versión esté asentada.
- Copia previa dentro de la base: esquema `respaldo_20261230`, sin acceso desde la app. Lleva datos de salud: borrarla, junto con `respaldo_20261229`, cuando la versión esté asentada.

## Candidata pendiente (31/12/2026): qué falta para publicarla

Está en `claude/inspiring-darwin-8nmq92`. Orden, cuando Sergio diga que sí:

1. **Copia previa** en un esquema `respaldo_AAAAMMDD`, como en las anteriores.
2. **Migración** `supabase/migrations/20270104000001_instalacion.sql`. Solo añade: la web publicada sigue funcionando con ella. Vuelta atrás probada: `supabase/reversion/20270104_instalacion.sql`.
3. **La web.** Si saliera antes que el paso 2, las invitaciones funcionarían con el código largo, sin código corto ni datos de uso.
4. **Migración** `supabase/migrations/20270103000001_clave_obligada.sql`, siempre después de la web: la publicada no sabe enseñar la pantalla de contraseña. Vuelta atrás probada: `supabase/reversion/20270103_clave_obligada.sql`.
5. Al entrar, a quien siga con la contraseña provisional se le pide una suya. El 31/12/2026 eran la cuenta del preparador y cinco de los seis atletas. Conviene avisarles antes.

La identidad nueva va en la misma web. Para publicarla sin ella: `MARCA = 'encaje'` y `node tools/icono.mjs` (`docs/IDENTIDAD.md`).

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
