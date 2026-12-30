import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { nuevoId } from '../datos/almacen.ts'
import { textoSerie, type Expediente } from '../dominio/analisis.ts'
import { corta, hace, hoy, iso, sumar } from '../dominio/fechas.ts'
import { ANGULOS, aprendizaje, criteriosPropuestos, CUANDO, EN_PASAPORTE, ESTADOS, esperaAtleta, estadoCorreccion, evaluacionDe, fichaTecnica, hilo, pasaporte, porCorregir, REPASO, respuestaDe, revisada, VEREDICTOS, type EstadoCorreccion, type EstadoPasaporte, type FichaTecnica } from '../dominio/tecnica.ts'
import type { Correccion, Eco, Pasaporte, Toma } from '../dominio/tipos.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { MandarVideo } from '../ui/Enviar.tsx'
import { FotoEj } from '../ui/FotoEj.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Confirmar, Dialogo, Fecha, Lamina, Segmento, Selector } from '../ui/piezas.tsx'
import { acusar, borrarCorreccion, borrarEco, borrarToma, evaluar, ponerEco, ponerPasaporte } from './acciones.ts'
import { Esperan } from './Esperan.tsx'
import { Juntos, puedeJuntos } from './Juntos.tsx'
import { Proyector } from './Proyector.tsx'
import { Escuchar, Indicaciones, PonerVoz, type VozNueva } from './Voz.tsx'

type Id = { id: string }; type T = Toma & Id; type C = Correccion & Id
const COLOR: Partial<Record<EstadoCorreccion | EstadoPasaporte, string>> = { conseguida: 'bien', 'por-validar': 'oro', 'por-corregir': 'oro', duda: 'oro', enviada: 'oro', repetir: 'oro', reevaluar: 'oro' }
export const Estado = ({ e, texto }: { e: EstadoCorreccion | EstadoPasaporte; texto: string }) => <span className={'pastilla ' + (COLOR[e] ?? '')}>{texto}</span>
/** Una comparación sin trazos ni voz: vale el mismo reproductor. Si las dos series ya se habían sincronizado en una corrección, se aprovecha. */
export const comparar = (x: Expediente, a: T, b?: T | null): Correccion => { const v = b && x.correcciones.findLast((c) => c.tomaId === a.id && c.con === b.id && c.desfase !== undefined); return { ejercicioId: a.ejercicioId, tomaId: a.id, ...(b && b.id !== a.id && { con: b.id, modo: 'lado' as const, ...(v && { desfase: v.desfase, compas: v.compas }) }), titulo: '', texto: '', errores: [], figuras: [], apuntes: [], estado: 'enviada', creada: a.creada } }
const comoFue = (t: T, x: ReturnType<typeof useSujeto>) => [t.serie && textoSerie(t.serie, x.d.ejercicios.get(t.ejercicioId)), t.serie?.rir != null && `RIR ${t.serie.rir}`, t.angulo && ANGULOS.find(([k]) => k === t.angulo)?.[1].toLowerCase()].filter(Boolean).join(', ')
export const Mini = ({ t, children }: { t: T; children?: React.ReactNode }) => <span className="mini-toma">{t.mini ? <img src={t.mini} alt="" loading="lazy" /> : <Trazo n="camara" />}{t.sinVideo && <i aria-hidden="true" />}{children}</span>

/** Technical Passport. `que`: nada, un ejercicio, `ver-<corrección>` o `validar-<corrección>` */
export function Tecnica({ que }: { que?: string }) {
  const s = useSujeto(), { d, x, soyPreparador } = s
  if (!d.tecnica(x.id) && !x.tomas.length) return <Lamina titulo="Técnica"><div className="pila"><h1>Técnica</h1>{soyPreparador ? <p className="suave">{x.ficha.nombre.split(' ')[0]} todavía no ha aceptado el permiso para guardar vídeos de técnica. Lo verá al entrar en su técnica o al ir a grabar.</p> : <><p>Graba una serie y tu preparador te la devuelve explicada, con su voz y dibujada encima. Para guardar esos vídeos hace falta que leas y aceptes el permiso ampliado.</p><Link href="/permiso?para=tecnica" className="boton principal lleno">Leer y activar</Link></>}</div></Lamina>
  if (que?.startsWith('ver-')) return <Una key={que} id={que.slice(4)} />
  if (que?.startsWith('juntos-')) return <Juntos key={que} tomaId={que.slice(7)} />
  if (que?.startsWith('validar-')) return <Validar key={que} id={que.slice(8)} />
  return que ? <Ficha key={que} ejercicioId={que} /> : <Lista />
}

function Subida({ t }: { t: T }) {
  const { d } = useSujeto(), k = d.subidas.get(t.archivo.ruta), f = d.fallos.get(t.archivo.ruta); if (t.lista) return null
  if (f) return <span className="fila"><span className="error chica">No ha salido: {f}</span><button type="button" className="enlace" onClick={() => void d.reintentarArchivo(t.archivo.ruta)}>Reintentar</button></span>
  return <span className="suave chica num" role="status">{k !== undefined ? `Subiendo, ${Math.round(k * 100)} %` : 'Espera conexión'}</span>
}

function Lista() {
  const s = useSujeto(), { d, x, base, soyPreparador } = s, fs = pasaporte(x), sin = porCorregir(x), abiertas = x.correcciones.filter((c) => c.lista && (soyPreparador ? estadoCorreccion(x, c) === 'por-validar' || estadoCorreccion(x, c) === 'duda' : esperaAtleta(estadoCorreccion(x, c)))).reverse(), [graba, ponG] = useState(false), nom = x.ficha.nombre.split(' ')[0]
  const ver = (c: C) => `${base}/tecnica/${soyPreparador && estadoCorreccion(x, c) === 'por-validar' ? 'validar' : 'ver'}-${c.id}`, suyos = [...new Set((x.rutina?.contenido.dias ?? []).flatMap((q) => q.items.map((i) => i.ejercicioId)))]
  return <Lamina titulo="Técnica" ancho={1080}><div className="pila ancha">
    <header className="fila entre"><div><h1>{soyPreparador ? 'Técnica' : 'Tu técnica'}</h1><p className="suave">{fs.length ? `${fs.length} ${fs.length === 1 ? 'ejercicio' : 'ejercicios'} y ${x.tomas.length} ${x.tomas.length === 1 ? 'serie grabada' : 'series grabadas'}.` : soyPreparador ? `${nom} todavía no ha grabado ninguna serie.` : 'Graba una serie y tu preparador te la devuelve explicada.'}</p></div>{!soyPreparador && suyos.length > 0 && <button type="button" className="boton chico graba" onClick={() => ponG(true)}><Trazo n="camara" />Grabar</button>}</header>
    <Esperan atletaId={x.id} base={base} />
    {!fs.length && (soyPreparador ? <Link href={`${base}/rutina`} className="boton lleno">Pedirle vídeo en su rutina</Link> : <ComoGrabar />)}
    {soyPreparador && sin.length > 0 && <section className="pila junta"><h2>Por corregir</h2><ul className="tomas">{[...sin].reverse().map((t) => <li key={t.id}><Link href={`${base}/estudio/${t.id}`} className="serie-toma"><Mini t={t} /><b>{d.ejercicios.get(t.ejercicioId)?.nombre}</b><span className="suave chica">{hace(t.fecha)}{t.serie ? `, ${textoSerie(t.serie, d.ejercicios.get(t.ejercicioId))}` : ''}</span></Link></li>)}</ul></section>}
    {abiertas.length > 0 && <section className="pila junta"><h2>{soyPreparador ? 'Esperan tu respuesta' : 'Correcciones para ti'}</h2><ul className="lista">{abiertas.map((c) => { const t = x.tomas.find((q) => q.id === c.tomaId), e = estadoCorreccion(x, c); return <li key={c.id}><Link href={ver(c)} className="fila-boton">{t && <Mini t={t}><Trazo n="ver" /></Mini>}<span className="crece"><b>{c.titulo}</b><br /><span className="suave chica">{d.ejercicios.get(c.ejercicioId)?.nombre}{!soyPreparador && c.para ? `. Grábalo antes del ${corta(c.para)}` : ''}</span></span><Estado e={e} texto={ESTADOS[e][soyPreparador ? 'coach' : 'atleta']} /></Link></li> })}</ul></section>}
    {fs.length > 0 && <section className="pila junta"><h2>Por ejercicio</h2><ul className="lista doble">{fs.map((f) => <li key={f.ejercicioId}><Link href={`${base}/tecnica/${f.ejercicioId}`} className="fila-boton"><Mini t={f.ultima} /><span className="crece"><b>{d.ejercicios.get(f.ejercicioId)?.nombre ?? 'Ejercicio'}</b><br /><span className="suave chica">{f.tomas.length} {f.tomas.length === 1 ? 'serie' : 'series'}, la última {hace(f.ultima.fecha)}</span>{!f.ultima.lista && <><br /><Subida t={f.ultima} /></>}</span><Estado e={f.estado} texto={soyPreparador ? EN_PASAPORTE[f.estado] : f.estado === 'por-validar' || f.estado === 'por-corregir' || f.estado === 'borrador' ? 'Sin contestar' : EN_PASAPORTE[f.estado]} /></Link></li>)}</ul></section>}
    {graba && <Elegir ids={suyos} cerrar={() => ponG(false)} />}
  </div></Lamina>
}
function Elegir({ ids, cerrar }: { ids: string[]; cerrar: () => void }) {
  const { d, x } = useSujeto(), [e, pon] = useState<string | null>(null), dicho = useRef(false), viva = e ? fichaTecnica(x, e)?.pendientes.at(-1) : undefined
  if (e) return <Dialogo titulo={d.ejercicios.get(e)?.nombre ?? 'Serie'} cerrar={cerrar}>{viva && <p>Tienes pendiente: <b>{viva.titulo}</b>. Esta serie le llegará como respuesta.</p>}<p className="suave">De lado y con el cuerpo entero. El móvil quieto, a la altura de la cadera.</p><MandarVideo atletaId={x.id} marca={{ ejercicioId: e, titulo: d.ejercicios.get(e)?.nombre, ...(viva && { de: viva.id }) }} clase="boton principal lleno"><Trazo n="camara" />Grabar o elegir el vídeo</MandarVideo></Dialogo>
  return <Selector titulo="Qué has grabado" op={ids.map((id) => ({ id, nombre: d.ejercicios.get(id)?.nombre ?? '', detalle: d.ejercicios.get(id)?.equipo ?? '' }))} foto={(id) => <FotoEj ej={d.ejercicios.get(id)} />} elegir={(id) => { dicho.current = true; pon(id) }} cerrar={() => { if (!dicho.current) cerrar() }} />
}

// ——— Ficha de un ejercicio ———
function Ficha({ ejercicioId }: { ejercicioId: string }) {
  const s = useSujeto(), { d, x, base, soyPreparador } = s, { avisar } = useMarco(), f = fichaTecnica(x, ejercicioId), ej = d.ejercicios.get(ejercicioId), [ve, ponVe] = useState<{ a: T; b?: T | null } | null>(null), [crit, ponCrit] = useState(false), [eco, ponEco] = useState(false), [fecha, ponF] = useState(false)
  if (!f) return <Lamina titulo="Técnica"><div className="pila"><Link href={`${base}/tecnica`} className="enlace">Toda la técnica</Link><h1>{ej?.nombre ?? 'Ejercicio'}</h1><p className="suave">Todavía no hay ninguna serie grabada.</p>{!soyPreparador && <MandarVideo atletaId={x.id} marca={{ ejercicioId, titulo: ej?.nombre }} clase="boton principal lleno"><Trazo n="camara" />Grabar una serie</MandarVideo>}{!soyPreparador && <ComoGrabar />}</div></Lamina>
  const viva = f.pendientes.at(-1), tres: [string, T | null][] = [['Primera', f.primera], ['Última', f.tomas.length > 1 ? f.ultima : null], ['Mejor validada', f.mejor]], ap = aprendizaje(f)
  return <Lamina titulo={ej?.nombre ?? 'Ejercicio'} ancho={1080}><div className="pila ancha">
    <header className="pila junta"><Link href={`${base}/tecnica`} className="enlace">Toda la técnica</Link><div className="fila entre"><h1 className="medio">{ej?.nombre}</h1><Estado e={f.estado} texto={!soyPreparador && ['por-validar', 'por-corregir', 'borrador'].includes(f.estado) ? 'Sin contestar' : EN_PASAPORTE[f.estado]} /></div>
      {f.reevaluar && <p className="suave">{f.reevaluar <= hoy() ? 'Toca volver a mirarla desde el' : 'Se vuelve a mirar el'} {corta(f.reevaluar)}.</p>}</header>
    <Esperan atletaId={x.id} base={base} />
    <ul className="tres-tomas">{tres.map(([t, q]) => <li key={t}>{q ? <button type="button" className="serie-toma" onClick={() => ponVe({ a: q })}><Mini t={q}><Trazo n="ver" /></Mini><b>{t}</b><span className="suave chica">{corta(q.fecha)}{q.serie ? `, ${textoSerie(q.serie, ej)}` : ''}</span></button> : <div className="serie-toma vacia"><span className="mini-toma"><Trazo n={t === 'Última' ? 'camara' : 'estrella'} /></span><b>{t}</b><span className="suave chica">{t === 'Última' ? 'Falta otra serie' : soyPreparador ? 'Elígela tú al validar' : 'La elige tu preparador'}</span></div>}</li>)}</ul>
    <div className="fila envuelve">{f.tomas.length > 1 && <button type="button" className="boton" onClick={() => ponVe({ a: f.ultima, b: f.mejor && f.mejor.id !== f.ultima.id ? f.mejor : f.primera })}><Trazo n="lado" />Comparar con {f.mejor && f.mejor.id !== f.ultima.id ? 'la mejor' : 'la primera'}</button>}
      {soyPreparador ? !f.ultima.sinVideo && f.ultima.lista && <Link href={`${base}/estudio/${f.ultima.id}`} className="boton principal"><Trazo n="lapiz" />Corregir la última</Link> : <MandarVideo atletaId={x.id} marca={{ ejercicioId, titulo: ej?.nombre, ...(viva && { de: viva.id }) }} clase="boton principal"><Trazo n="camara" />{viva ? 'Grabar de nuevo' : 'Grabar una serie'}</MandarVideo>}{puedeJuntos(d.modo, f.ultima) && <Link href={`${base}/tecnica/juntos-${f.ultima.id}`} className="boton"><Trazo n="ojo" />Ver juntos</Link>}</div>
    <div className="dos par">
      <div className="pila ancha">
        <section className="pila junta"><h2>Correcciones</h2>{f.correcciones.filter((c) => soyPreparador || c.lista).length ? <ul className="lista">{[...f.correcciones].reverse().filter((c) => soyPreparador || c.lista).map((c) => { const e = estadoCorreccion(x, c); return <li key={c.id}><Link href={e === 'borrador' ? `${base}/estudio/${c.id}` : `${base}/tecnica/${soyPreparador && e === 'por-validar' ? 'validar' : 'ver'}-${c.id}`} className="fila-boton"><span className="crece"><b>{c.titulo || 'Sin terminar'}</b><br /><span className="suave chica">{corta(iso(new Date(c.enviada ?? c.creada)))}{c.narracion ? ', con voz' : ''}{c.sigue ? ', sigue la anterior' : ''}</span></span><Estado e={e} texto={ESTADOS[e][soyPreparador ? 'coach' : 'atleta']} /></Link></li> })}</ul> : <p className="suave">Ninguna todavía.</p>}</section>
        {f.errores.length > 0 && <section className="pila junta"><h2>Lo que más se repite</h2><ul className="lista">{f.errores.map((e) => <li key={e.error} className="fila entre" style={{ padding: '12px 0' }}><span className="crece"><b>{e.error}</b><br /><span className="suave chica">{e.veces === 1 ? 'Una vez' : `${e.veces} veces`}, la última el {corta(e.ultima)}</span></span>{e.superado && <span className="pastilla bien">Superado</span>}</li>)}</ul></section>}
      </div>
      <div className="pila ancha">
        <section className="pila junta"><div className="fila entre"><h2>Cómo va aprendiendo</h2>{soyPreparador && <button type="button" className="boton chico" onClick={() => ponCrit(true)}>{ap.length ? 'Criterios' : 'Poner criterios'}</button>}</div>
          {ap.length ? <ul className="lista criterios">{ap.map((c) => <li key={c.id}><div className="fila entre"><b>{c.nombre}</b><span className="suave chica">{c.ahora ? NOTAS[c.ahora - 1]![1] : 'Sin mirar'}</span></div><span className="puntos" role="img" aria-label={c.v.length ? c.v.map((v) => NOTAS[v.n - 1]![1]).join(', ') : 'Sin evaluaciones'}>{c.v.slice(-10).map((v, i) => <i key={i} data-n={v.n} />)}{!c.v.length && <i />}</span></li>)}</ul> : <p className="suave">{soyPreparador ? 'Elige en qué te fijas en este ejercicio. Al validar cada serie los puntúas y aquí se ve cómo cambian.' : 'Tu preparador aún no ha puesto en qué se fija.'}</p>}</section>
        <section className="pila junta"><div className="fila entre"><h2>Lo que oye al entrenar</h2>{soyPreparador && <button type="button" className="boton chico" onClick={() => ponEco(true)}>Añadir</button>}</div>
          {f.ecos.filter((e) => e.activa || soyPreparador).length ? <ul className="lista">{f.ecos.filter((e) => e.activa || soyPreparador).map((e) => <FilaEco key={e.id} e={e} />)}</ul> : <p className="suave">{soyPreparador ? 'Nada activo. Una indicación suena cada vez que le toque este ejercicio.' : 'Nada por ahora.'}</p>}</section>
        {soyPreparador && <section className="fila entre"><div className="crece"><h2>Volver a mirarla</h2><p className="suave">{f.reevaluar ? `El ${corta(f.reevaluar)}` : 'Sin fecha'}</p></div><button type="button" className="boton chico" onClick={() => ponF(true)}>{f.reevaluar ? 'Cambiar' : 'Poner fecha'}</button></section>}
      </div>
    </div>
    <section className="pila junta"><h2>Todas las series</h2><ul className="tomas">{[...f.tomas].reverse().map((t) => <li key={t.id}><button type="button" className="serie-toma" onClick={() => ponVe({ a: t })}><Mini t={t}>{!t.sinVideo && <Trazo n="ver" />}</Mini><b>{corta(t.fecha)}{f.mejor?.id === t.id ? ', la mejor' : ''}</b><span className="suave chica">{t.sinVideo ? 'Vídeo liberado' : comoFue(t, s) || 'Sin datos'}</span></button><Subida t={t} /></li>)}</ul></section>
    {ve && <VerToma key={ve.a.id + ve.b?.id} t={ve.a} con={ve.b} f={f} cerrar={() => ponVe(null)} />}
    {crit && <Criterios f={f} cerrar={() => ponCrit(false)} />}{eco && <NuevoEco ejercicioId={ejercicioId} cerrar={() => ponEco(false)} />}
    {fecha && <Dialogo titulo="Volver a mirarla" cerrar={() => ponF(false)}><Fecha etiqueta="Desde el día" v={f.reevaluar ?? ''} min={hoy()} alCambiar={(q) => { void ponerPasaporte(d, x, ejercicioId, { reevaluar: q || undefined }) }} /><div className="tira-op muchas">{[14, 28, REPASO].map((n) => <button key={n} type="button" aria-pressed={f.reevaluar === sumar(hoy(), n)} onClick={() => { void ponerPasaporte(d, x, ejercicioId, { reevaluar: sumar(hoy(), n) }); avisar(`Te avisaré el ${corta(sumar(hoy(), n))}.`); ponF(false) }}>En {n / 7} semanas</button>)}</div>{f.reevaluar && <button type="button" className="boton lleno" onClick={() => { void ponerPasaporte(d, x, ejercicioId, { reevaluar: undefined }); ponF(false) }}>Quitar la fecha</button>}</Dialogo>}
  </div></Lamina>
}
const NOTAS = [['1', 'Todavía no'], ['2', 'A veces'], ['3', 'Siempre']] as const
function FilaEco({ e }: { e: Eco & Id }) {
  const { d, x, soyPreparador } = useSujeto(), a = x.acuses.get(e.id), [borra, ponB] = useState(false)
  return <li className="pila junta" style={{ padding: '14px 0', ...(!e.activa && { opacity: 0.7 }) }}><p><b>{e.texto}</b><br /><span className="suave chica">{CUANDO.find(([k]) => k === e.cuando)?.[1]}{!e.activa ? '. Ya no suena' : soyPreparador ? a ? `. Consultada ${a.veces === 1 ? 'una vez' : `${a.veces} veces`}, la última ${hace(iso(new Date(a.ultima)))}` : '. Aún no la ha abierto' : ''}</span></p>
    <div className="fila envuelve">{e.voz && <Escuchar voz={e.voz} oida={() => void acusar(d, x, e.id, 'eco')} />}{soyPreparador && <><button type="button" className="enlace" onClick={() => void ponerEco(d, x, e, !e.activa)}>{e.activa ? 'Que deje de sonar' : 'Volver a activarla'}</button><button type="button" className="enlace" onClick={() => ponB(true)}>Borrar</button></>}</div>
    {borra && <Confirmar titulo="Borrar la indicación" texto="Se borra también tu voz. Si solo quieres que no suene, desactívala." boton="Borrar" cerrar={() => ponB(false)} hacer={() => borrarEco(d, e)} />}</li>
}
/** SAYAGO ECHO: una indicación suelta, sin corrección detrás */
function NuevoEco({ ejercicioId, cerrar }: { ejercicioId: string; cerrar: () => void }) {
  const { d, x } = useSujeto(), { avisar } = useMarco(), [t, pon] = useState(''), [v, ponV] = useState<VozNueva | null>(null), [cuando, ponC] = useState<Eco['cuando']>('antes'), [lib, ponL] = useState(false), [ya, ponYa] = useState(false)
  const guardar = async () => { ponYa(true); const ruta = v && (await d.guardarArchivo(x.id, v.blob)); if (await d.publicar('eco', nuevoId(), x.id, { ejercicioId, texto: t.trim(), ...(ruta && { voz: { ruta, dur: v!.dur, bytes: v!.blob.size } }), cuando, activa: true, creada: new Date().toISOString() }, ruta ? [ruta] : [])) { avisar('La oirá la próxima vez que le toque.'); cerrar() } else ponYa(false) }
  // la voz de la biblioteca se copia a la carpeta del atleta: cada uno solo llega a la suya
  if (lib) return <Indicaciones ejercicioId={ejercicioId} cerrar={() => ponL(false)} usar={(p) => { pon(p.texto); if (p.voz) void d.traerArchivo(p.voz.ruta).then((blob) => ponV({ blob, dur: p.voz!.dur ?? 0 }), () => avisar('No se ha podido traer la voz. El texto sí.')); ponL(false) }} />
  return <Dialogo titulo="Nueva indicación" cerrar={cerrar}><label className="campo"><span>Qué tiene que recordar</span><textarea rows={2} maxLength={300} value={t} onChange={(e) => pon(e.target.value)} placeholder="Hombros atrás antes de sacar la barra." /></label><PonerVoz v={v} pon={ponV} /><Segmento nombre="Cuándo" v={cuando} op={[['antes', 'Al empezar'], ['entre', 'Entre series'], ['ultima', 'En la última']]} alCambiar={ponC} /><button type="button" className="boton lleno" onClick={() => ponL(true)}>Usar una de mis indicaciones</button><button type="button" className="boton principal lleno" disabled={!t.trim() || ya} onClick={() => void guardar()}>Activar</button></Dialogo>
}
function Criterios({ f, cerrar }: { f: FichaTecnica; cerrar: () => void }) {
  const { d, x } = useSujeto(), [cs, pon] = useState<Pasaporte['criterios']>(() => f.pasaporte?.criterios.length ? f.pasaporte.criterios : criteriosPropuestos(d.ejercicios, f.ejercicioId))
  return <Dialogo titulo="En qué te fijas" cerrar={cerrar}><p className="suave">Hasta seis. Valen solo para {x.ficha.nombre.split(' ')[0]} en este ejercicio.</p>{cs.map((c, i) => <div key={c.id} className="fila"><input className="entrada crece" aria-label={`Criterio ${i + 1}`} maxLength={60} value={c.nombre} onChange={(e) => pon(cs.map((q) => q.id === c.id ? { ...q, nombre: e.target.value } : q))} /><button type="button" className="boton redondo" aria-label={`Quitar ${c.nombre || 'criterio'}`} onClick={() => pon(cs.filter((q) => q.id !== c.id))}><Trazo n="cerrar" /></button></div>)}
    {cs.length < 6 && <button type="button" className="boton lleno" onClick={() => pon([...cs, { id: nuevoId().slice(0, 8), nombre: '' }])}>Añadir otro</button>}<button type="button" className="boton principal lleno" onClick={() => { void ponerPasaporte(d, x, f.ejercicioId, { criterios: cs.filter((c) => c.nombre.trim()).map((c) => ({ ...c, nombre: c.nombre.trim() })) }).then((ok) => { if (ok) cerrar() }) }}>Guardar</button></Dialogo>
}
/** Solo la primera vez: un vídeo mal colocado no se puede corregir, y nadie nace sabiéndolo */
const ComoGrabar = () => <section className="pila junta"><h2>Para que se vea bien</h2><ol className="pasos-grabar"><li>Apoya el móvil a la altura de la cadera, a unos tres pasos.</li><li>De lado casi siempre. De frente si hay que ver las rodillas.</li><li>Que salgas entero, también en el punto más bajo.</li><li>Una serie de las que cuestan. Con esa basta.</li></ol></section>
/** Una serie, sola o junto a otra */
function VerToma({ t, con, f, cerrar }: { t: T; con?: T | null; f: FichaTecnica; cerrar: () => void }) {
  const s = useSujeto(), { d, x, base, soyPreparador } = s, { avisar } = useMarco(), [, ir] = useLocation(), [b, ponB] = useState<T | null>(con ?? null), [borra, ponBorra] = useState(false), otras = f.tomas.filter((q) => q.id !== t.id && !q.sinVideo), c = useMemo(() => comparar(x, t, b), [t.id, b?.id]) // eslint-disable-line
  return <Dialogo titulo={`${d.ejercicios.get(t.ejercicioId)?.nombre ?? 'Serie'}, ${corta(t.fecha)}`} cerrar={cerrar}><Proyector key={b?.id ?? ''} c={c} x={x} />
    {(comoFue(t, s) || t.nota) && <p>{comoFue(t, s) && <span className="suave">{comoFue(t, s)}. </span>}{t.nota && `«${t.nota}»`}</p>}
    {otras.length > 0 && !t.sinVideo && <label className="campo"><span>Comparar con</span><select value={b?.id ?? ''} onChange={(e) => ponB(otras.find((q) => q.id === e.target.value) ?? null)}><option value="">Ninguna</option>{[...otras].reverse().map((q) => <option key={q.id} value={q.id}>{corta(q.fecha)}{q.serie ? `, ${textoSerie(q.serie, d.ejercicios.get(q.ejercicioId))}` : ''}</option>)}</select></label>}
    {soyPreparador && t.lista && !t.sinVideo && <><button type="button" className="boton principal lleno" onClick={() => ir(`${base}/estudio/${t.id}`)}><Trazo n="lapiz" />Corregir</button><div className="a-dos">{f.mejor?.id === t.id ? <button type="button" className="boton" onClick={() => void ponerPasaporte(d, x, t.ejercicioId, { mejor: undefined })}>Ya no es la mejor</button> : <button type="button" className="boton" onClick={() => { void ponerPasaporte(d, x, t.ejercicioId, { mejor: t.id }).then((ok) => { if (ok) avisar('Guardada como su mejor ejecución.') }) }}><Trazo n="estrella" />La mejor</button>}
      <button type="button" className="boton" disabled={revisada(x, t)} onClick={() => { void evaluar(d, x, { ejercicioId: t.ejercicioId, tomaId: t.id, veredicto: 'bien', notas: {}, texto: '' }).then((ok) => { if (ok) { avisar('Apuntado: serie vista, sin nada que corregir.'); cerrar() } }) }}><Trazo n="bien" />{revisada(x, t) ? 'Ya mirada' : 'Está bien'}</button></div></>}
    {puedeJuntos(d.modo, t) && <button type="button" className="boton lleno" onClick={() => ir(`${base}/tecnica/juntos-${t.id}`)}><Trazo n="ojo" />Verla juntos</button>}
    <button type="button" className="boton lleno peligro" onClick={() => ponBorra(true)}>Borrar esta serie</button>
    {borra && <Confirmar titulo="Borrar la serie" texto={`El vídeo desaparece para los dos y no se puede recuperar.${x.correcciones.some((q) => q.tomaId === t.id) ? ' Su corrección se queda, sin imagen.' : ''}`} boton="Borrar" cerrar={() => ponBorra(false)} hacer={async () => { if (await borrarToma(d, t)) { avisar('Serie borrada.'); cerrar() } }} />}</Dialogo>
}

// ——— Una corrección ———
export function Una({ id }: { id: string }) {
  const s = useSujeto(), { d, x, base, soyPreparador } = s, { avisar, avisarEnvio } = useMarco(), [, ir] = useLocation(), c = x.correcciones.find((q) => q.id === id), [duda, ponDuda] = useState<string | null>(null), [borra, ponB] = useState(false), [cierra, ponC] = useState(false), dicho = useRef(false), ej = c && d.ejercicios.get(c.ejercicioId), nom = x.ficha.nombre.split(' ')[0]
  // Abrirla ya cuenta como vista: no todo el mundo llega al final
  useEffect(() => { if (c && !soyPreparador && !dicho.current) { dicho.current = true; void acusar(d, x, c.id, 'correccion') } }, [!!c]) // eslint-disable-line
  if (!c) return <Lamina titulo="Corrección"><div className="pila"><h1>Esta corrección ya no está</h1><Link href={`${base}/tecnica`} className="boton">Ver la técnica</Link></div></Lamina>
  const e = estadoCorreccion(x, c), a = x.acuses.get(c.id), ev = evaluacionDe(x, c.id), h = hilo(x, c), r = respuestaDe(x, c.id), eco = x.ecos.findLast((q) => q.correccionId === c.id && q.activa)
  const contesta = async (respuesta: 'entendida' | 'duda', texto?: string) => { if (await acusar(d, x, c.id, 'correccion', { respuesta, at: new Date().toISOString(), texto })) { avisarEnvio(respuesta === 'duda' ? 'Pregunta enviada.' : 'Tu preparador ya sabe que lo tienes claro.'); ponDuda(null) } }
  return <Lamina titulo={c.titulo || 'Corrección'} ancho={1080}><div className="pila ancha correccion">
    <header className="pila junta"><Link href={`${base}/tecnica/${c.ejercicioId}`} className="enlace">{ej?.nombre}</Link><div className="fila entre"><h1 className="medio">{c.titulo || 'Corrección'}</h1><Estado e={e} texto={ESTADOS[e][soyPreparador ? 'coach' : 'atleta']} /></div></header>
    <div className="dos par"><Proyector c={c} x={x} />
      <div className="pila ancha">
        {ev && <section className={'tarjeta pila junta veredicto ' + ev.veredicto}><h2>{ev.veredicto === 'conseguida' ? 'Conseguida' : ev.veredicto === 'casi' ? 'Casi la tienes' : 'Todavía no sale'}</h2>{ev.texto && <p>{ev.texto}</p>}<p className="suave chica">{corta(iso(new Date(ev.at)))}</p></section>}
        {c.texto && <p className="leer">{c.texto}</p>}
        {c.errores.length > 0 && <ul className="chapas">{c.errores.map((q) => <li key={q}><span className="chapa si">{q}</span></li>)}</ul>}
        {eco && <section className="pila junta"><h2>{soyPreparador ? 'Lo oirá al entrenar' : 'Te lo recordaré al entrenar'}</h2><p>{eco.texto}</p>{eco.voz && <div><Escuchar voz={eco.voz} oida={() => void acusar(d, x, eco.id, 'eco')} /></div>}</section>}
        {!soyPreparador && esperaAtleta(e) && <section className="pila junta">
          <MandarVideo atletaId={x.id} marca={{ ejercicioId: c.ejercicioId, titulo: ej?.nombre, de: c.id }} clase="boton principal lleno"><Trazo n="camara" />Grabar de nuevo</MandarVideo>
          {c.para && <p className="suave chica">Cuando puedas, antes del {corta(c.para)}.</p>}
          <div className="a-dos"><button type="button" className="boton" aria-pressed={a?.respuesta === 'entendida'} disabled={a?.respuesta === 'entendida'} onClick={() => void contesta('entendida')}><Trazo n="bien" />{a?.respuesta === 'entendida' ? 'Entendida' : 'Entendido'}</button><button type="button" className="boton" onClick={() => ponDuda(a?.respuesta === 'duda' ? a.texto ?? '' : '')}>Tengo una duda</button></div></section>}
        {!soyPreparador && e === 'por-validar' && <p>Tu nueva serie ya está con tu preparador. Te avisará cuando la mire.</p>}
        {a?.respuesta === 'duda' && <section className="tarjeta pila junta"><h2>{soyPreparador ? `${nom} pregunta` : 'Tu pregunta'}</h2><p>{a.texto}</p>{soyPreparador && <Link href={`${base}/mensajes`} className="boton chico">Contestar por mensaje</Link>}</section>}
        {soyPreparador && <section className="pila junta"><p className="suave">{a ? `${nom} la ha abierto ${a.veces === 1 ? 'una vez' : `${a.veces} veces`}, la última ${hace(iso(new Date(a.ultima)))}.${a.respuesta === 'entendida' ? ' Dice que la ha entendido.' : ''}` : c.lista ? `${nom} todavía no la ha abierto.` : 'Se está subiendo. Le llegará cuando termine.'}</p>
          {r && <Link href={`${base}/tecnica/validar-${c.id}`} className={'boton lleno' + (e === 'por-validar' ? ' principal' : '')}>{e === 'por-validar' ? 'Mirar su nueva serie' : 'Ver la comparación'}</Link>}
          <div className="fila envuelve">{esperaAtleta(e) && <button type="button" className="enlace" onClick={() => ponC(true)}>Cerrarla sin validar</button>}<button type="button" className="enlace" onClick={() => ponB(true)}>Borrar</button></div></section>}
        {h.length > 1 && <section className="pila junta"><h2>El hilo completo</h2><ol className="lista">{h.filter((q) => soyPreparador || q.lista).map((q) => { const k = estadoCorreccion(x, q); return <li key={q.id}><Link href={k === 'borrador' ? `${base}/estudio/${q.id}` : `${base}/tecnica/ver-${q.id}`} className="fila-boton" aria-current={q.id === c.id ? 'step' : undefined}><span className="crece"><b>{q.titulo || 'Sin terminar'}</b><br /><span className="suave chica">{corta(iso(new Date(q.enviada ?? q.creada)))}</span></span><Estado e={k} texto={ESTADOS[k][soyPreparador ? 'coach' : 'atleta']} /></Link></li> })}</ol></section>}
      </div></div>
    {duda !== null && <Dialogo titulo="Tengo una duda" cerrar={() => ponDuda(null)}><label className="campo"><span>Qué no te queda claro</span><textarea rows={3} autoFocus maxLength={500} value={duda} onChange={(q) => ponDuda(q.target.value)} placeholder="¿Las rodillas hacia fuera también al subir?" /></label><button type="button" className="boton principal lleno" disabled={!duda.trim()} onClick={() => void contesta('duda', duda.trim())}>Preguntar</button></Dialogo>}
    {cierra && <Confirmar titulo="Cerrar sin validar" texto={`${nom} deja de tenerla pendiente y su recordatorio se apaga. Queda en el historial como cerrada, no como conseguida.`} boton="Cerrar" cerrar={() => ponC(false)} hacer={async () => { const { id: _i, ...q } = c; if (await d.guardar('correccion', c.id, x.id, { ...q, estado: 'cerrada' })) for (const w of x.ecos.filter((k) => k.correccionId === c.id && k.activa)) await ponerEco(d, x, w, false) }} />}
    {borra && <Confirmar titulo="Borrar la corrección" texto="Se borran tu explicación y su recordatorio, para los dos. La serie del atleta se queda." boton="Borrar" cerrar={() => ponB(false)} hacer={async () => { if (await borrarCorreccion(d, x, c)) { avisar('Corrección borrada.'); ir(`${base}/tecnica/${c.ejercicioId}`, { replace: true }) } }} />}
  </div></Lamina>
}

/** Cierra el ciclo: la serie corregida y la nueva, una al lado de la otra, y el veredicto del preparador */
function Validar({ id }: { id: string }) {
  const { d, x, base, soyPreparador } = useSujeto(), { avisarEnvio } = useMarco(), [, ir] = useLocation(), c = x.correcciones.find((q) => q.id === id), n = c && respuestaDe(x, c.id), antes = c && x.tomas.find((t) => t.id === c.tomaId), f = c && fichaTecnica(x, c.ejercicioId), nom = x.ficha.nombre.split(' ')[0]
  const cs = f?.pasaporte?.criterios.length ? f.pasaporte.criterios : [], previas = f ? aprendizaje(f) : [], [notas, ponN] = useState<Record<string, number>>(() => Object.fromEntries(previas.flatMap((p) => p.ahora ? [[p.id, p.ahora]] : []))), [t, ponT] = useState(''), [v, ponV] = useState<'conseguida' | 'casi' | 'todavia' | null>(null), [mejor, ponM] = useState(true), [repaso, ponR] = useState(REPASO), [ya, ponYa] = useState(false), con = useMemo(() => n && comparar(x, n, antes), [n?.id, antes?.id]) // eslint-disable-line
  if (!soyPreparador || !c || !n || !con) return <Lamina titulo="Validar"><div className="pila"><h1>{c?.titulo ?? 'Corrección'}</h1><p className="suave">Todavía no hay una serie nueva para comparar.</p><Link href={`${base}/tecnica`} className="boton">Ver la técnica</Link></div></Lamina>
  const guardar = async (seguir: boolean) => {
    if (!v || ya) return; ponYa(true)
    if (!(await evaluar(d, x, { ejercicioId: c.ejercicioId, tomaId: n.id, correccionId: c.id, veredicto: v, notas, texto: t.trim() }))) return ponYa(false)
    if (v === 'conseguida') { for (const e of x.ecos.filter((q) => q.activa && hilo(x, c).some((k) => k.id === q.correccionId))) await ponerEco(d, x, e, false); await ponerPasaporte(d, x, c.ejercicioId, { ...(mejor && { mejor: n.id }), reevaluar: repaso ? sumar(hoy(), repaso) : undefined }) }
    avisarEnvio(v === 'conseguida' ? `Corrección conseguida. ${nom} ya lo sabe.` : `Guardado. ${nom} volverá a grabarla.`); ir(seguir ? `${base}/estudio/${n.id}` : `${base}/tecnica/${c.ejercicioId}`)
  }
  return <Lamina titulo="Validar" ancho={1080}><div className="pila ancha correccion"><header className="pila junta"><Link href={`${base}/tecnica/ver-${c.id}`} className="enlace">Ver la corrección</Link><h1 className="medio">{c.titulo}</h1>{c.texto && <p className="suave">{c.texto}</p>}</header>
    <div className="dos par"><div className="pila junta"><Proyector c={con} x={x} rotulos={['Nueva', 'Corregida']} />{n.nota && <p className="suave">{nom} te dice: «{n.nota}»</p>}</div>
      <div className="pila ancha">
        {cs.length > 0 && <section className="pila"><h2>Criterios</h2>{cs.map((q) => <div key={q.id} className="pila junta"><b>{q.nombre}</b><Segmento nombre={q.nombre} v={String(notas[q.id] ?? '')} op={NOTAS} alCambiar={(k) => ponN({ ...notas, [q.id]: +k })} /></div>)}</section>}
        <section className="pila junta"><h2>¿Lo ha conseguido?</h2><div className="veredictos" role="radiogroup" aria-label="Veredicto">{VEREDICTOS.map(([k, w, q]) => <button key={k} type="button" role="radio" aria-checked={v === k} data-v={k} onClick={() => ponV(k)}><b>{w}</b><span className="suave chica">{q}</span></button>)}</div></section>
        {v === 'conseguida' && <section className="pila junta"><label className="marcar"><input type="checkbox" checked={mejor} onChange={(e) => ponM(e.target.checked)} /><i /><span>Guardar esta serie como su mejor ejecución</span></label><b>Volver a mirarla</b><Segmento nombre="Volver a mirarla" v={String(repaso)} op={[['0', 'No'], ['28', '4 sem'], ['42', '6 sem'], ['84', '12 sem']]} alCambiar={(k) => ponR(+k)} /></section>}
        <label className="campo"><span>Qué le dices, si quieres</span><textarea rows={3} maxLength={1000} value={t} onChange={(e) => ponT(e.target.value)} placeholder={v === 'conseguida' ? 'Ahora sí. Sube peso con calma.' : 'Mejor, pero se pierde en las dos últimas.'} /></label>
        <button type="button" className="boton principal lleno" disabled={!v || ya} onClick={() => void guardar(false)}>{v ? 'Guardar y avisarle' : 'Elige un veredicto'}</button>
        {v && v !== 'conseguida' && <button type="button" className="boton lleno" disabled={ya} onClick={() => void guardar(true)}><Trazo n="lapiz" />Guardar y corregir la nueva</button>}
      </div></div></div></Lamina>
}
