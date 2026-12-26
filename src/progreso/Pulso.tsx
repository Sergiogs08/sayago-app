import {distribucion,lecturas} from './criterios.ts'
import {enPausa} from '../dominio/pausas.ts'
import { Link } from 'wouter'
import { rutinaEn, semanaBloque } from '../dominio/bloque.ts'
import { Vitrina, Insignia, descargar } from './Trofeos.tsx'
import { useMemo, useState } from 'react'
import { propuesta, textoSerie } from '../dominio/analisis.ts'
import { corta, hoy, lunes, num, sumar } from '../dominio/fechas.ts'
import { IDS_MUSCULO, MUSCULOS, type Ejercicio, type Musculo } from '../dominio/tipos.ts'
import { Mini } from '../escena/Escena.tsx'
import { leerPref, useSujeto } from '../ui/contexto.tsx'
import { sonar } from '../ui/sonido.ts'
import { banca, grado, regla, tendencia, carrera, cerradas, comparar, ghost, historial, resumen } from './motor.ts'
import './pulso.css'

export function Pulso({ ej }: { ej: Ejercicio }) {
  const { x, d, base, soyPreparador } = useSujeto()
  const fecha = hoy()
  const ss = useMemo(() => cerradas(x.sesiones, fecha), [x.sesiones, fecha])
  const h = useMemo(() => historial(ss, ej, x), [ss, ej, x.dias])
  const [abierto, abrir] = useState(false)
  const [personal, elegir] = useState(false)
  const [periodo, periodoDe] = useState(4)
  const clave = 'sg-regla-v1-' + d.usuario.id + '-' + x.id + '-' + ej.id
  const [[n,umbral], reglaDe] = useState(() => soyPreparador ? regla(clave) : [3,2])
  const [limite,limitar]=useState(()=>{
    if(soyPreparador) try {
      const v=localStorage.getItem(clave+'-rir')
      if(v!==null && ['0','1','2'].includes(v)) return Number(v)
    } catch { /* dispositivo restringido */ }
    return 0
  })
  const [guardada, mensaje] = useState('')
  function guardar(a:number,b:number,r=limite) {
    limitar(r)
    reglaDe([a,b])
    try { localStorage.setItem(clave+'-rir',String(r)); localStorage.setItem(clave, JSON.stringify([a,b])); mensaje('Guardada en este dispositivo.') }
    catch { mensaje('Disponible solo en esta visita.') }
  }
  const [musculo, enfocar] = useState<Musculo>(ej.primarios[0] ?? IDS_MUSCULO[0])
  const [periodoResumen, inicio] = useState('mes')
  const desde = periodoResumen === 'mes' ? fecha.slice(0,7)+'-01' : periodoResumen === 'semana' ? sumar(fecha,-6) : fecha.slice(0,4)+'-01-01'
  const [estado, avisar] = useState('')
  const seis=useMemo(()=>distribucion(ss,d.ejercicios,musculo,fecha),[ss,d.ejercicios,musculo,fecha])
  const cargaMax=Math.max(1,...seis.map(f=>f.principal))
  const ultima = h.filas.at(-1)
  if (!ultima) return null
  const g = ghost(h.filas, personal)
  const { racha, xp, nivel, hitos, bancaKg } = carrera(ss, fecha,x.pausas)
  const reto = hitos.filter(([,v,m]) => v < m).sort((a,b) => b[1]/b[2]-a[1]/a[2])[0]
  const indice = grado(bancaKg)
  const proxima = banca[indice+1]
  const curva = tendencia(h.filas)
  const techo = Math.max(...curva.map(q => q.reps))
  const rutina = x.rutina?.contenido
  const bloque = rutina && semanaBloque(rutina,fecha)
  const item = rutina && rutinaEn(rutina,fecha).dias.flatMap(dia => dia.items)
    .find(i => i.ejercicioId === ej.id && ultima.filas.some(q => q.itemId === i.id))
  const sugerencia = !enPausa(x,fecha) && item && x.rutina?.id === ultima.plan && !bloque?.antes && !bloque?.despues && (!x.rutina?.hasta || x.rutina.hasta >= fecha) ? propuesta(item,ej,{fecha:ultima.fecha,series:ultima.filas.filter(q=>q.itemId===item.id)},0,{descarga:bloque?.descarga}) : null
  const bloques = comparar(h.filas, periodo === 0, periodo, fecha)
  const semana = ss.filter(s => s.fecha >= lunes(fecha)).flatMap(s => s.filas)
  const directas = semana.filter(q => d.ejercicios.get(q.ejercicioId)?.primarios.includes(musculo))
  const semanaPlan=rutina && !bloque?.antes && !bloque?.despues && (!x.rutina?.hasta || x.rutina.hasta>=fecha)
    ? rutinaEn(rutina,fecha).dias.filter(dia=>dia.items.length) : []
  const cumplidas=semanaPlan.filter(dia=>ss.some(s=>s.fecha>=lunes(fecha) && s.plan===x.rutina?.id && s.dia===dia.id && s.completa))
  const texto = resumen(ss, desde, fecha)
  async function compartir() {
    try {
      if (navigator.share) await navigator.share({text: texto})
      else { await navigator.clipboard.writeText(texto); avisar('Resumen copiado.') }
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) avisar('Selecciona el texto de la tarjeta para copiarlo.')
    }
  }
  return <section className="sg-pulso" data-movimiento={leerPref().movimiento}>
    <button className="fila-boton" type="button" aria-expanded={abierto} onClick={() => {
      if (!abierto) sonar('rueda')
      abrir(!abierto)
    }}>
      <Insignia activa tipo={ultima.marca?0:3} grado={Math.min(2,Math.floor(h.rango/2))}/>
      <span className="crece"><b className="oro">{ultima.marca ? 'Récord de ' + ultima.marca + ' · ' + corta(ultima.fecha) : 'Progreso personal'}</b>
        <span className="suave">Nivel {nivel} · {racha} sem. de racha</span></span>
      <span>{abierto ? 'Cerrar' : 'Ver logros'}</span>
    </button>
    {abierto && <div className="pila">
      <div className="sg-ficha">
        <p className="sg-rotulo">Historial · {h.filas.length} sesiones</p>
        <h2>{ej.nombre} · {h.records} {h.records === 1 ? 'récord' : 'récords'}</h2>
        {h.pct!==null && h.filas.length>1 && <details>
          <summary>Clasificación personal · cinco mejores sesiones</summary>
          {[...h.filas].sort((a,b)=>b.valor-a.valor).slice(0,5).map((f,i)=><p key={f.id} className="sg-par">
            <span>{i+1} · {corta(f.fecha)} {f.fecha.slice(0,4)}</span><b>{textoSerie(f.mejor,ej)}</b></p>)}
          <p className="suave">Orden por puntuación de fuerza, sin RIR. Con peso corporal se usa la referencia actual en todas las sesiones.</p>
        </details>}
        {ej.id === 'press-banca' && ej.equipo === 'barra' && <div className="sg-banca">
          <div className="sg-par"><strong>{banca[indice][1]}</strong><b>{num(bancaKg,2)} kg</b></div>
          <progress aria-label="Rango de banca" value={bancaKg} max={proxima?.[0] ?? bancaKg}/>
          <p>{proxima ? 'Faltan '+num(proxima[0]-bancaKg,2)+' kg para '+proxima[1] : 'Rango máximo'}</p>
          <details><summary>Rangos del juego</summary>
            <p className="suave">Mayor carga registrada en banca plana con barra. Sin estimar el 1RM.</p>
            {banca.map(([kg,t],i)=><p key={t} className={'sg-par '+(indice>=i?'oro':'suave')}><span>{t}</span><b>{kg} kg</b></p>)}
          </details>
        </div>}
        {h.pct !== null ? <><b className="oro">Rango personal {h.rango}/6 · +{num(h.pct)} %</b>
          <p className="suave">Mejor puntuación de serie frente a la primera sesión, sin RIR. {h.siguiente ? 'Siguiente rango al +' + h.siguiente + ' %.' : 'Rango máximo.'}</p></>
          : <p>Falta una carga comparable para dar un rango.</p>}
      </div>
      <div className="sg-ficha">
        <h2>Ghost · {g?.titulo ?? 'Misma carga'}</h2>
        <select aria-label="Referencia Ghost" value={Number(personal)} onChange={ev => elegir(ev.target.value === '1')}>
          <option value="0">Sesión anterior</option><option value="1">Mejor serie anterior</option>
        </select>
        {g ? <><div className="sg-duo">{[g.a,g.b].map((q,i)=><div key={i}>
          <small>{i?'Última':'Referencia'} · {corta(i?ultima.fecha:g.fecha)}</small>
          <b>{textoSerie(q,ej)}</b><small>RIR {q.rir ?? '—'}</small>
          <progress aria-label={i?'Repeticiones actuales':'Repeticiones de referencia'} max={Math.max(g.a.reps,g.b.reps)} value={q.reps}/>
        </div>)}</div>
          <p>{g.delta ? (g.delta > 0 ? '+' : '') + g.delta + ' repeticiones' : g.rir === null ? 'Mismas repeticiones' : 'RIR ' + g.a.rir + ' → ' + g.b.rir}</p>
          <p className="suave">{g.titulo==='Esfuerzo distinto' ? 'Cambió la reserva de repeticiones. No se asigna victoria.' : g.delta > 0 ? 'Consolida las repeticiones dentro del RIR pautado.' : 'Comprueba que el recorrido y el esfuerzo sean comparables.'}</p></>
          : <p>Necesitas dos sesiones con al menos una carga en común.</p>}
      </div>
      <details>
        <summary>Tendencia y próxima sesión</summary>
        <p>Mejor serie con la misma carga que la última referencia · {num(ultima.mejor.kg,2)} kg</p>
        <div className="sg-barras">{curva.map(q=><div key={q.id} title={q.fecha}>
          <b>{q.reps}</b><i style={{height:70*q.reps/techo+'px'}}/><small>{q.fecha.slice(-2)}/{q.fecha.slice(5,7)}</small>
        </div>)}</div>
        <p className="suave">{sugerencia?.texto ?? 'Consulta la pauta de tu rutina para la siguiente sesión.'}</p>
        {h.records>0 && <><h3>Últimos récords</h3>{h.filas.filter(f=>f.marca).slice(-5).reverse().map(f=><p className="sg-par" key={f.id}>{corta(f.fecha)} · {f.marca}<b>{textoSerie(f.premiada,ej)}</b></p>)}</>}
      </details>
      <details>
        <summary>Vitrina · {xp} XP</summary>
        <progress aria-label="Experiencia del nivel" value={xp % 1000} max={1000}/>
        <p>{1000 - xp % 1000} XP para el nivel {nivel + 1}</p>
        <p className="suave">100 XP por día entrenado y 200 por semana activa. Basta una sesión terminada por semana.</p>
        {semanaPlan.length>0 && !enPausa(x,fecha) && <div className="sg-ficha">
          <b>Reto semanal · {cumplidas.length}/{semanaPlan.length} sesiones completas</b>
          <progress aria-label="Sesiones del plan" value={cumplidas.length} max={semanaPlan.length}/>
          <p className="suave">{cumplidas.length===semanaPlan.length ? 'Semana completada. Respeta tus descansos.' : 'Cada día de rutina cuenta una vez al completar las series previstas.'}</p>
        </div>}
        {enPausa(x,fecha) && <p>Plan en pausa. Las semanas completas de pausa conservan la racha sin sumar XP por descanso.</p>}
        {reto && <p>Próximo reto · {reto[0]}</p>}
        <Vitrina hitos={hitos}/>
      </details>
      <details>
        <summary>Lab · comparar bloques</summary>
        <select aria-label="Bloques" value={periodo} onChange={ev => periodoDe(Number(ev.target.value))}>
          <option value={0}>Últimos dos planes</option>
          {[2,4,6,8].map(v => <option value={v} key={v}>Dos periodos de {v} semanas</option>)}
        </select>
        <div className="sg-duo">{bloques.map((b,i) => <div key={i}>
          <b>{i ? 'Reciente' : 'Anterior'}</b>
          {b ? <><p>{b.desde} — {b.hasta}</p><p>{b.sesiones} sesiones · {b.series} series</p>
            <p>Mejor serie · {textoSerie(b.mejor, ej)}</p>
            <p>{num(b.series/b.dias)} series por día entrenado</p>
            <p>RIR medio · {b.media===null?'—':num(b.media)} ({b.registradas}/{b.series})</p></> : <p>Sin registros en este bloque.</p>}
        </div>)}</div>
        {bloques[0] && bloques[1] && <p className="suave">{bloques[1].mejor.kg===bloques[0].mejor.kg
          ? 'Cambio a igual carga · '+(bloques[1].mejor.reps-bloques[0].mejor.reps)+' repeticiones'
          : 'Cargas distintas. Compara los registros con Ghost.'}</p>}
      </details>
      <details>
        <summary>Mapa muscular · esta semana</summary>
        <select aria-label="Músculo" value={musculo} onChange={ev => enfocar(ev.target.value as Musculo)}>
          {IDS_MUSCULO.map(m => <option key={m} value={m}>{MUSCULOS[m].nombre}</option>)}
        </select>
        <div className="fila"><Mini oro={{ [musculo]: 1 }} />
          <div><b>{directas.length} series directas</b>
          <p>{[...new Set(directas.map(q => d.ejercicios.get(q.ejercicioId)?.nombre))].join(' · ') || 'Sin trabajo directo registrado'}</p></div>
        </div>
        <p className="suave">{seis[5].secundaria} series indirectas · {seis[5].dias} días de trabajo directo</p>
        <div className="sg-barras" aria-label="Series directas en seis semanas, incluida la actual">{seis.map((q,i)=><div key={q.inicio} className={i===5?'sg-hoy':''}>
          <b>{q.principal}</b><i style={{height:70*q.principal/cargaMax+'px'}}/><small>{q.inicio.slice(-2)}/{q.inicio.slice(5,7)}</small>
        </div>)}</div>
        <p className="suave">Series directas por semana desde el lunes indicado. La última está en curso.</p>
        <Link className="boton chico" href={base+'/cuerpo/'+musculo}>Explorar en 3D</Link>
      </details>
      {soyPreparador && <details>
        <summary>Coach DNA · regla de revisión</summary>
        <p>Detectar una caída respecto a la primera sesión de la ventana con la misma carga.</p>
        <label>Sesiones <select aria-label="Sesiones" value={n} onChange={ev => guardar(Number(ev.target.value),umbral)}>{[3,4,5].map(v => <option key={v}>{v}</option>)}</select></label>
        <label>Caída mínima en repeticiones <select aria-label="Caída mínima en repeticiones" value={umbral} onChange={ev => guardar(n,Number(ev.target.value))}>{[1,2,3].map(v => <option key={v}>{v}</option>)}</select></label>
        <label>Alerta de RIR igual o inferior a <select value={limite} onChange={ev=>guardar(n,umbral,Number(ev.target.value))}>{[0,1,2].map(v=><option key={v}>{v}</option>)}</select></label>
        <div aria-live="polite" className="sg-analisis">{lecturas(h.filas,n,umbral,limite).map(t=><p key={t}>{t}</p>)}</div>
        <button type="button" className="boton chico" onClick={()=>guardar(3,2,0)}>Restablecer límites</button>
        <p className="suave">{guardada} Solo afecta a esta revisión local. El plan permanece intacto.</p>
      </details>}
      {!soyPreparador && <details>
        <summary>Wrapped · compartir resumen</summary>
        <select aria-label="Periodo del resumen" value={periodoResumen} onChange={ev => { inicio(ev.target.value); avisar('') }}>
          <option value="semana">Últimos siete días</option>
          <option value="mes">Este mes</option>
          <option value="anual">Este año</option>
        </select>
        <p className="sg-tarjeta">{texto}</p>
        <button type="button" className="boton chico" onClick={compartir}>Compartir o copiar</button>
        <button type="button" className="boton chico" onClick={()=>{try { descargar(texto) } catch { avisar('No se pudo crear el PNG. Puedes copiar el texto.') }}}>Guardar PNG</button>
        {h.records>0 && <button className="boton chico" type="button" onClick={()=>{
          const f=h.filas.findLast(q=>q.marca)!
          try { descargar('SAYAGO · '+f.fecha+'\n'+textoSerie(f.premiada,ej)+'\n'+ej.nombre+'\nRécord de '+f.marca,true) }
          catch { avisar('No se pudo crear la tarjeta.') }
        }}>Guardar último récord</button>}
        <p role="status">{estado}</p>
      </details>}
    </div>}
  </section>
}
