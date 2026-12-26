import { useMemo, useState } from 'react'
import { textoSerie } from '../dominio/analisis.ts'
import { corta, hoy, lunes, num, sumar } from '../dominio/fechas.ts'
import { IDS_MUSCULO, MUSCULOS, type Ejercicio, type Musculo } from '../dominio/tipos.ts'
import { Mini } from '../escena/Escena.tsx'
import { leerPref, useSujeto } from '../ui/contexto.tsx'
import { sonar } from '../ui/sonido.ts'
import { carrera, cerradas, comparar, ghost, historial, resumen, revision } from './motor.ts'
import './pulso.css'

export function Pulso({ ej }: { ej: Ejercicio }) {
  const { x, d, soyPreparador } = useSujeto()
  const fecha = hoy()
  const ss = useMemo(() => cerradas(x.sesiones, fecha), [x.sesiones, fecha])
  const h = useMemo(() => historial(ss, ej, x), [ss, ej, x.dias])
  const [abierto, abrir] = useState(false)
  const [personal, elegir] = useState(false)
  const [periodo, periodoDe] = useState(4)
  const [n, cambiarN] = useState(3), [umbral, cambiarU] = useState(2)
  const [musculo, enfocar] = useState<Musculo>(ej.primarios[0] ?? IDS_MUSCULO[0])
  const [desde, inicio] = useState(fecha.slice(0,7) + '-01')
  const [estado, avisar] = useState('')
  const ultima = h.filas.at(-1)
  if (!ultima) return null
  const g = ghost(h.filas, personal)
  const { racha, xp, nivel, hitos } = carrera(ss, fecha)
  const reto = hitos.find(([,v,m]) => v < m)
  const bloques = comparar(h.filas, periodo === 0, periodo, fecha)
  const semana = ss.filter(s => s.fecha >= lunes(fecha)).flatMap(s => s.filas)
  const directas = semana.filter(q => d.ejercicios.get(q.ejercicioId)?.primarios.includes(musculo))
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
      if (!abierto && ultima.marca) sonar('record')
      abrir(!abierto)
    }}>
      <span className="crece"><b className="oro">{ultima.marca ? 'Récord de ' + ultima.marca + ' · ' + corta(ultima.fecha) : 'Progreso personal'}</b>
        <span className="suave">Nivel {nivel} · {racha} sem. de racha</span></span>
      <span>{abierto ? 'Cerrar' : 'Ver logros'}</span>
    </button>
    {abierto && <div className="pila">
      <div>
        <h2>{ej.nombre} · {h.records} {h.records === 1 ? 'récord' : 'récords'}</h2>
        {h.pct !== null ? <><b className="oro">Rango personal {h.rango}/6 · +{num(h.pct)} %</b>
          <p className="suave">Mejor puntuación de serie frente a la primera sesión, sin RIR. {h.siguiente ? 'Siguiente rango al +' + h.siguiente + ' %.' : 'Rango máximo.'}</p></>
          : <p>Falta una carga comparable para dar un rango.</p>}
      </div>
      <div>
        <h2>Ghost · {g?.supera ? 'Superado' : 'Misma carga'}</h2>
        <select aria-label="Referencia Ghost" value={Number(personal)} onChange={ev => elegir(ev.target.value === '1')}>
          <option value="0">Sesión anterior</option><option value="1">Mejor serie anterior</option>
        </select>
        {g ? <><p className="num">{textoSerie(g.a, ej)} → {textoSerie(g.b, ej)}</p>
          <p>{g.delta ? (g.delta > 0 ? '+' : '') + g.delta + ' repeticiones' : g.rir === null ? 'Mismas repeticiones' : 'RIR ' + g.a.rir + ' → ' + g.b.rir}</p>
          <p className="suave">{g.delta > 0 ? 'Consolida las repeticiones dentro del RIR pautado.' : 'Comprueba que el recorrido y el esfuerzo sean comparables.'}</p></>
          : <p>Necesitas dos sesiones con al menos una carga en común.</p>}
      </div>
      <details>
        <summary>Vitrina · {xp} XP</summary>
        <progress aria-label="Experiencia del nivel" value={xp % 1000} max={1000}/>
        <p>{1000 - xp % 1000} XP para el nivel {nivel + 1}</p>
        <p className="suave">100 XP por día entrenado y 200 por semana activa. Basta una sesión terminada por semana.</p>
        {reto && <p>Próximo reto · {reto[0]}</p>}
        {hitos.map(([nombre,v,m], i) => <p key={nombre} className={v >= m ? 'oro' : 'suave'}>
          {v >= m ? '◆ ' : '◇ '}{nombre} · {Math.min(v,m)}/{m} {i < 3 ? 'días' : 'semanas seguidas'}</p>)}
      </details>
      <details>
        <summary>Lab · comparar bloques</summary>
        <select aria-label="Bloques" value={periodo} onChange={ev => periodoDe(Number(ev.target.value))}>
          <option value={0}>Últimos dos planes</option>
          {[2,4,6,8].map(v => <option value={v} key={v}>Dos periodos de {v} semanas</option>)}
        </select>
        {bloques.map((b,i) => <div key={i}>
          <b>{i ? 'Reciente' : 'Anterior'}</b>
          {b ? <><p>{b.desde} — {b.hasta}</p><p>{b.sesiones} sesiones · {b.series} series</p>
            <p>Mejor serie · {textoSerie(b.mejor, ej)}</p></> : <p>Sin registros en este bloque.</p>}
        </div>)}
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
      </details>
      {soyPreparador && <details>
        <summary>Coach DNA · regla de revisión</summary>
        <p>Detectar una caída respecto a la primera sesión de la ventana con la misma carga.</p>
        <label>Sesiones <select value={n} onChange={ev => cambiarN(Number(ev.target.value))}>{[3,4,5].map(v => <option key={v}>{v}</option>)}</select></label>
        <label>Caída mínima en repeticiones <select value={umbral} onChange={ev => cambiarU(Number(ev.target.value))}>{[1,2,3].map(v => <option key={v}>{v}</option>)}</select></label>
        <p role="status">{revision(h.filas, n, umbral)}</p>
        <p className="suave">Simulación temporal. El plan permanece intacto.</p>
      </details>}
      {!soyPreparador && <details>
        <summary>Wrapped · compartir resumen</summary>
        <select aria-label="Periodo del resumen" value={desde} onChange={ev => { inicio(ev.target.value); avisar('') }}>
          <option value={sumar(fecha,-6)}>Últimos siete días</option>
          <option value={fecha.slice(0,7) + '-01'}>Este mes</option>
          <option value={fecha.slice(0,4) + '-01-01'}>Este año</option>
        </select>
        <p className="sg-tarjeta">{texto}</p>
        <button type="button" className="boton chico" onClick={compartir}>Compartir o copiar</button>
        <p role="status">{estado}</p>
      </details>}
    </div>}
  </section>
}
