import { createPortal } from 'react-dom'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'wouter'
import { nuevoId } from '../datos/almacen.ts'
import { textoSerie } from '../dominio/analisis.ts'
import { corta, hoy, sumar } from '../dominio/fechas.ts'
import { casar, ENTERA, estadoEn, prepara } from '../dominio/pista.ts'
import { porError } from '../dominio/oficio.ts'
import { erroresDe, estadoCorreccion, evaluacionDe, revisada } from '../dominio/tecnica.ts'
import { evaluar } from './acciones.ts'
import type { Apunte, Correccion, Modo2, Toma } from '../dominio/tipos.ts'
import { useMarco, useMedia, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Confirmar, Dialogo, Fecha, Segmento, Selector } from '../ui/piezas.tsx'
import { Escenario, tiempo, useArchivo, useMesa } from './Escenario.tsx'
import { Escribir, Estilo, MandosGraba, PedirVoz, sinExplicar, useExplicacion, useGuardado, useRueda, useTrazos, useSolo, UTILES, Utiles, Vivo } from './taller.tsx'
import { Indicaciones, PonerVoz, type VozNueva } from './Voz.tsx'
import { Proyector } from './Proyector.tsx'

const VELS = [0.1, 0.25, 0.5, 1, 2] as const
const ATAJOS: [string, string][] = [['Espacio', 'Reproducir y parar'], ['← →', 'Un fotograma'], ['Mayús + ← →', 'Diez fotogramas'], ['↑ ↓', 'Más rápido, más lento'], ['V S D L F O P A T', 'Herramientas'], ['1 a 6', 'Color'], ['M', 'Apunte en este instante'], ['R', 'Grabar o terminar la explicación'], ['C', 'Cambiar la comparación'], ['B', 'Repetir un tramo: principio, final y quitar'], ['+ − 0', 'Acercar, alejar, entero'], ['Ctrl + Z', 'Deshacer'], ['Ctrl + Mayús + Z', 'Rehacer'], ['Supr', 'Borrar el trazo elegido'], ['Ctrl + Intro', 'Enviar'], ['?', 'Esta ayuda']]
export const nombreToma = (t: Toma, kilos?: string) => `${corta(t.fecha)}${kilos ? `, ${kilos}` : ''}`

/** Director's Cut: el estudio de corrección. Abre una toma, o un borrador que ya estaba empezado. */
export function Estudio({ que }: { que: string }) {
  const { d, x, base } = useSujeto(), [, ir] = useLocation(), previa = x.correcciones.find((c) => c.id === que), tomaId = previa?.tomaId ?? que, toma = x.tomas.find((t) => t.id === tomaId)
  useSolo()
  const abierto = previa ?? x.correcciones.find((c) => c.tomaId === tomaId && c.estado === 'borrador')
  if (!toma || toma.sinVideo) return createPortal(<main className="estudio"><div className="estudio-nada"><p>{toma ? 'El vídeo de esta serie se liberó para ahorrar espacio.' : 'Este vídeo ya no está.'}</p><button type="button" className="boton" onClick={() => ir(`${base}/tecnica`)}>Volver a su técnica</button></div></main>, document.body)
  return <Mesa key={tomaId} toma={toma} previa={abierto && abierto.estado === 'borrador' ? abierto : undefined} salir={() => ir(`${base}/tecnica/${toma.ejercicioId}`)} volver={d.usuario.id} />
}

function Mesa({ toma, previa, salir }: { toma: Toma & { id: string }; previa?: Correccion & { id: string }; salir: () => void; volver: string }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), ej = d.ejercicios.get(toma.ejercicioId), nombre = x.ficha.nombre.split(' ')[0]!, ancho = useMedia('(min-width: 900px)')
  // Si la serie responde a una corrección que no se ha dado por buena, la nueva continúa ese hilo
  const sigue = previa?.sigue ?? (toma.de && x.correcciones.some((c) => c.id === toma.de && estadoCorreccion(x, c) !== 'conseguida') ? toma.de : undefined)
  const [id] = useState(() => previa?.id ?? nuevoId()), [c, ponC] = useState<Correccion>(() => previa ?? { ejercicioId: toma.ejercicioId, tomaId: toma.id, titulo: '', texto: '', errores: [], figuras: [], apuntes: [], estado: 'borrador', creada: new Date().toISOString(), ...(sigue && { sigue }) }), ref = useRef(c); ref.current = c
  const a = useArchivo(toma.archivo.ruta), otra = x.tomas.find((t) => t.id === c.con), b = useArchivo(otra?.archivo.ruta), { m, hay, pon, pinta } = useMesa()
  const [ritmo, ponRitmo] = useState<number>(1), [apunta, ponApunta] = useState<{ id?: string; en: number; texto: string } | null>(null)
  const [hoja, ponHoja] = useState<'' | 'ayuda' | 'comparar' | 'grabar' | 'ver' | 'enviar' | 'salir' | 'rehacer' | 'sincro'>(''), [panel, ponPanel] = useState(false)
  const cambia = useCallback((p: Partial<Correccion>) => ponC((q) => ({ ...q, ...p })), [])
  const exp = useExplicacion(x.id, { para: () => m.current?.para(), apunta: () => apunta1(), cortada: () => void acabar(), alAcabar: () => { m.current!.grabando = null }, alEmpezar: (k, n) => { const v = m.current!; v.grabando = n.ahora; k.video(v.pos, v.marcha ? v.ritmo : 0); k.vista(v.vista); k.modo(v.modo, v.opacidad, v.desfase, v.compas); z.elegir(null) } }), { g, an } = exp
  const z = useTrazos(m, { activo: !!a.url, figuras: c.figuras, cambia: (figuras) => cambia({ figuras }), pos: () => m.current?.pos ?? 0, g, an, para: () => m.current?.para() }), { elegida } = z

  // ——— La mesa sigue a los datos ———
  useEffect(() => { const q = m.current; if (!q) return; q.figuras = c.figuras; q.modo = c.con ? c.modo ?? 'lado' : 'solo'; q.opacidad = c.opacidad ?? 0.5; q.desfase = c.desfase ?? 0; q.compas = c.compas ?? 1; q.elegida = elegida; q.ritmo = ritmo; q.pide(); if (!q.marcha && !q.sueltos) q.b.ir(Math.max(0, q.pos * q.compas + q.desfase)) }, [c.figuras, c.modo, c.con, c.opacidad, c.desfase, c.compas, elegida, ritmo, hay, b.url]) // eslint-disable-line
  // ——— Lo que se hace mientras se graba queda apuntado ———
  const apunta1 = useCallback(() => {
    const q = m.current, k = an.current; if (!q || !k) return
    if (q.marcha) { const l = prepara({ dur: 1e9, ev: k.ev }), e = estadoEn(l, g?.ahora() ?? 0, q.dur); if (e.ritmo !== q.ritmo || Math.abs(e.pos - q.a.v.currentTime) > 0.06) k.video(q.a.v.currentTime, q.ritmo) } else k.video(q.pos, 0)
    k.vista(q.vista); k.modo(q.modo, q.opacidad, q.desfase, q.compas)
  }, [g]) // eslint-disable-line
  useEffect(() => { const q = m.current; if (!q) return; q.alCambiar = () => { apunta1(); pinta() } }, [apunta1, hay]) // eslint-disable-line
  useEffect(() => { if (an.current) apunta1() }, [c.modo, c.con, c.opacidad, c.desfase, c.compas, apunta1])

  const algo = !!(c.figuras.length || c.apuntes.length || c.texto.trim() || c.titulo.trim() || c.errores.length || c.narracion || c.con), borrador = useGuardado(c, algo, (q) => d.guardar('correccion', id, x.id, q))

  // ——— Transporte ———
  const q = m.current, pos = q?.pos ?? 0, dur = q?.dur || toma.archivo.dur || 0, anda = !!q?.marcha, alternar = () => { if (q?.marcha) q.para(); else q?.anda() }
  const rapidez = (s: number) => { const i = VELS.indexOf(ritmo as 1); ponRitmo(VELS[Math.max(0, Math.min(VELS.length - 1, (i < 0 ? 3 : i) + s))]!) }
  const tramo = () => { if (!q) return; const p = q.pos; if (!q.bucle) q.bucle = [p, q.dur]; else if (q.bucle[1] >= q.dur - 0.01 && p > q.bucle[0] + 0.1) q.bucle = [q.bucle[0], p]; else q.bucle = null; pinta() }
  const modos: Modo2[] = c.con ? ['solo', 'lado', 'capa'] : ['solo'], otroModo = () => { if (!c.con) return ponHoja('comparar'); cambia({ modo: modos[(modos.indexOf(c.modo ?? 'lado') + 1) % modos.length]! }) }

  // ——— Explicación ———
  const acabar = async () => { const narracion = await exp.acabar(); if (narracion) { cambia({ narracion }); ponHoja('ver') } }
  /** Al repetirla, lo que se dibujó hablando se va con ella */
  const otraVez = async () => { const v = c.narracion?.voz?.ruta; cambia({ narracion: undefined, figuras: sinExplicar(c.figuras) }); if (v) await d.quitarArchivos([v]) }

  // ——— Teclado ———
  const tecla = useRef<(e: KeyboardEvent) => void>(() => {}); tecla.current = (e) => {
    if ((e.target as Element).closest('input, textarea, select') || document.querySelector('dialog[open]')) return
    const k = e.key, ctrl = e.ctrlKey || e.metaKey, hace = (f: () => void) => { e.preventDefault(); f() }
    if (ctrl && k.toLowerCase() === 'z') return hace(e.shiftKey ? z.rehacer : z.deshacer); if (ctrl && k === 'Enter') return hace(() => ponHoja('enviar')); if (ctrl || e.altKey) return
    if (k === ' ' || k.toLowerCase() === 'k') return hace(alternar); if (k === 'ArrowLeft') return hace(() => q?.paso(e.shiftKey ? -10 : -1)); if (k === 'ArrowRight') return hace(() => q?.paso(e.shiftKey ? 10 : 1)); if (k === 'ArrowUp') return hace(() => rapidez(1)); if (k === 'ArrowDown') return hace(() => rapidez(-1))
    if (k === '+' || k === '=') return hace(() => q?.aumenta(1.25)); if (k === '-') return hace(() => q?.aumenta(0.8)); if (k === '0') return hace(() => q?.aVista(ENTERA)); if (k === '?') return hace(() => ponHoja('ayuda')); if (/^[1-6]$/.test(k)) return hace(() => z.ponColor(+k - 1))
    if ((k === 'Delete' || k === 'Backspace') && elegida) return hace(() => z.quitar([elegida])); if (k === 'Escape') return z.suelta()
    const l = k.toLowerCase(), u = UTILES.find((w) => w[3].toLowerCase() === l); if (u) return hace(() => z.ponUtil(u[0])); if (l === 'm') return hace(() => { q?.para(); ponApunta({ en: q?.pos ?? 0, texto: '' }) }); if (l === 'c') return hace(otroModo); if (l === 'b') return hace(tramo); if (l === 'r') return hace(() => g ? void acabar() : c.narracion ? ponHoja('rehacer') : ponHoja('grabar'))
  }
  useEffect(() => { const f = (e: KeyboardEvent) => tecla.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  useRueda(m, '.estudio .escenario')

  const kilos = toma.serie ? textoSerie(toma.serie, ej) : '', sinNada = !c.texto.trim() && !c.figuras.length && !c.apuntes.length && !c.narracion, muescas = [...c.apuntes.map((k) => ({ en: k.en, a: true })), ...c.figuras.filter((f) => f.dura >= 0).map((f) => ({ en: f.en, a: false }))], v = q?.vista.z ?? 1
  // Sin nada anotado, lo único que cabe decir es que está bien: un toque y sale de la cola. En cuanto se anota algo, el botón pasa a enviar
  const bien = !algo && !g && !sigue && !!toma.lista && !revisada(x, toma), darBien = async () => { if (await evaluar(d, x, { ejercicioId: toma.ejercicioId, tomaId: toma.id, veredicto: 'bien', notas: {}, texto: '' })) { avisar('Apuntado: serie vista, sin nada que corregir.'); salir() } }
  const datos = <Datos c={c} cambia={cambia} ejercicioId={toma.ejercicioId} nombre={nombre} toma={toma} irA={(en) => { q?.ir(en); if (!ancho) ponPanel(false) }} editar={(k) => ponApunta(k)} />
  return createPortal(<main className={'estudio' + (g ? ' en-rodaje' : '')} aria-label={`Corregir ${ej?.nombre ?? 'la serie'}`}>
    <header className="estudio-cab"><button type="button" className="icono" aria-label="Salir del estudio" onClick={() => g ? ponHoja('salir') : salir()}><Trazo n="cerrar" /></button><div className="crece"><h1>{ej?.nombre ?? 'Serie'}</h1><p className="suave chica recorta">{x.ficha.nombre}, {nombreToma(toma, kilos)}{toma.nota ? `. «${toma.nota}»` : ''}</p></div>
      {!ancho && <button type="button" className="boton chico" onClick={() => ponPanel(true)}>Notas{c.apuntes.length ? ` ${c.apuntes.length}` : ''}</button>}
      {ancho && <button type="button" className="icono" aria-label="Atajos de teclado" onClick={() => ponHoja('ayuda')}><Trazo n="teclado" /></button>}
      {bien ? <button type="button" className="boton chico principal" onClick={() => void darBien()}>Está bien</button> : <button type="button" className="boton chico principal" disabled={sinNada || !!g} onClick={() => ponHoja('enviar')}>Enviar</button>}</header>
    <Utiles z={z} />
    <div className="estudio-centro">
      <Escenario a={a} b={c.con ? b : null} mesa={pon} etiqueta="Serie del atleta. Dibuja encima." data-util={z.util} {...z.dedos}>
        {g && <Vivo g={g} imagen={exp.imagen} pausada={exp.pausada} />}
        {c.con && c.modo !== 'capa' && (c.modo ?? 'lado') === 'lado' && <><span className="cartel-dia uno">{corta(toma.fecha)}</span><span className="cartel-dia dos">{otra ? corta(otra.fecha) : ''}</span></>}
        {v > 1.01 && <button type="button" className="boton chico entero num" onClick={() => q?.aVista(ENTERA)}>{v.toFixed(1).replace('.', ',')}×, ver entero</button>}
        {z.util === 'angulo' && <p className="pista-util">Toca los tres puntos: extremo, articulación, extremo.</p>}
      </Escenario>
      {z.estilo && <Estilo z={z} enVideo />}
    </div>
    <footer className="estudio-pie">
      <div className="rail"><input type="range" className="linea-tiempo" aria-label="Momento del vídeo" min={0} max={dur || 1} step={0.001} value={Math.min(pos, dur || 1)} style={{ ['--p' as string]: dur ? pos / dur : 0 }} onChange={(e) => q?.ir(+e.target.value)} />{dur > 0 && <span className="muescas" aria-hidden="true">{q?.bucle && <b style={{ left: `${(q.bucle[0] / dur) * 100}%`, right: `${100 - (q.bucle[1] / dur) * 100}%` }} />}{muescas.map((k, i) => <i key={i} className={k.a ? 'apunte' : ''} style={{ left: `${(k.en / dur) * 100}%` }} />)}</span>}</div>
      <div className="mandos">
        <span className="num reloj">{tiempo(pos, true)}<small> / {tiempo(dur)}</small></span>
        <div className="fila"><button type="button" className="util" aria-label="Fotograma anterior" onClick={() => q?.paso(-1)}><Trazo n="atras" /></button><button type="button" className="util grande" aria-label={anda ? 'Parar' : 'Reproducir'} disabled={!a.url} onClick={alternar}><Trazo n={anda ? 'pausa' : 'ver'} /></button><button type="button" className="util" aria-label="Fotograma siguiente" onClick={() => q?.paso(1)}><Trazo n="delante" /></button></div>
        <div className="fila otros"><button type="button" className="util ancha num" aria-label={`Velocidad ${ritmo}. Cambiar`} onClick={() => ponRitmo(ritmo === 1 ? 0.5 : ritmo === 0.5 ? 0.25 : ritmo === 0.25 ? 0.1 : ritmo === 0.1 ? 2 : 1)}>{String(ritmo).replace('.', ',')}×</button>
          <button type="button" className="util" aria-label={!q?.bucle ? 'Repetir desde aquí' : q.bucle[1] >= dur - 0.01 ? 'Repetir hasta aquí' : 'Quitar la repetición'} aria-pressed={!!q?.bucle} onClick={tramo}><Trazo n="vuelta" /></button>
          <button type="button" className="util" aria-label="Apunte en este instante" onClick={() => { q?.para(); ponApunta({ en: pos, texto: '' }) }}><Trazo n="marca" /></button>
          <button type="button" className="util" aria-label={c.con ? 'Comparación' : 'Comparar con otra serie'} aria-pressed={!!c.con} onClick={() => ponHoja(c.con ? 'sincro' : 'comparar')}><Trazo n={c.modo === 'capa' ? 'capas' : 'lado'} /></button></div>
        {g ? <MandosGraba e={exp} acabar={() => void acabar()} />
          : <button type="button" className={'boton chico graba-voz' + (c.narracion ? ' hecha' : '')} disabled={!a.url} onClick={() => ponHoja(c.narracion ? 'rehacer' : 'grabar')}><i />{c.narracion ? `Explicación ${tiempo(c.narracion.dur / 1000)}` : 'Grabar'}</button>}
      </div>
    </footer>
    {ancho && <aside className="estudio-panel" aria-label="Datos de la corrección">{datos}</aside>}
    {panel && !ancho && <Dialogo titulo="Corrección" cerrar={() => ponPanel(false)}>{datos}</Dialogo>}
    {hoja === 'ayuda' && <Dialogo titulo="Atajos de teclado" cerrar={() => ponHoja('')}><dl className="nutri">{ATAJOS.map(([k, t]) => <div key={k}><dt>{t}</dt><dd>{k}</dd></div>)}</dl></Dialogo>}
    {hoja === 'comparar' && <Selector titulo="Comparar con" op={x.tomas.filter((t) => t.id !== toma.id && t.lista && !t.sinVideo).sort((k, l) => +(l.ejercicioId === toma.ejercicioId) - +(k.ejercicioId === toma.ejercicioId) || l.creada.localeCompare(k.creada)).map((t) => ({ id: t.id, nombre: d.ejercicios.get(t.ejercicioId)?.nombre ?? 'Serie', detalle: nombreToma(t, t.serie && textoSerie(t.serie, d.ejercicios.get(t.ejercicioId))) }))} foto={(k) => { const t = x.tomas.find((w) => w.id === k); return t?.mini ? <img className="foto-ej" src={t.mini} alt="" /> : null }} elegir={(con) => cambia({ con, modo: 'lado', desfase: 0, compas: 1, opacidad: 0.5 })} cerrar={() => ponHoja('')} />}
    {hoja === 'sincro' && <Sincro c={c} cambia={cambia} m={m} pinta={pinta} cerrar={() => ponHoja('')} otra={() => ponHoja('comparar')} />}
    {hoja === 'grabar' && <PedirVoz e={exp} que={`Habla mientras mueves el vídeo, acercas y dibujas. ${nombre} lo verá igual, a la vez que te oye.`} sin="Este navegador no puede grabar. Puedes enviar los trazos y los apuntes sin voz." cerrar={() => ponHoja('')} empezar={() => { ponHoja(''); void exp.empezar() }} />}
    {(hoja === 'ver' || hoja === 'rehacer') && c.narracion && <Dialogo titulo="Así lo verá" cerrar={() => ponHoja('')}><Proyector c={c} x={x} /><div className="a-dos"><button type="button" className="boton" onClick={() => { void otraVez().then(() => ponHoja('grabar')) }}>Repetirla</button><button type="button" className="boton" onClick={() => { void otraVez().then(() => ponHoja('')) }}>Quitar la voz</button></div><button type="button" className="boton principal lleno" onClick={() => ponHoja('enviar')}>Está bien</button></Dialogo>}
    {hoja === 'enviar' && <Mandar id={id} c={c} nombre={nombre} ejercicio={ej?.nombre ?? 'el ejercicio'} cambia={cambia} cerrar={() => ponHoja('')} alSalir={borrador.terminar} hecha={salir} evaluada={!!sigue && !!evaluacionDe(x, sigue)} />}
    {hoja === 'salir' && <Confirmar titulo="Hay una grabación en marcha" texto="Si sales ahora, la explicación se pierde. Los trazos anteriores se quedan en el borrador." boton="Salir y perderla" cerrar={() => ponHoja('')} hacer={() => { exp.tirar(); cambia({ figuras: sinExplicar(c.figuras) }); salir() }} />}
    {z.rotulo && <Escribir titulo="Texto sobre el vídeo" max={60} cerrar={() => z.ponRotulo(null)} hecho={(t) => { const r = z.rotulo!; z.poner(z.nueva('texto', [r.x, r.y], r.dos, t)); z.ponRotulo(null) }} />}
    {apunta && <Escribir titulo={`Apunte en ${tiempo(apunta.en, true)}`} max={300} valor={apunta.texto} largo cerrar={() => ponApunta(null)} quitar={apunta.id ? () => { cambia({ apuntes: c.apuntes.filter((k) => k.id !== apunta.id) }); ponApunta(null) } : undefined} hecho={(t) => { const k: Apunte = { id: apunta.id ?? nuevoId().slice(0, 8), en: Math.round(apunta.en * 1000) / 1000, texto: t }; cambia({ apuntes: [...c.apuntes.filter((w) => w.id !== k.id), k].sort((w, z) => w.en - z.en) }); ponApunta(null) }} />}
  </main>, document.body)
}

/** Título, qué corregir, errores y apuntes: lo que el atleta lee */
function Datos({ c, cambia, ejercicioId, nombre, toma, irA, editar }: { c: Correccion; cambia: (p: Partial<Correccion>) => void; ejercicioId: string; nombre: string; toma: Toma; irA: (en: number) => void; editar: (a: Apunte) => void }) {
  const { d, x } = useSujeto(), [e, ponE] = useState(''), [lib, ponLib] = useState(false), ej = d.ejercicios.get(ejercicioId)
  // Primero los que ya ha tenido en este ejercicio; después, los que más corrige el preparador
  const suyos = useMemo(() => [...new Set([...erroresDe(x, ejercicioId).map((q) => q.error), ...porError(d.atletas, ejercicioId).map((q) => q.error), ...(ej?.error ? [ej.error.split(/[.,:;]/)[0]!.slice(0, 60)] : [])])], [x, d.atletas, ejercicioId, ej]), tiene = (q: string) => c.errores.some((w) => w.toLowerCase() === q.toLowerCase()), pon = (q: string) => { const t = q.trim(); if (t && !tiene(t) && c.errores.length < 8) cambia({ errores: [...c.errores, t] }); ponE('') }
  return <div className="pila datos-correccion">
    <label className="campo"><span>Título</span><input value={c.titulo} maxLength={80} onChange={(q) => cambia({ titulo: q.target.value })} placeholder="Rodillas hacia fuera" /></label>
    <label className="campo"><span>Qué tiene que corregir</span><textarea rows={4} value={c.texto} maxLength={1500} onChange={(q) => cambia({ texto: q.target.value })} placeholder={`Díselo a ${nombre} como se lo dirías en la sala.`} /></label>
    <button type="button" className="boton lleno chico" onClick={() => ponLib(true)}>Usar una de mis indicaciones</button>
    <section className="pila junta"><h2>Qué falla</h2>{c.errores.length > 0 && <ul className="chapas">{c.errores.map((q) => <li key={q}><button type="button" className="chapa si" aria-label={`Quitar ${q}`} onClick={() => cambia({ errores: c.errores.filter((w) => w !== q) })}>{q}<Trazo n="cerrar" /></button></li>)}</ul>}
      <form className="fila" onSubmit={(q) => { q.preventDefault(); pon(e) }}><input className="entrada crece" aria-label="Añadir un fallo" value={e} maxLength={60} onChange={(q) => ponE(q.target.value)} placeholder="Ponle nombre al fallo" /><button className="boton chico" disabled={!e.trim()}>Añadir</button></form>
      {suyos.some((q) => !tiene(q)) && <ul className="chapas">{suyos.filter((q) => !tiene(q)).slice(0, 6).map((q) => <li key={q}><button type="button" className="chapa" onClick={() => pon(q)}>{q}</button></li>)}</ul>}<p className="suave chica">Con el nombre se cuentan las veces que se repite en su pasaporte.</p></section>
    <section className="pila junta"><h2>Apuntes</h2>{c.apuntes.length ? <ul className="lista apuntes">{c.apuntes.map((k) => <li key={k.id} className="fila"><button type="button" className="fila-boton crece" onClick={() => irA(k.en)}><span className="pastilla num">{tiempo(k.en, true)}</span><span className="crece">{k.texto}</span></button><button type="button" className="enlace" onClick={() => editar(k)}>Editar</button></li>)}</ul> : <p className="suave chica">Para el vídeo donde quieras y toca el marcador: el apunte queda atado a ese instante.</p>}</section>
    {toma.nota && <p className="suave">Te dijo: «{toma.nota}»</p>}
    {lib && <Indicaciones ejercicioId={ejercicioId} cerrar={() => ponLib(false)} usar={(p) => { cambia({ texto: [c.texto.trim(), p.texto].filter(Boolean).join('\n'), ...(p.error && !tiene(p.error) && { errores: [...c.errores, p.error].slice(0, 8) }) }); ponLib(false) }} />}
  </div>
}

/** Hacer coincidir dos series: un punto las pone a la par; dos, además, al mismo compás */
function Sincro({ c, cambia, m, pinta, cerrar, otra }: { c: Correccion; cambia: (p: Partial<Correccion>) => void; m: React.RefObject<import('./mesa.ts').Mesa | null>; pinta: () => void; cerrar: () => void; otra: () => void }) {
  const q = m.current, [uno, ponUno] = useState<[number, number] | null>(null)
  useEffect(() => { if (!q) return; q.para(); q.sueltos = true; const f = q.alCambiar; return () => { q.sueltos = false; q.alCambiar = f; q.ir(q.pos) } }, []) // eslint-disable-line
  if (!q) return null
  const p1 = q.a.pos, p2 = q.b.pos, fila = (t: string, p: number, dur: number, ir: (n: number) => void, fps: number) => <div className="pila junta"><div className="fila entre"><b>{t}</b><span className="num suave">{tiempo(p, true)}</span></div><div className="fila"><button type="button" className="util" aria-label={`${t}: fotograma anterior`} onClick={() => { ir(p - 1 / fps); pinta() }}><Trazo n="atras" /></button><input type="range" className="linea-tiempo crece" aria-label={t} min={0} max={dur || 1} step={0.01} value={Math.min(p, dur || 1)} style={{ ['--p' as string]: dur ? p / dur : 0 }} onChange={(e) => { ir(+e.target.value); pinta() }} /><button type="button" className="util" aria-label={`${t}: fotograma siguiente`} onClick={() => { ir(p + 1 / fps); pinta() }}><Trazo n="delante" /></button></div></div>
  const casa = () => { if (!uno) { cambia({ desfase: Math.round((p2 - p1) * 1000) / 1000, compas: 1 }); ponUno([p1, p2]) } else { const [k, l] = p1 > uno[0] ? [uno, [p1, p2] as [number, number]] : [[p1, p2] as [number, number], uno]; cambia(casar([k[0], l[0]], [k[1], l[1]])); cerrar() } }
  return <div className="sincro-hoja" role="dialog" aria-label="Comparación"><div className="fila entre"><h2>Comparación</h2><button type="button" className="boton chico" onClick={cerrar}>Listo</button></div>
    <Segmento nombre="Cómo comparar" v={c.modo ?? 'lado'} op={[['solo', 'Solo este'], ['lado', 'Lado a lado'], ['capa', 'Encima']]} alCambiar={(modo) => cambia({ modo })} />
    {c.modo === 'capa' && <label className="fila"><span className="chica">Transparencia</span><input type="range" className="linea-tiempo crece" aria-label="Transparencia del segundo vídeo" min={0} max={1} step={0.05} value={c.opacidad ?? 0.5} style={{ ['--p' as string]: c.opacidad ?? 0.5 }} onChange={(e) => cambia({ opacidad: +e.target.value })} /></label>}
    {c.modo !== 'solo' && <>{fila('Esta serie', p1, q.a.dur, (n) => { q.a.ir(n); q.pide() }, q.a.fps)}{fila('La otra', p2, q.b.dur, (n) => { q.b.ir(n); q.pide() }, q.b.fps)}
      <button type="button" className="boton principal lleno chico" onClick={casa}>{uno ? 'Aquí también coinciden' : 'Coinciden aquí'}</button><p className="suave chica">{uno ? 'Ya van a la par. Si marcas otro punto, por ejemplo abajo del todo, la otra irá además al mismo ritmo.' : `Lleva las dos al mismo punto del movimiento.${c.desfase ? ` Ahora: ${c.desfase > 0 ? '+' : '−'}${Math.abs(c.desfase).toFixed(2).replace('.', ',')} s${c.compas && c.compas !== 1 ? `, a ${c.compas.toFixed(2).replace('.', ',')}×` : ''}.` : ''}`}</p></>}
    <div className="fila"><button type="button" className="enlace" onClick={otra}>Elegir otra serie</button><button type="button" className="enlace" onClick={() => { cambia({ con: undefined, modo: undefined, desfase: undefined, compas: undefined, opacidad: undefined, figuras: c.figuras.filter((f) => !f.dos) }); cerrar() }}>Quitar la comparación</button></div></div>
}

/** Último repaso antes de que le llegue: plazo y, si se quiere, la indicación que Echo le repetirá en el ejercicio */
function Mandar({ id, c, nombre, ejercicio, cambia, cerrar, hecha, alSalir, evaluada }: { id: string; c: Correccion; nombre: string; ejercicio: string; cambia: (p: Partial<Correccion>) => void; cerrar: () => void; hecha: () => void; alSalir: () => void; evaluada: boolean }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), [eco, ponEco] = useState(true), [frase, ponF] = useState(''), [voz, ponVoz] = useState<VozNueva | null>(null), [cuando, ponCu] = useState<'antes' | 'entre' | 'ultima'>('antes'), [sale, ponS] = useState(false), titulo = c.titulo.trim() || c.errores[0] || `Corrección de ${ejercicio.toLowerCase()}`, texto = frase.trim() || c.texto.trim().split('\n')[0]!.slice(0, 300) || (c.titulo.trim() || c.errores.length ? titulo : 'Repasa la corrección antes de empezar.')
  const mandar = async () => {
    if (sale) return; ponS(true); const ahora = new Date().toISOString()
    // Si continúa otra que aún no estaba valorada, queda dicho que con esta grabación todavía no salía
    if (c.sigue && !evaluada) await d.guardar('evaluacion', nuevoId(), x.id, { ejercicioId: c.ejercicioId, tomaId: c.tomaId, correccionId: c.sigue, veredicto: 'todavia', notas: {}, texto: '', at: ahora })
    alSalir(); const lista: Correccion = { ...c, titulo, texto: c.texto.trim(), estado: 'enviada', enviada: ahora }, rutas = c.narracion?.voz ? [c.narracion.voz.ruta] : []
    if (!(await d.publicar('correccion', id, x.id, lista, rutas))) return ponS(false)
    if (c.sigue) for (const e of x.ecos.filter((q) => q.correccionId === c.sigue && q.activa)) { const { id: ide, ...q } = e; await d.guardar('eco', ide, x.id, { ...q, activa: false }) }
    if (eco) { const ruta = voz && (await d.guardarArchivo(x.id, voz.blob, true)); await d.publicar('eco', nuevoId(), x.id, { ejercicioId: c.ejercicioId, texto, ...(ruta && { voz: { ruta, dur: voz!.dur, bytes: voz!.blob.size } }), cuando, correccionId: id, activa: true, creada: ahora }, ruta ? [ruta] : []) }
    avisar(d.modo === 'demo' ? 'Corrección guardada en la demostración.' : navigator.onLine ? `Corrección enviada a ${nombre}.` : 'Sin conexión. Le llegará en cuanto vuelva.'); hecha()
  }
  return <Dialogo titulo={`Enviar a ${nombre}`} cerrar={cerrar}>
    <section className="pila junta"><h3>{titulo}</h3><p className="suave">{[c.narracion && `Explicación de ${tiempo(c.narracion.dur / 1000)}`, c.figuras.length && `${c.figuras.length} ${c.figuras.length === 1 ? 'trazo' : 'trazos'}`, c.apuntes.length && `${c.apuntes.length} ${c.apuntes.length === 1 ? 'apunte' : 'apuntes'}`, c.con && 'comparación'].filter(Boolean).join(', ') || 'Solo texto'}.</p></section>
    <section className="pila junta"><h3>Que vuelva a grabarlo</h3><div className="tira-op muchas">{([[undefined, 'La próxima vez que lo haga'], [sumar(hoy(), 7), 'En una semana'], [sumar(hoy(), 14), 'En dos']] as const).map(([k, t]) => <button key={t} type="button" aria-pressed={c.para === k} onClick={() => cambia({ para: k })}>{t}</button>)}</div>{c.para && ![7, 14].some((n) => sumar(hoy(), n) === c.para) && <Fecha etiqueta="Antes del" v={c.para} min={hoy()} alCambiar={(k) => cambia({ para: k || undefined })} />}</section>
    <section className="pila junta"><label className="marcar"><input type="checkbox" checked={eco} onChange={(e) => ponEco(e.target.checked)} /><i /><span><b>Recordárselo al entrenar</b><br /><span className="suave chica">Echo se lo repite cada vez que le toque {ejercicio.toLowerCase()}, hasta que lo des por conseguido.</span></span></label>
      {eco && <><label className="campo"><span>En una frase</span><input value={frase} maxLength={300} onChange={(e) => ponF(e.target.value)} placeholder={texto} /></label><PonerVoz v={voz} pon={ponVoz} /><Segmento nombre="Cuándo" v={cuando} op={[['antes', 'Al empezar'], ['entre', 'Entre series'], ['ultima', 'En la última']]} alCambiar={ponCu} /></>}</section>
    <button type="button" className="boton principal lleno" disabled={sale} onClick={() => void mandar()}><Trazo n="arriba" />{sale ? 'Enviando' : 'Enviar corrección'}</button>
  </Dialogo>
}
