import { useCallback, useEffect, useRef, useState } from 'react'
import { acaba, alDia, avisos, deshaz, LIBRE, lleva, marca, para, queda, sigue, solo, total, type Crono as C } from '../../dominio/deporte/crono.ts'
import type { IdModalidad } from '../../dominio/deporte/modalidades.ts'
import type { Valor } from '../../dominio/deporte/referencias.ts'
import { escribeTiempo } from '../../dominio/deporte/tiempo.ts'
import { diceMetros, FASES } from '../../dominio/deporte/tramos.ts'
import { useDespierta } from '../../ui/despierta.ts'
import { Trazo } from '../../ui/iconos.tsx'
import { Confirmar } from '../../ui/piezas.tsx'
import { sonar } from '../../ui/sonido.ts'
import { guardaCrono } from './acciones.ts'
import { dicePedido, metaDe } from './comun.tsx'

const entero = (s: number) => { const n = Math.floor(s + 1e-6), h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), q = String(n % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}` }
/** El cronómetro a pantalla completa: qué se hace ahora, cuánto falta y qué viene. Lo que va por tiempo pasa solo; lo que va por distancia lo marca quien corre. */
export function Crono({ de, nombre, modalidad, vs, cambia, listo, salir }: { de: C; nombre: string; modalidad: IdModalidad; vs: Map<string, Valor>; /** cada paso cerrado */ cambia?: (c: C) => void; listo: (c: C) => void; salir: () => void }) {
  const [c, ponC] = useState(() => alDia(de, Date.now())), [t, ponT] = useState(() => Date.now()), act = useRef(c), antes = useRef(t), [fin, ponFin] = useState(false), avisa = useRef(cambia); avisa.current = cambia
  useDespierta(c.fin === null)
  const pon = useCallback((q: C) => { const n = q.vueltas.length !== act.current.vueltas.length; act.current = q; guardaCrono(q); ponC(q); if (n) avisa.current?.(q) }, [])
  useEffect(() => {
    guardaCrono(act.current)
    const late = () => { const a = Date.now(), v = act.current, q = alDia(v, a), xs = a - antes.current < 3000 ? avisos(v, antes.current, q, a) : []; antes.current = a; if (q !== v) pon(q); if (xs.includes('cuenta')) sonar('cuenta'); if (xs.includes('cambio')) sonar('descanso'); if (xs.includes('fin')) sonar('final'); ponT(a) }
    const h = setInterval(late, 200); document.addEventListener('visibilitychange', late); return () => { clearInterval(h); document.removeEventListener('visibilitychange', late) }
  }, [pon])
  const i = c.xs[c.i] ?? LIBRE, va = lleva(c, t), q = queda(c, t), auto = solo(i) && !c.libre, sig = c.xs[c.i + 1], p = metaDe(i, vs, modalidad), acabado = c.fin !== null, dice = (z: typeof i) => z.metros ? diceMetros(z.metros) : z.segundos ? entero(z.segundos) : ''
  const pulsa = () => { sonar(acabado ? 'toque' : 'serie'); pon(marca(act.current, Date.now())) }, objetivo = p?.tipo === 'tiempo' ? p.segundos[1] : null, k = i.segundos && q !== null ? 1 - q / i.segundos : objetivo ? Math.min(1, va / objetivo) : 0
  const trabajo = c.xs.filter((z) => z.tipo === 'trabajo'), hechos = c.vueltas.filter((v) => v.tipo === 'trabajo').length
  return <main className="crono" data-tipo={i.tipo} data-parado={c.parado !== null || undefined} aria-label={`Cronómetro de ${nombre}`}>
    <header><button type="button" className="boton redondo" aria-label="Volver a la sesión. El tiempo sigue" onClick={salir}><Trazo n="atras" /></button><p className="crece"><b>{nombre}</b><span className="num suave">{entero(total(c, t))} en total</span></p>{!c.libre && <span className="pastilla num">{Math.min(hechos + (i.tipo === 'trabajo' && !acabado ? 1 : 0), trabajo.length)} de {trabajo.length}</span>}</header>
    <section className="crono-centro" aria-live="polite">
      <p className="crono-fase">{acabado ? 'Terminado' : c.libre ? 'Tiempo libre' : i.tipo === 'pausa' ? 'Recupera' : FASES[i.fase]}{i.vueltas > 1 && !acabado && <span className="num">, vuelta {i.vuelta} de {i.vueltas}</span>}</p>
      <h1>{acabado ? 'Hecho' : c.libre ? `Vuelta ${c.vueltas.length + 1}` : i.tipo === 'pausa' ? (i.metros ? `${dice(i)} suaves` : i.activa ? 'En movimiento' : 'Descansa') : <>{dice(i) || i.que}{i.de > 1 && <small className="num"> {i.n} de {i.de}</small>}</>}</h1>
      {!acabado && i.tipo === 'trabajo' && !c.libre && dice(i) && i.que !== FASES[i.fase] && <p className="suave">{i.que}{i.estilo && `, ${i.estilo.toLowerCase()}`}</p>}
      <div className="crono-reloj" style={{ ['--k' as string]: k }} role="timer"><b className="num">{acabado ? entero(total(c, t)) : q !== null ? entero(Math.ceil(q)) : entero(va)}</b>{!acabado && objetivo !== null && q === null && <span className="num" data-pasa={va > objetivo + 0.5 || undefined}>Objetivo, {dicePedido(p)}</span>}{!acabado && p && p.tipo !== 'tiempo' && <span>{p.tipo === 'pendiente' ? 'Por sensaciones' : dicePedido(p)}</span>}</div>
      {!acabado && sig && <p className="crono-sig"><span className="suave">Después</span> {sig.tipo === 'pausa' ? `recuperación, ${dice(sig)}` : [dice(sig), sig.que !== FASES[sig.fase] ? sig.que.toLowerCase() : FASES[sig.fase].toLowerCase()].filter(Boolean).join(', ')}</p>}
    </section>
    <div className="crono-mandos">{acabado ? <button type="button" className="boton principal brasa lleno" onClick={() => listo(c)}>Ver y guardar</button> : c.parado !== null ? <button type="button" className="boton principal brasa lleno" onClick={() => pon(sigue(act.current, Date.now()))}>Seguir</button> : <button type="button" className="boton crono-marca" data-auto={auto || undefined} data-son="no" onClick={pulsa}>{auto ? i.tipo === 'pausa' ? 'Saltar recuperación' : 'Pasar al siguiente' : c.libre ? 'Marcar vuelta' : 'He llegado'}</button>}
      <div className="fila"><button type="button" className="boton" disabled={!c.vueltas.length} onClick={() => pon(deshaz(act.current))}>Deshacer</button>{!acabado && c.parado === null && <button type="button" className="boton" onClick={() => pon(para(act.current, Date.now()))}>Pausa</button>}{!acabado && <button type="button" className="boton" onClick={() => ponFin(true)}>Acabar</button>}</div></div>
    {c.vueltas.length > 0 && <ol className="crono-vueltas" aria-label="Tiempos marcados">{[...c.vueltas].reverse().slice(0, 30).map((v) => <li key={v.n} data-tipo={v.tipo}><span>{v.tipo === 'pausa' ? 'Recuperación' : v.metros ? diceMetros(v.metros) : `Tramo ${v.n}`}</span><b className="num">{escribeTiempo(v.segundos)}</b></li>)}</ol>}
    <p className="suave chica crono-aviso">El tiempo sigue aunque apagues la pantalla o cierres la app. Los avisos con sonido solo se oyen con la app abierta.</p>
    {fin && <Confirmar titulo="Acabar aquí" texto={trabajo.length > hechos && !c.libre ? `Te quedan ${trabajo.length - hechos} tramos. Se guarda lo que has hecho.` : 'Se guardan los tiempos y pasas al registro.'} boton="Acabar y registrar" hacer={() => { const z = acaba(act.current, Date.now()); pon(z); listo(z) }} cerrar={() => ponFin(false)} />}
  </main>
}
