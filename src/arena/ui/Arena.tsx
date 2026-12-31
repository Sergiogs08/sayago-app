import { conPruebas } from '../../dominio/deporte/agenda.ts'
import { RetosPrueba } from './RetosPrueba.tsx'
import { lazy, Suspense, useEffect, useMemo, useState, type ComponentType } from 'react'
import { Link, Redirect } from 'wouter'
import { hace, hoy, num } from '../../dominio/fechas.ts'
import { deArena } from '../../dominio/portada.ts'
import { enPausa } from '../../dominio/pausas.ts'
import { Toma } from '../../ui/Toma.tsx'
import { Barra, Lamina } from '../../ui/piezas.tsx'
import { sonar } from '../../ui/sonido.ts'
import { cerca, prestigioDe, PRESTIGIOS, type Novedad } from '../estado.ts'
import { enPalabras, llevas } from '../forja.ts'
import { GRUPOS, SALA, type Sala } from '../salas.ts'
import { useDetalle } from '../../ui/vista.tsx'
import { piezaDe, piezaFirma } from './forjado.ts'
import { Detalle } from './Detalle.tsx'
import { Firma } from '../../ui/Isotipo.tsx'
import type { Medalla } from '../forja.ts'
import { Cabeza, Glifo, leeVistos, mayus, Medallon, Placas, ponVistos, useArena } from './piezas.tsx'

const A = () => import('./Salas1.tsx'), B = () => import('./Salas2.tsx'), C = () => import('./Salas3.tsx')
const SALAS: Record<string, ComponentType<{ sub?: string }>> = {
  legacy: lazy(() => A().then((m) => ({ default: m.Legacy }))), forge: lazy(() => A().then((m) => ({ default: m.Forge }))), signature: lazy(() => A().then((m) => ({ default: m.Signature }))), collections: lazy(() => A().then((m) => ({ default: m.Collections }))),
  expeditions: lazy(() => B().then((m) => ({ default: m.Expeditions }))), boss: lazy(() => B().then((m) => ({ default: m.Boss }))), contracts: lazy(() => B().then((m) => ({ default: m.Contracts }))), mastery: lazy(() => B().then((m) => ({ default: m.Mastery }))),
  hall: lazy(() => C().then((m) => ({ default: m.Hall }))), ghost: lazy(() => C().then((m) => ({ default: m.Ghost }))), time: lazy(() => C().then((m) => ({ default: m.TimeMachine }))), evolution: lazy(() => C().then((m) => ({ default: m.Evolution }))), story: lazy(() => C().then((m) => ({ default: m.Story }))),
}
export default function Arena({ que, sub }: { que?: string; sub?: string }) {
  if (!que) return <Inicio />
  if (que === 'explorar') return <Explorar />
  const S = SALAS[que]; return S ? <Suspense fallback={<Lamina titulo="Arena"><span /></Lamina>}><S sub={sub} /></Suspense> : <Redirect to="/arena" replace />
}

/** Tarjeta de la carrera: lo que cada persona ha elegido llevar puesto */
export function Tarjeta({ enlace }: { enlace?: boolean }) {
  if (enlace) return <Portada />
  return <TarjetaPuesta />
}
/** La entrada de Arena: el trofeo de la casa en su vitrina, con la luz de la temporada en marcha */
function Portada() {
  const { a, estilo, x } = useArena(), t = a.temporadas.find((q) => q.abierta && !q.f) ?? a.temporadas.at(-1)!, u = `/marca/vitrina-${t.t.id}`
  if (estilo.fondo.id !== 'grafito') return <TarjetaPuesta enlace />
  return <Link href="/arena/legacy" className="ar-portada" data-marco={estilo.marco.id} aria-label={`${x.ficha.nombre}, ${estilo.titulo.nombre}, nivel ${a.nivel}. Ver tu carrera`}>
    <img className="ar-trofeo" src={`${u}-832.webp`} srcSet={`${u}-480.webp 480w, ${u}-832.webp 832w`} sizes="(min-width: 900px) 46vw, 100vw" alt="" width={832} height={1040} fetchPriority="high" draggable={false} />
    <span className="ar-pie"><Firma de="ARENA" /><span className="ar-nivel"><span><small>Nivel</small><b className="num">{a.nivel}</b></span>{estilo.insignias.length > 0 && <span className="ar-insignias">{estilo.insignias.map((m) => <Medallon key={m.id} p={piezaDe(m)} t={62} />)}</span>}</span><Barra pct={a.en / 10} /><span className="ar-dice num"><b>{estilo.titulo.nombre}</b>{a.xp ? `${num(1000 - a.en, 0)} puntos para el ${a.nivel + 1}` : 'Empieza con tu primer entreno'}</span></span></Link>
}
function TarjetaPuesta({ enlace }: { enlace?: boolean }) {
  const { a, estilo, x } = useArena(), p = prestigioDe(a.nivel), foto = estilo.fondo.id === 'grafito' && !!enlace
  // los fondos ganados se respetan; el de serie se viste con el sitio donde entrena
  const cuerpo = <>{foto && <Toma clase="tj-foto" oculta prisa foto={deArena(x.id, hoy())} />}<span className="tj-titulo">{estilo.titulo.nombre}</span><span className="tj-nivel"><span>Nivel</span><b className="num">{a.nivel}</b></span>{p > 0 && <span className="tj-prestigio">Prestigio {a.prestigio}, {PRESTIGIOS[p]!.toLowerCase()}</span>}<Barra pct={a.en / 10} /><span className="tj-pie num">{a.xp ? `${num(1000 - a.en, 0)} puntos para el ${a.nivel + 1}` : 'Empieza con tu primer entreno'}</span>{estilo.insignias.length > 0 && <span className="tj-insignias">{estilo.insignias.map((m, i) => <Medallon key={m.id} p={piezaDe(m)} t={i ? 58 : 98} />)}</span>}</>
  return enlace ? <Link href="/arena/legacy" className="tarjeta-carrera" data-marco={estilo.marco.id} data-fondo={estilo.fondo.id} aria-label={`${x.ficha.nombre}, ${estilo.titulo.nombre}, nivel ${a.nivel}. Ver tu carrera`}>{cuerpo}</Link> : <div className="tarjeta-carrera" data-marco={estilo.marco.id} data-fondo={estilo.fondo.id}>{cuerpo}</div>
}
const QUE: Record<Novedad['que'], [string, string]> = { medalla: ['Medalla', 'medalla'], jefe: ['Desafío superado', 'yelmo'], temporada: ['Temporada completa', 'brujula'], entorno: ['Gimnasio nuevo', 'gimnasio'], coleccion: ['Colección completa', 'copo'], pieza: ['Pieza oculta', 'interroga'], capitulo: ['Capítulo', 'mapa'], firma: ['De tu preparador', 'firma'], prestigio: ['Prestigio', 'llama'], maestria: ['Técnica validada', 'diana'], nivel: ['Nivel', 'flecha'] }

/** Todas las salas, con lo que hay dentro de cada una */
export function Salas() {
  const { a } = useArena(), t = a.temporadas.find((q) => q.abierta && !q.f), j = a.jefe, n = a.medallas.filter((m) => m.ya).length, meds = a.h.medallas?.length ?? 0, piezasO = a.colecciones.reduce((q, c) => q + c.hechas, 0), sala = a.entornos.findLast((e) => e.ya !== null)!, sig = a.entornos.find((e) => e.ya === null)
  const HAY: Record<Sala, string> = {
    forge: `${n} de ${a.medallas.length}`, expeditions: t ? `${t.t.nombre}, ${t.hechos} de 5` : 'Las seis, completas', boss: j ? `${j.tipo.nombre}, ${j.rotas} de ${j.de}` : a.jefes.length ? `${a.h.jefes?.length ?? 0} superados` : 'Llega con tu primer bloque', contracts: ((n) => `${num(n, 0)} ${n === 1 ? 'cumplido' : 'cumplidos'} en total`)(a.contratos.filter((c) => c.f).length),
    mastery: `${a.maestria.filter((m) => m.ya).length} de ${a.maestria.length}`, signature: meds ? `${meds} ${meds === 1 ? 'medalla dedicada' : 'medallas dedicadas'}` : 'Las medallas que te dedique', hall: 'Tus hitos, sala a sala', evolution: sig ? `${sala.nombre}. Cambia en el nivel ${sig.nivel}` : sala.nombre,
    ghost: 'Tú, contra ti otro día', time: 'Cómo estabas en cualquier fecha', collections: piezasO ? `${piezasO} ${piezasO === 1 ? 'pieza encontrada' : 'piezas encontradas'}` : 'Hay algo escondido', story: 'Lo que has vivido, contado', legacy: 'Nivel, títulos y tu resumen',
  }
  return <>{GRUPOS.map(([g, xs]) => <section key={g} className="pila junta"><h2>{g}</h2><ul className="ar-salas">{xs.map(([r, gl]) => <li key={r}><Link href={'/arena/' + r}><Glifo n={gl} t={26} /><span><b>{SALA[r]}</b><span className="suave chica">{HAY[r]}</span></span></Link></li>)}</ul></section>)}</>
}
const Explorar = () => <Lamina titulo="Explorar Arena" arriba heroe={<Cabeza nombre="Explorar Arena" dice="Todo sale de cumplir tu plan. Nada caduca." />}><div className="pila ancha arena"><Salas /></div></Lamina>

/** Las últimas que has ganado, en su estante. Se abren y se giran aquí mismo */
function Estante({ ms }: { ms: Medalla[] }) {
  const [m, pon] = useState<Medalla | null>(null)
  return <section className="pila junta"><div className="fila entre"><h2>Tu vitrina</h2><Link href="/arena/forge" className="enlace">Ver las {ms.length}</Link></div>
    <ul className="estante">{ms.slice(0, 9).map((q) => <li key={q.id}><button type="button" onClick={() => pon(q)} aria-label={`${q.nombre}, girar la medalla`}><Medallon p={piezaDe(q)} t={104} /><span>{q.nombre}</span></button></li>)}</ul>{m && <Detalle m={m} cerrar={() => pon(null)} />}</section>
}
function Inicio() {
  const { a, x, ref } = useArena(), parado = enPausa(x, ref), hoyC = a.contratos.filter((c) => c.plazo === 'dia' && c.id.includes(ref)), semC = a.contratos.filter((c) => c.plazo === 'semana' && c.id.includes(a.sem.at(-1)?.l ?? '—')), t = a.temporadas.find((q) => q.abierta && !q.f), cap = t?.capitulos.find((c) => !c.f), j = a.jefe
  // La primera vez no se anuncia todo lo que ya había: solo lo que le haya dedicado su preparador
  const [antes] = useState(() => { const v = leeVistos(x.id, 'vistos'), ids = a.novedades.map((n) => n.id); if (!v) { const firmas = a.novedades.filter((n) => n.que === 'firma').map((n) => n.id), base = ids.filter((i) => !firmas.includes(i)); ponVistos(x.id, 'vistos', base); return new Set(base) } return new Set(v) })
  const nuevas = useMemo(() => a.novedades.filter((n) => !antes.has(n.id)), [a, antes]), firma = nuevas.find((n) => n.que === 'firma')
  useEffect(() => { if (nuevas.length) { sonar('record'); ponVistos(x.id, 'vistos', a.novedades.filter((n) => n.id !== firma?.id).map((n) => n.id).concat(firma ? [...antes].filter((i) => i === firma.id) : [])) } }, []) // eslint-disable-line
  const rf = firma && x.reconocimientos.find((r) => 'firma:' + r.id === firma.id), prox = cerca(a)[0], { sencilla } = useDetalle(), otras = nuevas.filter((q) => q.que !== 'firma'), ult = otras[0] ?? a.novedades.find((q) => q.que !== 'firma'), sem = a.sem.at(-1), ganadas = a.medallas.filter((q) => q.ya).sort((p, q) => q.ya!.f.localeCompare(p.ya!.f)), accion = hoyC.find((c) => !c.f), hechosSem = semC.filter((c) => c.f).length
  return <Lamina titulo="Arena" arriba heroe={<div className="ar-inicio"><h1 className="oculto">Arena</h1><Tarjeta enlace /></div>}>
    <div className="pila ancha arena">
      {rf?.tipo === 'medalla' && <Link href={'/arena/signature/' + encodeURIComponent(rf.id)} className="entrega"><Medallon p={piezaFirma(rf)} t={92} /><span className="crece"><b>{rf.de} te ha dedicado una medalla</b><span className="suave">{rf.titulo}. Ábrela.</span></span></Link>}
      {conPruebas(x) && <RetosPrueba />}
      <section className="pila"><h2>{parado ? 'En pausa' : 'Tu reto'}</h2>
        {parado && <p className="suave">Descansa. Nada se pierde, nada caduca y todo te espera donde lo dejaste.</p>}
        {j ? <Link href="/arena/boss" className="franja"><span className="fila entre"><b className="franja-t">{j.tipo.nombre}</b><span className="suave num">{j.rotas} de {j.de}</span></span><Placas j={j} /><span className="suave">{j.fase === 3 ? j.tipo.cae : parado ? `Te ${j.de - j.rotas === 1 ? 'queda una placa' : `quedan ${j.de - j.rotas} placas`}.` : sem?.cumple ? 'Semana cumplida: has roto su placa.' : `Cumple esta semana y rompes otra placa.${sem?.pedidos ? ` Llevas ${Math.min(sem.hechos, sem.pedidos)} de ${sem.pedidos} entrenos.` : ''}`}</span></Link>
          : !parado && t && cap ? <Link href={'/arena/expeditions/' + t.t.id} className="franja"><span className="fila entre"><b className="franja-t">{cap.nombre}</b><span className="suave num">Capítulo {t.hechos + 1} de 5</span></span>{cap.van.map((q) => <span key={q.q.k} className="fila franja-m"><Barra pct={(q.v / q.q.n) * 100} /><span className="num chica">{q.v} de {q.q.n} {pide(q.q.k, q.q.n)}</span></span>)}</Link> : null}
        {accion && <ul className="contratos">{<Contrato c={accion} />}</ul>}
        {hoyC.length + semC.length > 0 && <Link href="/arena/contracts" className="enlace">{accion ? 'Todos tus retos' : 'Hoy, todo hecho. Ver tus retos'}{semC.length > 0 && `, ${hechosSem} de ${semC.length} esta semana`}</Link>}
      </section>
      {ganadas.length > 0 && <Estante ms={ganadas} />}
      {prox && <section className="pila junta"><h2>Tu próxima medalla</h2><Link href="/arena/forge" className="fila-boton"><Medallon p={piezaDe(prox)} ya={false} t={72} /><span className="crece"><b>{prox.nombre}</b><br /><span className="suave chica">{mayus(enPalabras(prox))}. Llevas {llevas(prox)}.</span><Barra pct={(prox.v / prox.meta) * 100} /></span></Link></section>}
      {ult && ult.que !== 'medalla' && <section className="pila junta"><h2>Tu último logro</h2><Link href={ult.ir} className="fila-boton"><Glifo n={QUE[ult.que][1]} t={30} /><span className="crece"><b>{ult.nombre}</b><br /><span className="suave chica">{QUE[ult.que][0]}, {hace(ult.f, ref)}{otras.length > 1 && `. Y ${otras.length - 1} ${otras.length === 2 ? 'nuevo' : 'nuevos'} más desde la última vez`}</span></span></Link></section>}
      {sencilla ? <Link href="/arena/explorar" className="boton lleno">Explorar Arena</Link> : <Salas />}
      <details className="ar-como"><summary><b>Objetivos, retos y niveles: qué es cada cosa</b></summary><dl>
        <div><dt>Objetivos de tu plan</dt><dd>Los pone tu preparador: un peso, una marca, una prueba. Miden tu resultado y están en Progreso.</dd></div>
        <div><dt>Retos</dt><dd>Cosas concretas de hoy, de esta semana o de este bloque. Salen de lo que ya pide tu plan: nunca te piden entrenar más ni comer menos.</dd></div>
        <div><dt>Niveles</dt><dd>Suben con todo lo que cumples, cada mil puntos, y no bajan nunca.</dd></div>
        <div><dt>Descansos, lesiones y vacaciones</dt><dd>No restan. Los descansos de tu plan no se piden, y una semana en pausa es neutra: ni suma ni rompe la racha.</dd></div></dl></details>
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
