import { useState } from 'react'
import { useLocation } from 'wouter'
import { explicar, llamar, vaciarEnvios } from '../datos/servidor.ts'
import { DIAS, hoy } from '../dominio/fechas.ts'
import { IDS_MUSCULO, MUSCULOS, type Atleta, type Metas } from '../dominio/tipos.ts'
import { IDS_PERFIL, MODULOS, modulosDe, PERFILES, perfilDe, type Detalle, type Perfil } from '../dominio/vista.ts'
import { CADA } from '../dominio/seguimiento.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Confirmar, descargar, Dialogo, Fecha, Lamina, Numero } from '../ui/piezas.tsx'
import { FAMILIAS, IDS_MODALIDAD, MODALIDADES } from '../dominio/deporte/modalidades.ts'
import type { Cada, Deporte, Modulo } from '../dominio/deporte/tipos.ts'
import { Codigo, FASES, mayus, NIVELES_ } from './Equipo.tsx'

export function Ficha() {
  const { d, x } = useSujeto(), { avisar } = useMarco(), [, ir] = useLocation(), [f, pon] = useState<Atleta>(x.ficha), [vol, ponV] = useState(false), [codigo, ponC] = useState(''), [borra, ponB] = useState(false)
  const cambio = JSON.stringify(f) !== JSON.stringify(x.ficha), p = (c: Partial<Atleta>) => pon({ ...f, ...c }), real = d.modo === 'servidor', rit = f.ritmo[0] <= f.ritmo[1]
  const meta = (c: Partial<Metas>) => { const m = { ...f.metas, ...c }; for (const k of Object.keys(m) as (keyof Metas)[]) if (m[k] === undefined) delete m[k]; const g = { ...f }; if (Object.keys(m).length) g.metas = m; else delete g.metas; pon(g) }
  const vista = (c: { perfil?: Perfil | undefined; detalle?: Detalle | undefined }) => { const v = { ...f.vista, ...c }; for (const k of ['perfil', 'detalle'] as const) if (!v[k]) delete v[k]; const g = { ...f }; if (v.perfil || v.detalle) g.vista = v as NonNullable<Atleta['vista']>; else delete g.vista; pon(g) }
  const probar = async (h: () => Promise<unknown>) => { try { await h(); return true } catch (e) { avisar(explicar(e)); return false } }
  // El signo no cabe en un teclado numérico: se elige si busca subir, bajar o mantener
  const ritmo = (i: 0 | 1, t: string) => { const n = Number(t.trim().replace(',', '.').replace('−', '-')); if (t.trim() && !isNaN(n) && Math.abs(n) <= 3) p({ ritmo: i ? [f.ritmo[0], n] : [n, f.ritmo[1]] }) }
  return (
    <Lamina titulo={`Ficha de ${x.ficha.nombre}`} pie={cambio ? <div className="fila"><button type="button" className="boton crece" onClick={() => pon(x.ficha)}>Descartar</button><button type="button" className="boton principal chico crece" disabled={!f.nombre.trim() || !rit} onClick={() => void d.guardar('atleta', x.id, x.id, { ...f, nombre: f.nombre.trim() }).then((ok) => { if (ok) avisar('Ficha guardada.') })}>Guardar ficha</button></div> : undefined}>
      <div className="pila ancha">
        <h1>Ficha</h1>
        <section className="rejilla">
          <label className="campo toda"><span>Nombre</span><input value={f.nombre} maxLength={80} onChange={(e) => p({ nombre: e.target.value })} /></label>
          <label className="campo"><span>Fase</span><select value={f.fase} onChange={(e) => p({ fase: e.target.value as Atleta['fase'] })}>{FASES.map((q) => <option key={q} value={q}>{mayus(q)}</option>)}</select></label>
          <label className="campo"><span>Nivel</span><select value={f.nivel} onChange={(e) => p({ nivel: e.target.value as Atleta['nivel'] })}>{NIVELES_.map((q) => <option key={q} value={q}>{mayus(q)}</option>)}</select></label>
          <label className="campo toda"><span>Objetivo</span><input value={f.objetivo} maxLength={300} onChange={(e) => p({ objetivo: e.target.value })} /></label>
          <label className="campo toda"><span>Limitaciones y lesiones</span><textarea value={f.limitaciones ?? ''} maxLength={1000} onChange={(e) => p({ limitaciones: e.target.value || undefined })} /></label>
          <label className="campo toda"><span>Qué le llevas</span><select value={f.servicio ?? 'completo'} onChange={(e) => p({ servicio: e.target.value as Atleta['servicio'] })}><option value="completo">Entreno y dieta</option><option value="entreno">Solo entreno</option><option value="dieta">Solo dieta</option></select></label>
          <label className="campo"><span>Altura (cm)</span><Numero v={f.alturaCm ?? null} dec={0} max={230} alCambiar={(n) => p({ alturaCm: n && n >= 100 ? n : undefined })} /></label>
          <label className="campo"><span>Baremo de fuerza</span><select value={f.sexo ?? ''} onChange={(e) => p({ sexo: (e.target.value || undefined) as Atleta['sexo'] })}><option value="">Sin elegir</option><option value="hombre">Hombre</option><option value="mujer">Mujer</option></select></label>
          <label className="campo"><span>Pasos al día</span><Numero v={f.pasos ?? null} dec={0} max={60000} alCambiar={(n) => p({ pasos: n ?? undefined })} /></label>
          <label className="campo"><span>Día de revisión</span><select value={f.diaRevision ?? 7} onChange={(e) => p({ diaRevision: +e.target.value })}>{DIAS.map((q, i) => <option key={q} value={i + 1}>{q}</option>)}</select></label>
          <label className="campo"><span>Peso objetivo (kg)</span><Numero v={f.metas?.peso ?? null} dec={1} max={350} alCambiar={(n) => meta({ peso: n && n >= 25 ? n : undefined })} /></label>
          <Fecha etiqueta="Competición" v={f.competicion ?? ''} alCambiar={(q) => p({ competicion: q || undefined })} />
        </section>
        <section className="pila"><header><h2>Cómo ve la app</h2><p className="suave chica">Sale solo de su nivel y su fase. Cambia qué se enseña primero, nunca su plan ni sus datos. Puede elegir otra vista en su perfil.</p></header>
          <div className="rejilla"><label className="campo"><span>Pensada para</span><select value={f.vista?.perfil ?? ''} onChange={(e) => vista({ perfil: (e.target.value || undefined) as Perfil | undefined })}><option value="">Según su ficha: {PERFILES[perfilDe({ ...f, vista: undefined })].t.toLowerCase()}</option>{IDS_PERFIL.map((q) => <option key={q} value={q}>{PERFILES[q].t}</option>)}</select></label>
          <label className="campo"><span>De entrada ve</span><select value={f.vista?.detalle ?? ''} onChange={(e) => vista({ detalle: (e.target.value || undefined) as Detalle | undefined })}><option value="">Lo recomendado: {PERFILES[perfilDe(f)].detalle}</option><option value="sencilla">Sencilla: lo que tiene que hacer</option><option value="completa">Completa: también análisis</option></select></label></div></section>
        <Necesita f={f} pon={pon} />
        <section className="pila"><header><h2>Seguimiento diario</h2><p className="suave chica">Los objetivos que verá cada día. Vacío es sin objetivo.</p></header><div className="rejilla">
          <label className="campo"><span>Agua (litros al día)</span><Numero v={f.metas?.agua ?? null} dec={1} max={15} alCambiar={(n) => meta({ agua: n || undefined })} /></label>
          <label className="campo"><span>Sueño (horas)</span><Numero v={f.metas?.sueno ?? null} dec={1} max={14} alCambiar={(n) => meta({ sueno: n || undefined })} /></label>
          <label className="campo"><span>Cardio (kcal a la semana)</span><Numero v={f.metas?.cardio ?? null} dec={0} max={30000} alCambiar={(n) => meta({ cardio: n || undefined })} /></label>
          <label className="campo"><span>Medidas y fotos, cada</span><select value={f.metas?.cada ?? CADA} onChange={(e) => meta({ cada: +e.target.value })}>{[2, 3, 4, 6, 8, 12].map((q) => <option key={q} value={q}>{q} semanas</option>)}<option value={0}>No hace falta</option></select></label>
          <Fecha etiqueta="Primer control" v={f.metas?.inicio ?? f.alta} alCambiar={(q) => meta({ inicio: q || undefined })} /></div></section>
        <section className="pila"><header><h2>Ritmo de peso buscado</h2><p className="suave chica">Cambio semanal en % del peso corporal. En negativo si tiene que bajar.</p></header>
          <div className="rejilla"><label className="campo"><span>Mínimo</span><input key={'a' + x.ficha.ritmo[0]} defaultValue={String(f.ritmo[0]).replace('.', ',')} onChange={(e) => ritmo(0, e.target.value)} /></label><label className="campo"><span>Máximo</span><input key={'b' + x.ficha.ritmo[1]} defaultValue={String(f.ritmo[1]).replace('.', ',')} onChange={(e) => ritmo(1, e.target.value)} /></label></div>{!rit && <p className="error">El mínimo no puede ser mayor que el máximo.</p>}</section>
        <section className="pila"><button type="button" className="fila-boton cabecera" aria-expanded={vol} onClick={() => ponV(!vol)}><span className="crece"><h2>Series semanales por músculo</h2><span className="suave chica">{Object.keys(f.volumen).length ? `${Object.keys(f.volumen).length} músculos con objetivo` : 'Sin objetivos puestos'}</span></span><span className="oro">{vol ? 'Cerrar' : 'Cambiar'}</span></button>
          {vol && <ul className="lista">{IDS_MUSCULO.map((m) => { const o = f.volumen[m], poner = (a: number | null, b: number | null) => { const v = { ...f.volumen }; if (a === null && b === null) delete v[m]; else v[m] = [Math.min(a ?? 0, b ?? a ?? 0), Math.max(b ?? a ?? 0, a ?? 0)]; p({ volumen: v }) }; return <li key={m} className="fila" style={{ padding: '8px 0' }}><span className="crece">{MUSCULOS[m].nombre}</span><Numero className="entrada" style={{ width: 62, textAlign: 'center', padding: 8 }} aria-label={`Mínimo de ${MUSCULOS[m].nombre}`} dec={0} max={40} v={o?.[0] ?? null} alCambiar={(n) => poner(n, n === null ? null : o?.[1] ?? n)} /><Numero className="entrada" style={{ width: 62, textAlign: 'center', padding: 8 }} aria-label={`Máximo de ${MUSCULOS[m].nombre}`} dec={0} max={40} v={o?.[1] ?? null} alCambiar={(n) => poner(o?.[0] ?? n, n)} /></li> })}</ul>}</section>
        {real && <section className="pila"><h2>Cuenta</h2>
          <button type="button" className="boton lleno" onClick={() => void probar(async () => ponC(await llamar<string>('crear_recuperacion', { atleta: x.id })))}>Ha olvidado la contraseña</button>
          <button type="button" className="boton lleno" onClick={() => void probar(async () => descargar(`sayago-${x.ficha.nombre.toLowerCase().replace(/\W+/g, '-')}-${hoy()}.json`, await llamar('exportar_cliente', { atleta: x.id })))}>Descargar sus datos</button>
          <button type="button" className="boton lleno peligro" onClick={() => ponB(true)}>Eliminar cliente</button></section>}
        {codigo && <Dialogo titulo="Código de acceso" cerrar={() => ponC('')}><Codigo tipo="acceso" codigo={codigo} texto="Con este enlace pones una contraseña nueva en SAYAGO. Vale una vez y dura 24 horas." /></Dialogo>}
        {borra && <Confirmar titulo={`Eliminar a ${x.ficha.nombre}`} texto="Se borran su cuenta y todos sus datos, también los mensajes. No se puede deshacer." palabra="ELIMINAR" boton="Eliminar para siempre" cerrar={() => ponB(false)} hacer={async () => { if (await probar(async () => { await vaciarEnvios(x.id); await llamar('eliminar_cliente', { atleta: x.id }) })) { await d.sincronizar(); avisar('Cliente eliminado.'); ir('/equipo') } }} />}
      </div>
    </Lamina>
  )
}

const ANOTA: [string, string][] = [['peso', 'Peso'], ['sueno', 'Horas de sueño'], ['calidad', 'Calidad del sueño'], ['agua', 'Agua'], ['pasos', 'Pasos'], ['energia', 'Energía'], ['hambre', 'Hambre'], ['estres', 'Estrés'], ['digestion', 'Digestión'], ['molestia', 'Molestias']]
/** Qué partes de la app usa y qué se le pide. Apagar algo lo esconde: no borra ningún dato. */
function Necesita({ f, pon }: { f: Atleta; pon: (f: Atleta) => void }) {
  const [ab, abre] = useState(false), ms = modulosDe(f), suyo = f.deporte, disc = suyo?.disciplinas ?? (f.vista?.perfil ? PERFILES[f.vista.perfil].disciplinas : undefined) ?? [], base: Deporte = { modulos: ms, disciplinas: disc, ...suyo }, c = (z: Partial<Deporte>) => { const n = { ...base, ...z }; for (const k of Object.keys(n) as (keyof Deporte)[]) if (n[k] === undefined) delete n[k]; pon({ ...f, deporte: n }) }, seg = suyo?.seguimiento
  return <section className="pila"><button type="button" className="fila-boton cabecera" aria-expanded={ab} onClick={() => abre(!ab)}><span className="crece"><h2>Qué necesita</h2><span className="suave chica">{ms.map((m) => MODULOS[m][0]).join(', ')}</span></span><span className="oro">{ab ? 'Cerrar' : 'Cambiar'}</span></button>
    {ab && <div className="pila"><p className="suave chica">Solo ve lo que dejes encendido. Apagar algo lo esconde, pero no borra nada.</p>{(Object.keys(MODULOS) as Modulo[]).map((m) => <label key={m} className="marcar"><input type="checkbox" checked={ms.includes(m)} onChange={(e) => c({ modulos: e.target.checked ? [...ms, m] : ms.filter((q) => q !== m) })} /><i /><span><b>{MODULOS[m][0]}</b><br /><span className="suave chica">{MODULOS[m][1]}</span></span></label>)}
      {f.vista?.perfil && suyo && <button type="button" className="enlace" onClick={() => { const { deporte: _d, ...z } = f; pon(z) }}>Volver a lo recomendado para {PERFILES[f.vista.perfil].t.toLowerCase()}</button>}
      {ms.includes('deporte') && <fieldset className="pila junta"><legend><b>Sus disciplinas</b></legend>{[...new Set(IDS_MODALIDAD.filter((m) => m !== 'descanso').map((m) => MODALIDADES[m].familia))].map((g) => <div key={g} className="fila envuelve"><span className="suave chica" style={{ width: 110 }}>{FAMILIAS[g].t}</span>{IDS_MODALIDAD.filter((m) => m !== 'descanso' && MODALIDADES[m].familia === g).map((m) => <button key={m} type="button" className="boton chico" aria-pressed={disc.includes(m)} onClick={() => c({ disciplinas: disc.includes(m) ? disc.filter((q) => q !== m) : [...disc, m] })}>{MODALIDADES[m].t}</button>)}</div>)}</fieldset>}
      <div className="pila junta"><h3>Qué anota y cada cuánto</h3><div className="rejilla">{ANOTA.map(([k, t]) => <label key={k} className="campo"><span>{t}</span><select value={suyo?.registros?.[k] ?? ''} onChange={(e) => { const r = { ...suyo?.registros }; if (e.target.value) r[k] = e.target.value as Cada; else delete r[k]; c({ registros: Object.keys(r).length ? r : undefined } as never) }}><option value="">Como siempre</option><option value="diario">Cada día</option><option value="semanal">El día de revisión</option><option value="nunca">No hace falta</option></select></label>)}</div></div>
      <div className="pila junta"><h3>Duración del seguimiento</h3><p className="suave chica">Puede empezar antes que el bloque y durar más. Al acabar, lo registrado se queda.</p><div className="rejilla"><Fecha etiqueta="Empieza" v={seg?.inicio ?? ''} alCambiar={(q) => c({ seguimiento: q ? { inicio: q, semanas: seg?.semanas ?? 12 } : undefined } as never)} /><label className="campo"><span>Semanas</span><Numero v={seg?.semanas ?? null} dec={0} max={104} alCambiar={(n) => seg && n && c({ seguimiento: { ...seg, semanas: n } })} /></label><label className="campo"><span>Revisar el bloque en las semanas</span><input key={(suyo?.revisiones ?? []).join()} defaultValue={suyo?.revisiones?.join(', ') ?? ''} placeholder="2, 6" onBlur={(e) => { const s = [...e.target.value.matchAll(/\d+/g)].map((m) => +m[0]).filter((n) => n >= 1 && n <= 16); c({ revisiones: s.length ? s : undefined } as never) }} /></label></div></div></div>}
  </section>
}
