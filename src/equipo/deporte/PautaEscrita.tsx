import { useState } from 'react'
import { resumenItem } from '../../dominio/bloque.ts'
import { leeSeries } from '../../dominio/deporte/lee.ts'
import type { ItemRutina, PautaSemana } from '../../dominio/tipos.ts'

/** La pauta escrita de corrido: vale para RPE, segundos y series por lado, que no caben en los controles de arriba */
export function PautaEscrita({ i, pon, tecnico, ponTecnico, original }: { i: ItemRutina; pon: (p: PautaSemana) => void; tecnico: boolean; ponTecnico: (v: boolean) => void; /** lo que ponía el documento importado */ original?: string | undefined }) {
  const [t, ponT] = useState(''), m = /^\s*(\d{1,2})\s*(?:series?\s*(?:de)?|[×x])\s*(.+)$/i.exec(t), r = m ? leeSeries(+m[1]!, m[2]!) : null
  return <div className="pila junta"><label className="campo"><span>Escribir la pauta</span><div className="fila"><input className="crece" value={t} placeholder={resumenItem(i).replace(/\s{2,}/g, ' ')} onChange={(e) => ponT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && r) { e.preventDefault(); pon(r.pauta); ponT('') } }} /><button type="button" className="boton chico" disabled={!r} onClick={() => { pon(r!.pauta); ponT('') }}>Poner</button></div><small className={t && !r ? 'error' : 'suave'}>{t && !r ? 'Empieza por el número de series: 3 × 8 RIR 2.' : r?.dudas.length ? r.dudas.join(' ') : 'También 3 × 30–40 s RPE 6, o 2 × 8 por lado RIR 3.'}</small></label>
    <label className="marcar"><input type="checkbox" checked={tecnico} onChange={(e) => ponTecnico(e.target.checked)} /><i /><span><b>Trabajo técnico</b><br /><span className="suave chica">Se registra, pero no suma series por músculo ni marcas.</span></span></label>{original && <p className="suave chica">En el documento: {original}</p>}</div>
}
