import { createPortal } from 'react-dom'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'wouter'
import { nuevoId } from '../datos/almacen.ts'
import { cifras, conFoto, fotos, graficaPeso, limpiar, minutos, ofertas, rango, TIPOS } from '../dominio/cine.ts'
import { corta } from '../dominio/fechas.ts'
import { ENTERA, estadoEn, prepara } from '../dominio/pista.ts'
import { FOTOS } from '../dominio/seguimiento.ts'
import { archivosDe } from '../dominio/tecnica.ts'
import type { Cine, Escena, Foto3, Modo2 } from '../dominio/tipos.ts'
import { useMarco, useMedia, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Confirmar, Dialogo, Segmento, Selector } from '../ui/piezas.tsx'
import { comoEmpieza, Juntar, Sala } from './Cine.tsx'
import { tiempo, useMesa } from './Escenario.tsx'
import { nombreToma } from './Estudio.tsx'
import { Plato } from './Plato.tsx'
import type { Tablero } from './tablero.ts'
import { Escribir, Estilo, MandosGraba, PedirVoz, sinExplicar, useExplicacion, useGuardado, useRueda, useSolo, useTrazos, UTILES, Utiles, Vivo } from './taller.tsx'

const ATAJOS: [string, string][] = [['← →', 'Escena anterior y siguiente'], ['Espacio', 'Reproducir el vídeo de la escena'], [', .', 'Un fotograma'], ['V S D L F O P A T', 'Herramientas'], ['1 a 6', 'Color'], ['R', 'Grabar o terminar la explicación'], ['+ − 0', 'Acercar, alejar, entero'], ['Ctrl + Z', 'Deshacer'], ['Ctrl + Mayús + Z', 'Rehacer'], ['Supr', 'Borrar el trazo elegido'], ['Ctrl + Intro', 'Enviar'], ['?', 'Esta ayuda']]
type C = Cine & { id: string }

/** Coaching Cinema, del lado del preparador: escenas con los datos de la semana, y encima su voz, sus trazos y su puntero */
export function Montaje({ c: previa }: { c: C }) {
  const { d, x, base } = useSujeto(), { avisar } = useMarco(), [, ir] = useLocation(), nombre = x.ficha.nombre.split(' ')[0]!, ancho = useMedia('(min-width: 900px)'), salir = () => ir(`${base}/revision`)
  const [c, ponC] = useState<Cine>(() => { const { id: _i, ...q } = previa; return q }), [i, ponI] = useState(0), e = c.escenas[Math.min(i, c.escenas.length - 1)], cambia = useCallback((p: Partial<Cine>) => ponC((q) => ({ ...q, ...p })), [])
  const tab = useRef<Tablero | null>(null), { m, pon: ponM, pinta } = useMesa(), base1 = comoEmpieza(e, x), [modo, ponModo] = useState<Modo2>(base1.modo), [opacidad, ponOpacidad] = useState(0.5), [ritmo, ponRitmo] = useState(1)
  const [hoja, ponHoja] = useState<'' | 'ayuda' | 'mas' | 'grabar' | 'rehacer' | 'ver' | 'enviar' | 'salir' | 'borrar'>(''), [panel, ponPanel] = useState(false), vivo = useRef({ modo, opacidad, base1 }); vivo.current = { modo, opacidad, base1 }
  const apunta = useCallback(() => {
    const k = an.current, t = tab.current, q = m.current; if (!k || !t) return
    if (q) { if (q.marcha) { const s = estadoEn(prepara({ dur: 1e9, ev: k.ev }), ahora.current(), q.dur); if (s.ritmo !== q.ritmo || Math.abs(s.pos - q.a.v.currentTime) > 0.06) k.video(q.a.v.currentTime, q.ritmo) } else k.video(q.pos, 0) }
    k.vista(t.vista); const v = vivo.current; k.modo(v.modo, v.opacidad, v.base1.desfase, v.base1.compas)
  }, []) // eslint-disable-line
  const ahora = useRef<() => number>(() => 0), exp = useExplicacion(x.id, { para: () => m.current?.para(), apunta, cortada: () => void acabar(), alAcabar: () => { if (tab.current) tab.current.grabando = null }, alEmpezar: (k, g) => { ahora.current = g.ahora; tab.current!.grabando = g.ahora; k.escena(i); k.video(m.current?.pos ?? 0, 0); k.vista(tab.current!.vista); k.modo(modo, opacidad, base1.desfase, base1.compas); z.elegir(null) } }), { g, an } = exp
  const z = useTrazos(tab, { activo: true, figuras: c.figuras, cambia: (figuras) => cambia({ figuras }), pos: () => 0, g, an, para: () => m.current?.para(), esc: e?.id ?? '' }), { elegida } = z
  useSolo()
  const borrador = useGuardado(c, true, (q) => d.guardar('cine', previa.id, x.id, q))

  useEffect(() => { const t = tab.current; if (!t) return; t.figuras = c.figuras; t.elegida = elegida; t.esc = e?.id; t.pide() }, [c.figuras, elegida, e?.id])
  // Cambiar de escena mientras se graba es un capítulo: se apunta y la nueva empieza siempre igual
  useEffect(() => { const b = comoEmpieza(e, x); ponModo(b.modo); ponOpacidad(0.5); tab.current?.aVista(ENTERA); const k = an.current; if (k) { k.escena(i); k.video(0, 0); k.vista(ENTERA); k.modo(b.modo, 0.5, b.desfase, b.compas) } }, [e?.id]) // eslint-disable-line
  const alMesa = useCallback(() => { const q = m.current; if (!q) return; const v = vivo.current; q.modo = v.modo; q.opacidad = v.opacidad; q.desfase = v.base1.desfase; q.compas = v.base1.compas; q.pide() }, []) // eslint-disable-line
  useEffect(() => { alMesa(); if (m.current) m.current.ritmo = ritmo; if (an.current) apunta() }, [modo, opacidad, ritmo, base1.desfase, base1.compas]) // eslint-disable-line
  const aEscena = (n: number) => { m.current?.para(); ponI(Math.max(0, Math.min(c.escenas.length - 1, n))) }

  const quitarVoz = async () => { const v = c.narracion?.voz?.ruta; cambia({ narracion: undefined, figuras: sinExplicar(c.figuras) }); if (v) await d.quitarArchivos([v]) }
  const acabar = async () => { const narracion = await exp.acabar(); if (narracion) { cambia({ narracion }); ponHoja('ver') } }
  // Con la voz puesta las escenas no se mueven: la explicación habla de ellas en ese orden
  const fija = !!c.narracion || !!g, escenas = (es: Escena[], n = i) => { const van = new Set(es.map((q) => q.id)); cambia({ escenas: es, figuras: c.figuras.filter((f) => !f.esc || van.has(f.esc)) }); ponI(Math.max(0, Math.min(es.length - 1, n))) }, mover = (s: number) => { const es = [...c.escenas], [q] = es.splice(i, 1); es.splice(i + s, 0, q!); escenas(es, i + s) }

  const tecla = useRef<(q: KeyboardEvent) => void>(() => {}); tecla.current = (q) => {
    if ((q.target as Element).closest('input, textarea, select') || document.querySelector('dialog[open]')) return
    const k = q.key, ctrl = q.ctrlKey || q.metaKey, l = k.toLowerCase(), hace = (f: () => void) => { q.preventDefault(); f() }, v = m.current
    if (ctrl && l === 'z') return hace(q.shiftKey ? z.rehacer : z.deshacer); if (ctrl && k === 'Enter') return hace(() => ponHoja('enviar')); if (ctrl || q.altKey) return
    if (k === 'ArrowLeft' || k === 'PageUp') return hace(() => aEscena(i - 1)); if (k === 'ArrowRight' || k === 'PageDown') return hace(() => aEscena(i + 1)); if (k === ' ') return hace(() => v && (v.marcha ? v.para() : v.anda())); if (k === ',') return hace(() => v?.paso(-1)); if (k === '.') return hace(() => v?.paso(1))
    if (k === '+' || k === '=') return hace(() => tab.current?.aumenta(1.25)); if (k === '-') return hace(() => tab.current?.aumenta(0.8)); if (k === '0') return hace(() => tab.current?.aVista(ENTERA)); if (k === '?') return hace(() => ponHoja('ayuda')); if (/^[1-6]$/.test(k)) return hace(() => z.ponColor(+k - 1))
    if ((k === 'Delete' || k === 'Backspace') && elegida) return hace(() => z.quitar([elegida])); if (k === 'Escape') return z.suelta(); if (l === 'r') return hace(() => g ? void acabar() : ponHoja(c.narracion ? 'rehacer' : 'grabar')); const u = UTILES.find((w) => w[3].toLowerCase() === l); if (u) hace(() => z.ponUtil(u[0]))
  }
  useEffect(() => { const f = (q: KeyboardEvent) => tecla.current(q); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, []); useRueda(tab, '.estudio .plato-cine')

  const q = m.current, zoom = tab.current?.vista.z ?? 1, enVideo = e?.tipo === 'video', dos = e?.tipo === 'fotos' || (enVideo && !!e.con)
  const datos = e && <DeEscena key={e.id} e={e} c={c} i={i} fija={fija} mover={mover} pon={(n) => escenas(c.escenas.map((w, k) => k === i ? n : w))} quitar={() => escenas(c.escenas.filter((_, k) => k !== i), i - 1)} />
  return createPortal(<main className={'estudio montaje' + (g ? ' en-rodaje' : '')} aria-label={c.titulo}>
    <header className="estudio-cab"><button type="button" className="icono" aria-label="Salir de la revisión" onClick={() => g ? ponHoja('salir') : salir()}><Trazo n="cerrar" /></button><div className="crece"><h1>{c.titulo}</h1><p className="suave chica recorta">{x.ficha.nombre}{c.narracion ? `, con voz, ${tiempo(c.narracion.dur / 1000)}` : `, ${c.escenas.length} escenas`}</p></div>
{ancho && <button type="button" className="icono" aria-label="Atajos de teclado" onClick={() => ponHoja('ayuda')}><Trazo n="teclado" /></button>}
      <button type="button" className="boton chico principal" disabled={!!g} onClick={() => ponHoja('enviar')}>Enviar</button></header>
    <Utiles z={z} />
    <div className="estudio-centro">{e ? <Plato e={e} x={x} semana={c.semana} modo={modo} opacidad={opacidad} mesa={(n) => { ponM(n); if (n) { n.ritmo = ritmo; n.alCambiar = () => { apunta(); pinta() }; alMesa() } }} tablero={(n) => { tab.current = n; if (n) n.alCambiar = () => { apunta(); pinta() } }} data-util={z.util} {...z.dedos}>
        {zoom > 1.01 && <button type="button" className="boton chico entero num" onClick={() => tab.current?.aVista(ENTERA)}>{zoom.toFixed(1).replace('.', ',')}×, ver entera</button>}{z.util === 'angulo' && <p className="pista-util">Toca los tres puntos: extremo, articulación, extremo.</p>}{e.tipo === 'texto' && !e.puntos.some((t) => t.trim()) && <p className="pista-util">{ancho ? 'Escribe sus frases en el panel de la derecha.' : 'Toca Cambiar y escribe sus frases.'}</p>}
      </Plato> : <div className="estudio-nada"><p>No queda ninguna escena.</p></div>}{g && <Vivo g={g} imagen={exp.imagen} pausada={exp.pausada} largo={8} />}{z.estilo && <Estilo z={z} />}</div>
    <footer className="estudio-pie">
      {(enVideo || dos) && <div className="fila mandos-escena">{enVideo && <><button type="button" className="util" aria-label="Fotograma anterior" onClick={() => q?.paso(-1)}><Trazo n="atras" /></button><button type="button" className="util" aria-label={q?.marcha ? 'Parar el vídeo' : 'Reproducir el vídeo'} onClick={() => q && (q.marcha ? q.para() : q.anda())}><Trazo n={q?.marcha ? 'pausa' : 'ver'} /></button><button type="button" className="util" aria-label="Fotograma siguiente" onClick={() => q?.paso(1)}><Trazo n="delante" /></button><input type="range" className="linea-tiempo crece" aria-label="Momento del vídeo" min={0} max={q?.dur || 1} step={0.01} value={Math.min(q?.pos ?? 0, q?.dur || 1)} style={{ ['--p' as string]: q?.dur ? q.pos / q.dur : 0 }} onChange={(w) => q?.ir(+w.target.value)} /><button type="button" className="util ancha num" aria-label={`Velocidad ${ritmo}. Cambiar`} onClick={() => ponRitmo(ritmo === 1 ? 0.5 : ritmo === 0.5 ? 0.25 : 1)}>{String(ritmo).replace('.', ',')}×</button></>}{dos && <Juntar modo={modo} pon={ponModo} opacidad={opacidad} ponOpacidad={ponOpacidad} solo={enVideo} />}</div>}
      <Tira es={c.escenas} i={i} ir={aEscena} mas={fija ? undefined : () => ponHoja('mas')} />
      <div className="mandos"><div className="fila"><button type="button" className="util" aria-label="Escena anterior" disabled={i === 0} onClick={() => aEscena(i - 1)}><Trazo n="atras" /></button><span className="num suave">{Math.min(i + 1, c.escenas.length)} de {c.escenas.length}</span><button type="button" className="util" aria-label="Escena siguiente" disabled={i >= c.escenas.length - 1} onClick={() => aEscena(i + 1)}><Trazo n="delante" /></button></div>{!ancho && !g ? <button type="button" className="boton chico cambia-escena" onClick={() => ponPanel(true)}>Cambiar</button> : <span />}
        {g ? <MandosGraba e={exp} acabar={() => void acabar()} /> : <button type="button" className={'boton chico graba-voz' + (c.narracion ? ' hecha' : '')} disabled={!e} onClick={() => ponHoja(c.narracion ? 'rehacer' : 'grabar')}><i />{c.narracion ? `Explicación ${tiempo(c.narracion.dur / 1000)}` : 'Grabar'}</button>}</div>
    </footer>
    {ancho && <aside className="estudio-panel" aria-label="Datos de la escena">{datos}<button type="button" className="enlace" onClick={() => ponHoja('borrar')}>Borrar este borrador</button></aside>}
    {panel && !ancho && <Dialogo titulo="Escena" cerrar={() => ponPanel(false)}>{datos}<button type="button" className="enlace" onClick={() => { ponPanel(false); ponHoja('borrar') }}>Borrar este borrador</button></Dialogo>}
    {hoja === 'ayuda' && <Dialogo titulo="Atajos de teclado" cerrar={() => ponHoja('')}><dl className="nutri">{ATAJOS.map(([k, t]) => <div key={k}><dt>{t}</dt><dd>{k}</dd></div>)}</dl></Dialogo>}
    {hoja === 'mas' && <Anadir c={c} cerrar={() => ponHoja('')} pon={(n) => { const es = [...c.escenas]; es.splice(i + 1, 0, n); escenas(es, i + 1) }} />}
    {hoja === 'grabar' && <PedirVoz e={exp} que={`Empieza donde estás, en la escena ${i + 1}. Pasa de una a otra mientras hablas, señala, dibuja y acerca: ${nombre} lo verá a la vez que te oye, y cada escena será un capítulo.`} sin="Este navegador no puede grabar. Puedes enviar la presentación sin voz." cerrar={() => ponHoja('')} empezar={() => { ponHoja(''); void exp.empezar() }} />}
    {(hoja === 'ver' || hoja === 'rehacer') && c.narracion && <Dialogo titulo="Así lo verá" cerrar={() => ponHoja('')}><Sala c={c} x={x} /><div className="a-dos"><button type="button" className="boton" onClick={() => { void quitarVoz().then(() => ponHoja('grabar')) }}>Repetirla</button><button type="button" className="boton" onClick={() => { void quitarVoz().then(() => ponHoja('')) }}>Quitar la voz</button></div><button type="button" className="boton principal lleno" onClick={() => ponHoja('enviar')}>Está bien</button></Dialogo>}
    {hoja === 'enviar' && <Mandar id={previa.id} c={c} cambia={cambia} cerrar={() => ponHoja('')} alSalir={borrador.terminar} alVolver={borrador.seguir} hecha={salir} />}
    {hoja === 'salir' && <Confirmar titulo="Hay una grabación en marcha" texto="Si sales ahora, la explicación se pierde. Las escenas se quedan en el borrador." boton="Salir y perderla" cerrar={() => ponHoja('')} hacer={() => { exp.tirar(); cambia({ figuras: sinExplicar(c.figuras) }); salir() }} />}
    {hoja === 'borrar' && <Confirmar titulo="Borrar el borrador" texto="Se borran esta presentación y tu voz, si la has grabado. Los datos de los que salía se quedan igual." boton="Borrar" cerrar={() => ponHoja('')} hacer={async () => { borrador.terminar(); if (await d.borrar('cine', previa.id)) { await d.quitarArchivos(archivosDe(c)); avisar('Borrador borrado.'); salir() } else borrador.seguir() }} />}
    {z.rotulo && <Escribir titulo="Texto sobre la escena" max={60} cerrar={() => z.ponRotulo(null)} hecho={(t) => { const r = z.rotulo!; z.poner(z.nueva('texto', [r.x, r.y], false, t)); z.ponRotulo(null) }} />}
  </main>, document.body)
}
function Tira({ es, i, ir, mas }: { es: Escena[]; i: number; ir: (n: number) => void; mas?: () => void }) {
  const r = useRef<HTMLOListElement>(null); useEffect(() => { const t = r.current, a = t?.children[i] as HTMLElement | undefined; if (t && a) t.scrollTo({ left: a.offsetLeft - (t.clientWidth - a.clientWidth) / 2 }) }, [i])
  return <ol className="tira-escenas" ref={r}>{es.map((e, k) => <li key={e.id}><button type="button" aria-current={k === i ? 'step' : undefined} onClick={() => ir(k)}><small>{TIPOS[e.tipo]}</small><span>{e.titulo}</span></button></li>)}{mas && es.length < 16 && <li><button type="button" className="mas" onClick={mas}><Trazo n="mas" />Escena</button></li>}</ol>
}
function Anadir({ c, pon, cerrar }: { c: Cine; pon: (e: Escena) => void; cerrar: () => void }) { const { d, x } = useSujeto(), xs = ofertas(x, c.semana, d.ejercicios, c.escenas, nuevoId); return <Selector titulo="Añadir una escena" op={xs} elegir={(id) => { const o = xs.find((q) => q.id === id); if (o) pon(o.hacer()) }} cerrar={cerrar} /> }

/** Lo que se puede cambiar de cada escena. Los valores no se tocan: se quita lo que no se quiere enseñar. */
function DeEscena({ e, c, i, fija, pon, mover, quitar }: { e: Escena; c: Cine; i: number; fija: boolean; pon: (e: Escena) => void; mover: (s: number) => void; quitar: () => void }) {
  const { d, x } = useSujeto(), [otra, ponOtra] = useState(false), lado = e.tipo === 'fotos' ? e.id.slice(6) as Foto3 : 'frontal', hay = FOTOS.filter(([k]) => conFoto(x, k).length > 1), opFotos = e.tipo === 'fotos' ? conFoto(x, lado) : [], todas = e.tipo === 'cifras' ? cifras(x, c.semana)?.datos ?? [] : [], entera = e.tipo === 'grafica' && e.id === 'peso' ? graficaPeso(x, c.semana) : null
  if (fija) return <div className="pila"><h2>{e.titulo}</h2><p className="suave">La explicación ya está grabada sobre estas escenas y en este orden. Para cambiarlas, quita la voz y vuelve a grabarla.</p></div>
  return <div className="pila datos-correccion">
    <label className="campo"><span>Título de la escena</span><input value={e.titulo} maxLength={80} onChange={(q) => pon({ ...e, titulo: q.target.value })} /></label>
    {(e.tipo === 'portada' || e.tipo === 'grafica') && <label className="campo"><span>Frase</span><textarea rows={2} maxLength={200} value={e.texto ?? ''} onChange={(q) => pon({ ...e, texto: q.target.value })} /></label>}
    {e.tipo === 'grafica' && entera && entera.puntos.length > 5 && <Segmento nombre="Cuánto enseñar" v={e.puntos.length === entera.puntos.length ? 'todo' : '4'} op={[['todo', 'Todo'], ['4', 'Últimas cuatro']]} alCambiar={(k) => pon({ ...e, puntos: k === 'todo' ? entera.puntos : entera.puntos.slice(-4) })} />}
    {e.tipo === 'cifras' && <section className="pila junta"><h3>Qué enseñar</h3>{todas.map((q) => { const si = e.datos.some((w) => w.t === q.t); return <label key={q.t} className="marcar"><input type="checkbox" checked={si} disabled={si && e.datos.length === 1} onChange={() => pon({ ...e, datos: todas.filter((w) => w.t === q.t ? !si : e.datos.some((r) => r.t === w.t)) })} /><i /><span>{q.t}, {q.v}{q.u ? ` ${q.u}` : ''}</span></label> })}</section>}
    {e.tipo === 'fotos' && <>{hay.length > 1 && <Segmento nombre="Ángulo" v={lado} op={hay.filter(([k]) => k === lado || !c.escenas.some((q) => q.id === `fotos-${k}`))} alCambiar={(k) => { const n = fotos(x, k); if (n) pon(n) }} />}{(['a', 'b'] as const).map((k) => <label key={k} className="campo"><span>{k === 'a' ? 'Antes' : 'Después'}</span><select value={e[k].fecha} onChange={(q) => { const f = opFotos.find((w) => w.fecha === q.target.value); if (f) pon({ ...e, [k]: f }) }}>{opFotos.map((f) => <option key={f.fecha} value={f.fecha}>{corta(f.fecha)}</option>)}</select></label>)}</>}
    {e.tipo === 'video' && <><p className="suave">{e.con ? `Al lado, la serie del ${corta(x.tomas.find((t) => t.id === e.con)?.fecha ?? '')}.` : 'Sola, sin comparar.'}</p><div className="fila envuelve"><button type="button" className="boton chico" onClick={() => ponOtra(true)}>{e.con ? 'Cambiar la comparación' : 'Comparar con otra'}</button>{e.con && <button type="button" className="enlace" onClick={() => { const { con: _c, ...q } = e; pon(q) }}>Quitarla</button>}</div></>}
    {e.tipo === 'texto' && <section className="pila junta"><h3>Frases</h3>{e.puntos.map((t, k) => <div key={k} className="fila"><textarea className="entrada crece" rows={2} aria-label={`Frase ${k + 1}`} maxLength={200} value={t} onChange={(q) => pon({ ...e, puntos: e.puntos.map((w, n) => n === k ? q.target.value : w) })} placeholder="Mantén el peso y busca las ocho repeticiones." />{e.puntos.length > 1 && <button type="button" className="boton redondo" aria-label={`Quitar la frase ${k + 1}`} onClick={() => pon({ ...e, puntos: e.puntos.filter((_, n) => n !== k) })}><Trazo n="cerrar" /></button>}</div>)}{e.puntos.length < 6 && <button type="button" className="boton lleno chico" onClick={() => pon({ ...e, puntos: [...e.puntos, ''] })}>Otra frase</button>}</section>}
    <div className="fila envuelve"><button type="button" className="boton chico" disabled={i === 0} onClick={() => mover(-1)}>Mover antes</button><button type="button" className="boton chico" disabled={i === c.escenas.length - 1} onClick={() => mover(1)}>Mover después</button><button type="button" className="boton chico" disabled={c.escenas.length === 1} onClick={quitar}>Quitar</button></div>
    {otra && e.tipo === 'video' && <Selector titulo="Comparar con" op={x.tomas.filter((t) => t.id !== e.tomaId && t.lista && !t.sinVideo).sort((a, b) => +(b.ejercicioId === x.tomas.find((t) => t.id === e.tomaId)?.ejercicioId) - +(a.ejercicioId === x.tomas.find((t) => t.id === e.tomaId)?.ejercicioId) || b.creada.localeCompare(a.creada)).map((t) => ({ id: t.id, nombre: d.ejercicios.get(t.ejercicioId)?.nombre ?? 'Serie', detalle: nombreToma(t) }))} elegir={(con) => pon({ ...e, con })} cerrar={() => ponOtra(false)} />}
  </div>
}
function Mandar({ id, c, cambia, cerrar, hecha, alSalir, alVolver }: { id: string; c: Cine; cambia: (p: Partial<Cine>) => void; cerrar: () => void; hecha: () => void; alSalir: () => void; alVolver: () => void }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), nombre = x.ficha.nombre.split(' ')[0], r = x.revisiones.find((q) => q.semana === c.semana && !x.respuestas.has(q.id)), [responde, ponR] = useState(true), [sale, ponS] = useState(false), lista = limpiar(c, x), fuera = c.escenas.length - lista.escenas.length
  const mandar = async () => {
    ponS(true); alSalir(); const ahora = new Date().toISOString(), titulo = c.titulo.trim() || `Semana del ${rango(c.semana)}`, sube = await d.publicar('cine', id, x.id, { ...lista, titulo, estado: 'enviada', enviada: ahora }, archivosDe(c)); if (!sube) { alVolver(); return ponS(false) }
    if (r && responde) await d.guardar('respuesta', r.id + '-resp', x.id, { revisionId: r.id, texto: `Te la cuento en vídeo: ${titulo}.`, at: ahora })
    avisar(d.modo === 'demo' ? 'Revisión guardada en la demostración.' : navigator.onLine ? `Revisión en camino. ${nombre} la recibe en cuanto termine de subir.` : 'Sin conexión. Le llegará en cuanto vuelva.'); hecha()
  }
  return <Dialogo titulo={`Enviar a ${nombre}`} cerrar={cerrar}><label className="campo"><span>Título</span><input value={c.titulo} maxLength={80} onChange={(q) => cambia({ titulo: q.target.value })} /></label>
    <p className="suave">{lista.escenas.length} {lista.escenas.length === 1 ? 'escena' : 'escenas'}{c.narracion ? ` y tu explicación, ${minutos(c.narracion.dur)}` : ', sin voz: las pasará a mano'}.{fuera > 0 ? ` ${fuera === 1 ? 'Una se queda fuera por estar vacía' : `${fuera} se quedan fuera por estar vacías`}.` : ''} Solo la verá {nombre}.</p>
    {r && <label className="marcar"><input type="checkbox" checked={responde} onChange={(q) => ponR(q.target.checked)} /><i /><span><b>Dar por contestada su revisión</b><br /><span className="suave chica">La del {rango(c.semana)} deja de estar pendiente.</span></span></label>}
    <button type="button" className="boton principal lleno" disabled={sale || !lista.escenas.length} onClick={() => void mandar()}><Trazo n="arriba" />{sale ? 'Enviando' : 'Enviar revisión'}</button></Dialogo>
}
