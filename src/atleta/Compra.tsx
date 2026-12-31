import { delDia } from '../dominio/deporte/agenda.ts'
import { useMemo, useState } from 'react'
import { compra, paraComprar, periodo, type Cosa, type Modo } from '../dominio/compra.ts'
import { corta, hoy, num, sumar } from '../dominio/fechas.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { Barra, Fecha, Numero, Segmento } from '../ui/piezas.tsx'
import { sonar } from '../ui/sonido.ts'

/** `ya` y `tengo` van en gramos: si el menú cambia y hace falta más, lo tachado vuelve a salir */
interface Lista { v: 2; modo: Modo; /** el día en que se hizo: hasta que pasan sus días no se mueve */ ref: string; tarde: boolean; sem: number; fechas: { desde: string; hasta: string } | null; ya: Record<string, number>; tengo: Record<string, number> }
/** La lista sale sola del menú, para los días que se elijan. Se queda fija hasta que pasan: ir a comprar mañana no la cambia ni borra lo tachado */
export function Compra() {
  const { d, x } = useSujeto(), { avisar } = useMarco(), llave = `sayago-compra:${x.id}`, f = hoy()
  const nueva = (c: Partial<Lista> = {}): Lista => ({ v: 2, modo: 'menu', ref: f, tarde: new Date().getHours() >= 15, sem: 0, fechas: null, ya: {}, tengo: {}, ...c }), de = (q: Lista) => periodo(q.modo, q.ref, q.tarde, q.sem, q.fechas)
  const [l, pon] = useState<Lista>(() => { try { const q = JSON.parse(localStorage.getItem(llave) ?? 'null') as Lista | null; if (q?.v === 2 && q.ya && q.tengo) return de(q).hasta >= f ? q : nueva({ modo: q.modo === 'fechas' ? 'menu' : q.modo, tengo: {} }) } catch { /* se hace otra */ } return nueva() }), [casa, ponCasa] = useState(false)
  const guarda = (q: Lista) => { pon(q); try { localStorage.setItem(llave, JSON.stringify(q)) } catch { /* sin sitio: vale mientras esté abierta */ } }, cambia = (c: Partial<Lista>) => guarda({ ...l, ref: f, tarde: new Date().getHours() >= 15, ...c })
  const p = de(l), dias = useMemo(() => new Map(x.dias.map((q) => [q.fecha, q])), [x.dias]), grupos = useMemo(() => x.dieta ? compra(x.dieta.contenido, x.rutina?.contenido ?? null, p.desde, p.dias, d.alimentos, (q) => delDia(x, q), (q) => dias.get(q)) : [], [x, p.desde, p.dias, d.alimentos, dias])
  const falta = (c: Cosa) => Math.max(0, c.gramos - (l.tengo[c.id] ?? 0)), todas = grupos.flatMap((g) => g.cosas), hay = todas.filter((c) => falta(c) <= 0.5), pide = todas.filter((c) => falta(c) > 0.5), hecha = (c: Cosa) => (l.ya[c.id] ?? 0) >= falta(c) - 0.5 && !!l.ya[c.id], n = pide.filter(hecha).length, mas = pide.filter((c) => l.ya[c.id] && !hecha(c)), cuanto = (c: Cosa) => { const a = d.alimentos.get(c.id); return a ? paraComprar(a, falta(c)) : c.cuanto }
  const tacha = (c: Cosa) => { const si = !hecha(c), ya = { ...l.ya }; if (si) ya[c.id] = falta(c); else delete ya[c.id]; sonar(si && n + 1 === pide.length ? 'ejercicio' : 'marca'); guarda({ ...l, ya }) }
  const tengo = (id: string, g: number | null) => { const t = { ...l.tengo }; if (g) t[id] = g; else delete t[id]; guarda({ ...l, tengo: t }) }
  const enviar = async () => {
    const t = `La compra, del ${corta(p.desde)} al ${corta(p.hasta)}\n` + grupos.map((g) => ({ ...g, cosas: g.cosas.filter((c) => falta(c) > 0.5 && !hecha(c)) })).filter((g) => g.cosas.length).map((g) => `\n${g.pasillo}\n${g.cosas.map((c) => `- ${c.nombre}: ${cuanto(c)}`).join('\n')}`).join('\n')
    try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); avisar('Lista copiada.') } } catch (e) { if ((e as Error).name !== 'AbortError') avisar('No se ha podido compartir la lista.') }
  }
  const cuando = <div className="pila junta"><Segmento nombre="Para qué días" v={l.modo} op={[['menu', 'Semana del menú'], ['siete', 'Próximos 7 días'], ['fechas', 'Fechas']]} alCambiar={(q) => cambia({ modo: q, sem: 0, fechas: q === 'fechas' ? { desde: p.desde, hasta: p.hasta } : l.fechas })} />
    {l.modo === 'menu' && p.de && <div className="fila entre compra-semana"><button type="button" className="mando" aria-label="Esta semana" disabled={!l.sem} onClick={() => cambia({ sem: 0 })}><Trazo n="atras" /></button><p><b>{l.sem ? 'La semana que viene' : 'Esta semana'}, del {corta(p.de[0])} al {corta(p.de[1])}</b>{!l.sem && p.desde > p.de[0] && <><br /><span className="suave chica">Compras desde el {corta(p.desde)}. Lo anterior ya ha pasado.</span></>}</p><button type="button" className="mando" aria-label="La semana que viene" disabled={!!l.sem} onClick={() => cambia({ sem: 1 })}><Trazo n="delante" /></button></div>}
    {l.modo === 'siete' && <p className="suave">Del {corta(p.desde)} al {corta(p.hasta)}.</p>}
    {l.modo === 'fechas' && l.fechas && <div className="rejilla"><Fecha etiqueta="Desde" v={l.fechas.desde} min={f} alCambiar={(q) => q && cambia({ fechas: { desde: q, hasta: l.fechas!.hasta < q ? q : l.fechas!.hasta } })} /><Fecha etiqueta="Hasta" v={l.fechas.hasta} min={l.fechas.desde} max={sumar(l.fechas.desde, 27)} alCambiar={(q) => q && cambia({ fechas: { ...l.fechas!, hasta: q } })} /></div>}</div>
  if (!todas.length) return <section className="pila compra" aria-label="Lista de la compra">{x.dieta && cuando}<p className="suave">{x.dieta ? 'Esos días tu dieta no tiene alimentos que comprar.' : 'Tu dieta no tiene alimentos que comprar.'}</p></section>
  return (
    <section className="pila compra" aria-label="Lista de la compra">
      <div className="pila junta"><h1>{n === pide.length ? 'Todo en la bolsa' : n ? `Te faltan ${pide.length - n}` : `${pide.length} ${pide.length === 1 ? 'cosa' : 'cosas'}`}</h1><Barra pct={pide.length ? (n / pide.length) * 100 : 100} /></div>
      {cuando}
      <button type="button" className="boton lleno" aria-pressed={casa} onClick={() => ponCasa(!casa)}>{casa ? 'Listo' : hay.length || Object.keys(l.tengo).length ? 'Cambiar lo que tengo en casa' : 'Apuntar lo que ya tengo en casa'}</button>
      {mas.length > 0 && <p role="status" className="aviso-n">El menú ha cambiado y ahora hace falta más: {mas.map((c) => c.nombre.toLowerCase()).join(', ')}.</p>}
      <div className="pasillos">{grupos.map((g) => { const cs = casa ? g.cosas : g.cosas.filter((c) => falta(c) > 0.5); return cs.length > 0 && <section key={g.pasillo}><h3>{g.pasillo}</h3><ul>{cs.map((c) => { const si = hecha(c), a = d.alimentos.get(c.id), porU = a?.unidad && !/ (g|kg|ml|l)$/.test(c.cuanto) ? a.unidad : null; return casa
        ? <li key={c.id} className="compra-casa"><span className="crece"><b>{c.nombre}</b><span className="suave chica num">El menú pide {c.cuanto}</span></span><label className="campo"><span className="oculto">{c.nombre}: {porU ? `${porU.nombre}s` : 'gramos'} que tengo</span><Numero v={l.tengo[c.id] ? Math.round((l.tengo[c.id]! / (porU?.gramos ?? 1)) * 10) / 10 : null} dec={porU ? 1 : 0} placeholder="0" alCambiar={(q) => tengo(c.id, q ? q * (porU?.gramos ?? 1) : null)} /></label><span className="suave chica">{porU ? 'uds.' : /l$/.test(c.cuanto) && !/kg$/.test(c.cuanto) ? 'ml' : 'g'}</span></li>
        : <li key={c.id}><button type="button" role="checkbox" aria-checked={si} data-son="no" onClick={() => tacha(c)}><i className="casilla" aria-hidden="true" /><span className="crece"><b>{c.nombre}</b><span className="suave chica num">{c.veces === 1 ? 'En una comida' : `En ${c.veces} comidas`}{/\d (k?g|ml|l)$/.test(cuanto(c)) ? '' : `, ${num(falta(c), 0)} g`}{l.tengo[c.id] ? '. Descontado lo que tienes' : ''}</span></span><b className="num fijo">{cuanto(c)}</b></button></li> })}</ul></section> })}</div>
      {!casa && hay.length > 0 && <p className="suave">Ya tienes en casa: {hay.map((c) => c.nombre.toLowerCase()).join(', ')}.</p>}
      <div className="fila envuelve"><button type="button" className="boton crece" onClick={() => void enviar()}><Trazo n="compartir" />Compartir lo que falta</button>{(n > 0 || Object.keys(l.tengo).length > 0) && <button type="button" className="boton crece" onClick={() => guarda(nueva({ modo: l.modo === 'fechas' ? 'menu' : l.modo }))}>Empezar otra</button>}</div>
      <p className="suave chica">Sale de tu menú y de los cambios que hayas elegido, y se redondea hacia arriba. Los pesos son en crudo; las comidas libres no se cuentan.</p>
    </section>
  )
}
