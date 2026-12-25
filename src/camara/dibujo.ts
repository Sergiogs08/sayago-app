import type { Musculo } from '../dominio/tipos.ts'
import { PUNTOS, type Junta } from '../dominio/repes.ts'
import type { Vista } from './ojo.ts'

/* La imagen de la cámara con el lenguaje de la escultura: el fondo se apaga, la persona queda en bronce y arde el músculo que trabaja.
   Son dos lienzos con la cifra en medio, así el número pasa por detrás del cuerpo. */
type Pt = { x: number; y: number }
const HUESOS: [number, number][] = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [23, 24], [11, 23], [12, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]]
const lienzo = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h })
const medio = (a: Pt, b: Pt, k = 0.5): Pt => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k })

/** Dónde arde: extremos y grosor de cada vientre, sobre los puntos del cuerpo */
function vientres(m: Musculo, p: Pt[]): [Pt, Pt, number][] {
  const hombros = Math.hypot(p[11]!.x - p[12]!.x, p[11]!.y - p[12]!.y), tronco = Math.hypot(p[11]!.x - p[23]!.x, p[11]!.y - p[23]!.y), an = Math.max(hombros, tronco * 0.42), dos = (f: (i: 0 | 1) => [Pt, Pt, number]) => [f(0), f(1)], S = [p[11]!, p[12]!], E = [p[13]!, p[14]!], C = [p[23]!, p[24]!], R = [p[25]!, p[26]!], T = [p[27]!, p[28]!], pecho = medio(S[0]!, S[1]!), pelvis = medio(C[0]!, C[1]!)
  if (/cuadriceps|isquios|aductores/.test(m)) return dos((i) => [medio(C[i]!, R[i]!, 0.16), medio(C[i]!, R[i]!, 0.86), tronco * 0.3])
  if (/gluteo/.test(m)) return dos((i) => [medio(C[i]!, S[i]!, 0.08), medio(C[i]!, R[i]!, 0.22), tronco * 0.34])
  if (/gemelos|soleo|tibial/.test(m)) return dos((i) => [medio(R[i]!, T[i]!, 0.14), medio(R[i]!, T[i]!, 0.6), tronco * 0.2])
  if (/biceps|triceps|braquial/.test(m)) return dos((i) => [medio(S[i]!, E[i]!, 0.26), medio(S[i]!, E[i]!, 0.9), tronco * 0.19])
  if (/antebrazo/.test(m)) return dos((i) => [medio(E[i]!, p[15 + i]!, 0.1), medio(E[i]!, p[15 + i]!, 0.6), tronco * 0.15])
  if (/deltoides|manguito/.test(m)) return dos((i) => [S[i]!, medio(S[i]!, E[i]!, 0.36), tronco * 0.22])
  if (/pecho/.test(m)) return dos((i) => [medio(pecho, S[i]!, 0.2 + 0.1 * i), medio(medio(pecho, S[i]!, 0.75), C[i]!, 0.2), an * 0.42])
  if (/abdomen|oblicuos|serrato/.test(m)) return [[medio(pecho, pelvis, 0.42), medio(pecho, pelvis, 0.9), an * 0.44]]
  if (/lumbar/.test(m)) return [[medio(pecho, pelvis, 0.5), pelvis, an * 0.42]]
  return dos((i) => [medio(S[i]!, C[i]!, 0.16), medio(S[i]!, C[i]!, 0.62), an * 0.4]) // espalda
}
const BRASA = [[1, 'rgba(150,30,4,0.30)'], [0.74, 'rgba(214,58,8,0.34)'], [0.5, 'rgba(255,112,24,0.42)'], [0.28, 'rgba(255,176,84,0.50)'], [0.12, 'rgba(255,232,190,0.62)']] as const

export class Pintor {
  private f = lienzo(8, 8); private per = lienzo(8, 8); private luz = lienzo(8, 8); private mas = lienzo(8, 8); private estela: { x: number; y: number; t: number }[] = []; private an = 0; private al = 0; private calor = 0
  constructor(private atras: HTMLCanvasElement, private delante: HTMLCanvasElement, private junta: Junta, private musculo: Musculo) {}
  /** `golpe`: 1 justo al contar una repetición, y se apaga */
  pinta(v: HTMLVideoElement, foto: HTMLCanvasElement, q: Vista | null, o: { p: number; golpe: number; espejo: boolean; t: number; grados: number }) {
    const r = this.atras.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio), k0 = Math.min(1, 1280 / (Math.max(r.width, r.height) * dpr)), W = Math.round(r.width * dpr * k0), H = Math.round(r.height * dpr * k0); if (!W || !v.videoWidth) return
    if (this.an !== W || this.al !== H) { for (const c of [this.atras, this.delante, this.f, this.per]) { c.width = W; c.height = H } this.luz.width = Math.ceil(W / 4); this.luz.height = Math.ceil(H / 4); this.an = W; this.al = H }
    const e = Math.max(W / foto.width, H / foto.height), dx = (W - foto.width * e) / 2, dy = (H - foto.height * e) / 2, pon = (g: CanvasRenderingContext2D, c: CanvasImageSource) => { g.save(); if (o.espejo) { g.translate(W, 0); g.scale(-1, 1) } g.drawImage(c, dx, dy, foto.width * e, foto.height * e); g.restore() }
    const llena = (g: CanvasRenderingContext2D, op: GlobalCompositeOperation, c: string | CanvasGradient) => { g.globalCompositeOperation = op; g.fillStyle = c; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over' }
    const A = this.atras.getContext('2d')!, B = this.delante.getContext('2d')!; this.calor += (Math.max(0.12, Math.min(1, o.p)) - this.calor) * 0.35
    // fondo: sin color y a oscuras, con la luz detrás de la persona
    pon(A, v); llena(A, 'saturation', '#808080'); const pts: Pt[] | null = q && q.p.map((z) => ({ x: o.espejo ? W - (dx + z.x * foto.width * e) : dx + z.x * foto.width * e, y: dy + z.y * foto.height * e })), c = pts ? medio(medio(pts[11]!, pts[12]!), medio(pts[23]!, pts[24]!), 0.4) : { x: W / 2, y: H * 0.4 }, g = A.createRadialGradient(c.x, c.y, 0, c.x, c.y, H * 0.62)
    const k1 = q?.sil ? 1 : 1.5; const gris = (v: number) => `rgb(${v * k1 | 0},${v * k1 * 1.02 | 0},${v * k1 * 1.06 | 0})`; g.addColorStop(0, o.golpe > 0.03 ? `rgb(${150 + 100 * o.golpe | 0},${150 + 30 * o.golpe | 0},${155 - 30 * o.golpe | 0})` : gris(150)); g.addColorStop(0.5, gris(82)); g.addColorStop(1, gris(34)); llena(A, 'multiply', g)
    B.clearRect(0, 0, W, H); if (!q || !pts) { this.estela = []; return }
    const L = this.luz.getContext('2d')!, k = 0.25; L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, W, H); L.globalCompositeOperation = 'lighter'; L.lineCap = 'round'
    const h = Math.min(1.25, this.calor + o.golpe * 0.5); for (const [a, b, w] of vientres(this.musculo, pts)) for (const [z, col] of BRASA) { L.globalAlpha = Math.min(1, h * (z < 0.4 ? h : 1)); L.strokeStyle = col; L.lineWidth = Math.max(1, w * z * k * (0.86 + 0.2 * h)); L.beginPath(); L.moveTo(a.x * k, a.y * k); L.lineTo(b.x * k, b.y * k); L.stroke() } L.globalAlpha = 1
    if (q.sil) {
      const { d, an, al } = q.sil; if (this.mas.width !== an || this.mas.height !== al) { this.mas.width = an; this.mas.height = al } const M = this.mas.getContext('2d')!, im = M.createImageData(an, al); for (let i = 0; i < d.length; i++) im.data[i * 4 + 3] = Math.max(0, Math.min(1, (d[i]! - 0.32) * 2.8)) * 255; M.putImageData(im, 0, 0)
      const P = this.per.getContext('2d')!; P.globalCompositeOperation = 'source-over'; pon(P, v); P.globalAlpha = 0.72; llena(P, 'saturation', '#808080'); P.globalAlpha = 0.6; llena(P, 'soft-light', '#e8b27c'); P.globalAlpha = 1
      P.globalCompositeOperation = 'screen'; P.imageSmoothingQuality = 'high'; P.drawImage(this.luz, 0, 0, W, H); P.globalCompositeOperation = 'destination-in'; pon(P, this.mas); P.globalCompositeOperation = 'source-over'; B.drawImage(this.per, 0, 0)
      B.globalCompositeOperation = 'lighter'; B.globalAlpha = 0.3; B.drawImage(this.luz, 0, 0, W, H)
    } else { B.globalCompositeOperation = 'lighter'; B.globalAlpha = 0.9; B.drawImage(this.luz, 0, 0, W, H) }
    B.globalAlpha = 1; B.globalCompositeOperation = 'source-over'; const u = Math.max(1, H / 844), se = (i: number) => (q.p[i]!.visibility ?? 1) > 0.5
    // las líneas del cuerpo, finas; la articulación que cuenta, marcada
    B.lineCap = 'round'; B.lineWidth = 1.6 * u; B.strokeStyle = 'rgba(244,241,234,0.5)'; for (const [a, b] of HUESOS) if (se(a) && se(b)) { B.beginPath(); B.moveTo(pts[a]!.x, pts[a]!.y); B.lineTo(pts[b]!.x, pts[b]!.y); B.stroke() }
    B.fillStyle = '#f4f1ea'; for (const i of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) if (se(i)) { B.beginPath(); B.arc(pts[i]!.x, pts[i]!.y, 2.6 * u, 0, 7); B.fill() }
    for (const [a, w, b] of PUNTOS[this.junta]) if (se(a) && se(w) && se(b)) { const m = pts[w]!, a0 = Math.atan2(pts[a]!.y - m.y, pts[a]!.x - m.x), a1 = Math.atan2(pts[b]!.y - m.y, pts[b]!.x - m.x), giro = ((a1 - a0 + 9.42478) % 6.28319) - 3.14159; B.strokeStyle = '#ff8a2a'; B.lineWidth = 4 * u; B.beginPath(); B.arc(m.x, m.y, 24 * u, a0, a0 + giro, giro < 0); B.stroke(); B.fillStyle = '#ffb25e'; B.beginPath(); B.arc(m.x, m.y, 5 * u, 0, 7); B.fill() }
    // por dónde han ido las manos en los últimos segundos
    const ms = (this.junta === 'c' || this.junta === 'h' ? [15, 16] : []).filter(se).map((i) => pts[i]!); if (ms.length) { const n = ms.length === 2 ? medio(ms[0]!, ms[1]!) : ms[0]!; this.estela.push({ ...n, t: o.t }) } this.estela = this.estela.filter((z) => z.t <= o.t && o.t - z.t < 2.6)
    B.globalCompositeOperation = 'lighter'; for (let i = 1; i < this.estela.length; i++) { const a = this.estela[i - 1]!, b = this.estela[i]!, f = 1 - (o.t - b.t) / 2.6; B.strokeStyle = `rgba(255,${Math.round(110 + 90 * f)},${Math.round(30 + 80 * f)},${(0.85 * f).toFixed(3)})`; B.lineWidth = (1.5 + 4.5 * f) * u; B.beginPath(); B.moveTo(a.x, a.y); B.lineTo(b.x, b.y); B.stroke() } B.globalCompositeOperation = 'source-over'
  }
}
