import { lazy, Suspense, useEffect, useMemo, useState, type ComponentType } from 'react'
import { Link, Redirect } from 'wouter'
import { corta, hace, hoy, num } from '../../dominio/fechas.ts'
import { elige } from '../../dominio/portada.ts'
import { enPausa } from '../../dominio/pausas.ts'
import { Toma } from '../../ui/Toma.tsx'
import { Barra, Lamina } from '../../ui/piezas.tsx'
import { sonar } from '../../ui/sonido.ts'
import { cerca, prestigioDe, PRESTIGIOS, type Novedad } from '../estado.ts'
import { enPalabras, llevas } from '../forja.ts'
import { FASES } from '../jefes.ts'
import { piezaDe, piezaFirma } from './forjado.ts'
import { Glifo, leeVistos, mayus, Medallon, Placas, ponVistos, useArena } from './piezas.tsx'

const A = () => import('./Salas1.tsx'), B = () => import('./Salas2.tsx'), C = () => import('./Salas3.tsx')
const SALAS: Record<string, ComponentType<{ sub?: string }>> = {
  legacy: lazy(() => A().then((m) => ({ default: m.Legacy }))), forge: lazy(() => A().then((m) => ({ default: m.Forge }))), signature: lazy(() => A().then((m) => ({ default: m.Signature }))), collections: lazy(() => A().then((m) => ({ default: m.Collections }))),
  expeditions: lazy(() => B().then((m) => ({ default: m.Expeditions }))), boss: lazy(() => B().then((m) => ({ default: m.Boss }))), contracts: lazy(() => B().then((m) => ({ default: m.Contracts }))), mastery: lazy(() => B().then((m) => ({ default: m.Mastery }))),
  hall: lazy(() => C().then((m) => ({ default: m.Hall }))), ghost: lazy(() => C().then((m) => ({ default: m.Ghost }))), time: lazy(() => C().then((m) => ({ default: m.TimeMachine }))), evolution: lazy(() => C().then((m) => ({ default: m.Evolution }))), story: lazy(() => C().then((m) => ({ default: m.Story }))),
}
export default function Arena({ que, sub }: { que?: string; sub?: string }) {
  if (!que) return <Inicio />
  const S = SALAS[que]; return S ? <Suspense fallback={<Lamina titulo="Arena"><span /></Lamina>}><S sub={sub} /></Suspense> : <Redirect to="/arena" replace />
}

/** Tarjeta de la carrera: lo que cada persona ha elegido llevar puesto */
export function Tarjeta({ enlace }: { enlace?: boolean }) {
  const { a, estilo, x } = useArena(), p = prestigioDe(a.nivel), foto = estilo.fondo.id === 'grafito' && !!enlace
  // los fondos ganados se respetan; el de serie se viste con el sitio donde entrena
  const cuerpo = <>{foto && <Toma clase="tj-foto" oculta prisa foto={elige(['gimnasio'], { fecha: hoy(), persona: x.id, gusto: 'material' })} />}<span className="tj-titulo">{estilo.titulo.nombre}</span><span className="tj-nivel"><span>Nivel</span><b className="num">{a.nivel}</b></span>{p > 0 && <span className="tj-prestigio">Prestigio {a.prestigio}, {PRESTIGIOS[p]!.toLowerCase()}</span>}<Barra pct={a.en / 10} /><span className="tj-pie num">{a.xp ? `${num(1000 - a.en, 0)} puntos para el ${a.nivel + 1}` : 'Empieza con tu primer entreno'}</span>{estilo.insignias.length > 0 && <span className="tj-insignias">{estilo.insignias.map((m, i) => <Medallon key={m.id} p={piezaDe(m)} t={i ? 58 : 98} />)}</span>}</>
  return enlace ? <Link href="/arena/legacy" className="tarjeta-carrera" data-marco={estilo.marco.id} data-fondo={estilo.fondo.id} aria-label={`${x.ficha.nombre}, ${estilo.titulo.nombre}, nivel ${a.nivel}. Ver tu carrera`}>{cuerpo}</Link> : <div className="tarjeta-carrera" data-marco={estilo.marco.id} data-fondo={estilo.fondo.id}>{cuerpo}</div>
}
const QUE: Record<Novedad['que'], [string, string]> = { medalla: ['Medalla', 'medalla'], jefe: ['Jefe vencido', 'yelmo'], temporada: ['Reliquia', 'brujula'], entorno: ['Gimnasio nuevo', 'gimnasio'], coleccion: ['Colección completa', 'copo'], pieza: ['Pieza oculta', 'interroga'], capitulo: ['Capítulo', 'mapa'], firma: ['De tu preparador', 'firma'], prestigio: ['Prestigio', 'llama'], maestria: ['Técnica validada', 'diana'], nivel: ['Nivel', 'flecha'] }

function Inicio() {
  const { a, x, ref } = useArena(), parado = enPausa(x, ref), hoyC = a.contratos.filter((c) => c.plazo === 'dia' && c.id.includes(ref)), semC = a.contratos.filter((c) => c.plazo === 'semana' && c.id.includes(a.sem.at(-1)?.l ?? '—')), t = a.temporadas.find((q) => q.abierta && !q.f), cap = t?.capitulos.find((c) => !c.f), j = a.jefe
  // La primera vez no se anuncia todo lo que ya había: solo lo que le haya dedicado su preparador
  const [antes] = useState(() => { const v = leeVistos(x.id, 'vistos'), ids = a.novedades.map((n) => n.id); if (!v) { const firmas = a.novedades.filter((n) => n.que === 'firma').map((n) => n.id), base = ids.filter((i) => !firmas.includes(i)); ponVistos(x.id, 'vistos', base); return new Set(base) } return new Set(v) })
  const nuevas = useMemo(() => a.novedades.filter((n) => !antes.has(n.id)), [a, antes]), firma = nuevas.find((n) => n.que === 'firma')
  useEffect(() => { if (nuevas.length) { sonar('record'); ponVistos(x.id, 'vistos', a.novedades.filter((n) => n.id !== firma?.id).map((n) => n.id).concat(firma ? [...antes].filter((i) => i === firma.id) : [])) } }, []) // eslint-disable-line
  const rf = firma && x.reconocimientos.find((r) => 'firma:' + r.id === firma.id), prox = cerca(a)[0], n = a.medallas.filter((m) => m.ya).length, lec = a.h.lecciones?.length ?? 0, meds = a.h.medallas?.length ?? 0, piezasO = a.colecciones.reduce((q, c) => q + c.hechas, 0), sala = a.entornos.findLast((e) => e.ya !== null)!, sig = a.entornos.find((e) => e.ya === null)
  const SAL: [string, string, string, string][] = [
    ['forge', 'medalla', 'Forge', `${n} de ${a.medallas.length} medallas`], ['expeditions', 'mapa', 'Expeditions', t ? `${t.t.nombre}, ${t.hechos} de 5` : 'Las seis temporadas, completas'], ['boss', 'yelmo', 'Personal Boss', j ? `${j.tipo.nombre}, ${j.rotas} de ${j.de}` : a.jefes.length ? `${a.h.jefes?.length ?? 0} vencidos` : 'Llega con tu primer bloque'], ['contracts', 'carta', 'Contracts', `${num(a.contratos.filter((c) => c.f).length, 0)} cumplidos`],
    ['mastery', 'arbol', 'Mastery', `${a.maestria.filter((m) => m.ya).length} de ${a.maestria.length} habilidades`], ['signature', 'firma', 'Signature', meds ? `${meds} ${meds === 1 ? 'medalla firmada' : 'medallas firmadas'}` : 'Las que te dedique tu preparador'], ['hall', 'museo', 'Hall of Fame', 'Tu museo, sala a sala'], ['evolution', 'gimnasio', 'Evolution', sig ? `${sala.nombre}. Siguiente, nivel ${sig.nivel}` : sala.nombre],
    ['ghost', 'fantasma', 'Ghost Mode', 'Tú, contra ti otro día'], ['time', 'tiempo', 'Time Machine', 'Vuelve a cualquier fecha'], ['collections', 'interroga', 'Secret Collections', piezasO ? `${piezasO} piezas encontradas` : 'Hay algo escondido'], ['story', 'libro', 'Athlete Story', 'Tu historia, contada'],
  ]; void lec
  return <Lamina titulo="Arena" arriba heroe={<div className="ar-inicio"><h1 className="oculto">Arena</h1><Tarjeta enlace /></div>}>
    <div className="pila ancha arena">
      {rf?.tipo === 'medalla' && <Link href={'/arena/signature/' + encodeURIComponent(rf.id)} className="entrega"><Medallon p={piezaFirma(rf)} t={92} /><span className="crece"><b>{rf.de} te ha dedicado una medalla</b><span className="suave">{rf.titulo}. Ábrela.</span></span></Link>}
      {nuevas.filter((q) => q.que !== 'firma').length > 0 && <section className="pila junta"><h2>Nuevo desde la última vez</h2><ul className="ar-nuevas">{nuevas.filter((q) => q.que !== 'firma').slice(0, 6).map((q) => <li key={q.id}><Link href={q.ir}><Glifo n={QUE[q.que][1]} /><span><b>{q.nombre}</b><span className="suave chica">{QUE[q.que][0]}</span></span></Link></li>)}</ul></section>}
      <section className="pila"><h2>{parado ? 'En pausa' : 'Hoy'}</h2>
        {parado && <p className="suave">Descansa. Nada se pierde, nada caduca y todo te espera donde lo dejaste.</p>}
        {hoyC.length > 0 && <ul className="contratos">{hoyC.map((c) => <Contrato key={c.id} c={c} />)}</ul>}
        {j && <Link href="/arena/boss" className="franja"><span className="fila entre"><b className="franja-t">{j.tipo.nombre}</b><span className="suave num">{FASES[j.fase]}</span></span><Placas j={j} /><span className="suave chica">{j.fase === 3 ? j.tipo.cae : `${j.de - j.rotas === 1 ? 'Queda una placa' : `Quedan ${j.de - j.rotas} placas`}. Cada semana cumplida rompe una.`}</span></Link>}
        {t && cap && <Link href={'/arena/expeditions/' + t.t.id} className="franja"><span className="fila entre"><b className="franja-t">{cap.nombre}</b><span className="suave num">Capítulo {t.hechos + 1} de 5</span></span>{cap.van.map((q) => <span key={q.q.k} className="fila franja-m"><Barra pct={(q.v / q.q.n) * 100} /><span className="num chica">{q.v} de {q.q.n} {pide(q.q.k, q.q.n)}</span></span>)}</Link>}
        {semC.length > 0 && <Link href="/arena/contracts" className="enlace">Contratos de la semana, {semC.filter((c) => c.f).length} de {semC.length}</Link>}
      </section>
      {prox && <section className="pila junta"><h2>Lo más cercano</h2><Link href="/arena/forge" className="fila-boton"><Medallon p={piezaDe(prox)} ya={false} t={72} /><span className="crece"><b>{prox.nombre}</b><br /><span className="suave chica">{mayus(enPalabras(prox))}. Llevas {llevas(prox)}.</span><Barra pct={(prox.v / prox.meta) * 100} /></span></Link></section>}
      <section className="pila junta"><h2>Salas</h2><ul className="ar-salas">{SAL.map(([r, g, nom, v]) => <li key={r}><Link href={'/arena/' + r}><Glifo n={g} t={26} /><span><b>{nom}</b><span className="suave chica">{v}</span></span></Link></li>)}</ul></section>
      {a.novedades.length > 0 && <section className="pila junta"><h2>Lo último</h2><ul className="lista">{a.novedades.slice(0, 5).map((q) => <li key={q.id}><Link href={q.ir} className="fila-boton"><Glifo n={QUE[q.que][1]} /><span className="crece">{q.nombre}<br /><span className="suave chica">{QUE[q.que][0]}, {hace(q.f, ref)}</span></span><span className="suave num chica">{corta(q.f)}</span></Link></li>)}</ul></section>}
      <p className="suave chica">Tu Arena es privada: solo la ves tú, y tu preparador. No hay clasificaciones ni comparaciones con nadie.</p>
    </div>
  </Lamina>
}
const PIDE: Record<string, [string, string]> = { dias: ['día entrenado', 'días entrenados'], semanas: ['semana cumplida', 'semanas cumplidas'], revisiones: ['revisión', 'revisiones'], lecciones: ['lección', 'lecciones'], noches: ['noche apuntada', 'noches apuntadas'], rir: ['sesión con todo el RIR', 'sesiones con todo el RIR'], fino: ['sesión en su RIR', 'sesiones en su RIR'] }
export const pide = (k: string, n: number) => PIDE[k]?.[n === 1 ? 0 : 1] ?? ''
export function Contrato({ c }: { c: ReturnType<typeof useArena>['a']['contratos'][number] }) {
  const ya = !!c.f, dentro = <><span className="sello" aria-hidden="true">{ya && <Glifo n="visto" t={18} />}</span><span className="crece"><b>{c.titulo}</b><span className="suave chica">{ya ? `Cumplido. +${c.xp}` : c.detalle}</span>{!ya && c.n > 1 && <Barra pct={(c.v / c.n) * 100} />}</span>{!ya && c.n > 1 && <span className="num suave">{c.v} de {c.n}</span>}</>
  return <li data-ya={ya || undefined}>{c.ir && !ya ? <Link href={c.ir}>{dentro}</Link> : <div>{dentro}</div>}</li>
}
