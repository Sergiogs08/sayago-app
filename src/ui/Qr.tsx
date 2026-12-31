import { useEffect, useState } from 'react'
/** El dibujo se hace en el propio dispositivo: el enlace no pasa por ningún servicio */
export function Qr({ de, t }: { de: string; /** qué abre */ t: string }) {
  const [q, pon] = useState<boolean[][] | null>(null)
  useEffect(() => { let v = true; void import('uqr').then((m) => { if (v) pon(m.encode(de, { ecc: 'M', border: 2 }).data) }, () => {}); return () => { v = false } }, [de])
  const n = q?.length ?? 41
  return <svg className="qr" viewBox={`0 0 ${n} ${n}`} role="img" aria-label={t} shapeRendering="crispEdges"><rect width={n} height={n} fill="#fff" />{q && <path fill="#090a0c" d={q.flatMap((f, y) => f.map((si, x) => si ? `M${x} ${y}h1v1h-1z` : '')).join('')} />}</svg>
}
