import {DespensaPlan} from './DespensaPlan.tsx'
import { useState } from 'react'
import { comido, dietaDe, dietaEn, extrasDe, macros, macrosDia, planDeHoy, rutinaVigente, tipoEn } from '../dominio/analisis.ts'
import { aOjo } from '../dominio/compra.ts'
import { modoDia } from '../dominio/nutricion.ts'
import { corta, DIAS, hoy, lunes, num, sumar } from '../dominio/fechas.ts'
import type { Extra, ItemDieta } from '../dominio/tipos.ts'
import { Grafico } from '../graficos/Graficos.tsx'
import { useSujeto } from '../ui/contexto.tsx'
import { motor } from '../escena/motor.ts'
import { Foto } from '../ui/Foto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Plato, Titular } from '../ui/Heroe.tsx'
import { Barra, Lamina, Segmento } from '../ui/piezas.tsx'
import { guardarDia } from './acciones.ts'
import { Compra } from './Compra.tsx'
import { Apuntar } from './Apuntar.tsx'
import { Diario } from './Diario.tsx'
import { Flexible } from './Flexible.tsx'

const MAC = [['p', 'Proteína'], ['h', 'Hidratos'], ['g', 'Grasa']] as const
const orden = (n: number) => String(n + 1).padStart(2, '0')

export function Dieta() {
  const { d, x, soyPreparador } = useSujeto(), h = hoy(), [f, ponF] = useState(h), [vista, ponV] = useState<'dia' | 'semana' | 'compra'>('dia')
  const [elegida, ponE] = useState<{ f: string; i: number } | null>(null), [apunta, ponAp] = useState<{ comidaId?: string; libre?: boolean; edita?: Extra } | null>(null)
  const r = rutinaVigente(x, f), dt = dietaEn(x, f), dia = dt && dietaDe(dt.contenido, r, f), reg = x.dias.find((q) => q.fecha === f), hechas = reg?.comidas ?? {}, { total: lleva } = comido(x, f, d.alimentos)
  const total = dia && macrosDia(dia, d.alimentos), entreno = r && planDeHoy(r, f), puede = !soyPreparador && f <= h, l = lunes(f)
  const marcar = (id: string) => { if (!puede) return; void guardarDia(d, x, f, { comida: [id, !hechas[id]] }); if (!hechas[id]) motor.destello(true) }
  const cuando = f === h ? 'Hoy' : f === sumar(h, -1) ? 'Ayer' : f === sumar(h, 1) ? 'Mañana' : corta(f)
  const linea = (i: ItemDieta) => { const a = d.alimentos.get(i.alimentoId), u = aOjo(a, i.gramos); return <li key={i.id} className="fila entre"><span>{a?.nombre}{u && <span className="suave chica num">, {u}</span>}{i.cambios?.length ? <span className="suave chica"><br />o {i.cambios.map((c) => `${d.alimentos.get(c.alimentoId)?.nombre.toLowerCase()} ${c.gramos} g`).join(', o ')}</span> : null}</span><span className="num fijo">{num(i.gramos, 0)} g</span></li> }
  const dialogo = apunta && <Apuntar f={f} {...apunta} cerrar={() => ponAp(null)} />
  const tira = <div className="tira-semana"><button type="button" className="boton redondo" aria-label="Semana anterior" onClick={() => ponF(sumar(f, -7))}><Trazo n="atras" /></button>
    <div role="group" aria-label="Día de la semana">{DIAS.map((t, i) => { const q = sumar(l, i), z = x.dias.find((o) => o.fecha === q), pd = tipoEn(x, q), n = pd?.comidas.filter((c) => z?.comidas[c.id]).length ?? 0
      return <button key={q} type="button" aria-pressed={q === f} aria-label={`${t[0] === 'M' && i === 2 ? 'X' : t[0]} ${Number(q.slice(8))}, ${t} ${corta(q)}`} className={(q === h ? 'hoy' : '') + (pd?.comidas.length && n === pd.comidas.length ? ' completo' : n || extrasDe(z).length ? ' algo' : '')} onClick={() => { ponF(q); ponV('dia') }}><span>{t[0] === 'M' && i === 2 ? 'X' : t[0]}</span>{' '}<b className="num">{Number(q.slice(8))}</b><i /></button> })}</div>
    <button type="button" className="boton redondo" aria-label="Semana siguiente" disabled={l > h} onClick={() => ponF(sumar(f, 7))}><Trazo n="delante" /></button></div>
  if (!dia || !total || modoDia(dt?.contenido, dia) !== 'cerrada') return <Flexible f={f} ponF={ponF} tira={tira} />
  const cs = dia.comidas, kc = cs.map((c) => macros(c.items, d.alimentos).kcal), sig = cs.findIndex((c) => !hechas[c.id]), n = Math.min(cs.length - 1, elegida?.f === f ? elegida.i : Math.max(0, sig)), c0 = cs[n], hecha0 = !!c0 && !!hechas[c0.id]
  // lo que falta por comer; en un día que aún no ha llegado, o visto por el preparador, el total
  const cuenta = !soyPreparador && f <= h, falta = Math.round(total.kcal - lleva.kcal), cifra = cuenta ? Math.abs(falta) : Math.round(total.kcal)
  const heroe = <>
    <header className="heroe-cab"><h1>{cuando}{cuando === dia.nombre || DIAS.includes(cuando) ? '' : <span className="suave">, {dia.nombre.toLowerCase()}</span>}</h1><p className="suave">{entreno ? `${f < h ? 'Entrenabas' : 'Entrenas'} ${entreno.nombre}` : 'Día sin entreno'}</p></header>
    <Titular t={num(cifra, 0)} como={num(Math.round(total.kcal), 0)} alto={112} /><p className="heroe-pie"><span className="oculto">{num(cifra, 0)} </span>{!cuenta ? 'kcal en todo el día' : falta < 0 ? `kcal por encima de las ${num(total.kcal, 0)} del plan` : falta === 0 ? 'kcal por comer. Todo hecho' : `kcal por comer, de ${num(total.kcal, 0)}`}</p>
    {c0 && <><Plato comidas={cs} kcal={kc} hechas={hechas} sel={n} elegir={(i) => ponE({ f, i })} />
      <div className="fila entre heroe-comida"><div className="crece"><h2>{c0.nombre}</h2><p className="suave num">{c0.hora}{kc[n]! > 0 && `, ${num(kc[n]!, 0)} kcal`}</p></div>{puede && <button type="button" className={'boton' + (hecha0 ? '' : ' principal chico')} aria-pressed={hecha0} onClick={() => { marcar(c0.id); if (hecha0) ponE({ f, i: n }); else ponE(null) }}>{hecha0 ? 'Hecha' : 'Ya la he comido'}</button>}</div></>}
  </>
  return (
    <Lamina titulo="Dieta" ancho={980} heroe={heroe}>
      <div className="pila ancha">
        <header className="pila">
          <Segmento nombre="Vista" v={vista} op={[['dia', 'El día'], ['semana', 'La semana'], ...(soyPreparador ? [] : [['compra', 'La compra'] as ['compra', string]])]} alCambiar={ponV} />
          {vista === 'dia' && <dl className="macros">{MAC.map(([k, t]) => <div key={k}><dt>{t}</dt><dd className="num">{num(lleva[k], 0)} <small>/ {num(total[k], 0)} g</small></dd><Barra pct={total[k] ? (lleva[k] / total[k]) * 100 : 0} /></div>)}</dl>}
          {vista !== 'compra' && tira}
          {vista === 'dia' && <div className="a-la-par">{!soyPreparador && <DespensaPlan key={f} comidas={cs.filter(c=>!hechas[c.id])}/>}{puede && <button type="button" className="boton" onClick={()=>ponAp({})}>Buscar alimento</button>}</div>}
        </header>
        {vista === 'dia' ? <>
          <ol className="platos">{dia.comidas.map((c, n) => { const m = macros(c.items, d.alimentos), si = !!hechas[c.id], otro = extrasDe(reg).filter((e) => e.comidaId === c.id); return (
            <li key={c.id} className={'plato' + (si ? ' hecho' : '')}>
              <Foto c={c} />
              <div className="pila">
                <div className="fila"><span className="orden num" aria-hidden="true">{orden(n)}</span><div className="crece"><h2>{c.nombre}</h2><p className="suave chica num">{c.hora}{c.items.length > 0 && `, ${num(m.kcal, 0)} kcal, ${num(m.p, 0)} g de proteína`}</p></div>
                  <button type="button" className="casilla" role="checkbox" aria-checked={si} aria-label={`${c.nombre} hecha`} disabled={!puede} onClick={() => marcar(c.id)} /></div>
                {c.libre && <p><b>Comida libre.</b> <span className="suave">Come lo que te apetezca y apúntalo.</span></p>}
                {c.items.length > 0 && <ul className="ingredientes">{c.items.map(linea)}</ul>}
                {c.nota && <p className="suave">{c.nota}</p>}
                {otro.length > 0 && <p className="suave chica">Apuntado: {otro.map((e) => e.nombre.toLowerCase()).join(', ')}.</p>}
                {puede && !si && <button type="button" className={c.libre ? 'boton principal lleno' : 'enlace'} onClick={() => ponAp({ comidaId: c.id, ...(c.libre && { libre: true }) })}>{c.libre ? 'Apuntar lo que has comido' : 'He comido otra cosa'}</button>}
              </div>
            </li>) })}</ol>
          <Diario f={f} abrir={() => ponAp({})} editar={(edita) => ponAp({ edita })} />
          <Grafico que="calorias" />
        </> : vista === 'compra' ? <Compra /> : <ol className="menu-semana">{DIAS.map((t, i) => { const q = sumar(l, i), pd = tipoEn(x, q)!, rq = rutinaVigente(x, q), e = rq && planDeHoy(rq, q); return (
          <li key={q}><button type="button" className="fila-boton" onClick={() => { ponF(q); ponV('dia') }}><span className="crece"><b>{t}</b>{q === h && <span className="pastilla">Hoy</span>}<br /><span className="suave chica num">{e ? e.nombre : 'Descanso'}{pd.libre ? `, día libre${pd.meta ? ` de ${num(pd.meta.kcal, 0)} kcal` : ''}` : `, ${num(macrosDia(pd, d.alimentos).kcal, 0)} kcal`}</span></span><Trazo n="delante" /></button>
            <ul>{pd.libre ? <li className="suave">Comes lo que elijas y lo apuntas.</li> : pd.comidas.map((c) => <li key={c.id}><Foto c={c} /><b className="chica">{c.nombre}</b><span className="suave chica">{c.libre && !c.items.length ? 'Comida libre' : c.items.slice(0, 3).map((o) => d.alimentos.get(o.alimentoId)?.nombre).join(', ')}</span></li>)}</ul></li>) })}</ol>}
        {x.dieta?.contenido.notas && <section className="pila junta"><h2>Indicaciones</h2><p>{x.dieta.contenido.notas}</p></section>}
        <p className="suave chica">Pesos en crudo salvo que se diga otra cosa. Fotos orientativas: mandan los gramos.</p>
      </div>
      {dialogo}
    </Lamina>
  )
}
