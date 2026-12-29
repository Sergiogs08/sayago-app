import type { Temporada } from '../expediciones.ts'

/** El paisaje de cada temporada, dibujado con capas de relieve. La parte recorrida coge luz. */
const az = (s: number) => { let k = s * 9301 + 49297; return () => { k = (k * 9301 + 49297) % 233280; return k / 233280 } }
type Tierra = Temporada['tierra']
const TONO: Record<Tierra, { cielo: [string, string]; capas: [string, string, string]; sol: string; aspero: number; alto: number }> = {
  cantera: { cielo: ['#2a211a', '#5b3a22'], capas: ['#4a3727', '#33271d', '#1d1712'], sol: '#ffb469', aspero: 0.9, alto: 46 }, nieve: { cielo: ['#1a2532', '#4a6580'], capas: ['#8ea4b8', '#55697d', '#26323f'], sol: '#e6f1fb', aspero: 1.1, alto: 78 },
  hierro: { cielo: ['#17191d', '#4a3a34'], capas: ['#3d3f45', '#292b30', '#16181b'], sol: '#ff8a4a', aspero: 0, alto: 60 }, desierto: { cielo: ['#3a2114', '#b0632c'], capas: ['#a4602f', '#74401f', '#3d2212'], sol: '#ffe0a8', aspero: 0.12, alto: 40 },
  mar: { cielo: ['#0f1c28', '#345a72'], capas: ['#2c5368', '#1b3848', '#0e202b'], sol: '#ffd9a0', aspero: 0.05, alto: 14 }, cumbre: { cielo: ['#141722', '#6a4a5a'], capas: ['#c9c3cc', '#6d6875', '#2b2933'], sol: '#ffc7a0', aspero: 1.2, alto: 104 },
}
const W = 400, H = 300
function capa(t: Tierra, i: number) {
  const { aspero, alto } = TONO[t], r = az(t.length * 31 + i * 17), base = 150 + i * 48, pts: string[] = []
  if (t === 'hierro') { let x = 0; while (x < W) { const w = 16 + r() * 34, h = alto * (0.35 + r() * 0.8) * (1 - i * 0.16), ch = r() > 0.72; pts.push(`L${x} ${base - h}`); if (ch) pts.push(`L${x + w * 0.4} ${base - h}`, `L${x + w * 0.42} ${base - h - 34}`, `L${x + w * 0.62} ${base - h - 34}`, `L${x + w * 0.64} ${base - h}`); pts.push(`L${x + w} ${base - h}`); x += w } }
  else if (aspero < 0.3) { const f = 1.6 + r() * 1.4, d = r() * 6; for (let x = 0; x <= W; x += 10) pts.push(`L${x} ${(base - Math.sin((x / W) * Math.PI * f + d) * alto * (1 - i * 0.2) - Math.sin((x / W) * 19 + d) * alto * 0.12).toFixed(1)}`) }
  else { const N = 11 + i * 2; for (let k = 0; k <= N; k++) { const c = 1 - Math.abs(k / N - (0.35 + 0.3 * i * 0.6)) * 1.1; pts.push(`L${((k / N) * W).toFixed(1)} ${(base - alto * Math.max(0.1, c) * (k % 2 ? 0.45 + r() * 0.35 : 0.8 + r() * 0.5) * (1 - i * 0.2)).toFixed(1)}`) } }
  return `M0 ${H}${pts.join('')}L${W} ${H}Z`
}
export function Mapa({ t, hechos, children }: { t: Temporada; hechos: number; children?: React.ReactNode }) {
  const p = TONO[t.tierra], id = 'm-' + t.id, xy = t.capitulos.map((c) => [c.x * 4, 60 + c.y * 2.25] as const), ruta = xy.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = xy[i - 1]!, m = (a + x) / 2; return `C${m} ${b} ${m} ${y} ${x} ${y}` }).join('')
  const k = xy.length > 1 ? Math.max(0, Math.min(1, hechos / (xy.length - 1))) : 0
  return <div className="mapa"><svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.cielo[0]} /><stop offset="1" stopColor={p.cielo[1]} /></linearGradient><radialGradient id={id + 's'}><stop offset="0" stopColor={p.sol} stopOpacity=".9" /><stop offset=".18" stopColor={p.sol} stopOpacity=".5" /><stop offset="1" stopColor={p.sol} stopOpacity="0" /></radialGradient></defs>
    <rect width={W} height={H} fill={`url(#${id})`} /><circle cx={t.tierra === 'nieve' ? 90 : 300} cy="84" r="120" fill={`url(#${id}s)`} />{[0, 1, 2].map((i) => <path key={i} d={capa(t.tierra, i)} fill={p.capas[i]} opacity={i ? 1 : 0.9} />)}
    <path d={ruta} className="ruta" /><path d={ruta} className="ruta hecha" pathLength={1} style={{ strokeDasharray: `${k} 1` }} /></svg>{children}</div>
}
