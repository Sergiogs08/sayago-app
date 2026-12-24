/** Lee un .xlsx en el propio dispositivo: el archivo del cliente no pasa por ningún servicio ajeno. */
export type Celda = string | number
export interface Pagina { nombre: string; /** filas y columnas desde 0 */ filas: (Celda | undefined)[][] }
const LETRAS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as Record<string, string>
const texto = (s: string) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (t, k: string) => k[0] === '#' ? String.fromCodePoint(k[1]!.toLowerCase() === 'x' ? parseInt(k.slice(2), 16) : +k.slice(1)) : LETRAS[k] ?? t)
const trozos = (xml: string) => [...xml.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => texto(m[1]!)).join('')
const atr = (s: string, a: string) => s.match(new RegExp(`(?:^|\\s)${a}="([^"]*)"`))?.[1]
const MAX = 60 * 1024 * 1024

async function abrirZip(b: ArrayBuffer) {
  const v = new DataView(b), dec = new TextDecoder(); let f = b.byteLength - 22
  while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--
  if (f < 0) throw new Error('Ese archivo no es una hoja de Excel (.xlsx).')
  const n = v.getUint16(f + 10, true), dir = new Map<string, { metodo: number; largo: number; ini: number; real: number }>()
  for (let i = 0, p = v.getUint32(f + 16, true); i < n; i++) {
    const ln = v.getUint16(p + 28, true)
    dir.set(dec.decode(new Uint8Array(b, p + 46, ln)), { metodo: v.getUint16(p + 10, true), largo: v.getUint32(p + 20, true), real: v.getUint32(p + 24, true), ini: v.getUint32(p + 42, true) })
    p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true)
  }
  return async (nombre: string) => {
    const e = dir.get(nombre); if (!e) return ''
    if (e.real > MAX) throw new Error('La hoja es demasiado grande.')
    const a = e.ini + 30 + v.getUint16(e.ini + 26, true) + v.getUint16(e.ini + 28, true), d = new Uint8Array(b, a, e.largo)
    if (!e.metodo) return dec.decode(d)
    return new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
  }
}
const columna = (r: string) => { let n = 0; for (const c of r) { const k = c.charCodeAt(0) - 64; if (k < 1 || k > 26) break; n = n * 26 + k } return n - 1 }

export async function leerHoja(b: ArrayBuffer): Promise<{ paginas: Pagina[]; en1904: boolean }> {
  const lee = await abrirZip(b), libro = await lee('xl/workbook.xml'), rel = await lee('xl/_rels/workbook.xml.rels')
  if (!libro) throw new Error('Ese archivo no es una hoja de Excel (.xlsx).')
  const donde = new Map([...rel.matchAll(/<Relationship\s([^>]*)>/g)].map((m) => [atr(m[1]!, 'Id'), atr(m[1]!, 'Target') ?? '']))
  const comunes = [...(await lee('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map((m) => trozos(m[1] ?? '')), paginas: Pagina[] = []
  for (const m of libro.matchAll(/<sheet\s([^>]*)>/g)) {
    const t = donde.get(atr(m[1]!, 'r:id')) ?? '', xml = await lee(t.startsWith('/') ? t.slice(1) : 'xl/' + t), filas: Pagina['filas'] = []
    for (const c of xml.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = atr(c[1]!, 'r'), tipo = atr(c[1]!, 't'), dentro = c[2]; if (!ref || !dentro) continue
      const v = dentro.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/)?.[1], q = tipo === 's' ? comunes[+(v ?? -1)] : tipo === 'inlineStr' ? trozos(dentro) : v === undefined || tipo === 'e' ? undefined : tipo === 'str' ? texto(v) : tipo === 'b' ? (v === '1' ? 'Sí' : 'No') : +v
      const f = +ref.replace(/\D/g, '') - 1; if (q === undefined || q === '' || (typeof q === 'number' && isNaN(q)) || f > 5000) continue
      (filas[f] ??= [])[columna(ref)] = typeof q === 'string' ? q.trim() : q
    }
    paginas.push({ nombre: texto(atr(m[1]!, 'name') ?? ''), filas: Array.from(filas, (q) => q ?? []) })
  }
  return { paginas, en1904: /date1904="(1|true)"/.test(libro) }
}
