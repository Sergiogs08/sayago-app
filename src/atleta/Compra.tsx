import { delDia } from '../dominio/deporte/agenda.ts'
import { useMemo, useState } from 'react'
import { compra } from '../dominio/compra.ts'
import { corta, hoy, num, sumar } from '../dominio/fechas.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Barra, Segmento } from '../ui/piezas.tsx'
import { sonar } from '../ui/sonido.ts'

interface Lista { desde: string; dias: number; ya: string[] }
/** La lista sale sola del menú. Se queda fija hasta que pasan sus días: ir a comprar mañana no la cambia ni borra lo tachado */
export function Compra() {
  const { d, x } = useSujeto(), { avisar } = useMarco(), llave = `sayago-compra:${x.id}`
  const nueva = (dias: number): Lista => ({ desde: new Date().getHours() < 15 ? hoy() : sumar(hoy(), 1), dias, ya: [] })
  const [l, pon] = useState<Lista>(() => { try { const q = JSON.parse(localStorage.getItem(llave) ?? 'null') as Lista | null; if (q?.desde && q.dias && Array.isArray(q.ya) && sumar(q.desde, q.dias) > hoy()) return q } catch { /* se hace otra */ } return nueva(7) })
  const guarda = (q: Lista) => { pon(q); try { localStorage.setItem(llave, JSON.stringify(q)) } catch { /* sin sitio: vale mientras esté abierta */ } }
  const grupos = useMemo(() => x.dieta ? compra(x.dieta.contenido, x.rutina?.contenido ?? null, l.desde, l.dias, d.alimentos, (f) => delDia(x, f)) : [], [x.dieta, x.rutina, l.desde, l.dias, d.alimentos])
  const todas = grupos.flatMap((g) => g.cosas), ya = new Set(l.ya), n = todas.filter((c) => ya.has(c.id)).length, hasta = sumar(l.desde, l.dias - 1)
  const tacha = (id: string) => { const si = !ya.has(id); if (si) ya.add(id); else ya.delete(id); sonar(si && n + 1 === todas.length ? 'ejercicio' : 'marca'); guarda({ ...l, ya: [...ya] }) }
  const enviar = async () => {
    const t = `La compra, del ${corta(l.desde)} al ${corta(hasta)}\n` + grupos.map((g) => ({ ...g, cosas: g.cosas.filter((c) => !ya.has(c.id)) })).filter((g) => g.cosas.length).map((g) => `\n${g.pasillo}\n${g.cosas.map((c) => `- ${c.nombre}: ${c.cuanto}`).join('\n')}`).join('\n')
    try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); avisar('Lista copiada.') } } catch (e) { if ((e as Error).name !== 'AbortError') avisar('No se ha podido compartir la lista.') }
  }
  if (!todas.length) return <p className="suave">Tu dieta no tiene alimentos que comprar.</p>
  return (
    <section className="pila compra" aria-label="Lista de la compra">
      <div className="pila junta"><div className="fila entre"><h1>{n === todas.length ? 'Todo en la bolsa' : n ? `Te faltan ${todas.length - n}` : `${todas.length} cosas`}</h1><span className="suave num">{corta(l.desde)} – {corta(hasta)}</span></div><Barra pct={(n / todas.length) * 100} /></div>
      <Segmento nombre="Para cuántos días" v={String(l.dias) as '3' | '7' | '14'} op={[['3', '3 días'], ['7', 'Una semana'], ['14', 'Dos semanas']]} alCambiar={(q) => guarda({ ...l, dias: Number(q) })} />
      <div className="pasillos">{grupos.map((g) => <section key={g.pasillo}><h3>{g.pasillo}</h3><ul>{g.cosas.map((c) => { const si = ya.has(c.id); return (
        <li key={c.id}><button type="button" role="checkbox" aria-checked={si} data-son="no" onClick={() => tacha(c.id)}><i className="casilla" aria-hidden="true" /><span className="crece"><b>{c.nombre}</b><span className="suave chica num">{c.veces === 1 ? 'En una comida' : `En ${c.veces} comidas`}{/\d (k?g|ml|l)$/.test(c.cuanto) ? '' : `, ${num(c.gramos, 0)} g`}</span></span><b className="num fijo">{c.cuanto}</b></button></li>) })}</ul></section>)}</div>
      <div className="fila"><button type="button" className="boton crece" onClick={() => void enviar()}><Trazo n="compartir" />Compartir lo que falta</button>{n > 0 && <button type="button" className="boton crece" onClick={() => guarda(nueva(l.dias))}>Empezar otra</button>}</div>
      <p className="suave chica">Sale de tu menú y se redondea hacia arriba. Los pesos son en crudo; las comidas libres no se cuentan.</p>
    </section>
  )
}
