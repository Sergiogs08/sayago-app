import { nativa } from '../salud/puente.ts'
import { Clave } from './Clave.tsx'
import { Link } from 'wouter'
import { useEffect, useRef, useState } from 'react'
import { useDatos } from '../datos/almacen.ts'
import { cambiarClave, claveCorta, explicar, llamar, miraClave, vaciarEnvios, olvidarSesion } from '../datos/servidor.ts'
import { hoy } from '../dominio/fechas.ts'
import { SeccionAvisos } from './Avisos.tsx'
import { SeccionInstalar } from './Instalar.tsx'
import { EnlacePrivacidad, FormResponsable, Quien, useResponsable } from './Privacidad.tsx'
import { ACENTOS, useMarco, useSujeto } from './contexto.tsx'
import { ACCESOS, accesosDe, MAX_ACCESOS, type Acceso } from '../dominio/accesos.ts'
import { detalleDe, IDS_REGISTRO, REGISTROS, registrosDe, type Registro } from '../dominio/vista.ts'
import { Trazo } from './iconos.tsx'
import { Confirmar, descargar, Lamina, Segmento } from './piezas.tsx'
import { buscaVersion, HECHA } from './version.ts'

const TEMAS = [['oscuro', 'Oscuro'], ['claro', 'Claro'], ['auto', 'Automático']] as const, SINO = [['auto', 'Sí'], ['no', 'No']] as const
const COPIA = 'sayago-ultima-copia'

/** Con `sabida`, la actual se acaba de escribir al entrar y no se vuelve a pedir */
function FormClave({ listo }: { listo: () => void }) {
  const [actual, ponA] = useState(''), [nueva, ponN] = useState(''), [error, ponE] = useState(''), [ocupado, ponO] = useState(false)
  return <form className="pila" onSubmit={(e) => {
    e.preventDefault(); if (ocupado) return
    if (nueva.length < 10) return ponE('La nueva necesita al menos 10 caracteres.')
    if (nueva === actual) return ponE('La nueva tiene que ser distinta de la actual.')
    ponO(true); ponE(''); cambiarClave(actual, nueva).then(listo).catch((x) => ponE(explicar(x))).finally(() => ponO(false))
  }}>
    <Clave rotulo="Contraseña actual" v={actual} alCambiar={ponA} />
    <Clave rotulo="Contraseña nueva, 10 caracteres o más" v={nueva} alCambiar={ponN} nueva />
    {error && <p className="error" role="alert">{error}</p>}<button className="boton principal lleno" disabled={ocupado}>{ocupado ? 'Un momento' : 'Guardar contraseña'}</button></form>
}

/** Cuánto se enseña y qué se anota en Hoy. Sin tocar nada, lo que le ha recomendado su preparador. */
function ComoLoVes() {
  const { pref, ponerPref } = useMarco(), { d, x } = useSujeto(), amp = d.ampliado(x.id), rec = detalleDe(x.ficha), ve = detalleDe(x.ficha, pref.vista), van = registrosDe(x.ficha, pref.registros, new Date().getHours(), true) /* en el mismo orden en que está viendo Hoy */, fuera = IDS_REGISTRO.filter((r) => !van.includes(r)), pon = (registros: Registro[]) => ponerPref({ registros }), sec = useRef<HTMLElement>(null)
  useEffect(() => { if (new URLSearchParams(location.search).get('ver') === 'hoy') sec.current?.scrollIntoView({ block: 'center' }) }, [])
  const sube = (i: number, a: number) => { const q = [...van], [r] = q.splice(i, 1); q.splice(i + a, 0, r!); pon(q) }
  return <><section className="pila"><header><h2>Cuánto quieres ver</h2><p className="suave chica">{ve === 'sencilla' ? 'Lo que tienes que hacer. Lo demás se abre con un toque.' : 'También cifras, análisis y herramientas.'}{ve === rec ? ' Es la que te recomienda tu preparador.' : ''}</p></header><Segmento nombre="Cuánto quieres ver" v={ve} op={[['sencilla', 'Sencilla'], ['completa', 'Completa']]} alCambiar={(vista) => ponerPref({ vista })} /></section>
    <section className="pila junta" ref={sec}><div className="fila entre"><h2>Qué anotas en Hoy</h2>{pref.registros && <button type="button" className="enlace" onClick={() => ponerPref({ registros: undefined })}>Como venía</button>}</div>
      <ul className="lista ordena">{van.map((r, i) => <li key={r}><label className="marcar crece"><input type="checkbox" checked disabled={van.length === 1} onChange={() => pon(van.filter((q) => q !== r))} /><i /><span>{REGISTROS[r]}{!amp && r !== 'peso' && r !== 'pasos' && <span className="suave chica"> (necesita tu permiso)</span>}</span></label><button type="button" className="icono" aria-label={`Subir ${REGISTROS[r].toLowerCase()}`} disabled={!i} onClick={() => sube(i, -1)}><Trazo n="arriba" /></button><button type="button" className="icono" aria-label={`Bajar ${REGISTROS[r].toLowerCase()}`} disabled={i === van.length - 1} onClick={() => sube(i, 1)}><Trazo n="abajo" /></button></li>)}
        {fuera.map((r) => <li key={r}><label className="marcar crece"><input type="checkbox" checked={false} onChange={() => pon([...van, r])} /><i /><span className="suave">{REGISTROS[r]}</span></label></li>)}</ul></section>
    <section className="pila junta"><header><h2>Accesos rápidos</h2><p className="suave chica">Hasta {MAX_ACCESOS} atajos en Hoy, debajo de tu entreno.</p></header><div className="accesos-elige">{(Object.keys(ACCESOS) as Acceso[]).filter((k) => amp || (k !== 'dia' && k !== 'medidas')).map((k) => { const hay = accesosDe(pref.accesos), si = hay.includes(k); return <button key={k} type="button" className="boton chico" aria-pressed={si} disabled={!si && hay.length >= MAX_ACCESOS} onClick={() => ponerPref({ accesos: si ? hay.filter((q) => q !== k) : [...hay, k] })}>{ACCESOS[k][0]}</button> })}</div></section></>
}

/** Qué versión está abierta y un botón para pedir la última sin esperar al aviso */
function Version() {
  const { avisar } = useMarco(), [mira, ponM] = useState(false), f = new Date(HECHA)
  const buscar = async () => { ponM(true); try { const entra = await buscaVersion(); if (entra) return entra(); avisar('Ya tienes la última versión.') } catch { avisar('No se ha podido comprobar. Mira tu conexión y vuelve a probar.') } ponM(false) }
  return <section className="pila"><header><h2>Versión de la app</h2><p className="suave">La que tienes abierta es del {f.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}, a las {f.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}.</p></header>
    {nativa() ? <p className="suave chica">Las versiones nuevas llegan por la tienda de tu móvil.</p> : <button type="button" className="boton lleno" disabled={mira} onClick={() => void buscar()}>{mira ? 'Buscando la última versión' : 'Buscar versión nueva'}</button>}</section>
}
export function Ajustes() {
  const d = useDatos(), { pref, ponerPref, salir, avisar } = useMarco(), prep = d.usuario.rol === 'preparador', demo = d.modo === 'demo'
  const [seccion,elegirSeccion]=useState(0)
  const [facil, ponFacil] = useState(() => !demo && claveCorta()); useEffect(() => { if (!demo) void miraClave().then(ponFacil, () => {}) }, [demo])
  const [pide, ponPide] = useState<'salir' | 'retirar' | 'borrar' | null>(null), [ocupado, ponO] = useState(''), fichero = useRef<HTMLInputElement>(null)
  const [copia, ponCopia] = useState(() => localStorage.getItem(COPIA)), [porRestaurar, ponR] = useState<{ nombre: string; datos: unknown } | null>(null)
  const [resp, ponResp] = useResponsable(d.modo), [edita, ponEdita] = useState(false), [clave, ponClave] = useState(false)
  const hacer = async (que: string, f: () => Promise<unknown>) => { ponO(que); try { await f(); return true } catch (e) { avisar(explicar(e)); return false } finally { ponO('') } }
  const vieja = !copia || Date.parse(hoy()) - Date.parse(copia) > 7 * 864e5
  const copiar = () => hacer('copia', async () => { descargar(`sayago-copia-${hoy()}.json`, await llamar('copia_completa')); localStorage.setItem(COPIA, hoy()); ponCopia(hoy()); avisar('Copia descargada. Guárdala en un sitio seguro: contiene datos de salud.') })
  const elegir = async (f: File) => { try { const x = JSON.parse(await f.text()) as { formato?: string }; if (x.formato !== 'sayago-1') throw 0; ponR({ nombre: f.name, datos: x }) } catch { avisar('Ese archivo no es una copia de SAYAGO.') } }
  return (
    <Lamina titulo="Ajustes" ancho={prep ? 1240 : 560}>
      <div className={prep ? 'pila ancha ajustes-dos' : 'pila ancha'}>
        <header><h1>{prep?'Ajustes':'Mi perfil'}</h1><p className="suave">{d.usuario.nombre}, {prep ? 'preparador' : 'atleta'}{demo && '. Demostración con datos inventados'}</p></header>
        {(prep||seccion===2)&&<ul className="lista" aria-label="Aprender"><li><Link className="fila-boton" href="/academia"><span className="crece"><b>SAYAGO Academy</b><span className="suave chica" style={{ display: 'block' }}>{prep ? 'Lecciones, práctica y guías para tus asesorados.' : 'Lecciones prácticas de todo lo que hace la app.'}</span></span><Trazo n="delante" /></Link></li></ul>}{!prep&&seccion===2&&<p className="suave">El botón «?» de cada pantalla te la explica en el momento.</p>}
        {!prep&&seccion===1&&demo&&<p>Cuenta de demostración. La gestión de contraseña y datos está disponible al iniciar sesión.</p>}
        {!prep&&<ul className="lista" aria-label="Mi asesoría"><li><Link className="fila-boton baja" href="/mensajes"><b className="crece">Mensajes con tu preparador</b><Trazo n="delante" /></Link></li><li><Link className="fila-boton baja" href="/revision/cambios"><b className="crece">Qué ha cambiado en tu plan</b><Trazo n="delante" /></Link></li><li><Link className="fila-boton baja" href="/dispositivos"><b className="crece">Salud y dispositivos</b><Trazo n="delante" /></Link></li></ul>}
        {!prep && <Segmento nombre="Apartados del perfil" v={String(seccion) as '0' | '1' | '2'} op={[['0', 'Preferencias'], ['1', 'Cuenta'], ['2', 'Ayuda']]} alCambiar={(v) => elegirSeccion(+v)} />}
        {!prep && seccion === 0 && <ComoLoVes />}
        {(prep||seccion===0)&&<><section className="pila"><h2>Aspecto</h2><Segmento nombre="Aspecto" v={pref.tema} op={TEMAS} alCambiar={(tema) => ponerPref({ tema })} />{pref.tema === 'auto' && <p className="suave chica">Sigue el modo claro u oscuro de tu móvil.</p>}</section>
          <section className="pila"><header><h2>Color de acento</h2><p className="suave chica">El del botón principal y de lo que ya has hecho.</p></header><div className="acentos" role="radiogroup" aria-label="Color de acento">{ACENTOS.map(([k, t, c]) => <button key={k} type="button" role="radio" aria-checked={(pref.acento ?? 'brasa') === k} style={{ ['--c' as string]: c }} onClick={() => ponerPref({ acento: k })}><i aria-hidden="true" />{t}</button>)}</div></section>{!prep && <section className="pila"><header><h2>Portadas</h2><p className="suave chica">Quién sale en las de tus entrenos, o solo el material.</p></header><Segmento nombre="Quién sale en las fotos" v={pref.fotos} op={[['variado', 'Variado'], ['hombre', 'Hombres'], ['mujer', 'Mujeres'], ['material', 'Material']]} alCambiar={(fotos) => ponerPref({ fotos })} /></section>}
        <section className="pila"><div className="fila entre ajuste-fila"><div className="crece"><h2>Animaciones</h2><p className="suave chica">Giros de la figura y cambios de pantalla.</p></div><div style={{ width: 150, flex: 'none' }}><Segmento nombre="Animaciones" v={pref.movimiento} op={SINO} alCambiar={(movimiento) => ponerPref({ movimiento })} /></div></div>
          <div className="fila entre ajuste-fila"><div className="crece"><h2>Efectos</h2><p className="suave chica">Relieves, brillos y objetos en 3D. Sin ellos la app gasta menos batería.</p></div><div style={{ width: 150, flex: 'none' }}><Segmento nombre="Efectos" v={pref.efectos ?? 'todos'} op={[['todos', 'Sí'], ['pocos', 'No']]} alCambiar={(efectos) => ponerPref({ efectos })} /></div></div>
          <div className="fila entre ajuste-fila"><div className="crece"><h2>Sonidos</h2><p className="suave chica">Botones, series, marcas y fin del descanso. En iPhone, el modo silencio también los calla.</p></div><div style={{ width: 150, flex: 'none' }}><Segmento nombre="Sonido" v={pref.sonido ? 'auto' : 'no'} op={SINO} alCambiar={(s) => ponerPref({ sonido: s === 'auto' })} /></div></div>
          {'vibrate' in navigator && <div className="fila entre ajuste-fila"><div className="crece"><h2>Vibración</h2><p className="suave chica">Un golpecito al guardar una serie, mover los kilos y acabar el descanso.</p></div><div style={{ width: 150, flex: 'none' }}><Segmento nombre="Vibración" v={pref.vibra ? 'auto' : 'no'} op={SINO} alCambiar={(s) => ponerPref({ vibra: s === 'auto' })} /></div></div>}</section>
        <section className="pila"><div><h2>Calidad de los vídeos</h2><p className="suave chica">{{ ahorro: 'Ocupan la mitad. Para mandar con datos o mala cobertura.', normal: 'Se ve bien cada detalle y sube rápido.', alta: 'Más nitidez para mirar de cerca. Pesan el doble.', original: 'Sin comprimir, si no pasa de 50 MB.' }[pref.calidad]}</p></div><Segmento nombre="Calidad de los vídeos" ceñido v={pref.calidad} op={[['ahorro', 'Ahorro'], ['normal', 'Normal'], ['alta', 'Alta'], ['original', 'Original']]} alCambiar={(calidad) => ponerPref({ calidad })} /></section>
        <SeccionAvisos />
        </>}
        {(prep||seccion===2)&&<SeccionInstalar />}
        {(prep||seccion===1||facil)&&<>
        {!demo && <section className="pila junta"><h2>Datos</h2><p className="suave">{d.pendientes ? `${d.pendientes} cambios esperan para enviarse. Están guardados en este dispositivo.` : 'Todo está enviado.'}</p>
          <button type="button" className="boton lleno" onClick={() => void d.sincronizar()}>Sincronizar ahora</button></section>}
        {!demo && <section className="pila"><h2>Contraseña</h2>{facil && <p className="suave">La tuya es provisional y fácil de adivinar. Cámbiala cuando puedas: aquí guardas datos de salud.</p>}{clave ? <FormClave listo={() => { ponClave(false); ponFacil(false); avisar('Contraseña cambiada. Se ha cerrado la sesión en tus otros dispositivos.') }} />
          : <button type="button" className="boton lleno" onClick={() => ponClave(true)}>Cambiar contraseña</button>}</section>}
        </>}
        {(prep||seccion===1)&&<><section className="pila" id="responsable"><h2>Protección de datos</h2>
          {prep && !edita && resp === null && <p>Rellena quién responde de los datos. Lo verán tus clientes antes de dar su permiso, y sin esto no puedes invitarlos.</p>}
          {resp && !edita && <div className="suave">Responsable: <Quien r={resp} /></div>}
          {prep && !demo && (edita || resp === null) && <FormResponsable r={resp} listo={(x) => { ponResp(x); ponEdita(false); avisar('Responsable guardado.') }} />}
          {prep && !demo && resp && !edita && <button type="button" className="boton lleno" onClick={() => ponEdita(true)}>Cambiar responsable</button>}
          <p><EnlacePrivacidad r={resp} /></p></section>
        {prep && !demo && <section className="pila"><header><h2>Copia de seguridad</h2><p className="suave">{copia ? `Última copia en este dispositivo: ${copia.split('-').reverse().join('/')}.` : 'Todavía no has hecho ninguna en este dispositivo.'} Cada noche se guarda sola una copia de cada cliente y se conservan las siete últimas. {vieja ? 'Toca descargar una: ' : 'Aun así, descarga una por semana: '}es la que vale si se perdiera el servidor entero.</p></header>
          <button type="button" className="boton lleno" disabled={!!ocupado} onClick={() => void copiar()}>{ocupado === 'copia' ? 'Preparando la copia' : 'Descargar copia completa'}</button>
          <input ref={fichero} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void elegir(f) }} />
          <button type="button" className="boton lleno" disabled={!!ocupado} onClick={() => fichero.current?.click()}>Restaurar desde una copia</button></section>}
        {!prep && !demo && <section className="pila"><header><h2>Tus datos</h2><p className="suave">Son tuyos. Puedes llevártelos o borrarlos cuando quieras.</p></header>
          <button type="button" className="boton lleno" disabled={!!ocupado} onClick={() => void hacer('exportar', async () => descargar(`sayago-mis-datos-${hoy()}.json`, await llamar('exportar_cliente', { atleta: d.usuario.id })))}>{ocupado === 'exportar' ? 'Preparando el archivo' : 'Descargar mis datos'}</button>
          <button type="button" className="boton lleno" onClick={() => ponPide('retirar')}>Retirar mi permiso</button>
          <button type="button" className="boton lleno peligro" onClick={() => ponPide('borrar')}>Borrar mi cuenta y mis datos</button></section>}
        </>}
        {(prep||seccion===2)&&<Version />}
        {(prep||seccion===2)&&<section className="pila junta"><h2>Créditos</h2><p className="suave chica">El entrenador está modelado para SAYAGO sobre el cuerpo articulado MHR (© Meta Platforms, Apache 2.0). Su anatomía parte de Z-Anatomy y BodyParts3D (© The Database Center for Life Science), con licencia <a className="en-linea" href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>. Las obras derivadas se comparten con la misma licencia.</p><p className="suave chica">Los productos de supermercado vienen de <a className="en-linea" href="https://es.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a>, con licencia <a className="en-linea" href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL</a>. Los escribe su comunidad y pueden tener errores. El código de barras se lee con zxing-cpp (Apache 2.0) y zxing-wasm (MIT); las etiquetas, con Tesseract (Apache 2.0). Los dos funcionan dentro de tu móvil.</p></section>}
        <button type="button" className="boton lleno" disabled={ocupado === 'salir'} onClick={() => demo || !d.pendientes ? (ponO('salir'), void salir()) : ponPide('salir')}>{ocupado === 'salir' ? 'Cerrando sesión' : demo ? 'Salir de la demostración' : 'Cerrar sesión'}</button>
      </div>
      {pide === 'salir' && <Confirmar titulo="Hay cambios sin enviar" texto={`Si sales ahora se pierden ${d.pendientes} cambios que aún no han llegado al servidor.`} boton="Salir y perderlos" hacer={() => salir()} cerrar={() => ponPide(null)} />}
      {pide === 'retirar' && <Confirmar titulo="Retirar mi permiso" texto="Tu preparador deja de ver tus datos ahora mismo y la app deja de registrarlos. Tus vídeos, fotos y audios del chat, tus series de técnica y tus fotos de control se borran. Lo demás no: si vuelves a dar permiso, lo recuperas." boton="Retirar permiso" hacer={() => hacer('retirar', async () => { await vaciarEnvios(d.usuario.id); await llamar('retirar_consentimiento'); await d.sincronizar() })} cerrar={() => ponPide(null)} />}
      {pide === 'borrar' && <Confirmar titulo="Borrar mi cuenta" texto="Se borran tu cuenta, tus entrenos, tus revisiones y tus mensajes. No se puede deshacer. Descarga antes tus datos si los quieres." palabra="BORRAR" boton="Borrar para siempre" hacer={async () => { if (await hacer('borrar', async () => { await vaciarEnvios(d.usuario.id); await llamar('eliminar_cliente', { atleta: d.usuario.id }) })) { olvidarSesion(); await salir() } }} cerrar={() => ponPide(null)} />}
      {porRestaurar && <Confirmar titulo="Restaurar copia" texto={`Se recuperan los datos de ${porRestaurar.nombre} de los clientes que siguen teniendo cuenta. Lo más nuevo que ya tengas no se pisa.`} palabra="RESTAURAR" boton="Restaurar" hacer={() => hacer('restaurar', async () => { const n = await llamar<number>('restaurar_copia', { copia: porRestaurar.datos }); avisar(`Copia restaurada: ${n} registros.`); await d.sincronizar() })} cerrar={() => ponR(null)} />}
    </Lamina>
  )
}
