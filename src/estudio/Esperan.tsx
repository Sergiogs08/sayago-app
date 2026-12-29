import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import { useDatos } from '../datos/almacen.ts'
import { Trazo } from '../ui/iconos.tsx'
import { tomaSala, type Sala } from './sala.ts'

export function useSala(atletaId: string, si: boolean) {
  const d = useDatos(), [sala, pon] = useState<Sala | null>(null), [, pinta] = useState(0)
  useEffect(() => { if (!si) return; const { sala: s, suelta } = tomaSala(atletaId, d.usuario.rol === 'preparador'), f = s.suscribe(() => pinta((n) => n + 1)); pon(s); return () => { f(); suelta(); pon(null) } }, [atletaId, si, d])
  return sala
}

/** Aviso de que el otro está dentro, esperando. Va donde se mira al recibir el mensaje: en el chat y en Técnica. */
export function Esperan({ atletaId, base }: { atletaId: string; base: string }) {
  const d = useDatos(), s = useSala(atletaId, d.modo === 'servidor' && d.tecnica(atletaId)), x = d.expediente(atletaId), o = s?.otro, t = o && x?.tomas.find((q) => q.id === o.toma)
  if (!o || !t || !x) return null; const ej = d.ejercicios.get(t.ejercicioId)?.nombre.toLowerCase() ?? 'la serie'
  return <div role="status"><Link href={`${base}/tecnica/juntos-${t.id}`} className="tarjeta fila aviso-tecnica" style={{ textDecoration: 'none' }}><Trazo n="ojo" /><span className="crece"><b>{o.coach ? 'Tu preparador te espera' : `${x.ficha.nombre.split(' ')[0]} te espera`}</b><br /><span className="suave chica">Para ver juntos la serie de {ej}</span></span><span className="boton chico principal">Entrar</span></Link></div>
}
