import type { Oro } from '../escena/Escena.tsx'
import { textoSerie } from '../dominio/analisis.ts'
import { aFecha, corta, diaSemana, iso, lunes, num, sumar } from '../dominio/fechas.ts'
import { MUSCULOS } from '../dominio/tipos.ts'
import { figura, H, letra, W } from '../ui/Cartel.tsx'
import type { Carrera, Resumen } from './calculo.ts'
import { disco } from './disco.ts'
import { METAL_NIVEL } from './metal.ts'
import { comoQue, type Periodo } from './periodos.ts'
import { escalon, RANGOS, type Ascenso, type Perfil } from './rangos.ts'

/* Cada lámina se dibuja en un lienzo de 1080 × 1920 con el tiempo como parámetro. Lo que se ve moverse y la imagen que se comparte salen del mismo código:
   la imagen es la lámina con el tiempo terminado. Todo se queda en el móvil hasta que la persona lo comparte. */
type G = CanvasRenderingContext2D
export interface Lamina { id: string; /** lo mismo, dicho para quien no la ve */ dice: string; pinta: (g: G, t: number) => void }
const HUESO = '#f4f1ea', GRIS = '#a9afb6', FUEGO = '#ff8a2a', NOCHE = '#0b0d10', M = 80, FIN = 99
const e3 = (x: number) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 3
const uno = (n: number, a: string, b: string) => `${num(n, 0)} ${n === 1 ? a : b}`
function fondo(g: G, cy = 620, k = 1) { g.globalAlpha = 1; g.fillStyle = NOCHE; g.fillRect(0, 0, W, H); const l = g.createRadialGradient(W * 0.56, cy, 0, W * 0.56, cy, 1050); l.addColorStop(0, `rgba(52,59,68,${k})`); l.addColorStop(0.55, `rgba(20,24,29,${k})`); l.addColorStop(1, 'rgba(11,13,16,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic'; g.textAlign = 'left' }
function firma(g: G, der: string) { g.globalAlpha = 1; g.fillStyle = HUESO; g.font = letra(800, 46, 'expanded'); g.fillText('SAYAGO', M, 190); g.fillStyle = GRIS; g.font = letra(560, 36, 'normal'); g.textAlign = 'right'; g.fillText(der, W - M, 188); g.textAlign = 'left' }
/** Texto que ocupa el ancho que haya, sin pasar de `max` */
function ancho(g: G, t: string, y: number, max: number, color = HUESO, x = M, w = W - 2 * M) { let px = max; g.font = letra(720, px); const m = g.measureText(t).width; if (m > w) px = (px * w) / m; g.font = letra(720, px); g.fillStyle = color; g.fillText(t, x - px * 0.02, y); return px }
/** Sube desde abajo destapándose, como los titulares de la app */
function sube(g: G, t: number, en: number, y: number, alto: number, f: () => void, dur = 0.7) { const k = e3((t - en) / dur); if (k <= 0) return; g.save(); g.beginPath(); g.rect(0, y - alto, W, alto * 1.28 + 74); g.clip(); g.translate(0, (1 - k) * alto * 0.55); g.globalAlpha = Math.min(1, k * 1.6); f(); g.restore() }
/** Una línea si cabe apretándola un poco; si no, las que hagan falta */
const frase = (g: G, t: string, y: number, px = 44, color = GRIS, peso = 540) => { g.font = letra(peso, px, 'normal'); const largo = g.measureText(t).width; if (largo > W - 2 * M && largo < (W - 2 * M) * 1.22) px = Math.floor((px * (W - 2 * M)) / largo); g.font = letra(peso, px, 'normal'); g.fillStyle = color; const ps = t.split(' '); let l = '', yy = y; for (const p of ps) { if (g.measureText(l + p).width > W - 2 * M) { g.fillText(l.trimEnd(), M, yy); l = ''; yy += px * 1.28 } l += p + ' ' } g.fillText(l.trimEnd(), M, yy); return yy }
function estatua(g: G, f: CanvasImageSource & { width: number; height: number }, t: number, alto = 2060, cx = 0.55, y = 60) { const k = e3(t / 1.4), h = alto * (1.06 - 0.06 * k), w = (f.width / f.height) * h; g.globalAlpha = Math.min(1, t * 2.2); g.imageSmoothingQuality = 'high'; g.drawImage(f, W * cx - w / 2, y - (h - alto) * 0.3, w, h); g.globalAlpha = 1 }
const funde = (g: G, a: number, b: number) => { const s = g.createLinearGradient(0, a, 0, b); s.addColorStop(0, 'rgba(11,13,16,0)'); s.addColorStop(0.62, 'rgba(11,13,16,0.9)'); s.addColorStop(1, NOCHE); g.fillStyle = s; g.fillRect(0, a, W, H - a) }
/** Disco visto de canto, para las pilas */
function canto(g: G, x: number, y: number, w: number, h: number, k: number) { const l = g.createLinearGradient(x, 0, x + w, 0); l.addColorStop(0, '#15181c'); l.addColorStop(0.3, '#5d646d'); l.addColorStop(0.42, '#8b929b'); l.addColorStop(0.6, '#33383f'); l.addColorStop(1, '#101317'); g.fillStyle = l; g.beginPath(); g.roundRect(x, y, w, h - 3, 6); g.fill(); g.fillStyle = `rgba(255,138,42,${0.85 * k})`; g.fillRect(x + 10, y + h / 2 - 3, w - 20, 3) }

/** Emblema en grande, dibujado con la misma tarjeta gráfica que la celebración. Si no se puede, la imagen fija */
export async function emblema(metal: number, luces: number, texto: string): Promise<CanvasImageSource & { width: number; height: number }> {
  const c = document.createElement('canvas'); c.width = c.height = 1240; await document.fonts.load('800 extra-expanded 50px "Archivo Variable"').catch(() => {})
  const d = disco(c, false); if (d) { d.letras(texto); d.pinta({ giro: -0.42, alza: 0.2, calor: 0, luces, metal, t: 1 }); const q = await createImageBitmap(c); d.suelta(); return q }
  const r = await fetch(`/rango/${Math.min(6, Math.round(metal))}.webp`); return createImageBitmap(await r.blob())
}
const letras = () => Promise.all([letra(720, 100), letra(800, 60, 'expanded'), letra(560, 40, 'normal'), letra(700, 40, 'normal')].map((f) => document.fonts.load(f)))

export async function laminasDe(r: Resumen, p: Periodo, nombre: string, corto: string, c: Carrera, pf: Perfil): Promise<Lamina[]> {
  const top = r.musculos[0], sube_ = r.sube, gm = pf.global, mt = gm ? gm.i : METAL_NIVEL(c.nivel)
  const [f, f2, em] = await Promise.all([figura(r.oro as Oro), top ? figura({ [top[0]]: 1 } as Oro) : null, emblema(mt, gm ? gm.i : (c.en / 1000) * 6, gm ? RANGOS[gm.i]! : `Nivel ${c.nivel}`), letras()])
  const der = p === 'semana' ? `${corta(r.desde)} – ${corta(r.hasta)}` : p === 'mes' ? `${nombre} ${r.desde.slice(0, 4)}` : nombre, xs: Lamina[] = [], antes = p === 'semana' ? 'la semana anterior' : p === 'mes' ? 'el mes anterior' : 'el año anterior'
  const dif = (a: number, b: number | undefined, u: [string, string]) => b === undefined || !r.antes || a === b ? '' : a > b ? `${uno(a - b, ...u)} más que ${antes}` : ''
  const nd = r.dias.length, titular = p === 'semana' ? (nombre === 'Esta semana' ? 'Tu semana' : nombre) : nombre
  xs.push({ id: 'portada', dice: `${titular}. ${uno(nd, 'día entrenado', 'días entrenados')}.`, pinta: (g, t) => {
    fondo(g); estatua(g, f, t); funde(g, 960, 1560); firma(g, p === 'semana' ? der : r.desde.slice(0, 4))
    sube(g, t, 0.35, 1560, 330, () => ancho(g, titular, 1560, 360)); sube(g, t, 0.75, 1660, 80, () => frase(g, p === 'semana' ? 'Lo que has levantado, visto entero.' : `Lo que has levantado ${corto}, visto entero.`, 1660, 46, HUESO))
  } })
  // ——— constancia: el calendario, un disco por día entrenado
  const si = new Set(r.dias), largo = p === 'ano' ? 0 : 1, ini = p === 'semana' ? r.desde : p === 'mes' ? r.desde : lunes(r.desde), fin = p === 'semana' ? sumar(r.desde, 6) : p === 'mes' ? iso(new Date(aFecha(r.desde).getFullYear(), aFecha(r.desde).getMonth() + 1, 0, 12)) : `${r.desde.slice(0, 4)}-12-31`
  const mas = dif(nd, r.antes?.dias, ['día', 'días'])
  xs.push({ id: 'dias', dice: `${uno(nd, 'día entrenado', 'días entrenados')} y ${uno(r.series, 'serie', 'series')}. ${mas}. Racha de ${uno(r.racha, 'semana', 'semanas')}.`, pinta: (g, t) => {
    fondo(g, 520, 0.7); firma(g, der); const n = Math.round(nd * e3((t - 0.2) / 1.1)); sube(g, t, 0.15, 640, 400, () => { const px = ancho(g, String(n), 640, 460, HUESO, M, 620), w = g.measureText(String(nd)).width; g.font = letra(700, 84); g.fillStyle = HUESO; g.fillText(nd === 1 ? 'día' : 'días', M + w + 26, 640 - px * 0.36); g.fillStyle = GRIS; g.fillText(nd === 1 ? 'entrenado' : 'entrenados', M + w + 26, 640 - 4) })
    const top0 = 800, col = largo ? (p === 'semana' ? 7 : 7) : 18, paso = (W - 2 * M) / col, rad = paso * (largo ? 0.4 : 0.38); let i = 0, orden = 0
    for (let q = ini; q <= fin; q = sumar(q, 1)) {
      const fuera = q < r.desde, h = si.has(q); if (fuera) { continue } let cx: number, cy: number
      if (largo) { const off = p === 'mes' ? diaSemana(r.desde) - 1 : 0, s = i + off; cx = M + paso * (s % 7) + paso / 2; cy = top0 + (p === 'mes' ? 0 : 120) + Math.floor(s / 7) * paso + paso / 2 } else { cx = M + paso * (i % col) + paso / 2; cy = top0 - 40 + Math.floor(i / col) * paso * 0.72 + paso / 2 }
      const k = h ? e3((t - 0.5 - orden * (largo ? 0.055 : 0.008)) / 0.45) : 1; if (h) orden++; i++
      g.fillStyle = '#1a1e23'; g.beginPath(); g.arc(cx, cy, rad * (largo ? 1 : 0.72), 0, 7); g.fill()
      if (h && k > 0) { const R = rad * (largo ? 1 : 0.86) * (0.5 + 0.5 * k), l = g.createRadialGradient(cx, cy - R * 0.3, R * 0.1, cx, cy, R); l.addColorStop(0, '#ffc27a'); l.addColorStop(0.55, FUEGO); l.addColorStop(1, '#a8480f'); g.globalAlpha = k; g.fillStyle = l; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); if (largo) { g.fillStyle = NOCHE; g.beginPath(); g.arc(cx, cy, R * 0.2, 0, 7); g.fill() } g.globalAlpha = 1 }
      if (largo) { g.fillStyle = h ? NOCHE : '#69707a'; g.font = letra(700, 34); g.textAlign = 'center'; if (!h) g.fillText(String(+q.slice(-2)), cx, cy + 12); g.textAlign = 'left' }
    }
    sube(g, t, 1.2, 1640, 90, () => frase(g, mas ? `${mas}.` : `${uno(r.series, 'serie hecha', 'series hechas')} en total.`, 1640, 52, HUESO, 640)); if (r.racha > 1) sube(g, t, 1.4, 1716, 70, () => frase(g, `Llevas ${r.racha} semanas seguidas sin fallar.`, 1716, 44))
  } })
  // ——— kilos: la pila de discos
  if (r.kilos >= 100) {
    const q = comoQue(r.kilos), n = 17, redondo = (v: number) => { const p = v > 5000 ? 1000 : v > 1000 ? 500 : v > 200 ? 100 : 20; return Math.max(20, Math.ceil(v / p) * p) }, cada = redondo(r.kilos / n), hay = Math.max(1, Math.min(n, Math.round(r.kilos / cada)))
    xs.push({ id: 'kilos', dice: `${num(r.kilos, 0)} kilos movidos. ${q ?? ''}`, pinta: (g, t) => {
      fondo(g, 1300, 0.8); firma(g, der); const k = e3((t - 0.2) / 1.6), v = num(Math.round(r.kilos * k), 0), fijo = num(Math.round(r.kilos), 0)
      sube(g, t, 0.1, 600, 330, () => { let px = 400; g.font = letra(720, px); const w = g.measureText(fijo).width; if (w > W - 2 * M) px = (px * (W - 2 * M)) / w; g.font = letra(720, px); g.fillStyle = HUESO; g.fillText(v, M - 6, 600) }); sube(g, t, 0.4, 690, 80, () => frase(g, 'kilos movidos, serie a serie', 690, 52)); if (q) sube(g, t, 1.5, 800, 80, () => frase(g, q + '.', 800, 50, FUEGO, 640))
      const h = 46, base = 1700; for (let i = 0; i < hay; i++) { const a = (t - 0.5 - i * 0.07) / 0.32; if (a <= 0) continue; const b = Math.min(1, a), y = base - (i + 1) * h - (1 - b * b) * 500, w = 470 + ((i * 37) % 5) * 9; g.globalAlpha = Math.min(1, a * 3); canto(g, W / 2 - w / 2 + (((i * 53) % 7) - 3) * 3, y, w, h, 1); g.globalAlpha = 1 }
      g.fillStyle = '#2a2f36'; g.fillRect(M, base, W - 2 * M, 4); sube(g, t, 1.6, 1762, 50, () => { g.textAlign = 'center'; g.font = letra(540, 34, 'normal'); g.fillStyle = GRIS; g.fillText(`Cada disco son ${num(cada, 0)} kg`, W / 2, 1762); g.textAlign = 'left' })
    } })
  }
  // ——— músculo
  if (top && f2) { const cinco = r.musculos.slice(0, 5), mx = top[1]; xs.push({ id: 'musculo', dice: `Lo más trabajado: ${cinco.map(([m, n]) => `${MUSCULOS[m].nombre}, ${uno(n, 'serie', 'series')}`).join('; ')}.`, pinta: (g, t) => {
    fondo(g); estatua(g, f2, t, 1900, 0.58, 90); funde(g, 780, 1290); firma(g, der); sube(g, t, 0.3, 1180, 60, () => frase(g, 'Lo que más has trabajado', 1180, 46)); sube(g, t, 0.45, 1330, 190, () => ancho(g, MUSCULOS[top[0]].nombre, 1330, 170, FUEGO))
    cinco.forEach(([m, n], i) => { const y = 1430 + i * 74, k = e3((t - 0.8 - i * 0.1) / 0.8); if (k <= 0) return; g.globalAlpha = Math.min(1, k * 2); g.font = letra(600, 36, 'normal'); g.fillStyle = i ? GRIS : HUESO; g.fillText(MUSCULOS[m].nombre, M, y); g.textAlign = 'right'; g.fillStyle = HUESO; g.fillText(uno(n, 'serie', 'series'), W - M, y); g.textAlign = 'left'; g.fillStyle = '#22272d'; g.fillRect(M, y + 15, W - 2 * M, 7); g.fillStyle = i ? '#7d848d' : FUEGO; g.fillRect(M, y + 15, (W - 2 * M) * (n / mx) * k, 7); g.globalAlpha = 1 })
  } }) }
  // ——— marcas
  if (r.records.length || sube_) xs.push({ id: 'marcas', dice: `${r.records.length ? `${uno(r.records.length, 'marca nueva', 'marcas nuevas')}: ${r.records.slice(0, 5).map((q) => `${q.e.nombre}, ${textoSerie(q.s, q.e)}`).join('; ')}.` : ''} ${sube_ ? `Donde más has subido: ${sube_.e.nombre}, ${num(sube_.pct, 0)} %.` : ''}`, pinta: (g, t) => {
    fondo(g, 460, 0.8); firma(g, der); let y = 620
    if (r.records.length) { const n = r.records.length; sube(g, t, 0.1, y, 380, () => { const px = ancho(g, String(Math.round(n * e3((t - 0.1) / 0.9))), y, 440, FUEGO, M, 560), w = g.measureText(String(n)).width; g.font = letra(700, 84); g.fillStyle = HUESO; g.fillText(n === 1 ? 'marca' : 'marcas', M + w + 28, y - px * 0.36); g.fillStyle = GRIS; g.fillText(n === 1 ? 'nueva' : 'nuevas', M + w + 28, y - 4) }); y += 130
      r.records.slice(0, sube_ ? 5 : 7).forEach((q, i) => { const k = e3((t - 0.6 - i * 0.11) / 0.6); if (k > 0) { g.globalAlpha = k; const s = textoSerie(q.s, q.e); g.font = letra(720, 62); const a = g.measureText(s).width; g.fillStyle = HUESO; g.textAlign = 'right'; g.fillText(s, W - M, y); g.textAlign = 'left'; g.font = letra(560, 40, 'normal'); let n1 = q.e.nombre; while (g.measureText(n1).width > W - 2 * M - a - 36) n1 = n1.replace(/…$/, '').slice(0, -1).trimEnd() + '…'; g.fillText(n1, M + (1 - k) * -40, y - 6); g.fillStyle = 'rgba(228,234,244,.12)'; g.fillRect(M, y + 30, W - 2 * M, 2); g.globalAlpha = 1 } y += 112 }); y += 60 }
    if (sube_) { const Y = r.records.length ? Math.max(y, 1440) : 620; sube(g, t, 1.1, Y, 60, () => frase(g, 'Donde más has subido', Y, 44)); sube(g, t, 1.2, Y + 150, 170, () => { ancho(g, `+${num(sube_.pct, 0)} %`, Y + 150, 170, FUEGO, M, 420); const w = g.measureText(`+${num(sube_.pct, 0)} %`).width; g.fillStyle = HUESO; g.font = letra(640, 42, 'normal'); let n1 = sube_.e.nombre; while (g.measureText(n1).width > W - 2 * M - w - 40) n1 = n1.replace(/…$/, '').slice(0, -1).trimEnd() + '…'; g.fillText(n1, M + w + 36, Y + 92); g.fillStyle = GRIS; g.font = letra(540, 36, 'normal'); g.fillText(`${textoSerie(sube_.de, sube_.e)}, y ahora ${textoSerie(sube_.a, sube_.e)}`, M + w + 36, Y + 144) }) }
  } })
  // ——— rango o nivel
  const nom = gm ? RANGOS[gm.i]! : `Nivel ${c.nivel}`; xs.push({ id: 'rango', dice: gm ? `Tu rango global es ${nom}. Nivel ${c.nivel}.` : `${nom}. ${num(r.xp, 0)} puntos ${corto}.`, pinta: (g, t) => {
    fondo(g, 760, 0.9); firma(g, der); const k = e3(t / 0.9), s = 900 * (0.82 + 0.18 * k); g.globalAlpha = k; const l = g.createRadialGradient(W / 2, 760, 100, W / 2, 760, 700); l.addColorStop(0, 'rgba(255,138,42,.24)'); l.addColorStop(1, 'rgba(255,138,42,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.drawImage(em, W / 2 - s / 2, 760 - s / 2, s, s); g.globalAlpha = 1
    sube(g, t, 0.5, 1340, 60, () => frase(g, gm ? 'Tu rango, sumando todos tus patrones' : 'Tu constancia', 1340, 46)); sube(g, t, 0.65, 1530, 240, () => ancho(g, nom, 1530, 230)); sube(g, t, 0.95, 1640, 70, () => frase(g, `${gm ? `Nivel ${c.nivel}, y ` : ''}${num(r.xp, 0)} puntos ${corto}.`, 1640, 48, FUEGO, 640))
  } })
  // ——— final: todo en una
  xs.push({ id: 'final', dice: `${titular}: ${uno(nd, 'día', 'días')}, ${uno(r.series, 'serie', 'series')}, ${num(r.kilos, 0)} kilos, ${uno(r.records.length, 'marca', 'marcas')}.`, pinta: (g, t) => {
    fondo(g); estatua(g, f, t, 1880, 0.6, 50); funde(g, 700, 1300); firma(g, p === 'semana' ? der : r.desde.slice(0, 4)); sube(g, t, 0.1, 1220, 230, () => ancho(g, titular, 1220, 230))
    const cs: [string, string, boolean][] = [[num(nd, 0), nd === 1 ? 'día entrenado' : 'días entrenados', false], [num(r.kilos, 0), 'kilos movidos', false], [num(r.series, 0), r.series === 1 ? 'serie' : 'series', false], [num(r.records.length, 0), r.records.length === 1 ? 'marca nueva' : 'marcas nuevas', r.records.length > 0]]
    cs.forEach(([n, u, fu], i) => { const x = M + (i % 2) * 470, y = 1400 + Math.floor(i / 2) * 210; sube(g, t, 0.35 + i * 0.1, y, 150, () => { ancho(g, n, y, 150, fu ? FUEGO : HUESO, x, 440); g.font = letra(540, 34, 'normal'); g.fillStyle = GRIS }); if (t > 0.6 + i * 0.1) { g.font = letra(540, 34, 'normal'); g.fillStyle = GRIS; g.fillText(u, x, y + 48) } })
    if (r.pesada) sube(g, t, 0.9, 1770, 60, () => { g.font = letra(600, 38, 'normal'); g.fillStyle = HUESO; const s = textoSerie(r.pesada!.s, r.pesada!.e); g.fillStyle = FUEGO; g.textAlign = 'right'; const a = g.measureText(s).width; g.fillText(s, W - M, 1770); g.textAlign = 'left'; g.fillStyle = HUESO; let n1 = `Lo más pesado, ${r.pesada!.e.nombre.toLowerCase()}`; while (g.measureText(n1).width > W - 2 * M - a - 30) n1 = n1.replace(/…$/, '').slice(0, -1).trimEnd() + '…'; g.fillText(n1, M, 1770) })
  } })
  return xs
}
/** Imagen de un ascenso */
export async function laminaRango(a: Ascenso, peso: number | null): Promise<Lamina> {
  const [em] = await Promise.all([emblema(a.a, a.a, RANGOS[a.a]!), letras()]), n = RANGOS[a.a]!
  return { id: 'ascenso', dice: `${n} en ${a.e.nombre}: ${textoSerie(a.serie, a.e)}`, pinta: (g) => { fondo(g, 720, 0.95); const l = g.createRadialGradient(W / 2, 720, 100, W / 2, 720, 760); l.addColorStop(0, 'rgba(255,138,42,.32)'); l.addColorStop(1, 'rgba(255,138,42,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.drawImage(em, W / 2 - 490, 720 - 490, 980, 980); firma(g, `${corta(iso(new Date(a.serie.at)))} ${new Date(a.serie.at).getFullYear()}`); ancho(g, n, 1480, 300); g.font = letra(640, 56, 'normal'); g.fillStyle = HUESO; ancho(g, a.e.nombre, 1590, 84); ancho(g, textoSerie(a.serie, a.e), 1720, 110, FUEGO); if (a.siguiente !== null) frase(g, `Lo siguiente, ${RANGOS[a.a + 1]} con ${escalon(a.e, a.siguiente, peso)}.`, 1800, 38) } }
}
/** Imagen de un récord */
export async function laminaMarca(m: { e: Ascenso['e']; s: Ascenso['serie']; fecha: string; tipo: string; antes: string | null }): Promise<Lamina> {
  const [f] = await Promise.all([figura(Object.fromEntries(m.e.primarios.map((q) => [q, 1])) as Oro), letras()]), v = textoSerie(m.s, m.e)
  return { id: 'marca', dice: `${m.tipo} en ${m.e.nombre}: ${v}`, pinta: (g) => { fondo(g); estatua(g, f, FIN); funde(g, 840, 1440); firma(g, `${corta(m.fecha)} ${m.fecha.slice(0, 4)}`); frase(g, m.tipo, 1290, 46, FUEGO, 640); ancho(g, v, 1500, 270); ancho(g, m.e.nombre, 1620, 100); if (m.antes) frase(g, m.antes, 1710, 42) } }
}
export const acabada = (l: Lamina): Promise<Blob> => { const c = document.createElement('canvas'); c.width = W; c.height = H; l.pinta(c.getContext('2d')!, FIN); return new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no(new Error('Sin imagen')), 'image/jpeg', 0.93)) }
