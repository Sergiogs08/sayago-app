# Puesta en marcha

Todo en planes gratuitos. Unos 20 minutos, una sola vez. No hace falta instalar nada.

## 1. Base de datos: Supabase

1. Entra en <https://supabase.com/dashboard> y pulsa **New project**. Tiene que ser un proyecto **nuevo**, no el del piloto. Región: una de la Unión Europea (por ejemplo, Frankfurt). Guarda la contraseña de la base en tu gestor de contraseñas: la app no la usa.
2. Menú **SQL Editor** → **New query**. Abre `supabase/migrations/20261223000001_sayago.sql` en GitHub, botón **Copy raw file**, pega y pulsa **Run**. Debe terminar en «Success».
3. Repite el paso 2 con `20261224000001_alta_directa.sql`. Así los clientes se registran con su invitación sin depender del correo de Supabase.
4. **Authentication → Sign In / Providers → Email**: longitud mínima de contraseña: **10**.
5. **Project Settings → API Keys**: copia la **Publishable key** (`sb_publishable_…`). En **Data API** copia la **URL** (`https://….supabase.co`).

> La clave **secret** (`sb_secret_…` o `service_role`) no se usa en ningún sitio. No la pegues en la app, en GitHub ni en un chat.

> Hecho: el proyecto «SAYAGO App» ya existe con el esquema aplicado. Solo queda el paso 4, recomendable.

## 2. La web

**Para probar, en Vercel:** <https://vercel.com/new> → importa `sayago-app` → **Deploy**. La dirección y la clave pública están en `.env.production`; lo demás, en `vercel.json`. Con cada push se publica sola. Su plan gratuito no permite uso comercial, así que con clientes de pago toca Cloudflare.

### Cloudflare

Todo está ya en el repositorio: `wrangler.jsonc` (compilación y rutas), `public/_headers` (seguridad) y `.env.production` (datos públicos). No hay que escribir variables.

1. <https://dash.cloudflare.com> → **Workers & Pages → Create → Import a repository** (o «Connect to Git») y elige `Sergiogs08/sayago-app`.
2. Nombre `sayago-app`, rama `claude/awesome-shannon-q0fj7m`. **Build command** puede quedar vacío; **Deploy command:** `npx wrangler deploy`.
3. **Deploy**. Te da una dirección `https://sayago-app.….workers.dev`, y desde ahí se publica sola con cada push.
4. En Supabase, **Authentication → URL Configuration → Site URL**: pega esa dirección.

Después: cambiar «Vercel» por «Cloudflare» en `src/dominio/consentimiento.ts` y avisar a quien tenga instalada la dirección antigua.

## 3. Tu cuenta de preparador

En el SQL Editor de Supabase:

```sql
select privado.invitar_preparador('Sergio');
```

Devuelve un código que dura dos días y vale una vez. Abre `https://TU-DIRECCION/#invitacion=CODIGO` y crea tu cuenta. Al entrar, en **Ajustes → Protección de datos**, rellena tu nombre y un correo de contacto: sin eso la app no deja invitar. Usa un correo profesional, porque lo verán tus clientes. Se guarda en tu base de datos, no en este repositorio. Solo puede haber un preparador: a partir de ahí, la función se niega a crear otro.

## 4. Antes de meter a un cliente real

Haz esta prueba con dos clientes inventados y dos móviles (o un móvil y una ventana de incógnito):

- [ ] Invitas a los dos y cada uno crea su cuenta y da su permiso.
- [ ] Creas una rutina para el primero. Mientras es borrador, no la ve. Al aprobarla, le llega.
- [ ] El segundo no ve nada del primero.
- [ ] El primero guarda una serie en modo avión. Al volver la conexión, la ves tú.
- [ ] **Ajustes → Descargar copia completa**, y restauras esa copia.
- [ ] Revisas el texto de consentimiento con quien te lleve la protección de datos. Son datos de salud: el responsable eres tú. Los dos textos, permiso y política de privacidad, son un borrador y están en `src/dominio/consentimiento.ts`.

## 5. En el móvil

La app explica cómo instalarla en Ajustes y en Hoy. Lo que no funciona igual:

| | iPhone | Android |
|---|---|---|
| Instalar | A mano: Compartir → Añadir a pantalla de inicio | Botón «Instalar» en la propia app (Chrome) |
| Sesión tras instalar | Hay que volver a entrar: no se comparte con Safari | Se conserva |
| Enlaces de invitación | Se abren en Safari, no en la app instalada | Pueden abrirse en la app instalada |
| Vibración al acabar el descanso | No existe en la web | Sí |
| Hora y batería | Siempre en blanco: en el tema claro llevan una franja azul detrás | Siguen el color de la app |
| Datos sin instalar | Safari puede borrarlos tras 7 días sin abrir la web | Se conservan salvo falta de espacio |

En los dos, con la pantalla bloqueada el aviso de fin de descanso no está garantizado: el reloj sigue bien, pero el sonido puede no sonar. Se resuelve con notificaciones o con la app de tienda.

### Tiendas, más adelante

Está preparada: una sola base de código, manifiesto con `id` estable, iconos, borrado de cuenta dentro de la app y política con dirección propia (`/privacidad`). Cuando toque:

- **Google Play:** se envuelve la misma web (Trusted Web Activity, con PWABuilder o Bubblewrap) y se añade `/.well-known/assetlinks.json`.
- **App Store:** con Capacitor. Apple suele rechazar una web envuelta sin más; conviene añadir entonces notificaciones y vibración nativas.
- Las dos cuentas de desarrollador son de pago.

## 6. Mantenimiento

- **Copia de seguridad: una por semana**, desde Ajustes. La base guarda además una copia de cada persona cada noche (siete últimas), que sirve para deshacer un error pero no si se pierde el proyecto. La copia lleva datos de salud: guárdala cifrada y nunca en este repositorio, que es público. No incluye los vídeos que subas tú ni las contraseñas.
- **Pausa por inactividad:** Supabase pausa los proyectos gratuitos tras unos 7 días sin uso. Con clientes entrando a diario no ocurre; si pasa, se reactiva desde su panel.
- **Límites gratuitos** (comprobados en diciembre de 2026): 500 MB de base de datos, 1 GB de archivos, 5 GB de tráfico al mes. Para 10-15 clientes sobran; lo primero que se llenaría son los vídeos propios.
- **Un cliente olvida la contraseña:** su ficha → «Ha olvidado la contraseña» y le mandas el enlace.

## Desarrollo y pruebas

```bash
npm install && npm run dev
```

Sin variables de entorno, la app arranca en modo demostración con datos ficticios.

| Prueba | Orden | Necesita |
|---|---|---|
| Reglas y permisos del servidor | `npm test` | Supabase local (`npx supabase start`) |
| Asesoría completa, tres navegadores | `node tests/e2e/asesoria.mjs 1440 390` | Supabase local. **Vacía esa base** |
| Registro de series, tres tamaños | `node tests/e2e/series.mjs` | `npm run dev` |
| Contraste AA, dos temas | `node tests/e2e/contraste.mjs` | `npm run dev` |
| iPhone y Android simulados | `node tests/e2e/moviles.mjs` | `npm run dev` |
| Versión publicada, sin conexión | `node tests/e2e/publicada.mjs` | `npm run build` |

Las pruebas de navegador usan un Playwright instalado de forma global.

## Si algo sale mal
Todo desde **Supabase → SQL Editor**, con la cuenta del dueño:
- **Recuperar lo de una persona**: `select espacio, dia from privado.copias order by dia desc;` y después `select privado.recuperar('<id>', '<día>');`. Vuelve lo cambiado y lo borrado; lo creado después no se toca.
- **Ver fallos de la app**: `select ultimo, veces, version, pantalla, texto from privado.fallos order by ultimo desc;`
- **Volver a la versión anterior de la web**: en Vercel, *Deployments* → la anterior → *Instant Rollback*. Las migraciones solo añaden, así que la versión anterior sigue funcionando.
