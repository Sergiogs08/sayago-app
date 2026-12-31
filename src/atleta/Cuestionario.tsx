import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Redirect, useLocation } from 'wouter'
import { DIAS, hoy } from '../dominio/fechas.ts'
import { BUSCA, GRUPOS_M, type Busca } from '../dominio/borrador.ts'
import type { Grupo, Inicial } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Fecha, Lamina, Numero, Segmento } from '../ui/piezas.tsx'
import { sonar } from '../ui/sonido.ts'
import { Trazo } from '../ui/iconos.tsx'

type P = { v: Inicial; pon: (c: Partial<Inicial>) => void }
type Texto = 'meta' | 'material' | 'gusta' | 'evita' | 'lesiones' | 'salud' | 'alergias' | 'noCome' | 'mas'
const Campo = ({ v, pon, k, t, ej, max = 500 }: P & { k: Texto; t: string; ej?: string; max?: number }) => <label className="campo"><span>{t}</span><textarea value={v[k] ?? ''} maxLength={max} placeholder={ej} onChange={(e) => pon({ [k]: e.target.value || undefined })} /></label>
const Opcion = <T extends string>({ v, op, elegir, nombre }: { v?: T; op: readonly (readonly [T, string, string])[]; elegir: (v: T) => void; nombre: string }) => <div className="opciones" role="group" aria-label={nombre}>{op.map(([id, t, q]) => <button key={id} type="button" aria-pressed={v === id} onClick={() => elegir(id)}><b>{t}</b><span className="suave chica">{q}</span></button>)}</div>
const BUSCA_Q: Record<Busca, string> = { perder: 'Bajar grasa sin perder fuerza.', ganar: 'Subir masa muscular.', mantener: 'Seguir bien, con energía y sin complicarte.', fuerza: 'Levantar más en los básicos.', oposicion: 'Pruebas físicas: bombero, policía, militar…' }
const ANO = +hoy().slice(0, 4)

/** Cada paso: pregunta, qué falta para poder seguir, y sus campos */
const PASOS: { t: string; q: string; falta?: (v: Inicial) => boolean; ver: (p: P) => ReactNode }[] = [
  { t: '¿Qué quieres conseguir?', q: 'Elige lo principal y cuéntalo. Cuanto más concreto, mejor saldrá tu plan.', falta: (v) => !v.meta?.trim() || !v.busca, ver: (p) => <><Opcion nombre="Qué buscas" v={p.v.busca} elegir={(busca) => p.pon({ busca })} op={(Object.keys(BUSCA) as Busca[]).map((k) => [k, BUSCA[k], BUSCA_Q[k]] as const)} /><Campo {...p} k="meta" max={300} t="Cuéntalo con tus palabras" ej="Ganar espalda, verme mejor para la boda de mi hermana…" /><Fecha etiqueta="¿Hay una fecha? Si no, déjala vacía" v={p.v.para ?? ''} min={hoy()} alCambiar={(para) => p.pon({ para: para || undefined })} /></> },
  { t: '¿Cuánto llevas entrenando?', q: 'Cuenta solo el tiempo que has sido constante.', falta: (v) => !v.experiencia, ver: ({ v, pon }) => <Opcion nombre="Experiencia" v={v.experiencia} elegir={(experiencia) => pon({ experiencia })} op={[['nada', 'Empiezo ahora', 'Nunca he entrenado con pesas de forma seguida.'], ['menos1', 'Menos de un año', 'Conozco las máquinas y algún ejercicio básico.'], ['de1a3', 'De uno a tres años', 'Entreno con regularidad y sé lo que levanto.'], ['mas3', 'Más de tres años', 'He seguido programas y controlo la técnica.']] as const} /> },
  { t: '¿Qué días puedes entrenar?', q: 'Marca los que puedes cumplir casi siempre, no los ideales.', falta: (v) => !v.dias?.length || !v.minutos, ver: ({ v, pon }) => <>
    <div className="dias-semana" role="group" aria-label="Días">{DIAS.map((n, i) => { const k = i + 1, si = !!v.dias?.includes(k); return <button key={n} type="button" aria-pressed={si} aria-label={n} onClick={() => pon({ dias: (si ? v.dias!.filter((q) => q !== k) : [...(v.dias ?? []), k]).sort() })}>{n.slice(0, 3)}</button> })}</div>
    <div className="pila junta"><h2>¿Cuánto tiempo cada día?</h2><Segmento nombre="Minutos" v={String(v.minutos ?? '')} op={[['45', '45 min'], ['60', '1 h'], ['75', '1 h 15'], ['90', '1 h 30']]} alCambiar={(q) => pon({ minutos: +q })} /></div></> },
  { t: '¿Dónde entrenas?', q: 'Así tu rutina solo llevará lo que tienes a mano.', falta: (v) => !v.lugar, ver: (p) => <><Opcion nombre="Lugar" v={p.v.lugar} elegir={(lugar) => p.pon({ lugar })} op={[['gimnasio', 'En un gimnasio', 'Con máquinas, poleas y peso libre.'], ['casa', 'En casa', 'Con lo que tenga.'], ['ambos', 'En los dos sitios', 'Depende del día.']] as const} />{p.v.lugar && <Campo {...p} k="material" t={p.v.lugar === 'gimnasio' ? '¿Qué gimnasio es, o qué le falta?' : '¿Qué material tienes?'} ej={p.v.lugar === 'gimnasio' ? 'No tiene jaula para sentadilla' : 'Mancuernas hasta 20 kg y un banco'} />}</> },
  { t: 'Lesiones y molestias', q: 'Si no tienes, sigue. Solo lo lee tu preparador.', ver: (p) => <><Campo {...p} k="lesiones" t="¿Te duele algo, o te has lesionado?" ej="El hombro derecho al empujar por encima de la cabeza" /><Campo {...p} k="salud" max={450} t="¿Algo de salud que deba saber?" ej="Enfermedades, medicación, embarazo, operaciones" /><p className="suave chica">SAYAGO no sustituye a tu médico. Si tienes una enfermedad o un dolor que no se va, consúltalo antes de empezar.</p></> },
  { t: '¿Qué te gusta y qué no?', q: 'Un plan que te gusta se cumple.', ver: (p) => <><div className="pila junta"><h2>¿Qué quieres mejorar antes?</h2><p className="suave chica">Hasta tres. Si te da igual, no marques nada.</p><div className="filtros" role="group" aria-label="Qué quieres mejorar antes">{(Object.keys(GRUPOS_M) as Grupo[]).map((g) => { const si = !!p.v.prioridades?.includes(g); return <button key={g} type="button" aria-pressed={si} disabled={!si && (p.v.prioridades?.length ?? 0) >= 3} onClick={() => { const n = si ? p.v.prioridades!.filter((q) => q !== g) : [...(p.v.prioridades ?? []), g]; p.pon({ prioridades: n.length ? n : undefined }) }}>{GRUPOS_M[g].t}</button> })}</div></div><Campo {...p} k="gusta" t="Ejercicios que te gustan" ej="Dominadas, prensa" /><Campo {...p} k="evita" t="Ejercicios que no quieres hacer" ej="Burpees, sentadilla con barra" /></> },
  { t: 'Tu alimentación', q: 'Para montar la dieta sobre tu día, no al revés.', falta: (v) => !v.comidas, ver: (p) => <>
    <div className="pila junta"><h2>¿Cuántas comidas haces al día?</h2><Segmento nombre="Comidas al día" v={String(p.v.comidas ?? '')} op={[['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6']]} alCambiar={(q) => p.pon({ comidas: +q })} /></div>
    <div className="pila junta"><h2>¿A qué hora entrenas?</h2><Segmento nombre="Hora de entreno" v={p.v.horario ?? ''} op={[['mañana', 'Mañana'], ['mediodía', 'Mediodía'], ['tarde', 'Tarde'], ['noche', 'Noche']]} alCambiar={(q) => p.pon({ horario: q as Inicial['horario'] })} /></div>
    <Campo {...p} k="alergias" t="Alergias e intolerancias" ej="Lactosa" /><Campo {...p} k="noCome" t="Lo que no comes o no te gusta" ej="Pescado azul, coliflor" /></> },
  { t: 'Tu día a día', q: 'Sirve para calcular cuánto necesitas comer.', falta: (v) => !v.trabajo || !v.peso || v.peso < 25 || !v.alturaCm || v.alturaCm < 100 || !v.nacimiento || v.nacimiento < 1920, ver: ({ v, pon }) => <>
    <div className="pila junta"><h2>¿Cómo es tu trabajo?</h2><Segmento nombre="Trabajo" v={v.trabajo ?? ''} op={[['sentado', 'Sentado'], ['de pie', 'De pie'], ['físico', 'Físico']]} alCambiar={(q) => pon({ trabajo: q as Inicial['trabajo'] })} /></div>
    <div className="rejilla"><label className="campo"><span>Peso de hoy (kg)</span><Numero v={v.peso ?? null} dec={1} max={350} alCambiar={(n) => pon({ peso: n ?? undefined })} /></label><label className="campo"><span>Altura (cm)</span><Numero v={v.alturaCm ?? null} dec={0} max={230} alCambiar={(n) => pon({ alturaCm: n ?? undefined })} /></label><label className="campo"><span>Año de nacimiento</span><Numero v={v.nacimiento ?? null} dec={0} max={ANO - 18} alCambiar={(n) => pon({ nacimiento: n ?? undefined })} /></label></div>
    <div className="pila junta"><h2>¿Cuántas horas duermes?</h2><Segmento nombre="Horas de sueño" v={String(v.sueno ?? '')} op={[['5', '5 o menos'], ['6', '6'], ['7', '7'], ['8', '8 o más']]} alCambiar={(q) => pon({ sueno: +q })} /></div>
    <div className="pila junta"><h2>¿Con qué baremo medimos tu fuerza?</h2><p className="suave chica">Solo sirve para tus rangos. Puedes dejarlo sin elegir.</p><Segmento nombre="Baremo de fuerza" v={v.sexo ?? ''} op={[['hombre', 'Hombre'], ['mujer', 'Mujer']]} alCambiar={(q) => pon({ sexo: q as Inicial['sexo'] })} /></div></> },
  { t: '¿Algo más?', q: 'Lo que otros planes no tuvieron en cuenta, un viaje, tus dudas. Si no hay nada, envíalo.', ver: (p) => <Campo {...p} k="mas" max={1000} t="Para tu preparador" /> },
]
const limpio = (v: Inicial): Inicial => { const r = { ...v } as Record<string, unknown>; delete r.id; if ((v.alturaCm ?? 100) < 100) delete r.alturaCm; if ((v.peso ?? 25) < 25) delete r.peso; if ((v.nacimiento ?? 1920) < 1920) delete r.nacimiento; return r as Inicial }

/** Una pregunta por pantalla; la barra dice cuánto queda. Se guarda en cada paso y se puede dejar a medias. */
export function Cuestionario() {
  const { d, x } = useSujeto(), [, ir] = useLocation(), { avisarEnvio } = useMarco(), [v, ponV] = useState<Inicial>(x.inicial ?? {}), [ocupado, ponO] = useState(false)
  const [n, ponN] = useState(() => { if (!x.inicial || x.inicial.enviada) return 0; const q = PASOS.findIndex((p) => p.falta?.(x.inicial!)); return q < 0 ? PASOS.length - 1 : q })
  const p = PASOS[n]!, ult = n === PASOS.length - 1, tit = useRef<HTMLHeadingElement>(null), primera = useRef(true), falta = PASOS.findIndex((q) => q.falta?.(v))
  useEffect(() => { if (primera.current) { primera.current = false; return } document.querySelector('.cuerpo-hoja')?.scrollTo({ top: 0 }); tit.current?.focus({ preventScroll: true }) }, [n])
  if (!d.ampliado(x.id)) return <Redirect to="/permiso" replace />
  const guarda = (c: Partial<Inicial> = {}) => d.guardar('inicial', `${x.id}:inicial`, x.id, limpio({ ...v, ...c }))
  const sigue = async () => {
    if (!ult) { sonar('marca'); void guarda(); return ponN(n + 1) }
    if (falta >= 0) return ponN(falta)
    ponO(true); if (await guarda({ enviada: new Date().toISOString() })) { sonar('ejercicio'); avisarEnvio('Enviado. Tu preparador ya puede hacer tu plan.'); ir('/hoy') } else ponO(false)
  }
  return (
    <Lamina titulo="Cuestionario inicial" ancho={640}><div className="pila"><header className="pila junta"><div className="avance-cuest" role="progressbar" aria-label="Avance del cuestionario" aria-valuemin={1} aria-valuemax={PASOS.length} aria-valuenow={n + 1}><i style={{ width: `${((n + 1) / PASOS.length) * 100}%` }} /></div><p className="pista num">Pregunta {n + 1} de {PASOS.length}</p><h1 className="medio" ref={tit} tabIndex={-1}>{p.t}</h1><p className="suave">{p.q}</p></header>
      <form className="pila ancha" onSubmit={(e) => { e.preventDefault(); void sigue() }}>
        <div className="pila" key={n}>{p.ver({ v, pon: (c) => ponV((q) => ({ ...q, ...c })) })}</div>
        <div className="fila">{n > 0 && <button type="button" className="boton redondo" aria-label="Pregunta anterior" onClick={() => { void guarda(); ponN(n - 1) }}><Trazo n="atras" /></button>}<button className="boton principal crece" disabled={ocupado || !!p.falta?.(v)}>{ult ? falta >= 0 ? 'Completar lo que falta' : x.inicial?.enviada ? 'Enviar los cambios' : 'Enviar' : 'Siguiente'}</button></div>
        <Link href="/hoy" className="enlace" style={{ justifySelf: 'center' }} onClick={() => { void guarda() }}>Seguir en otro momento</Link>
      </form></div>
    </Lamina>
  )
}
export const PREGUNTAS = PASOS.length
