import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'wouter'
import { configurado, explicar } from '../datos/servidor.ts'
import { DICE, delEnlace, guardada, mirar, type Mirada } from '../datos/invitacion.ts'
import { enChrome, entorno, guiaDe, PASOS, type Paso } from './entorno.ts'
import { Frontis } from './Frontis.tsx'
import { ISO } from './identidad.ts'
import { Isotipo, Palabra } from './Isotipo.tsx'
import { alCambiar, hayPropuesta, instalada, proponer } from './instalar.ts'
import { Trazo } from './iconos.tsx'
import { desliza } from './movimiento.ts'
import { Qr } from './Qr.tsx'
import './instalar.css'

const VISTAS = [['entreno', 'Serie a serie, sin cobertura también'], ['hoy', 'Lo que toca hoy, de un vistazo'], ['dieta', 'Tu nutrición, con cambios'], ['progreso', 'Lo que vas ganando']] as const
/** La puerta de entrada: se llega por el enlace del preparador, se instala y se sigue dentro. No hay registro libre. */
export default function PaginaInstalar() {
  const e = entorno(), [codigo] = useState(() => delEnlace() || guardada()?.codigo || ''), [m, ponM] = useState<Mirada | null>(null), [error, ponE] = useState(''), [vez, otra] = useState(0), dentroDeApp = instalada()
  const hay = useSyncExternalStore(alCambiar, hayPropuesta), [puesta, ponPuesta] = useState(false), [copiado, ponC] = useState(''), guia = useRef<HTMLElement>(null)
  useEffect(() => { if (!codigo || !configurado) return; let v = true; ponE(''); mirar(codigo, true).then((q) => { if (v) ponM(q) }, (x) => { if (v) ponE(explicar(x)) }); return () => { v = false } }, [codigo, vez])
  useEffect(() => { const f = () => ponPuesta(true); addEventListener('appinstalled', f); return () => removeEventListener('appinstalled', f) }, [])
  const copia = async (t: string, que: string) => { try { await navigator.clipboard.writeText(t); ponC(que) } catch { ponC('no') } }
  const n = m?.estado === 'vale' ? m.nombre!.split(' ')[0] : '', dir = codigo ? `${location.origin}/instalar#i=${codigo}` : `${location.origin}/instalar`, ver = () => guia.current?.scrollIntoView({ behavior: desliza(), block: 'start' })
  const instala = async () => { if (hay) { if (await proponer()) ponPuesta(true); return } ver() }
  const activo = m?.estado === 'vale' && m.corto
  return <main className="puerta"><Frontis />
    <section className="puerta-alto"><div className="puerta-marca" aria-label="SAYAGO"><svg viewBox={`0 0 ${ISO.caja.join(' ')}`} aria-hidden="true"><path d={ISO.a} fill="currentColor" /><path d={ISO.b} fill="#ff641f" /></svg><Palabra t={30} /></div>
      <h1>{n ? `${n}, tu sitio está listo` : 'Tu entrenamiento, en tu móvil'}</h1>
      <p className="puerta-sub">{m?.estado === 'vale' ? `${m.preparador ?? 'Tu preparador'} te ha invitado. Instala SAYAGO y activa tu cuenta dentro: son dos minutos.` : 'SAYAGO es la app privada de los asesorados de Sergio Sayago. Se entra con invitación.'}</p>
      {m && m.estado !== 'vale' && <p className="puerta-aviso" role="alert">{DICE[m.estado]}</p>}
      {error && <div className="puerta-aviso" role="alert"><p>{error}</p><button type="button" className="enlace" onClick={() => otra(vez + 1)}>Volver a probar</button></div>}
      {dentroDeApp ? <Link href="/" className="boton principal brasa lleno">Seguir</Link>
        : e.dentro ? <Dentro app={e.dentro} android={e.sistema === 'android'} dir={dir} copia={() => void copia(dir, 'enlace')} copiado={copiado === 'enlace'} />
        : puesta ? <p className="puerta-aviso bien" role="status"><Trazo n="bien" /> Instalada. Busca el icono de SAYAGO en tu móvil y ábrela desde ahí.</p>
        : <><button type="button" className="boton principal brasa lleno" onClick={() => void instala()}>Instalar SAYAGO</button><p className="puerta-nota">{hay ? 'Gratis y sin pasar por ninguna tienda. Ocupa menos que diez fotos.' : e.sistema === 'ios' ? 'En iPhone la añades tú con tres toques. Te enseño cuáles.' : 'Tu navegador lo hace desde su menú. Te enseño dónde.'}</p></>}
      {!dentroDeApp && <Link href={codigo ? `/#i=${codigo}` : '/'} className="enlace puerta-sin">Seguir sin instalar</Link>}</section>
    {activo && !dentroDeApp && !e.dentro && <section className="puerta-codigo"><div><h2>Tu código de activación</h2><p>{e.sistema === 'ios' ? 'El iPhone no pasa nada de Safari a la app. Cópialo: te lo pedirá una vez al abrirla.' : 'Normalmente no hace falta. Si la app te lo pide al abrirla, es este.'}</p></div><p className="puerta-cifra num" aria-label={`Código ${m.corto!.split('').join(' ')}`}>{m.corto}</p><button type="button" className="boton lleno" onClick={() => void copia(m.corto!, 'codigo')}>{copiado === 'codigo' ? 'Copiado' : 'Copiar el código'}</button><p className="puerta-nota">Vale 24 horas y una sola vez.</p></section>}
    {!dentroDeApp && !e.dentro && <section ref={guia} className="puerta-guia"><Guia de={guiaDe(e)} /></section>}
    <section className="puerta-vistas" aria-label="La app por dentro"><h2>Así es por dentro</h2><ul>{VISTAS.map(([f, t]) => <li key={f}><span className="telefono"><img src={`/capturas/${f}.webp`} alt="" width={390} height={844} loading="lazy" decoding="async" /></span><b>{t}</b></li>)}</ul></section>
    {e.sistema === 'ordenador' && <section className="puerta-qr"><Qr de={dir} t="Código QR para abrir esta página en el móvil" /><div><h2>¿La quieres en el móvil?</h2><p>Apunta con la cámara y sigue allí.</p></div></section>}
    <section className="puerta-dudas"><h2>Por si te lo preguntas</h2>{[['¿Por qué no está en la tienda?', 'Porque es privada: solo entra quien tiene invitación. Se actualiza sola y no tienes que reinstalar nada.'], ['¿Funciona sin cobertura?', 'Sí. Una vez dentro, tu rutina se guarda en el móvil. Lo que apuntes se envía al volver la conexión.'], ['¿Quién ve mis datos?', 'Tú y tu preparador. Nadie más.']].map(([t, q]) => <details key={t} className="memoria"><summary><span><b>{t}</b></span></summary><p>{q}</p></details>)}<p><Link href="/privacidad" className="enlace">Privacidad</Link></p></section>
    {copiado === 'no' && <p className="puerta-aviso" role="alert">No se ha podido copiar. Mantén pulsado el texto y elige Copiar.</p>}
  </main>
}
function Dentro({ app, android, dir, copia, copiado }: { app: string; android: boolean; dir: string; copia: () => void; copiado: boolean }) {
  return <div className="puerta-dentro"><p><b>Estás dentro de {app}.</b> Desde aquí no se puede instalar: hay que abrirla en {android ? 'Chrome' : 'Safari'}.</p>
    {android ? <a className="boton principal brasa lleno" href={enChrome(dir)}>Abrir en Chrome</a> : <ol className="numerada pila junta"><li>Toca los tres puntos o el icono de Compartir, arriba o abajo.</li><li>Elige «Abrir en el navegador» o «Abrir en Safari».</li></ol>}
    <button type="button" className={'boton lleno' + (android ? '' : ' principal')} onClick={copia}>{copiado ? 'Copiado. Pégalo en ' + (android ? 'Chrome' : 'Safari') : 'Copiar el enlace'}</button></div>
}
/** Los gestos, uno a uno y dibujados. Avanza sola hasta que alguien toca */
export function Guia({ de }: { de: string }) {
  const [g, ponG] = useState(de), [k, pon] = useState(0), [sola, ponSola] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches), ps = PASOS[g]!.pasos, p = ps[k]!
  useEffect(() => { if (!sola) return; const h = setTimeout(() => pon((k + 1) % ps.length), 3600); return () => clearTimeout(h) }, [k, sola, ps.length])
  const va = (i: number) => { ponSola(false); pon(i) }
  return <><div className="guia-cab"><h2>Cómo se instala</h2><label><span className="oculto">Tu dispositivo</span><select className="entrada" value={g} onChange={(q) => { ponG(q.target.value); pon(0) }}>{Object.entries(PASOS).map(([id, q]) => <option key={id} value={id}>{q.t}</option>)}</select></label></div>
    <div className="guia-cuerpo"><Dibujo key={g + k} p={p} abajo={g === 'ios-safari' || g === 'android-samsung'} />
      <ol className="guia-pasos">{ps.map((q, i) => <li key={q.t}><button type="button" aria-current={i === k ? 'step' : undefined} onClick={() => va(i)}><i>{i + 1}</i><span><b>{q.t}</b>{q.q && <small>{q.q}</small>}</span></button></li>)}</ol></div></>
}
function Dibujo({ p, abajo }: { p: Paso; abajo: boolean }) {
  const barra = p.dib === 'menu' || p.dib === 'compartir' || p.dib === 'barra'
  return <div className="dibujo" aria-hidden="true" data-que={p.dib}><div className="dib-pagina"><Isotipo t={44} /></div>
    {barra && <div className={'dib-barra' + (abajo ? ' abajo' : '')}><span /><span className="dib-dedo">{p.dib === 'compartir' ? <svg viewBox="0 0 24 24"><path d="M12 15V3.500M8 7l4-4 4 4M6.500 10.500H5v10h14v-10h-1.500" /></svg> : p.dib === 'menu' ? <svg viewBox="0 0 24 24">{abajo ? <path d="M4 7h16M4 12h16M4 17h16" /> : <path d="M12 5v.01M12 12v.01M12 19v.01" strokeWidth="3.400" />}</svg> : <svg viewBox="0 0 24 24"><path d="M12 4v10M8 10l4 4 4-4M5 19h14" /></svg>}</span></div>}
    {p.dib === 'lista' && <div className="dib-hoja"><i /><i /><b className="dib-dedo">{p.pone}</b><i /></div>}
    {p.dib === 'anadir' && <div className="dib-hoja corta"><p><Isotipo t={26} /><span>SAYAGO</span></p><b className="dib-dedo">{p.pone}</b></div>}
    {p.dib === 'icono' && <div className="dib-casa">{Array.from({ length: 11 }, (_, i) => i === 6 ? <img key={i} src="/iconos/icono-192.png" alt="" className="dib-dedo" /> : <i key={i} />)}</div>}</div>
}
