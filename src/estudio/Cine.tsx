import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { nuevoId, useDatos } from '../datos/almacen.ts'
import type { Expediente } from '../dominio/analisis.ts'
import { destino, indice, minutos, proponer, rango, recibidas, semanaDe } from '../dominio/cine.ts'
import { corta, hace, hoy, iso, lunes, sumar } from '../dominio/fechas.ts'
import { prepara } from '../dominio/pista.ts'
import { archivosDe } from '../dominio/tecnica.ts'
import type { Cine, Escena, Modo2 } from '../dominio/tipos.ts'
import { motor } from '../escena/motor.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Confirmar, Dialogo, Lamina } from '../ui/piezas.tsx'
import { acusar } from './acciones.ts'
import { tiempo, useArchivo, useMesa } from './Escenario.tsx'
import { Reloj, type Mesa } from './mesa.ts'
import { Plato } from './Plato.tsx'
import type { Tablero } from './tablero.ts'
import { comparar } from './Tecnica.tsx'

/** Cómo empieza una escena: al enseñarla y al grabarla tiene que ser igual */
export const comoEmpieza = (e: Escena | undefined, x: Expediente): { modo: Modo2; opacidad: number; desfase: number; compas: number } => {
  if (e?.tipo !== 'video') return { modo: 'lado', opacidad: 0.5, desfase: 0, compas: 1 }
  const a = x.tomas.find((t) => t.id === e.tomaId), b = e.con ? x.tomas.find((t) => t.id === e.con && !t.sinVideo) : undefined, c = a && comparar(x, a, b); return { modo: b ? 'lado' : 'solo', opacidad: 0.5, desfase: c?.desfase ?? 0, compas: c?.compas ?? 1 }
}
/** Trae antes de empezar los vídeos y las fotos que van a salir: la voz no puede esperar a una descarga */
function useTraer(c: Cine, x: Expediente) {
  const d = useDatos(), [k, pon] = useState(0), rutas = useMemo(() => [...new Set(c.escenas.flatMap((e) => e.tipo === 'video' ? [e.tomaId, e.con].flatMap((id) => { const t = x.tomas.find((q) => q.id === id); return t && !t.sinVideo ? [t.archivo.ruta] : [] }) : []))], [c, x.tomas])
  useEffect(() => { let v = true; pon(0); void (async () => { for (const [i, r] of rutas.entries()) { await d.traerArchivo(r, (q) => { if (v) pon((i + q) / rutas.length) }).catch(() => {}); if (v) pon((i + 1) / rutas.length) } if (v) pon(1) })(); return () => { v = false } }, [rutas.join()]) // eslint-disable-line
  return k
}

/** Reproductor de una revisión. Con voz, ella pasa las escenas. Sin voz, o al soltarse, se recorren a mano. */
export function Sala({ c: llega, x, visto, donde, desde }: { c: Cine; x: Expediente; visto?: () => void; /** dice qué escena se está viendo */ donde?: (i: number) => void; /** escena por la que empezar */ desde?: number }) {
  // Igual que en una corrección: si por dentro no ha cambiado, sincronizar no puede cortar la voz
  const clave = useMemo(() => JSON.stringify(llega), [llega]), c = useMemo(() => llega, [clave]) // eslint-disable-line
  const n = c.narracion, voz = useArchivo(n?.voz?.ruta), pista = useMemo(() => n && prepara(n), [n]), sin = useMemo(() => pista && { ...pista, z: [], p: [] }, [pista]), traido = useTraer(c, x), caps = useMemo(() => indice(c), [c])
  const [libre, ponLibre] = useState(!n), [aqui, ponAqui] = useState(() => Math.min(c.escenas.length - 1, Math.max(0, desde ?? 0))), tab = useRef<Tablero | null>(null), { m, pon: ponM, pinta } = useMesa(), rel = useRef<Reloj | null>(null), medio = useRef<HTMLVideoElement>(null), [vel, ponVel] = useState(1), dicho = useRef(false), [modoL, ponModoL] = useState<Modo2 | null>(null), [capa, ponCapa] = useState(0.5)
  const listo = traido >= 1 && (!n?.voz || !!voz.url || !!voz.error), guiada = !libre && !!n, est = guiada ? tab.current?.estado() ?? null : null, i = guiada ? Math.min(c.escenas.length - 1, est?.escena ?? 0) : aqui, e = c.escenas[i]!, base = comoEmpieza(e, x), modo = guiada ? est?.modo ?? base.modo : modoL ?? base.modo, opacidad = guiada ? est?.opacidad ?? 0.5 : capa
  const montar = (q: Mesa | null) => { if (!q) return; q.pista = guiada ? sin! : null; q.reloj = guiada && rel.current ? rel.current.ahora : null; q.marcha = guiada && !!rel.current?.marcha; q.velo = vel; q.modo = modo; q.opacidad = opacidad; q.desfase = base.desfase; q.compas = base.compas; q.pide() }
  useEffect(() => {
    const t = tab.current; if (!t) return; if (guiada) { const de = rel.current?.ahora() ?? (desde ? caps.find((q) => q.escena === desde)?.t ?? 0 : 0); rel.current = new Reloj(n!.dur, n!.voz && voz.url ? medio.current : null); if (de) rel.current.ir(de); t.pista = pista!; t.reloj = rel.current.ahora } else { rel.current?.para(); t.pista = null; t.reloj = null; t.aVista({ z: 1, x: 5000, y: 5000 }) }
    t.marcha = false; t.figuras = c.figuras; t.alCambiar = pinta; montar(m.current); t.pide(); pinta(); return () => { rel.current?.para(); if (tab.current) tab.current.marcha = false; m.current?.para() }
  }, [guiada, voz.url, c]) // eslint-disable-line
  useEffect(() => { const t = tab.current; if (t) { t.esc = e.id; t.pide() } montar(m.current); ponModoL(null); donde?.(i) }, [e.id, guiada]) // eslint-disable-line
  useEffect(() => { montar(m.current) }, [modo, opacidad]) // eslint-disable-line
  const acaba = () => { if (!dicho.current) { dicho.current = true; visto?.() } }
  useEffect(() => { const r = rel.current; if (guiada && r?.marcha && r.acabado) { r.para(); tab.current!.marcha = false; m.current?.para(); if (m.current) m.current.marcha = false; acaba(); pinta() } else if (!n && i === c.escenas.length - 1) acaba() })
  const r = rel.current, t = guiada ? r?.ahora() ?? 0 : 0, enVideo = e.tipo === 'video' && !guiada, anda = guiada ? !!r?.marcha : !!m.current?.marcha
  const andar = async () => { const q = rel.current; if (!q || !tab.current) return; try { await q.anda(); tab.current.marcha = true; tab.current.pide(); if (m.current) { m.current.marcha = true; m.current.pide() } } catch { /* el navegador pide otro toque */ } pinta() }
  const alternar = () => { if (!listo) return; if (!guiada) { if (enVideo && m.current) { if (m.current.marcha) m.current.para(); else m.current.anda() } return pinta() } if (rel.current?.marcha) { rel.current.para(); tab.current!.marcha = false; if (m.current) { m.current.marcha = false; m.current.pide() } pinta() } else void andar() }
  const saltar = (ms: number) => { rel.current?.ir(ms); tab.current?.pide(); m.current?.pide(); pinta() }
  // En el móvil los capítulos quedan debajo: al tocar uno, lo que cambia tiene que verse
  const pantalla = useRef<HTMLDivElement>(null), aEscena = (k: number, ms: number | null) => { pantalla.current?.scrollIntoView({ block: 'nearest', behavior: motor.quieto ? 'auto' : 'smooth' }); history.replaceState(null, '', '#' + encodeURIComponent(c.escenas[k]!.id)); if (n && ms !== null) { if (libre) { ponLibre(false); setTimeout(() => { saltar(ms); void andar() }, 80) } else { saltar(ms); void andar() } } else { ponLibre(true); ponAqui(k) } }
  const paso = (s: number) => { if (guiada) { const xs = caps.filter((q) => q.t !== null), k = xs.findLastIndex((q) => q.t! <= t + 50), q = s < 0 && t - (xs[k]?.t ?? 0) > 2500 ? xs[k] : xs[Math.max(0, Math.min(xs.length - 1, k + s))]; if (q) saltar(q.t!) } else ponAqui(Math.max(0, Math.min(c.escenas.length - 1, i + s))) }
  const tecla = useRef<(q: KeyboardEvent) => void>(() => {}); tecla.current = (q) => { if ((q.target as Element).closest('input, textarea, select, button, a') || (document.querySelector('dialog[open]') && !tab.current)) return; const f = q.key === ' ' ? alternar : q.key === 'ArrowLeft' ? () => paso(-1) : q.key === 'ArrowRight' ? () => paso(1) : null; if (f) { q.preventDefault(); f() } }
  useEffect(() => { const f = (q: KeyboardEvent) => tecla.current(q); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const pasa = useRef<number | null>(null), actual = guiada ? caps.findLastIndex((q) => q.t !== null && q.t <= t + 50) : caps.findIndex((q) => q.escena === i)
  return <div className="sala-cine"><div className="sala-pantalla" ref={pantalla}>
    <Plato e={e} x={x} semana={c.semana} modo={modo} opacidad={opacidad} vivo={!guiada} mesa={(q) => { ponM(q); if (q) { q.alCambiar = pinta; montar(q) } }} tablero={(q) => { tab.current = q }} data-guiada={guiada || undefined}
      onPointerDown={(q) => { pasa.current = q.clientX }} onPointerUp={(q) => { const dx = q.clientX - (pasa.current ?? q.clientX); pasa.current = null; if ((q.target as Element).closest('button')) return; if (!guiada && Math.abs(dx) > 50) paso(dx < 0 ? 1 : -1); else if (Math.abs(dx) < 8 && (guiada || enVideo)) alternar() }}>
      {n?.voz && <video ref={medio} className={'cara' + (n.voz.imagen ? '' : ' solo-voz')} src={voz.url || undefined} playsInline preload="auto" hidden={!guiada} />}
      {guiada && !anda && listo && <span className="gran-play" aria-hidden="true"><Trazo n="ver" /></span>}
      {!listo && <p className="apunte-aqui" role="status">Preparando la revisión{traido < 1 ? `, ${Math.round(traido * 100)} %` : ''}</p>}
    </Plato>
    <div className="lleva">
      <button type="button" className="boton redondo" aria-label="Escena anterior" disabled={!guiada && i === 0} onClick={() => paso(-1)}><Trazo n="atras" /></button>
      {(guiada || enVideo) && <button type="button" className="boton redondo principal" aria-label={anda ? 'Pausar' : guiada ? 'Reproducir la revisión' : 'Reproducir el vídeo'} disabled={!listo} onClick={alternar}><Trazo n={anda ? 'pausa' : 'ver'} /></button>}
      {guiada ? <div className="rail"><input type="range" className="linea-tiempo" aria-label="Momento de la revisión" min={0} max={n!.dur} step={50} value={Math.min(t, n!.dur)} style={{ ['--p' as string]: t / n!.dur }} onChange={(q) => saltar(+q.target.value)} /><span className="muescas" aria-hidden="true">{caps.filter((q) => q.t).map((q) => <i key={q.t} style={{ left: `${(q.t! / n!.dur) * 100}%` }} />)}</span></div>
        : <span className="crece num suave" style={{ textAlign: 'center' }}>{i + 1} de {c.escenas.length}</span>}
      <button type="button" className="boton redondo" aria-label="Escena siguiente" disabled={!guiada && i === c.escenas.length - 1} onClick={() => paso(1)}><Trazo n="delante" /></button>
    </div>
    <div className="fila entre mandos-lleva">
      {guiada ? <span className="fila"><button type="button" className="boton chico num" aria-label={`Velocidad, ${vel}`} onClick={() => { const v = vel === 1 ? 1.25 : vel === 1.25 ? 1.5 : 1; ponVel(v); rel.current?.velocidad(v); if (m.current) m.current.velo = v }}>{String(vel).replace('.', ',')}×</button><span className="num suave chica">{tiempo(t / 1000)} / {tiempo(n!.dur / 1000)}</span></span>
        : (e.tipo === 'fotos' || (e.tipo === 'video' && e.con)) ? <Juntar modo={modo} pon={ponModoL} opacidad={capa} ponOpacidad={ponCapa} solo={e.tipo === 'video'} /> : <span />}
      {n && <button type="button" className="boton chico" onClick={() => { if (guiada) { ponAqui(i); ponLibre(true) } else ponLibre(false) }}>{guiada ? 'Verla sin voz' : 'Volver a la voz'}</button>}
    </div>
    {voz.error && <p className="error chica">La voz no está disponible: {voz.error}</p>}</div>
    <nav className="capitulos" aria-label="Capítulos"><ol className="lista">{caps.map((q, k) => <li key={k}><button type="button" className="fila-boton" aria-current={k === actual ? 'step' : undefined} onClick={() => aEscena(q.escena, q.t)}><span className="pastilla num">{q.t !== null && n ? tiempo(q.t / 1000) : k + 1}</span><span className="crece">{c.escenas[q.escena]!.tipo === 'portada' ? 'Portada' : c.escenas[q.escena]!.titulo}</span></button></li>)}</ol></nav>
  </div>
}
/** Dos fotos o dos vídeos: uno al lado del otro o encima, con la transparencia que se quiera */
export function Juntar({ modo, pon, opacidad, ponOpacidad, solo }: { modo: Modo2; pon: (m: Modo2) => void; opacidad: number; ponOpacidad: (n: number) => void; solo?: boolean }) {
  return <div className="fila juntar"><button type="button" className="boton chico" onClick={() => pon(modo === 'lado' ? 'capa' : modo === 'capa' && solo ? 'solo' : 'lado')}><Trazo n={modo === 'capa' ? 'capas' : 'lado'} />{modo === 'lado' ? 'Lado a lado' : modo === 'capa' ? 'Encima' : 'Solo uno'}</button>{modo === 'capa' && <input type="range" className="linea-tiempo" aria-label="Transparencia" min={0} max={1} step={0.02} value={opacidad} style={{ ['--p' as string]: opacidad }} onChange={(q) => ponOpacidad(+q.target.value)} />}</div>
}

/** Una revisión enviada, vista por cualquiera de los dos */
export function VerCine({ c }: { c: Cine & { id: string } }) {
  const { d, x, base, soyPreparador } = useSujeto(), { avisar, avisarEnvio } = useMarco(), [, ir] = useLocation(), nom = x.ficha.nombre.split(' ')[0], a = x.acuses.get(c.id), [i, ponI] = useState(0), [duda, ponDuda] = useState<string | null>(null), [borra, ponB] = useState(false), abierto = useRef(false), e = c.escenas[i], va = e && destino(e, x, c.semana, soyPreparador), [desde] = useState(() => { const h = decodeURIComponent(location.hash.slice(1)), k = c.escenas.findIndex((q) => q.id === h); return k < 0 ? undefined : k })
  useEffect(() => { if (!soyPreparador && !abierto.current) { abierto.current = true; void acusar(d, x, c.id, 'cine') } }, []) // eslint-disable-line
  const contesta = async (respuesta: 'entendida' | 'duda', texto?: string) => { if (await acusar(d, x, c.id, 'cine', { respuesta, at: new Date().toISOString(), texto })) { avisarEnvio(respuesta === 'duda' ? 'Pregunta enviada.' : 'Tu preparador ya sabe que la has visto.'); ponDuda(null) } }
  const donde = duda !== null && e && e.tipo !== 'portada' ? `${e.titulo}: ` : ''
  return <Lamina titulo={c.titulo} ancho={1080}><div className="pila ancha">
    <header className="pila junta"><Link href={`${base}/revision`} className="enlace">Todas las semanas</Link><h1 className="medio">{c.titulo}</h1><p className="suave">{c.narracion ? `${minutos(c.narracion.dur)[0]!.toUpperCase()}${minutos(c.narracion.dur).slice(1)} con ${soyPreparador ? 'tu voz' : 'la voz de tu preparador'}` : `${c.escenas.length} apartados`}. Enviada el {corta(iso(new Date(c.enviada ?? c.creada)))}.</p></header>
    <Sala c={c} x={x} donde={ponI} desde={desde} />
    <div className="pila junta ancho-lectura">
      {va && <Link href={base + va.a} className="boton lleno">{va.que}</Link>}
      {!soyPreparador && <div className="a-dos"><button type="button" className="boton" disabled={a?.respuesta === 'entendida'} onClick={() => void contesta('entendida')}><Trazo n="bien" />{a?.respuesta === 'entendida' ? 'Lo tienes claro' : 'Lo tengo claro'}</button><button type="button" className="boton" onClick={() => ponDuda(a?.respuesta === 'duda' ? a.texto ?? '' : '')}>Tengo una duda</button></div>}
      {a?.respuesta === 'duda' && <section className="tarjeta pila junta"><h2>{soyPreparador ? `${nom} pregunta` : 'Tu pregunta'}</h2><p>{a.texto}</p>{soyPreparador && <Link href={`${base}/mensajes`} className="boton chico">Contestar por mensaje</Link>}</section>}
      {soyPreparador && <><p className="suave">{!c.lista ? 'Se está subiendo. Le llegará cuando termine.' : a ? `${nom} la ha abierto ${a.veces === 1 ? 'una vez' : `${a.veces} veces`}, la última ${hace(iso(new Date(a.ultima)))}.${a.respuesta === 'entendida' ? ' Dice que lo tiene claro.' : ''}` : `${nom} todavía no la ha abierto.`}</p><div><button type="button" className="enlace" onClick={() => ponB(true)}>Borrar la revisión</button></div></>}
    </div>
    {duda !== null && <Dialogo titulo="Tengo una duda" cerrar={() => ponDuda(null)}>{donde && <p className="suave">Sobre {e!.titulo.toLowerCase()}.</p>}<label className="campo"><span>Qué quieres preguntar</span><textarea rows={3} autoFocus maxLength={400} value={duda} onChange={(q) => ponDuda(q.target.value)} /></label><button type="button" className="boton principal lleno" disabled={!duda.trim()} onClick={() => void contesta('duda', (duda.startsWith(donde) ? '' : donde) + duda.trim())}>Preguntar</button></Dialogo>}
    {borra && <Confirmar titulo="Borrar la revisión" texto="Se borran la presentación y tu voz, para los dos. Los datos, las fotos y los vídeos que enseña se quedan donde estaban." boton="Borrar" cerrar={() => ponB(false)} hacer={async () => { if (await d.borrar('cine', c.id)) { await d.quitarArchivos(archivosDe(c)); avisar('Revisión borrada.'); ir(`${base}/revision`, { replace: true }) } }} />}
  </div></Lamina>
}
/** La página del atleta */
export function PaginaCine({ id }: { id: string }) {
  const { x, base } = useSujeto(), c = x.cines.find((q) => q.id === id)
  return c ? <VerCine key={id} c={c} /> : <Lamina titulo="Revisión en vídeo"><div className="pila"><h1>Esta revisión ya no está</h1><Link href={`${base}/revision`} className="boton">Ver tus revisiones</Link></div></Lamina>
}
/** Dentro de Revisión: las que hay y, para el preparador, empezar otra */
/** Contarle esta semana con tu voz: sigue el borrador, abre la enviada o empieza una nueva */
export function VideoDeSemana({ semana: l }: { semana: string }) {
  const { d, x, base } = useSujeto(), [, ir] = useLocation(), c = x.cines.findLast((q) => q.semana === l)
  if (!d.tecnica(x.id)) return null
  const empezar = async () => { const id = nuevoId(); if (await d.guardar('cine', id, x.id, { titulo: `Semana del ${rango(l)}`, semana: l, escenas: proponer(x, l, d.ejercicios), figuras: [], estado: 'borrador', creada: new Date().toISOString() })) ir(`${base}/cine/${id}`) }
  return c ? <Link href={`${base}/cine/${c.id}`} className="boton"><Trazo n="claqueta" />{c.estado === 'borrador' ? 'Seguir con el vídeo' : 'Ver tu vídeo'}</Link> : <button type="button" className="boton" onClick={() => void empezar()}><Trazo n="claqueta" />Contársela en vídeo</button>
}
export function EnVideo() {
  const { d, x, base, soyPreparador } = useSujeto(), [, ir] = useLocation(), xs = soyPreparador ? [...x.cines].reverse() : recibidas(x), [elige, ponE] = useState(false), toca = semanaDe(x), ya = (l: string) => x.cines.findLast((c) => c.semana === l), nom = x.ficha.nombre.split(' ')[0]
  if (!xs.length && !soyPreparador) return null
  const empezar = async (l: string) => { const v = x.cines.findLast((c) => c.semana === l && c.estado === 'borrador'); if (v) return ir(`${base}/cine/${v.id}`); const id = nuevoId(); if (await d.guardar('cine', id, x.id, { titulo: `Semana del ${rango(l)}`, semana: l, escenas: proponer(x, l, d.ejercicios), figuras: [], estado: 'borrador', creada: new Date().toISOString() })) ir(`${base}/cine/${id}`) }
  return <section className="pila"><header><h2>En vídeo</h2>{soyPreparador && <p className="suave">{d.tecnica(x.id) ? 'Sus datos en una presentación, con tu voz encima. La montas en un par de minutos.' : `${nom} todavía no ha aceptado el permiso ampliado. En cuanto lo acepte podrás mandarle la revisión con tu voz.`}</p>}</header>
    {soyPreparador && d.tecnica(x.id) && <div className="fila envuelve"><button type="button" className="boton principal" onClick={() => void empezar(toca)}><Trazo n="claqueta" />{ya(toca)?.estado === 'borrador' ? 'Seguir con' : 'Preparar'} la del {rango(toca)}</button><button type="button" className="boton" onClick={() => ponE(true)}>Otra semana</button></div>}
    {xs.length > 0 && <ul className="lista cines">{xs.map((c) => <li key={c.id}><Link href={`${base}/cine/${c.id}`} className="fila-boton"><Trazo n="claqueta" /><span className="crece"><b>{c.titulo}</b><br /><span className="suave chica">{c.estado === 'borrador' ? 'Borrador, solo lo ves tú' : `${c.narracion ? `${minutos(c.narracion.dur)}, ` : ''}${corta(iso(new Date(c.enviada ?? c.creada)))}`}</span></span>{c.estado === 'borrador' ? <span className="pastilla">Sin enviar</span> : !x.acuses.has(c.id) && <span className="pastilla oro">{soyPreparador ? 'Sin abrir' : 'Nueva'}</span>}</Link></li>)}</ul>}
    {elige && <Dialogo titulo="Qué semana" cerrar={() => ponE(false)}><ul className="lista">{Array.from({ length: 6 }, (_, k) => sumar(lunes(hoy()), -7 * k)).map((l) => <li key={l}><button type="button" className="fila-boton" onClick={() => { ponE(false); void empezar(l) }}><span className="crece">Del {rango(l)}</span>{ya(l) && <span className="suave chica">{ya(l)!.estado === 'borrador' ? 'En borrador' : 'Ya enviada'}</span>}</button></li>)}</ul></Dialogo>}
  </section>
}
