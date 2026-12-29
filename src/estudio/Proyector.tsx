import { useEffect, useMemo, useRef, useState } from 'react'
import { prepara } from '../dominio/pista.ts'
import type { Correccion } from '../dominio/tipos.ts'
import type { Tecnico } from '../dominio/tecnica.ts'
import { corta } from '../dominio/fechas.ts'
import { Trazo } from '../ui/iconos.tsx'
import { Escenario, tiempo, useArchivo, useMesa } from './Escenario.tsx'
import { Reloj } from './mesa.ts'

/**
 * Enseña una corrección. Con explicación, la voz lleva el vídeo, el aumento y los trazos. Sin ella, o al tocar «Explorar»,
 * el vídeo se recorre a mano y se para solo en cada apunte.
 */
export function Proyector({ c: llega, x, visto, muda, rotulos }: { /** qué es cada vídeo, al comparar */ rotulos?: [string, string]; c: Correccion; x: Tecnico; /** ha llegado hasta el final */ visto?: () => void; /** solo para probarla mientras se prepara */ muda?: boolean }) {
  // Cada sincronización trae el registro como un objeto nuevo: si por dentro es el mismo, no se toca nada, o la voz se pararía sola a mitad
  const clave = useMemo(() => JSON.stringify(llega), [llega]), c = useMemo(() => llega, [clave]) // eslint-disable-line
  const n = c.narracion, ta = x.tomas.find((t) => t.id === c.tomaId), tb = c.con ? x.tomas.find((t) => t.id === c.con) : undefined, a = useArchivo(ta && !ta.sinVideo ? ta.archivo.ruta : null), b = useArchivo(tb?.archivo.ruta), voz = useArchivo(n?.voz?.ruta)
  const { m, hay, pinta, pon } = useMesa(), [modo, ponModo] = useState<'guiada' | 'libre'>(n ? 'guiada' : 'libre'), pista = useMemo(() => n && prepara(n), [n]), medio = useRef<HTMLVideoElement>(null), rel = useRef<Reloj | null>(null), [vel, ponVel] = useState(1), [rit, ponRit] = useState(1), [aqui, ponAqui] = useState<string | null>(null), dicho = useRef(false), listo = !!a.url && (!n?.voz || !!voz.url || !!voz.error)
  const guiada = modo === 'guiada' && !!n
  useEffect(() => {
    const q = m.current; if (!q) return; q.figuras = c.figuras; q.modo = c.modo ?? (c.con ? 'lado' : 'solo'); q.opacidad = c.opacidad ?? 0.5; q.desfase = c.desfase ?? 0; q.compas = c.compas ?? 1; q.para()
    if (guiada) { const r = rel.current = new Reloj(n!.dur, n!.voz && voz.url ? medio.current : null); q.pista = pista!; q.reloj = r.ahora } else { rel.current?.para(); rel.current = null; q.pista = null; q.reloj = null; q.aVista({ z: 1, x: 5000, y: 5000 }) }
    q.pide(); return () => { rel.current?.para() }
  }, [hay, guiada, voz.url, c.figuras, c.modo, c.con, c.desfase, c.compas, c.opacidad]) // eslint-disable-line
  // el final de la explicación, y la pausa en cada apunte cuando no la hay
  const antes = useRef(-1)
  useEffect(() => {
    const q = m.current; if (!q) return
    if (guiada) { const r = rel.current; if (r?.marcha && r.acabado) { r.para(); q.para(); if (!dicho.current) { dicho.current = true; visto?.() } } return }
    if (q.marcha) { const p = q.pos, k = c.apuntes.find((e) => e.en > antes.current && e.en <= p && antes.current >= 0 && p - antes.current < 1); antes.current = p; if (k) { q.para(); q.ir(k.en); ponAqui(k.id); antes.current = k.en + 0.001 } else if (aqui) ponAqui(null) } else antes.current = q.pos
    if (q.dur && q.pos > q.dur * 0.92 && !dicho.current && !n) { dicho.current = true; visto?.() }
  })
  const q = m.current, r = rel.current, t = guiada ? r?.ahora() ?? 0 : (q?.pos ?? 0) * 1000, dur = guiada ? n!.dur : (q?.dur || ta?.archivo.dur || 0) * 1000, anda = guiada ? !!r?.marcha : !!q?.marcha
  const alternar = () => { if (!q || !listo) return; const r = rel.current /* el de ahora, no el del último pintado: puede acabar de llegar la voz */; if (guiada) { if (!r) return; if (r.marcha) { r.para(); q.para() } else void r.anda().then(() => { q.marcha = true; q.pide(); pinta() }).catch(() => pinta()) } else if (q.marcha) q.para(); else { q.ritmo = rit; ponAqui(null); q.anda() } pinta() }
  const saltar = (ms: number) => { if (!q) return; if (guiada) { rel.current?.ir(ms); q.pide() } else { q.ir(ms / 1000); antes.current = ms / 1000 } pinta() }
  const marcas = guiada ? c.figuras.filter((f) => f.t !== undefined).map((f) => f.t!) : [...c.apuntes.map((e) => e.en * 1000), ...c.figuras.filter((f) => f.dura >= 0).map((f) => f.en * 1000)], apunte = c.apuntes.find((e) => e.id === aqui)
  if (!ta || ta.sinVideo) return <div className="escenario vacio"><p>{ta ? `El vídeo del ${corta(ta.fecha)} se liberó para ahorrar espacio.` : 'Este vídeo se ha borrado.'} El texto de la corrección sigue debajo.</p></div>
  return <div className="proyector">
    <Escenario a={a} b={c.con ? b : null} mesa={pon} etiqueta={`Corrección: ${c.titulo || c.texto}`} onClick={alternar}>
      {n?.voz && <video ref={medio} className={'cara' + (n.voz.imagen ? '' : ' solo-voz')} src={voz.url || undefined} playsInline preload="auto" hidden={!guiada} muted={muda} />}
      {!anda && listo && <span className="gran-play" aria-hidden="true"><Trazo n="ver" /></span>}
      {(q?.modo === 'lado' && tb) && <><span className="cartel-dia uno">{rotulos ? `${rotulos[0]}, ` : ''}{corta(ta.fecha)}</span><span className="cartel-dia dos">{rotulos ? `${rotulos[1]}, ` : ''}{corta(tb.fecha)}</span></>}
      {a.url && !listo && <p className="apunte-aqui" role="status">Trayendo la voz</p>}
      {apunte && <p className="apunte-aqui" role="status">{apunte.texto}</p>}
    </Escenario>
    <div className="lleva">
      <button type="button" className="boton redondo" aria-label={anda ? 'Pausar' : guiada ? 'Reproducir la corrección' : 'Reproducir el vídeo'} disabled={!listo} onClick={alternar}><Trazo n={anda ? 'pausa' : 'ver'} /></button>
      <div className="rail"><input type="range" className="linea-tiempo" aria-label={guiada ? 'Momento de la explicación' : 'Momento del vídeo'} min={0} max={Math.max(1, dur)} step={10} value={Math.min(t, dur || 1)} style={{ ['--p' as string]: dur ? t / dur : 0 }} onChange={(e) => saltar(+e.target.value)} /><span className="muescas" aria-hidden="true">{dur > 0 && marcas.map((k, i) => <i key={i} style={{ left: `${(k / dur) * 100}%` }} />)}</span></div>
      <span className="num suave chica fijo">{tiempo(t / 1000)} / {tiempo(dur / 1000)}</span>
    </div>
    <div className="fila entre mandos-lleva">
      {!guiada ? <div className="fila"><button type="button" className="boton chico" aria-label="Fotograma anterior" onClick={() => { q?.paso(-1); antes.current = q?.pos ?? 0 }}><Trazo n="atras" /></button><button type="button" className="boton chico" aria-label="Fotograma siguiente" onClick={() => { q?.paso(1); antes.current = q?.pos ?? 0 }}><Trazo n="delante" /></button><button type="button" className="boton chico num" aria-label={`Velocidad, ${rit}`} onClick={() => { const v = rit === 1 ? 0.5 : rit === 0.5 ? 0.25 : 1; ponRit(v); if (q) q.ritmo = v }}>{String(rit).replace('.', ',')}×</button></div>
        : <button type="button" className="boton chico num" aria-label={`Velocidad de la explicación, ${vel}`} onClick={() => { const v = vel === 1 ? 1.25 : vel === 1.25 ? 1.5 : vel === 1.5 ? 0.75 : 1; ponVel(v); rel.current?.velocidad(v); if (q) q.velo = v }}>{String(vel).replace('.', ',')}×</button>}
      {n && <button type="button" className="boton chico" onClick={() => ponModo(guiada ? 'libre' : 'guiada')}>{guiada ? 'Explorar el vídeo' : 'Volver a la explicación'}</button>}
    </div>
    {voz.error && <p className="error chica">La voz no está disponible: {voz.error}</p>}
    {c.apuntes.length > 0 && <ol className="lista apuntes">{[...c.apuntes].sort((e, o) => e.en - o.en).map((e) => <li key={e.id}><button type="button" className="fila-boton" onClick={() => { if (guiada) { ponModo('libre'); setTimeout(() => { m.current?.ir(e.en); ponAqui(e.id) }, 60) } else { q?.ir(e.en); antes.current = e.en + 0.001; ponAqui(e.id) } }}><span className="pastilla num">{tiempo(e.en, true)}</span><span className="crece">{e.texto}</span></button></li>)}</ol>}
  </div>
}
