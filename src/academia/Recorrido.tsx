import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Trazo } from '../ui/iconos.tsx'
import { VozCorta } from '../ui/VozCorta.tsx'
import { motor } from '../escena/motor.ts'
import { actua, aguarda, busca, cumple, encima, espera, llano, mano, nombre } from './localiza.ts'
import type { Leccion, Modo, Paso } from './tipos.ts'
import './recorrido.css'

type Fase = 'prepara' | 'paso' | 'bien' | 'perdido' | 'fin'
export interface Props {
  leccion: Leccion; modo: Modo; paso?: number
  /** Con esto hay práctica: deja los datos como al principio y vuelve a la pantalla de salida. Sin esto solo se explica lo que hay delante. */
  repone?: () => Promise<void>
  ir: (ruta: string) => void
  /** se avisa en cada paso para poder seguir otro día */
  alAvanzar?: (k: number) => void
  /** `limpia`: sin ayudas y sin fallos */ alAcabar?: (limpia?: boolean) => void
  cerrar: () => void
  siguiente?: { t: string; hacer: () => void }
  explorar?: () => void
}
/** Un decimal, como se escribe aquí */
const conComa = (t: string) => /^\d+\.\d+$/.test(t) ? t.replace('.', ',') : t
const VELOCIDADES = [1, 1.5, 0.7]
const lee = (p: Paso) => 1300 + (p.t.length + (p.pq?.length ?? 0) * 0.8) * 42

/** El guion no se guarda en ningún sitio: para volver atrás o seguir otro día, se restaura la práctica y los pasos anteriores se dan solos hasta llegar al punto. */
export function Recorrido({ leccion: l, modo: m0, paso = 0, repone, ir, alAvanzar, alAcabar, cerrar, siguiente, explorar }: Props) {
  const [k, ponK] = useState(0), [fase, ponFase] = useState<Fase>('prepara'), [modo, ponModo] = useState(m0), [quieta, ponQuieta] = useState(false), [vel, ponVel] = useState(0), [mal, ponMal] = useState(''), [quedan, ponQuedan] = useState(1)
  const [fallos, ponFallos] = useState(0), [pistas, ponPistas] = useState(0), [pista, ponPista] = useState(false), cuenta = useRef(0), examen = modo === 'examen', ciega = examen && !pista
  cuenta.current = fallos + pistas
  const p = l.pasos[k], turno = useRef(0), host = useMemo(() => { const h = document.createElement('div'); h.dataset.academia = ''; h.popover = 'manual'; return h }, [])
  const foco = useRef<HTMLDivElement>(null), dedo = useRef<HTMLDivElement>(null), carta = useRef<HTMLDivElement>(null), diana = useRef<HTMLElement | null>(null), sigue = useRef(alAvanzar), modoYa = useRef(modo); sigue.current = alAvanzar; modoYa.current = modo

  // ——— Llegar a un paso ———
  async function da(q: Paso, vivo: () => boolean, previa = false) {
    if (q.ir) { ir(q.ir); await espera(120) }
    if (!q.haz) return true
    const e = await aguarda(q.en!, q.opcional ? 1200 : 7000, vivo); if (!e) return !!q.opcional
    if (previa && q.hasta && busca(q.hasta)) return true // en ancho ya está abierto: pulsar lo cerraría
    for (let i = 0; i < (q.veces ?? 1); i++) { const x = busca(q.en!); if (x) actua(q, x); await espera(70) }
    if (q.hasta) return !!(await aguarda(q.hasta, 7000, vivo))
    await espera(60); return true
  }
  async function salta(hasta: number, limpia: boolean) {
    const yo = ++turno.current, vivo = () => yo === turno.current; ponFase('prepara'); ponMal(''); diana.current = null
    if (limpia && repone) await repone()
    if (repone) for (const [i, q] of [...(l.previa ?? []), ...l.pasos.slice(0, hasta)].entries()) { if (!vivo()) return; if (!await da(q, vivo, i < (l.previa?.length ?? 0))) break }
    if (vivo()) entraEn(hasta)
  }
  function entraEn(n: number) {
    ponPista(false); while (modoYa.current === 'examen' && l.pasos[n] && !l.pasos[n]!.haz && !l.pasos[n]!.pregunta) { const r = l.pasos[n]!.ir; if (r) ir(r); n++ }
    if (n >= l.pasos.length) { ++turno.current; diana.current = null; ponFase('fin'); alAcabar?.(modoYa.current === 'examen' && !cuenta.current); return }
    const yo = ++turno.current, vivo = () => yo === turno.current, q = l.pasos[n]!; ponK(n); ponMal(''); ponQuedan(q.veces ?? 1); sigue.current?.(n)
    if (q.ir) ir(q.ir)
    if (!q.en) { diana.current = null; ponFase('paso'); return }
    void aguarda(q.en, q.opcional ? 1200 : 7000, vivo).then((e) => {
      if (!vivo()) return
      if (!e) { if (q.opcional) entraEn(n + 1); else { diana.current = null; ponFase('perdido') } return }
      const b = e.getBoundingClientRect(), alto = innerHeight; if (modoYa.current !== 'examen') e.scrollIntoView({ block: b.height > alto * 0.5 ? 'start' : 'center', inline: 'nearest', behavior: motor.quieto ? 'auto' : 'smooth' })
      diana.current = e; if (__DEMO__) ((window as { __pasos?: string[] }).__pasos ??= []).push(`${l.id} ${n + 1}: ${llano(nombre(e)).slice(0, 44)} <${e.tagName.toLowerCase()}>`); ponFase('paso')
    })
  }
  useEffect(() => { document.body.append(host); void salta(Math.min(paso, l.pasos.length - 1), false); return () => { turno.current = -1; host.remove() } }, []) // eslint-disable-line

  // ——— Quien aprende hace el paso ———
  const hecho = (n: number) => { ponFase('bien'); const yo = turno.current; setTimeout(() => { if (yo === turno.current) entraEn(n + 1) }, motor.quieto ? 60 : 320) }
  useEffect(() => {
    if (fase !== 'paso' || !p) return
    const dentro = (e: Event) => { const x = e.target as Node; return host.contains(x) ? 'carta' : diana.current?.contains(x) ? 'diana' : 'fuera' }
    const guarda = (e: Event) => {
      if (mano.sola) return
      const d = dentro(e); if (d === 'carta') return
      if (d === 'diana' && p.haz && modo !== 'demo') return
      e.preventDefault(); e.stopPropagation()
      if (e.type === 'click' && modo === 'examen' && (e.target as Element).closest?.('button, a, input, select, summary')) { ponFallos((n) => n + 1); ponMal('No es ahí. Vuelve a leer la consigna.') }
      if (e.type === 'click' && modo === 'guia' && p.haz) foco.current?.animate([{ outlineOffset: '0px' }, { outlineOffset: '9px' }, { outlineOffset: '0px' }], { duration: 420, easing: 'ease-out' })
    }
    let faltan = p.veces ?? 1; const n = k
    const pulsa = (e: Event) => { if (mano.sola || modo === 'demo' || p.haz !== 'pulsa' || dentro(e) !== 'diana') return; if (--faltan > 0) return ponQuedan(faltan); const yo = turno.current; setTimeout(() => { if (yo !== turno.current) return; if (!p.hasta) return hecho(n); void aguarda(p.hasta, 8000, () => yo === turno.current).then((x) => { if (yo === turno.current) { if (x) hecho(n); else ponFase('perdido') } }) }, 0) }
    const escribe = (e: Event) => { if (mano.sola || modo === 'demo' || !p.haz || p.haz === 'pulsa' || dentro(e) !== 'diana') return; const x = e.target as HTMLElement; if ('escribe' in p.haz && p.haz.libre) return; if (cumple(p, x)) { ponMal(''); hecho(n) } }
    const suelta = (e: Event) => { if (modo === 'demo' || !p.haz || p.haz === 'pulsa' || dentro(e) !== 'diana') return; const x = e.target as HTMLInputElement; if (x.value && !cumple(p, x)) ponMal('elige' in p.haz ? `Para esta práctica, elige «${p.haz.elige}».` : `Has puesto ${conComa(x.value)}. Para esta práctica, escribe ${conComa(p.haz.escribe)}.`) }
    for (const t of ['pointerdown', 'click', 'touchend'] as const) addEventListener(t, guarda, { capture: true, passive: false })
    addEventListener('click', pulsa, true); addEventListener('input', escribe, true); addEventListener('change', escribe, true); addEventListener('change', suelta, true); addEventListener('focusout', suelta, true)
    return () => { for (const t of ['pointerdown', 'click', 'touchend'] as const) removeEventListener(t, guarda, true); removeEventListener('click', pulsa, true); removeEventListener('input', escribe, true); removeEventListener('change', escribe, true); removeEventListener('change', suelta, true); removeEventListener('focusout', suelta, true) }
  }, [fase, k, modo]) // eslint-disable-line

  // ——— Lo hace la app sola ———
  async function solo(n: number) {
    const q = l.pasos[n]!, yo = turno.current, vivo = () => yo === turno.current
    if (q.haz && q.haz !== 'pulsa' && 'escribe' in q.haz && !motor.quieto) { const e = diana.current; if (e && q.haz.escribe.length < 12) for (let i = 1; i < q.haz.escribe.length && vivo(); i++) { actua({ ...q, haz: { escribe: q.haz.escribe.slice(0, i) } }, e); await espera(110) } }
    if (vivo() && await da({ ...q, ir: undefined }, vivo) && vivo()) entraEn(n + 1); else if (vivo()) ponFase('perdido')
  }
  useEffect(() => {
    if (modo !== 'demo' || fase !== 'paso' || quieta || !p) return
    const e = diana.current, d = dedo.current, v = VELOCIDADES[vel]!; let toca = 0
    const t = setTimeout(() => { if (p.haz && e) { d?.animate([{ scale: '1' }, { scale: '0.72' }, { scale: '1' }], { duration: 300 }); toca = window.setTimeout(() => void solo(k), motor.quieto ? 0 : 220) } else entraEn(k + 1) }, (window as { __prisa?: number }).__prisa ?? (lee(p) + (p.pregunta ? 1600 : 0)) / v)
    return () => { clearTimeout(t); clearTimeout(toca) }
  }, [modo, fase, quieta, k, vel]) // eslint-disable-line

  // ——— Foco y carta siguen al elemento: al desplazar, al girar el móvil, al abrirse el teclado ———
  useLayoutEffect(() => {
    let id = 0, x = 0, y = 0, w = 0, h = 0, puesto = false, mira = 0
    const paso = (t: number) => {
      id = requestAnimationFrame(paso)
      const padre = encima() ?? document.body; if (host.parentElement !== padre) padre.append(host); if (!host.matches(':popover-open')) host.showPopover()
      const f = foco.current, c = carta.current, d = dedo.current; if (!f || !c) return
      if (diana.current && !diana.current.isConnected || t - mira > 600) { mira = t; if (fase === 'paso' && p?.en) { const e = busca(p.en); if (e) diana.current = e } }
      const e = fase === 'paso' || fase === 'bien' ? diana.current : null, vv = visualViewport, V = { w: vv?.width ?? innerWidth, h: vv?.height ?? innerHeight, y: vv?.offsetTop ?? 0 }, ancho = innerWidth >= 900
      const b = e?.isConnected ? e.getBoundingClientRect() : null
      f.style.opacity = b && !ciega ? '1' : '0'; host.toggleAttribute('data-sin', !b && !(ciega && fase === 'paso' && !p?.pregunta))
      let D = { x: V.w / 2, y: V.h / 2, w: 0, h: 0 }
      // lo que es más alto que la pantalla se recorta entre la cabecera y el menú, que no son lo que se explica
      const dentro = b && !e!.closest('.cabecera-app, .nav, dialog') ? e!.closest('.cuerpo-hoja') : null, top = dentro ? Math.max(4, ...[...document.querySelectorAll('.app > .vistas, .sujeto > .vistas, .cabecera-app')].map((q) => q.getBoundingClientRect().bottom)) : 4, fondo = dentro && !ancho ? Math.min(innerHeight - 4, (document.querySelector('.nav')?.getBoundingClientRect().top ?? innerHeight) - 4) : innerHeight - 4
      if (b) { const m = e!.matches('input, textarea, select') ? 11 : 6, x0 = Math.max(4, b.left - m), y0 = Math.max(Math.min(top, b.bottom), b.top - m); D = { x: x0, y: y0, w: Math.min(innerWidth - 4, b.right + m) - x0, h: Math.min(Math.max(fondo, b.top), b.bottom + m) - y0 } }
      const q = !puesto || motor.quieto ? 1 : 0.24, va = (a: number, z: number) => Math.abs(z - a) < 0.6 ? z : a + (z - a) * q
      if (b) { x = va(x, D.x); y = va(y, D.y); w = va(w, D.w); h = va(h, Math.max(0, D.h)); puesto = true; f.style.transform = `translate(${x}px, ${y}px)`; f.style.width = w + 'px'; f.style.height = h + 'px'; if (d) d.style.transform = `translate(${x + Math.min(w / 2, w - 14)}px, ${y + Math.min(h / 2, 120)}px)` }
      // la carta va al lado con más sitio y nunca encima de lo que hay que tocar
      const cw = c.offsetWidth, ch = c.offsetHeight, bajo = V.y + V.h, sep = 16; let cx = (V.w - cw) / 2, cy = bajo - ch - 14, lado = ''
      if (b && h > 0) {
        const arriba = y - V.y, abajo = bajo - (y + h)
        const cabe = V.w - (x + w) > cw + sep * 2 || x > cw + sep * 2
        if (ancho || V.h < 520 && cabe) {
          if (V.w - (x + w) > cw + sep * 2) { cx = x + w + sep; cy = y + h / 2 - ch / 2; lado = 'i' } else if (x > cw + sep * 2) { cx = x - cw - sep; cy = y + h / 2 - ch / 2; lado = 'd' }
          else if (abajo > ch + sep * 2) { cx = x + w / 2 - cw / 2; cy = y + h + sep; lado = 's' } else if (arriba > ch + sep * 2) { cx = x + w / 2 - cw / 2; cy = y - ch - sep; lado = 'n' } else { cx = V.w - cw - 24; cy = bajo - ch - 24 }
        } else if (abajo >= ch + sep || abajo >= arriba) { cy = Math.min(bajo - ch - 10, Math.max(y + h + sep, bajo - ch - 90)); lado = abajo >= ch + sep ? 's' : '' } else { cy = Math.max(V.y + 10, Math.min(y - ch - sep, V.y + 74)); lado = 'n' }
      } else if (ancho) cy = V.y + V.h / 2 - ch / 2
      c.style.transform = `translate(${Math.round(Math.max(10, Math.min(V.w - cw - 10, cx)))}px, ${Math.round(Math.max(V.y + 8, Math.min(bajo - ch - 8, cy)))}px)`; c.dataset.lado = lado; c.style.setProperty('--punta', Math.max(22, Math.min((lado === 's' || lado === 'n' ? cw : ch) - 22, lado === 's' || lado === 'n' ? x + w / 2 - cx : y + h / 2 - Math.max(V.y + 8, Math.min(bajo - ch - 8, cy)))) + 'px'); c.style.visibility = 'visible'
    }
    id = requestAnimationFrame(paso); return () => cancelAnimationFrame(id)
  }, [fase, k, ciega]) // eslint-disable-line
  // con la carta ya medida, se mueve la hoja hasta que lo que hay que tocar queda libre: en apaisado, con zoom o con letra grande no basta con centrarlo
  useEffect(() => {
    if (fase !== 'paso' || !p?.en || examen) return
    const z = setTimeout(() => {
      const e = diana.current, c = carta.current; if (!e?.isConnected || !c || innerWidth >= 900) return
      let s = e.parentElement; while (s && !(/auto|scroll/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight + 4)) s = s.parentElement
      const b = e.getBoundingClientRect(), q = c.getBoundingClientRect(), pisa = Math.min(b.bottom + 8, q.bottom) - Math.max(b.top - 8, q.top) > 0 && Math.min(b.right, q.right) - Math.max(b.left, q.left) > 0; if (!s || !pisa) return
      const bajo = visualViewport ? visualViewport.offsetTop + visualViewport.height : innerHeight, tope = s.getBoundingClientRect().top + 12, baja = b.bottom + 26 - (bajo - q.height), queda = s.scrollHeight - s.clientHeight - s.scrollTop
      if (b.top - baja > tope && queda >= baja) s.scrollBy({ top: baja, behavior: 'instant' }); else { const sube = q.height + 34 - b.top; if (s.scrollTop >= sube && b.bottom + sube < bajo) s.scrollBy({ top: -sube, behavior: 'instant' }); else s.scrollBy({ top: Math.min(queda, Math.max(0, b.top - tope)), behavior: 'instant' }) }
    }, motor.quieto ? 60 : 430); return () => clearTimeout(z)
  }, [fase, k]) // eslint-disable-line
  // quien usa teclado o lector va directo a lo que toca; en el móvil no se abre el teclado sin pedirlo
  useEffect(() => { if (fase === 'paso' && modo !== 'demo' && matchMedia('(pointer: fine)').matches) (p?.haz && !examen ? diana.current : carta.current?.querySelector<HTMLElement>('.principal, .academia-op button'))?.focus({ preventScroll: true }) }, [fase, k]) // eslint-disable-line

  const empieza = (m: Modo) => { ponModo(m); modoYa.current = m; ponFallos(0); ponPistas(0); void salta(0, true) }
  const total = l.pasos.length, demo = modo === 'demo', haz = p?.haz && p.haz !== 'pulsa' ? p.haz : null, atras = () => repone ? void salta(k - 1, true) : entraEn(k - 1)
  return createPortal(<>
    <div className="academia-foco" ref={foco} aria-hidden="true" />
    {demo && <div className="academia-dedo" ref={dedo} aria-hidden="true"><i /></div>}
    <div className="academia-carta" ref={carta} role="dialog" aria-label={l.t} data-fase={fase} data-leccion={l.id} data-paso={k + 1} onMouseDown={(e) => { /* tocar la carta no saca de la casilla: al salir se corrige lo escrito, la carta crece y el toque caería en otro sitio */ if (!(e.target as HTMLElement).closest('audio, input')) e.preventDefault() }}>
      <div className="academia-cab"><span className="crece"><b>{l.t}</b><small>{fase === 'fin' ? 'Lección terminada' : examen ? `Sin ayudas, ${k + 1} de ${total}` : `${k + 1} de ${total}`}{repone && '. Práctica con datos ficticios'}</small></span>
        <button type="button" className="academia-x" aria-label={repone ? 'Salir de la práctica' : 'Cerrar la explicación'} onClick={cerrar}><Trazo n="cerrar" /></button></div>
      <div className="academia-barra" role="progressbar" aria-label="Avance" aria-valuemin={0} aria-valuemax={total} aria-valuenow={fase === 'fin' ? total : k}><i style={{ width: `${(fase === 'fin' ? 1 : k / total) * 100}%` }} /></div>
      <div className="academia-dice" aria-live="polite">
        {fase === 'prepara' ? <p className="suave">Preparando la práctica</p> : fase === 'fin' ? <>{examen ? <p><b>{fallos || pistas ? [fallos && `${fallos} ${fallos === 1 ? 'fallo' : 'fallos'}`, pistas && `${pistas} ${pistas === 1 ? 'pista' : 'pistas'}`].filter(Boolean).join(' y ') : 'Sin fallos ni pistas'}.</b> {fallos + pistas > 2 ? 'Repasa la versión guiada y vuelve a intentarlo.' : 'Dominas esta tarea.'}</p> : !repone && <p>Eso es todo lo que hay en esta pantalla.</p>}{l.criterio && <p><b>Criterio.</b> {l.criterio}</p>}{l.error && <p><b>Error habitual.</b> {l.error}</p>}{repone && !examen && !l.criterio && !l.error && <p>Lección completada.</p>}</>
          : fase === 'perdido' ? <p>Esto ha cambiado de sitio mientras practicabas. Vuelve a colocarte y sigue.</p>
          : <><p>{p?.t}</p>{p?.voz && <VozCorta key={k} audio={p.voz} nombre="Explicación con voz" />}{p?.pq && !examen && <p className="academia-pq">{p.pq}</p>}{haz && 'escribe' in haz && <p className="academia-pide">{haz.libre ? 'Escribe lo que quieras' : <>Escribe <b>{conComa(haz.escribe)}</b></>}</p>}{haz && 'elige' in haz && <p className="academia-pide">Elige <b>{haz.elige}</b></p>}{(p?.veces ?? 1) > 1 && !demo && quedan > 0 && <p className="academia-pide">{quedan === 1 ? 'Una vez más' : `Quedan ${quedan}`}</p>}</>}
        {fase === 'paso' && p?.pregunta && <Pregunta key={l.id + k} q={p.pregunta} demo={demo} bien={() => entraEn(k + 1)} />}
        {mal && <p className="academia-mal" role="alert">{mal}</p>}
      </div>
      {fase === 'fin' ? <div className="academia-pie">{siguiente && <button type="button" className="boton principal" onClick={siguiente.hacer}>Siguiente: {siguiente.t}</button>}{repone && !examen && l.pasos.some((q) => q.haz) && <button type="button" className="boton" onClick={() => empieza('examen')}>Hacerlo sin ayudas</button>}{repone && <button type="button" className="boton" onClick={() => empieza('guia')}>{demo ? 'Hacerlo yo, con guía' : 'Repetir con guía'}</button>}{explorar && <button type="button" className="boton" onClick={explorar}>Explorar por mi cuenta</button>}<button type="button" className={'boton' + (siguiente ? '' : ' principal')} onClick={cerrar}>Volver a la app</button></div>
        : fase === 'perdido' ? <div className="academia-pie"><button type="button" className="boton principal" onClick={() => void salta(k, true)}>Colocarme aquí</button><button type="button" className="boton" onClick={() => entraEn(k + 1)}>Saltar este paso</button></div>
        : fase !== 'prepara' && <div className="academia-pie">
          <button type="button" className="boton redondo" aria-label="Paso anterior" disabled={!k} onClick={atras}><Trazo n="atras" /></button>
          {demo ? <><button type="button" className="boton redondo" aria-label={quieta ? 'Reproducir' : 'Pausar'} onClick={() => ponQuieta(!quieta)}><Trazo n={quieta ? 'delante' : 'pausa'} /></button><button type="button" className="boton redondo" aria-label={`Velocidad, ahora ${VELOCIDADES[vel]}`} onClick={() => ponVel((vel + 1) % 3)}>{String(VELOCIDADES[vel]).replace('.', ',')}×</button><button type="button" className="boton crece" onClick={() => { ponQuieta(false); ponModo('guia') }}>Ahora yo</button></>
            : !p?.haz && !p?.pregunta ? <button type="button" className="boton principal crece" onClick={() => entraEn(k + 1)}>{k + 1 === total ? 'Entendido' : 'Seguir'}</button>
            : haz && 'escribe' in haz && haz.libre ? <button type="button" className="boton principal crece" onClick={() => { const e = diana.current; if (e && cumple(p!, e)) entraEn(k + 1); else ponMal('Escribe algo para seguir. Es una práctica: no lo lee nadie.') }}>Seguir</button>
            : ciega && p?.haz ? <button type="button" className="boton crece" onClick={() => { ponPista(true); ponPistas(pistas + 1); diana.current?.scrollIntoView({ block: 'center', behavior: motor.quieto ? 'auto' : 'smooth' }) }}>Pista</button>
            : <button type="button" className="boton crece" onClick={() => p?.haz ? void solo(k) : entraEn(k + 1)}>{p?.haz ? 'Hazlo por mí' : 'Saltar'}</button>}
        </div>}
    </div>
  </>, host)
}
function Pregunta({ q, demo, bien }: { q: NonNullable<Paso['pregunta']>; demo: boolean; bien: () => void }) {
  const [r, pon] = useState<number | null>(demo ? q.bien : null)
  return <div className="academia-op" role="group" aria-label="Respuestas">{q.op.map((o, i) => <button type="button" className="boton" key={o} aria-pressed={r === i} onClick={() => pon(i)}>{o}</button>)}{r !== null && <p role="status">{r === q.bien ? 'Eso es. ' : 'Casi. '}{q.porque}</p>}{r === q.bien && !demo && <button type="button" className="boton principal" onClick={bien}>Seguir</button>}</div>
}
