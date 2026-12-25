import { useState } from 'react'
import { pedidos } from '../dominio/envios.ts'
import { DIAS, hoy } from '../dominio/fechas.ts'
import type { ItemRutina, Mensaje } from '../dominio/tipos.ts'
import { useSujeto } from './contexto.tsx'
import { MandarVideo } from './Enviar.tsx'
import { FotoEj } from './FotoEj.tsx'
import { Trazo } from './iconos.tsx'
import { Visor } from './Visor.tsx'

/** Grabar o elegir el vídeo de un ejercicio de la rutina; si ya está mandado esta semana, verlo */
export function BotonPedido({ item, detalle, redondo }: { item: ItemRutina; detalle?: string; /** solo el símbolo, sobre la escena */ redondo?: boolean }) {
  const { d, x } = useSujeto(), nombre = d.ejercicios.get(item.ejercicioId)?.nombre ?? 'Ejercicio', p = pedidos(x, d.charla(x.id), hoy()).find((q) => q.item.id === item.id), [ve, pon] = useState<Mensaje | null>(null)
  if (p?.enviado && !redondo) return <><button type="button" className="boton chico" disabled={p.enviado.adjunto!.borrado} onClick={() => pon(p.enviado)}><Trazo n="bien" />Mandado</button>{ve && <Visor m={ve} cerrar={() => pon(null)} />}</>
  return <MandarVideo atletaId={x.id} marca={{ ejercicioId: item.ejercicioId, itemId: item.id, titulo: nombre, ...(detalle && { detalle }) }} clase={redondo ? 'boton redondo graba' + (p?.enviado ? ' ya' : '') : 'boton chico graba'} etiqueta={`Mandar vídeo de ${nombre}`}><Trazo n="camara" />{redondo ? '' : 'Mandar'}</MandarVideo>
}

/** Vídeos de la semana: al atleta le dice qué le falta por mandar; al preparador, qué ha llegado */
export function Pedidos() {
  const { d, x, soyPreparador } = useSujeto(), ps = pedidos(x, d.charla(x.id), hoy()), van = ps.filter((p) => p.enviado).length, [ve, pon] = useState<Mensaje | null>(null)
  if (!ps.length || (!soyPreparador && van === ps.length)) return null
  return (
    <section className="pila junta"><div className="fila entre"><h2>{soyPreparador ? 'Vídeos de esta semana' : 'Vídeos que te pide'}</h2><span className="suave num">{van} de {ps.length}</span></div>
      <ul className="lista">{ps.map(({ dia, item, enviado }) => <li key={item.id} className="fila entre pedido">{enviado?.adjunto?.mini ? <img src={enviado.adjunto.mini} alt="" /> : <FotoEj ej={d.ejercicios.get(item.ejercicioId)} />}<span className="crece"><b>{d.ejercicios.get(item.ejercicioId)?.nombre}</b><br /><span className="suave chica">{dia.dia ? DIAS[dia.dia - 1] : dia.nombre}{soyPreparador && !enviado ? ', pendiente' : ''}</span></span>
        {soyPreparador ? enviado && <button type="button" className="boton chico" disabled={enviado.adjunto!.borrado} onClick={() => pon(enviado)}>Ver</button> : <BotonPedido item={item} />}</li>)}</ul>
      {ve && <Visor m={ve} cerrar={() => pon(null)} />}
    </section>
  )
}
