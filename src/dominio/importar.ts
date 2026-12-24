import type { Pagina, Celda } from '../datos/hoja.ts'
import { diasEntre, hoy } from './fechas.ts'
import { PERIMETROS, PLIEGUES } from './seguimiento.ts'
import type { Dia, Diario, Medida, Metas } from './tipos.ts'

/** Lee el «Registro de seguimiento» que el preparador llevaba en Google Sheets. Busca cada dato por su rótulo, no por su celda: aguanta filas y columnas movidas. */
export interface Traido { cliente: string; dias: Dia[]; medidas: Medida[]; metas: Metas; pasos?: number; /** kg por semana */ ritmo?: number; dudas: string[] }
const llano = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const numero = (c: Celda | undefined) => { if (typeof c === 'number') return c; const n = parseFloat(String(c ?? '').replace(/\s/g, '').replace(',', '.')); return isNaN(n) || !/^[-+]?\d/.test(String(c).trim()) ? undefined : n }
function fechaDe(c: Celda | undefined, en1904: boolean): string | undefined {
  if (typeof c === 'number') return c > 20000 && c < 80000 ? new Date(Math.round((c - (en1904 ? 24107 : 25569)) * 864e5)).toISOString().slice(0, 10) : undefined
  const m = String(c ?? '').match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/), i = String(c ?? '').match(/^(\d{4})-(\d\d)-(\d\d)/)
  const f = i ? i[0] : m ? `${m[3]!.length === 2 ? '20' + m[3] : m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}` : undefined
  return f && !isNaN(Date.parse(f)) ? f : undefined
}
const COLS: [RegExp, keyof Diario, number, number][] = [[/^peso/, 'peso', 25, 350], [/^agua/, 'agua', 0, 15], [/^calidad/, 'calidad', 0, 10], [/^sueno/, 'sueno', 0, 24], [/^pasos/, 'pasos', 0, 100000], [/^cardio/, 'cardio', 0, 10000], [/^energia/, 'energia', 0, 10], [/^hambre/, 'hambre', 0, 10], [/^estres/, 'estres', 0, 10], [/^digestion/, 'digestion', 0, 10]]
const NOMBRE: Partial<Record<keyof Diario, string>> = { peso: 'peso', agua: 'agua', calidad: 'calidad del sueño', sueno: 'sueño', pasos: 'pasos', cardio: 'cardio', energia: 'energía', hambre: 'hambre', estres: 'estrés', digestion: 'digestión' }

export function interpretar({ paginas, en1904 }: { paginas: Pagina[]; en1904: boolean }, ref = hoy(), t = Date.now()): Traido {
  const r: Traido = { cliente: '', dias: [], medidas: [], metas: {}, dudas: [] }, f = (c: Celda | undefined) => fechaDe(c, en1904), corto = (q: string) => q.split('-').reverse().slice(0, 2).join('/')
  for (const { nombre, filas } of paginas) {
    const cab = filas.findIndex((q) => q.some((c) => llano(c) === 'fecha') && q.some((c) => /^peso/.test(llano(c))) && q.some((c) => /^agua|^pasos|^sueno/.test(llano(c))))
    const med = filas.findIndex((q) => /^medida/.test(llano(q[0])) && q.some((c) => /^(inicio|semana \d+)$/.test(llano(c))))
    if (cab >= 0 && !r.dias.length) {
      const h = filas[cab]!.map(llano), col = (re: RegExp) => h.findIndex((q) => re.test(q)), cf = h.indexOf('fecha'), cs = COLS.map(([re, k, a, b]) => ({ c: col(re), k, a, b })).filter((q) => q.c >= 0), cm = col(/^molestia/), cd = col(/^dieta/), ce = col(/^entreno/), co = col(/^observa|^nota/)
      for (const fila of filas.slice(cab + 1)) {
        const fecha = f(fila[cf]); if (!fecha) continue
        const d: Dia = { fecha, comidas: {}, m: {} }, pon = (k: keyof Diario, v: unknown) => { Object.assign(d, { [k]: v }); d.m[k] = t }
        for (const { c, k, a, b } of cs) { const n = numero(fila[c]); if (n === undefined) continue; if (n < a || n > b) r.dudas.push(`${corto(fecha)}: ${NOMBRE[k]} «${fila[c]}» no parece correcto y no se trae.`); else pon(k, k === 'pasos' || k === 'cardio' ? Math.round(n) : Math.round(n * 100) / 100) }
        const sn = (c: number) => { const q = c < 0 ? '' : llano(fila[c]); return /^si/.test(q) ? 'si' : /^no/.test(q) ? 'no' : /^parc/.test(q) ? 'parcial' : null }
        const mo = sn(cm), di = sn(cd), en = sn(ce); if (mo === 'si' || mo === 'no') pon('molestia', mo === 'si'); if (di) pon('dieta', di); if (en === 'si' || en === 'no') pon('entreno', en === 'si')
        const nota = co < 0 ? '' : String(fila[co] ?? '').trim(); if (nota) pon('nota', nota.slice(0, 500))
        if (!Object.keys(d.m).length) continue
        if (fecha > ref) { r.dudas.push(`${corto(fecha)}: es un día que aún no ha llegado y no se trae.`); continue }
        if (r.dias.some((q) => q.fecha === fecha)) { r.dudas.push(`${corto(fecha)}: está dos veces; se queda la primera.`); continue }
        r.dias.push(d)
      }
    } else if (med >= 0 && !r.medidas.length) {
      const h = filas[med]!, fin = filas.slice(med + 1), por = (re: RegExp) => filas.find((q) => re.test(llano(q[0]))), prev = por(/^fecha prevista/), real = por(/^fecha real/), obs = por(/^observa/), corte = fin.findIndex((q) => /pliegue/.test(llano(q[0])) && !/suma/.test(llano(q[0]))), plie = corte < 0 ? [] : fin.slice(corte), peri = corte < 0 ? fin : fin.slice(0, corte)
      h.forEach((c, k) => {
        if (!k || !/^(inicio|semana \d+)$/.test(llano(c))) return
        const v: Medida['v'] = {}, m: Medida['m'] = {}, mete = (fs: Pagina['filas'], ps: typeof PERIMETROS) => { for (const p of ps) { const n = numero(fs.find((q) => llano(q[0]).replace(/ \(.*/, '') === llano(p.nombre))?.[k]); if (n === undefined) continue; if (n < 1 || n > 400) { r.dudas.push(`${c}: ${p.nombre.toLowerCase()} «${n}» no parece correcto y no se trae.`); continue } v[p.id] = Math.round(n * 10) / 10; m['v:' + p.id] = t } }
        mete(peri, PERIMETROS); mete(plie, PLIEGUES); if (!Object.keys(v).length) return
        const fecha = f(real?.[k]) ?? f(prev?.[k]); if (!fecha || fecha > ref) { r.dudas.push(`${c}: tiene medidas, pero ${fecha ? 'su fecha aún no ha llegado' : 'no tiene fecha'}. No se traen.`); return }
        const nota = String(obs?.[k] ?? '').trim().slice(0, 500); r.medidas.push({ fecha, v, fotos: {}, ...(nota && { nota }), m: { ...m, ...(nota && { nota: t }) } })
      })
    } else for (const q of filas) {
      const i = q.findIndex((c) => c !== undefined), k = llano(q[i]), v = q.slice(i + 1).find((c) => c !== undefined), n = typeof v === 'number' ? v : undefined
      if (k === 'cliente' && typeof v === 'string' && !r.cliente) r.cliente = v.slice(0, 80)
      if (k === 'inicio' && !r.metas.inicio) { const q2 = f(v); if (q2) r.metas.inicio = q2 }
      if (n === undefined || !/inicio|objetivo/.test(llano(nombre) + llano(filas.flat().find((c) => /objetivos/i.test(String(c)))))) continue
      if (k === 'peso objetivo' && n >= 25 && n <= 350) r.metas.peso = n
      else if (/^ritmo/.test(k) && Math.abs(n) <= 3) r.ritmo = n
      else if (k === 'agua' && n > 0 && n <= 15) r.metas.agua = n
      else if (k === 'sueno' && n > 0 && n <= 24) r.metas.sueno = n
      else if (k === 'pasos' && n > 0 && n <= 60000) r.pasos = Math.round(n)
      else if (k === 'cardio' && n > 0 && n <= 30000) r.metas.cardio = Math.round(n)
    }
  }
  if (r.metas.inicio && Math.abs(diasEntre(r.metas.inicio, ref)) > 1500) delete r.metas.inicio
  return r
}
