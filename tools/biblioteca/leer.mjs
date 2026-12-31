/* Lee las hojas ya extraídas (celdas A1 o palabras de un PDF) y saca sesiones con su pauta por aparición. Solo reglas: ningún contenido va aquí. */
import { llano, uno, deGrupo } from './ejercicios.mjs'
const num = (c) => [...c].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0)
const S = (v) => String(v ?? '').replace(/[\u00a0\s]+/g, ' ').trim()
/** Celdas → filas ordenadas: [columna, texto, celda] */
function rejilla(h) { const R = new Map(); for (const [k, v] of Object.entries(h.celdas)) { const m = k.match(/^([A-Z]+)(\d+)$/), t = typeof v === 'number' && v >= 0.3 && v < 1.1 && !Number.isInteger(v) ? `${Math.round(v * 1000) / 10}%` : S(v); if (!m || !t) continue; const r = +m[2]; if (!R.has(r)) R.set(r, []); R.get(r).push([num(m[1]), t, k]) } return [...R].sort((a, b) => a[0] - b[0]).map(([r, c]) => [r, c.sort((a, b) => a[0] - b[0])]) }
const ES_S = /^(series?|kg|peso|recorrido)\.?:?$/i, ES_R = /^(reps?\.?|tiempo)\.?:?$/i
/** Una página de PDF puesta en las mismas columnas que una hoja: rótulo en la 1, y cada semana en dos */
export function dePagina(p) {
  const L = []; for (const [x, y, t] of [...p.palabras].sort((a, b) => a[1] - b[1] || a[0] - b[0])) { const q = L.find((l) => Math.abs(l.y - y) < 3.2); if (q) q.w.push([x, t]); else L.push({ y, w: [[x, t]] }) }
  for (const l of L) l.w.sort((a, b) => a[0] - b[0])
  const cab = L.find((l) => l.w.filter(([, t]) => ES_R.test(t)).length >= 2 && l.w.some(([, t]) => ES_S.test(t))); if (!cab) return null
  const par = []; for (const [x, t] of cab.w) if (ES_S.test(t) && !/^(series)$/i.test(t) === false || /^(series|kg)$/i.test(t)) par.push(x)
  const ini = par.filter((x) => x > 150), reps = cab.w.filter(([, t]) => ES_R.test(t)).map(([x]) => x); if (!ini.length || !reps.length) return null
  const paso = ini.length > 1 ? ini[1] - ini[0] : 90, izq = ini.map((x) => x - paso * 0.2), celdas = {}, letra = (n) => String.fromCharCode(64 + n)
  L.forEach((l, i) => { const g = {}; for (const [x, t] of l.w) { let k = -1; izq.forEach((q, j) => { if (x >= q) k = j }); const c = k < 0 ? (x > izq[0] - 45 && x > 170 ? 'B' : 'A') : letra(3 + 2 * k + (x >= (reps[k] ?? 1e9) - paso * 0.14 ? 1 : 0)); g[c] = g[c] ? g[c] + ' ' + t : t } for (const [c, t] of Object.entries(g)) celdas[c + (i + 1)] = t })
  const tit = L.find((l) => /ENTRENAMIENTO/.test(l.w.map((q) => q[1]).join(' '))); return { hoja: tit ? tit.w.map((q) => q[1]).join(' ') : `pág. ${p.pagina}`, celdas, pagina: p.pagina }
}
/** Tablas de la hoja: dónde está el rótulo y en qué columnas va cada aparición. Una pestaña puede traer dos sesiones, una al lado de la otra. */
function tablas(G) {
  const n = new Map(); for (const [, c] of G) for (let i = 0; i < c.length - 1; i++) if (ES_S.test(c[i][1]) && ES_R.test(c[i + 1][1]) && c[i + 1][0] <= c[i][0] + 3) n.set(c[i][0], (n.get(c[i][0]) ?? 0) + 1)
  const cs = [...n].filter(([, q]) => q >= 2).map(([c]) => c).sort((a, b) => a - b), T = []
  for (const c of cs) { const t = T.at(-1); if (t && c - t.cols.at(-1) <= 6 && !G.some(([, x]) => x.filter(([q, v]) => q > t.cols.at(-1) + 1 && q < c && uno(v) && !/\d/.test(v)).length)) t.cols.push(c); else T.push({ cols: [c], desde: t ? t.cols.at(-1) + 2 : 1 }) }
  return T.map((t) => { const cuenta = new Map(); for (const [, x] of G) for (const [q, v] of x) if (q >= t.desde && q < t.cols[0] && /^(\d ?[ªº°]|2 °|tiempo|descanso)/i.test(v)) cuenta.set(q, (cuenta.get(q) ?? 0) + (/^(tiempo|descanso)/i.test(v) ? 40 : 1)); const rot = [...cuenta].sort((a, b) => b[1] - a[1])[0]?.[0] ?? t.desde; return { ...t, rot } })
}
const PAUSA = /^(tiempos?|pausa|descanso|recupero)\b.*(pausa|reposo|descanso|series|ejercicio|jump|entre)|^recupero$|^descanso$|^pausa entre|^tiempos? (de )?(pausa|reposo|descanso)/, FIN = /^(vuelta a la calma|eventual|actividad aer|a bpm|respirac|recomendac|stretching|enfriamiento)/, CON = /^\[?\(? ?(en )?(jump ?set|superserie|superset|triserie|circuito|altern\w*|altenado|serie gigante|giant set)/
const RUIDO = /^(tiempos? eff?ectivo|marca barra|pesas\b|1 ?rm|warm ?up|nº rep|n° rep|total|tot\b|volumen|media|%rm|power rack|starting rack|isometronic|altura|seguros|cadenas|micro|macro|solu[cz]ione?|teorico|serie$|series$|rep\.?$|max$|\d+ ?rm$|\d+$|[.…\s]+$|->$|normal$|fecha|dias de rec|peso por|condicion|1\) |4\) |hora |minutos \/|nombre comp|instructor|calidad|de 1 a 10|tipo de|\(carb|\(clasica|temperatura)/
const SERIE = /^(\d+) ?[ªº°] ?(serie|ejercicio|superserie|onda|ronda|vuelta|set)|^\d ?° ?serie/

// ——— La pauta de una celda ———
const limpia = (t) => llano(t).replace(/×/g, 'x').replace(/(\d),(\d)/g, '$1.$2').replace(/< ?>|<(?=\s*\d)|>(?=\s*\d)|÷/g, '-').replace(/''/g, '"').replace(/[’´`]/g, "'").replace(/[”“]/g, '"')
const entre = (n, a, b) => Math.min(b, Math.max(a, n))
/** Repeticiones: «8-10», «12/10/8», «2+2+2», «30"», «max» */
function repes(t) {
  t = t.replace(/\b(reps?|repeticiones|rep)\b\.?/g, ' ').replace(/\s+/g, ' ').trim(); let m
  if (/^(\+ ?)?(amrap|amsap|max|m\/s|al fallo(?! \d)|al max|maximas?|fallo)/.test(t)) return { v: ['amrap'] }
  if ((m = t.match(/^(\d+)\s*-\s*(\d+)\s*"/)) && +m[1] <= 15 && +m[2] >= 15) return { v: [[+m[1], +m[1]]], pausas: true } // «8 - 20" - 20"»: 8 y sigue tras cada pausa
  if ((m = t.match(/^(\d+(?:\.\d+)?)\s*(?:-\s*(\d+)\s*)?("|seg|sec|s\b)/))) return { v: [{ seg: [Math.round(+m[1]), Math.round(+(m[2] ?? m[1]))] }] }
  if ((/^[1-9]{3,12}(\s+[1-9]{3,6}|\/[1-9]{1,6})*$/.test(t) || /^([1-9]{2,4}\s+){2}[1-9]{3,4}$/.test(t)) && !/^(100|120)$/.test(t)) return { v: [...t.replace(/[\s\/]/g, '')].map((q) => [+q, +q]), lista: t.includes(' '), ciclo: !t.includes(' ') }
  if ((m = t.match(/^([1-9])([1-9])([1-9])([1-9])\b/))) return { v: m.slice(1).map((q) => [+q, +q]), ciclo: true }
  if ((m = t.match(/^(\d+)\s*(?:'|min)/))) return { v: [{ seg: [+m[1] * 60, +m[1] * 60] }] }
  if ((m = t.match(/^(\d+)((?:\s*[\/-]\s*\d+){2,})(?!\s*%)/)) || (m = t.match(/^(\d+)((?:\s*\/\s*\d+)+)(?!\s*%)/)) || (m = t.match(/^(\d+)((?:\s+\d+){2,})$/))) return { v: [m[1], ...m[2].match(/\d+/g)].map((q) => [+q, +q]), lista: true }
  if ((m = t.match(/^(\d+)((?:\s*\+\s*\d+(?![\d\s]*["'%]))+)/))) { const x = [m[1], ...m[2].match(/\d+/g)].map(Number); return { v: [[x.reduce((a, b) => a + b, 0), x.reduce((a, b) => a + b, 0)]], suma: x } }
  if ((m = t.match(/^(\d+)\s*(?:-|a|o)\s*(\d+)/)) && +m[2] !== +m[1] && Math.abs(+m[2] - +m[1]) <= 12) return { v: [[Math.min(+m[1], +m[2]), Math.max(+m[1], +m[2])]] }
  if ((m = t.match(/^al fallo (\d+)/))) return { v: [[+m[1], +m[1]]] }
  if ((m = t.match(/^(\d+)(?!\s*[%º])/)) && +m[1] <= 60) return { v: [[+m[1], +m[1]]] }
  return null
}
const aRir = (rpe) => entre(Math.round(10 - rpe), 0, 6)
/** Una aparición de un ejercicio: filas [serie, rep] tal como venían, y cuántas series apunta el diario */
export function pautaDe(filas, { diario = 0, rpes = [], fallo = false, reps: anotadas = [], esfuerzo = '', puesto = 0 } = {}) {
  const crudo = filas.map((f) => f.filter(Boolean).join(' ')).filter(Boolean), todo = limpia(crudo.join(' | ')); filas = filas.map((f) => f.map((z) => /edt modificado/i.test(z ?? '') ? '' : z)); if (!todo || /^(stretching|descanso|no|x|-)( & posing)?$/.test(todo)) return null
  const m = {}; let q
  const rirs = [...todo.matchAll(/rir ?=?\s*(\d)(?:\s*(?:-|o)\s*(?:rir )?(\d))?((?:\s*\/\s*\d)+)?/g)]; if (rirs.length) { const z = rirs[0]; m.rir = z[3] ? [z[1], ...z[3].match(/\d/g)].map((x) => [+x]) : [[Math.min(+z[1], +(z[2] ?? z[1])), Math.max(+z[1], +(z[2] ?? z[1]))]] }
  if ((q = todo.match(/rpe ?[-@=]? ?(\d+(?:\.\d+)?)(?:\s*(?:-|a|o)\s*(\d+))?((?:\s*\/\s*\d+)+)?/))) m.rpe = q[3] ? [q[1], ...q[3].match(/\d+/g)].map((x) => [+x, +x]) : [[+q[1], +(q[2] ?? q[1])]]
  if ((q = todo.match(/@? ?(\d+)(?:\s*-\s*(\d+))? ?rm\b(?! ?teor)/)) && !/%\s*(?!1 ?rm)\d+ ?rm/.test(todo) && +q[1] > 1) m.rm = +q[1]
  const pc = [...todo.matchAll(/(\d+(?:\.\d+)?(?:\s*[\/-]\s*\d+(?:\.\d+)?)*)\s*%/g)].flatMap((x) => x[1].split(/[\/-]/).map(Number)).filter((x) => x >= 30 && x <= 110); if (pc.length && !/\d ?% ?(?!1 ?rm)\d+ ?rm/.test(todo)) m.pct = pc
  if (/al fallo|fallo tec|rpe ?=? ?10\b/.test(todo) || fallo) m.fallo = true
  const tec = /myo/.test(todo) ? 'myo' : /ladder|rest ?-?pause|\br\.? ?p\.?\b|widowmaker|\bsst\b|cluster/.test(todo) ? 'rp' : /drop|stripping|descargas?(?! (tec|activa))|spanish bear/.test(todo) ? 'drop' : /burn|parcial|partial|j-reps/.test(todo) ? 'parciales' : null
  const sin = (t) => limpia(t).replace(/\(?\s*@?\s*rir ?=?\s*\d(\s*(-|o|\/)\s*(rir )?\d)*\s*\)?/g, ' ').replace(/\(?\s*@?\s*rpe ?[-@=]? ?\d+(\.\d+)?(\s*(-|a|o|\/)\s*\d+)*\s*\)?/g, ' ').replace(/@?\s*(\d+(\.\d+)?\s*%?\s*[\/+\s-]\s*)*\d+(\.\d+)?\s*%(\s*\d+ ?rm)?/g, ' ').replace(/@?\s*\d+(\s*-\s*\d+)? ?rm\b/g, ' ').replace(/\(?(rest ?-?pause|r\.?p\.?)\s*\d*\s*"?\s*\)?/g, ' ').replace(/tut\s*[\dx/-]+|tempo\s*[\dx/-]+/g, ' ').replace(/\s*@\s*$/, '').replace(/\s+/g, ' ').trim()
  const grupos = []; let n = 0, reps = []
  const cierra = () => { if (n || reps.length) grupos.push({ n, reps }); n = 0; reps = [] }
  let q2, dudas0 = false; const hayN = filas.some((f) => /\d\s*x\b/i.test(f.join(' ')))
  // escalera (n): n, 2n y 3n repeticiones seguidas con pausas cortas, como la definen las propias hojas
  const esc = (t) => t.replace(/(?:@ ?\d+(?:\.\d+)?% ?|\d+(?:\.\d+)?% ?)?ladder ?\((\d)\)/g, (_, k) => `${6 * +k}`)
  for (const f0 of filas) { const f = f0.map((z) => z && /ladder ?\(\d\)/i.test(z) ? esc(limpia(z)) : z), t = f.filter(Boolean).map(sin).filter(Boolean).join(' ').replace(/^pap\s*\+\s*/, '').replace(/\?\s*,/g, '? x').replace(/^(\d+)\s*\+\s*(\d+)\s*x\s*(?=\d|$)/, (_, a, b) => `${puesto ? b : a} x `).replace(/\bgironda( mod)?\b|\b(izq|dch)\b|ladder pause|j-reps|pause\b/g, ' ').replace(/\(?\b(reps? )?1 ?y ?(1\/2|½|media)\)?( ?\((down|up)\))?/g, ' ').replace(/\d+\s*"?\s*(peak|stretch|iso-?hold|hold\b|excentrica|exc\b|pausa|superslow).*$/g, ' ').replace(/\d x \d+\s*"?\s*exc.*$/, ' ').replace(/\d ?posiciones|\d\/\d technique|[[\]]/g, ' ').replace(/\+([2-9])1(?=\s*rest)/g, '+$1+1').replace(/\+?\s*drop ?-?set ?\(? ?\d? ?\)?/g, ' ').replace(/\bbfr\b|\b(drop ?-?set|stripping|serie|pos|power|exc|neg|lento|superslow|sex ?-?god|widowmaker)\b\d?/g, ' ').replace(/\s+/g, ' ').trim(); if (!t) continue
    const dos = [...t.matchAll(/(\d+)\s*x\s*(\d+)(?=\s*[&+]|\s*$)/g)]; if (dos.length > 1) { cierra(); for (const z of dos) { n = +z[1]; reps.push({ v: [[+z[2], +z[2]]] }); cierra() } continue }
    if (/\?\s*x|amsap/.test(t)) { n = diario || 3; dudas0 = true; const r = repes(t.replace(/\?\s*x|amsap|set system|max pump set|\+/g, ' ').trim()); if (r && !(r.v[0] === 'amrap' && reps.length)) reps.push(r); continue }
    if (/^test\b/.test(t) && !/\d/.test(t)) { n = 1; reps.push({ v: ['amrap'] }); continue }
    if (/^set system|^max pump/.test(t)) { const r = repes(t.replace(/set system|max pump( set)?/g, ' ').trim()); if (r) reps.push(r); continue }
    if ((q2 = t.match(/^ramping x\s*(\d+)/))) { n = diario || 0; reps.push({ v: [[+q2[1], +q2[1]]] }); continue }
    if ((q2 = t.match(/^(?:ladder |ramping |onda \w+ )?(\d+)\s*(?:[-\/]\s*\d+\s*|o\s*\d+\s*)?x\s*(.*)$/))) { if (n) cierra(); n = +q2[1]; const r = repes(q2[2].replace(/^\(|^ladder ?/g, '').trim()); if (r) reps.push(r); continue }
    if ((q2 = t.match(/^(\S.*?)\s+(\d+)\s*x$/))) { const r = repes(q2[1]); if (r) { n = +q2[2]; reps.push(r); continue } }
    if (/^edt/.test(t)) { const e = t.match(/(\d+)\s*'/); if (e) { n = 1; reps.push({ v: [{ seg: [+e[1] * 60, +e[1] * 60] }], edt: true }) } continue }
    if (reps.length && /^\(/.test(t)) continue // «( 4+1 )»: cómo se reparte, no otra serie
    const r = repes(t.replace(/^\(/, '')); if (r?.v[0]?.seg && (reps.length || (!n && hayN))) continue // «10 min» de cabecera o «5" de pausa»: no es una serie
    if (r && !(r.v[0] === 'amrap' && reps.length && /^\+|fallo/.test(t))) reps.push(r)
  }
  cierra()
  const series = [], pon = (z, veces) => { for (let k = 0; k < veces; k++) series.push(z) }; let dudas = dudas0
  for (const g of grupos) { const v = g.reps.flatMap((r) => r.v); let nn = g.n || (g.reps.some((r) => r.lista) || v.length >= 3 ? v.length : 0) || diario
    if (!v.length && anotadas.length) v.push(...anotadas.map((x) => [x, x])); if (!v.length && m.rm) { v.push([m.rm, m.rm]); m.fallo = true } if (!v.length && tec && nn) { v.push('amrap'); dudas = true } if (!v.length || !nn) { dudas = true; continue }
    if (nn > 12) { dudas = true; nn = 12 }
    // «2 x 2222» con pausas cortas: cada serie son las cuatro tandas
    if (g.reps[0]?.ciclo && nn < v.length && v.length <= 5 && (tec === 'rp' || v.every((z) => z[1] === v[0][1])) && v.every(Array.isArray)) { const t = v.reduce((a, z) => a + z[1], 0); pon([t, t], nn); continue }
    if (v.length === 1) pon(v[0], nn); else for (let k = 0; k < nn; k++) series.push(v[g.reps[0]?.ciclo ? k % v.length : Math.min(k, v.length - 1)]) }
  if (!series.length || series.length > 12) return { series: [], crudo, dudas: true, tec }
  let sinEsfuerzo = false
  const e0 = esfuerzo ? pautaDe([[`1 x 1 ${esfuerzo}`]]) : null
  const out = series.map((z, k) => { const reps = Array.isArray(z) ? [entre(z[0], 1, 60), entre(z[1], 1, 60)] : z === 'amrap' ? [1, 60] : [1, 1], s = { repMin: reps[0], repMax: reps[1], rir: 0 }
    if (z === 'amrap') return { ...s, amrap: true }; if (z.seg) s.seg = [entre(z.seg[0], 1, 3600), entre(z.seg[1], 1, 3600)]
    const e = m.rir?.[Math.min(k, m.rir.length - 1)], p = m.rpe?.[Math.min(k, m.rpe.length - 1)] ?? rpes[k]
    if (e) { s.rir = entre(e[0], 0, 6); if (e[1] > e[0]) s.rirMax = entre(e[1], 0, 6) } else if (p) { s.rpe = [entre(p[0], 0, 10), entre(p[1] ?? p[0], 0, 10)]; s.rir = aRir(s.rpe[1]) }
    else if (m.fallo) s.rir = 0; else if (m.rm && !z.seg) s.rir = entre(m.rm - reps[1], 0, 6)
    else if (m.pct && !z.seg) { const pct = m.pct[Math.min(k, m.pct.length - 1)] / 100; s.rir = entre(Math.round(30 * (1 / pct - 1)) - reps[1], 0, 6) } else if (e0?.series.length && !e0.sinEsfuerzo) { const { rir, rirMax, rpe } = e0.series[0]; s.rir = rir; if (rirMax !== undefined) s.rirMax = rirMax; if (rpe) s.rpe = rpe } else { s.rir = 2; sinEsfuerzo = true }
    return s })
  return { series: out, crudo, dudas, tec: tec ?? (grupos.some((g) => g.reps.some((r) => r.pausas)) ? 'rp' : null), sinEsfuerzo, pct: !!m.pct }
}
const segs = (t) => { const s = limpia(t).replace(/(\d) ?y ½/g, '$1.5'); if (/^(sin|ning|no\b)/.test(s)) return 0; let m; if ((m = s.match(/(\d+)\s*'\s*(\d+)?/))) return +m[1] * 60 + +(m[2] ?? 0); if ((m = s.match(/(\d+)\s*(?:-\s*\d+\s*)?("|seg)/))) return +m[1]; if ((m = s.match(/(\d+)(?:\s*-\s*(\d+))?\s*min/))) return +m[1] * 60; return null }

/** Hojas que solo nombran el método arriba y ponen cada serie en su fila: repeticiones, «al fallo», negativas o isometría. El % sale del máximo teórico de ejemplo; los kilos no se usan. */
function delDiario(nd, w, diario) {
  const rm = +(diario.concat(nd).map((f) => (/1 ?rm/.test(llano(f.rot)) ? f.sub.match(/\d+/)?.[0] : 0)).find(Boolean) ?? 0) || 0, series = [], txt = []
  for (const f of nd) { const [a, b] = f.w[w], t = limpia(b), sub = llano(f.sub); if (/^[x?]$/i.test(a.trim()) || t === '?' || /^x$/.test(t)) continue
    const r = /^tiempo/.test(t) || /isometr/.test(sub) && !/\d/.test(t) ? null : repes(t.replace(/[()]/g, ' ').replace(/^\s*(\d+) x \d+".*/, '$1').trim()), kg = parseFloat(a.replace(',', '.')), pct = rm && kg && kg <= rm * 1.15 ? kg / rm : +(sub.match(/(\d+)\s*%/)?.[1] ?? 0) / 100
    const v = r?.v[0] ?? (/fallo|amrap|max/.test(sub) ? 'amrap' : null); if (!v) { if (/isometr/.test(sub)) txt.push(sub); continue }
    const s = v === 'amrap' ? { repMin: 1, repMax: 60, rir: 0, amrap: true } : v.seg ? { repMin: 1, repMax: 1, rir: 0, seg: v.seg } : { repMin: v[0], repMax: v[1], rir: /fallo|rest pause|money/.test(sub) || !pct ? 0 : entre(Math.round(30 * (1 / Math.min(1, pct) - 1)) - v[1], 0, 6) }
    if (series.length > 11) { series.shift(); txt.shift() } series.push(s); txt.push(`${b || 'máx.'}${pct ? ` @ ${Math.round(pct * 1000) / 10} %` : ''}${/fallo|negativ|money|volume|isometr|excentr|concentr/.test(sub) ? ` (${sub.replace(/[[\]()?]/g, '').replace(/[\d.,-]+\s*%/g, '').trim()})` : ''}`) }
  return series.length && series.length <= 12 && (series.length > 1 || nd.length === 1) ? { series, txt: txt.join(' / '), dudas: false, tec: /money|rest pause/.test(nd.map((f) => llano(f.sub)).join(' ')) ? 'rp' : null } : null
}
/** Los nombres de un rótulo: «A o B» da dos opciones; «A + B», dos ejercicios */
export function nombres(t) {
  const s = S(t).replace(/^o\s+(?=\S)/i, '').replace(/[()[\]]/g, ' ').replace(/[….]{2,}/g, ' '), debil = /weak ?point|punto debil|carencia|ex\.? complementario/i.test(llano(s))
  const partes = s.split(/\s+\+\s*|\s*&\s+|\s+y\s+(?=[A-ZÁÉÍÓÚ]{4})/i).map((p) => p.split(/\s+[oO]\s+|\s*\/\s*(?=[A-Z]{4})/).map((q) => uno(q)).filter(Boolean)).filter((p) => p.length)
  return { ex: partes, debil }
}
export function sesionesDe(h) {
  const G = rejilla(h), T = tablas(G), sal = []
  for (const t of T) {
    // una celda combinada que cubre varias apariciones vale para todas
    for (const m of h.combinadas ?? []) { const q = String(m).match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/); if (!q) continue; const a = num(q[1]), b = num(q[3]), cs = t.cols.filter((c) => c >= a && c <= b); if (cs.length < 2) continue; const f = G.find(([r]) => r === +q[2])?.[1], v = f?.find(([c]) => c === a); if (!v) continue; for (const c of cs) if (!f.some(([z]) => z === c)) f.push([c, v[1], v[2]]); f.sort((y, z) => y[0] - z[0]) }
    const n = t.cols.length, ses = { hoja: h.hoja, titulo: '', items: [], semanas: Array.from({ length: n }, () => ({})), dudas: [], notas: [] }, enC = (x, k) => { const c = t.cols[k], fin = t.cols[k + 1] ?? c + (n > 1 ? t.cols[k] - t.cols[k - 1] : 2); return [x.filter(([q]) => q === c).map((q) => q[1]).join(' '), x.filter(([q]) => q > c && q < fin).map((q) => q[1]).join(' ')] }
    const todasF = G.map(([r, x]) => ({ r, x, rot: x.filter(([q]) => q >= t.rot && q < t.rot + 1).map((q) => q[1]).join(' '), sub: x.filter(([q]) => q > t.rot && q < t.cols[0]).map((q) => q[1]).join(' '), w: t.cols.map((_, k) => enC(x, k)), a1: x.find(([q]) => q === t.rot)?.[2] ?? x[0]?.[2] }))
    // doble sesión: la misma pestaña trae la de la mañana y, debajo, la de la tarde
    const cortes = todasF.flatMap((f, i) => i > 25 && /^entrenamiento \w/.test(llano(f.rot)) ? [i] : []), partes = [0, ...cortes].map((a, i, xs) => todasF.slice(a, xs[i + 1])), ses0 = ses
    for (const filas of partes) { const ses = partes.length > 1 ? { ...ses0, titulo: '', items: [], semanas: Array.from({ length: n }, () => ({})), dudas: [], notas: [] } : ses0
    const cab = filas.findIndex((f) => f.w.filter(([a, b]) => /^series?$/i.test(a) && ES_R.test(b)).length >= Math.min(2, n)), ini = cab < 0 ? filas.findIndex((f) => f.w.some(([a]) => /^kg$/i.test(a))) - 4 : cab + 1
    for (const f of filas.slice(0, Math.max(0, ini))) { const l = S(f.rot); if (/ENTRENAMIENTO|ENTRENO/i.test(l) && !ses.titulo) ses.titulo = l; if (/recomendacion|target|ultim|todo al fallo/i.test(l)) ses.notas.push(l)
      f.w.forEach((p, k) => { const s = llano(p.join(' ')); if (/descarga|deload|recuperacion activa/.test(s)) ses.semanas[k].descarga = true; if (/^test|test day|maximal/.test(s)) ses.semanas[k].nombre = 'Test'; if (/todo al fallo|series al fallo|rpe ?=? ?10/.test(s)) ses.semanas[k].fallo = true }) }
    let seg = []; const segmentos = []
    for (const f of filas.slice(Math.max(0, ini))) { const l = llano(f.rot); if (FIN.test(l)) break; if (/^(series|serie)$/i.test(f.w[0]?.[0]) && ES_R.test(f.w[0]?.[1] ?? '')) continue
      if (/^tiempos? eff?ectivo/.test(l)) continue
      if (PAUSA.test(l) && /money|volume|loading|contraste|entre ondas|entre reps/.test(l)) continue
      if (PAUSA.test(l)) { segmentos.push({ filas: seg, pausa: f }); seg = []; continue }
      // sin línea de descanso, el ejercicio siguiente empieza donde vuelve a haber series que hacer
      const yaAnota = seg.some((q) => q.w.some(([a, b]) => /^(kg|kg\.)$/i.test(a) && ES_R.test(b.split(' ')[0] ?? ''))), pide = f.w.filter(([a, b]) => /^\(?(\d+(\s*[o\/]\s*\d+)?|\?)\s*x\b|^edt\b|^\d+(\/\d+){2,}/i.test(a) || /^edt\b/i.test(b)).length
      if (yaAnota && pide >= Math.max(1, n / 2) && !SERIE.test(l)) { segmentos.push({ filas: seg, pausa: null }); seg = [] }
      seg.push(f) }
    if (seg.some((f) => uno(f.rot))) segmentos.push({ filas: seg, pausa: null })
    let grupo = 0
    const SIGUE = /power ?lift|subida \d|bajada \d|steady|cadenas|dogg|^pausa \d|^peak|^marca barra|failure|back ?-?off|volume|finisher|widowmaker|contraste|money|fatigue|control tecnico|phazer|waterbury|loading/
    for (const { filas: fs, pausa } of segmentos) {
      const corte = fs.findIndex((f) => f.w.some(([a, b]) => ES_S.test(a) && ES_R.test(b)) || SERIE.test(llano(f.rot))), cabeza = corte < 0 ? fs : fs.slice(0, corte), diario = corte < 0 ? [] : fs.slice(corte)
      // ejercicios que nombra la cabecera; si allí no hay ninguno (hojas que ponen arriba el grupo), el primero del diario
      const ex = []; let sig = false, junta = false
      const vario = cabeza.find((f) => f.w.filter(([a, b]) => !/^\(?\d+\s*x/i.test(a) && uno(`${a} ${b}`)).length >= Math.max(2, n / 2)); if (vario && !uno(vario.rot.replace(/^\s*1 ?RM.*/i, ''))) {
        const nd = diario.filter((f) => SERIE.test(llano(f.rot))), resto = cabeza.filter((f) => f !== vario), por = new Map(); let ult = null
        vario.w.forEach((z, w) => { const t = z.join(' ').trim(), id = uno(t) ?? (t ? null : ult); if (!id) return; ult = id; if (!por.has(id)) por.set(id, { id, alt: nombres(t).ex[0]?.slice(1) ?? [], debil: false, txt: t, a1: vario.a1, ap: Array.from({ length: n }, () => []), crudo: Array(n).fill(''), descanso: null, dudas: 0, sinEsfuerzo: false, cue: '', grupo: 0 }); const i = por.get(id), filas = resto.map((f) => f.w[w]).filter((q) => q[0] || q[1]), h = pautaDe(filas, { diario: nd.length }), d = delDiario(nd, w, diario), p = d ?? h
          if (p?.series.length) { i.ap[w] = p.series; if (h?.tec) i.ap[w].tec = h.tec } else i.dudas++; i.crudo[w] = [t, h?.crudo.join(' · '), d?.txt].filter(Boolean).join(' · ').slice(0, 220); if (h?.sinEsfuerzo && !d) i.sinEsfuerzo = true })
        const pa = pausa ? pausa.w.map((z) => segs(z.join(' '))).filter((z) => z !== null) : []; for (const i of por.values()) { i.descanso = pa[0] ?? null; ses.items.push(i) } continue }
      const mira = (f, i, txt) => { const l = llano(txt); if (!l) return; if (CON.test(l)) { sig = true; junta = true; const resto = txt.replace(/^.*?\bcon\b/i, ''); if (resto !== txt && nombres(resto).ex.length) mira(f, i, resto); return } if (RUIDO.test(l) || SERIE.test(l) || /^notas?\b|^note/.test(l)) return
        const N = nombres(txt); if (!N.ex.length && !N.debil) return
        if (/^\(?\[? ?o\s/i.test(txt) && ex.length && !sig) { ex.at(-1).alt.push(...N.ex.flat()); if (N.debil) ex.at(-1).debil = true; return }
        if (N.debil && !N.ex.length) { if (/^\W*o\b/i.test(txt) && ex.length) { ex.at(-1).debil = true; return } ex.push({ i, id: null, alt: [], debil: true, txt, a1: f.a1 }); sig = false; return }
        for (const p of N.ex) { if (ex.some((e) => e.id === p[0])) continue; ex.push({ i, id: p[0], alt: p.slice(1), debil: N.debil, txt, a1: f.a1 }) } sig = false }
      cabeza.forEach((f, i) => { mira(f, i, f.rot); if (f.sub) { const s = llano(f.sub); if (!/^(rpe|kg|\d)/.test(s) && (CON.test(s) || CON.test(llano(f.rot)) || /^(&|\+|o )/.test(s) || uno(f.sub))) { const antes = ex.length; mira(f, i, f.sub); if (antes && CON.test(llano(f.rot))) for (const e of ex.slice(antes)) e.cita = true } } })
      if (!ex.length) { const g = [...cabeza, ...diario.slice(0, 4)]; for (const f of g) { const N = nombres(f.rot); if (N.ex.length && !SERIE.test(llano(f.rot)) && !RUIDO.test(llano(f.rot))) { ex.push({ i: 0, id: N.ex[0][0], alt: N.ex[0].slice(1), txt: f.rot, a1: f.a1 }); for (const p of N.ex.slice(1)) ex.push({ i: 0, id: p[0], alt: p.slice(1), txt: f.rot, a1: f.a1 }); break } } }
      if (!ex.length) for (const f of diario) { const N = f.sub && nombres(f.sub); if (N && N.ex.length && !ex.some((e) => e.id === N.ex[0][0])) ex.push({ i: 0, id: N.ex[0][0], alt: [], txt: f.sub, a1: f.a1 }) }
      if (!ex.length) { const f = cabeza.find((q) => deGrupo(q.rot)); if (f) { const g = deGrupo(f.rot); ex.push({ i: 0, id: g.id, alt: [], txt: f.rot, generico: g.que, a1: f.a1 }) } }
      const cab2 = cabeza.filter((f) => f.w.some((z) => /\d\s*x/i.test(z.join(' '))) || !/^(total|tot\b|volumen|media|%rm|1 ?rm|nº rep|n° rep)/.test(llano(f.rot)) || /cadenas/.test(llano(f.rot)) || uno(f.rot)?.length && !/^(total|volumen|1 ?rm)/.test(llano(f.rot)))
      const conPauta = cabeza.some((f) => f.w.some((p) => /\d/.test(p.join(''))))
      if (!ex.length && conPauta && ses.items.length && cabeza.some((f) => SIGUE.test(llano(f.rot)))) { const it = ses.items.findLast((z) => !z.cita) ?? ses.items.at(-1); it.ap.forEach((a, w) => { const p = pautaDe(cabeza.map((f) => f.w[w]).filter((z) => z[0] || z[1]), { diario: diario.filter((f) => SERIE.test(llano(f.rot))).length }); if (p?.series.length && a.length + p.series.length <= 12) a.push(...p.series); if (p?.crudo.length) it.crudo[w] = (it.crudo[w] + ' + ' + p.crudo.join(' · ')).slice(0, 220) }); continue }
      if (!ex.length) { if (conPauta) ses.dudas.push({ fila: fs[0]?.r, txt: cabeza.map((f) => S(f.rot)).filter(Boolean).slice(0, 4).join(' · ') }); continue }
      if (ex.length > 1) { junta = true; grupo++ }
      const efe = [...cabeza, ...diario].map((f) => llano(f.rot)).find((l) => /rpe ?@? ?\d|rir ?\d|al fallo/.test(l) && !uno(l)) ?? ses.notas.map(llano).find((l) => /rpe ?@? ?\d|rir ?\d|al fallo/.test(l)) ?? ''
      const nd = diario.filter((f) => SERIE.test(llano(f.rot))), porEj = ex.length > 1 && nd.length >= ex.length * 2 ? ex.length : 1
      ex.forEach((e, k) => { e.i0 = k ? e.i : 0; e.i1 = ex.slice(k + 1).find((z) => z.i > e.i0)?.i ?? cabeza.length })
      const items = ex.map((e, k) => { const ap = [], cr = []; let dudas = 0, sinE = false, tecs = []
        for (let w = 0; w < n; w++) { const suyas = cabeza.slice(e.i0, e.i1).filter((f) => cab2.includes(f)).map((f) => f.w[w]).filter((p) => p[0] || p[1]), base = cabeza.slice(0, ex[0].i1).filter((f) => cab2.includes(f)).map((f) => f.w[w]).filter((p) => p[0] || p[1])
          const tacha = nd.filter((f) => /^[xX]$/.test(f.w[w][0])).length, cuenta = Math.max(0, Math.round((nd.length - tacha) / porEj)), rpes = porEj === 1 ? nd.map((f) => { const z = llano(f.sub).match(/rpe ?@? ?(\d+)/); return z ? [+z[1], +z[1]] : undefined }) : [], anot = nd.map((f) => +f.w[w][1]).filter((z) => z > 0 && z <= 60 && Number.isInteger(z)), o = { diario: cuenta, rpes, fallo: !!ses.semanas[w].fallo, reps: anot, esfuerzo: efe, puesto: k }
          let p = pautaDe(suyas, o); const todas = base.length ? base : cab2.map((f) => f.w[w]).filter((z) => z[0] || z[1]); if (!k && !suyas.length && ex.length > 1) p = pautaDe(todas, o); const rBase = k ? pautaDe(todas, o) : null
          if (k && (!p || !p.series.length)) { // «alternado con B»: B lleva las mismas series, y sus propias repeticiones si las pone
            const reps = p?.crudo ?? [], rm = +(limpia(reps.join(' ')).match(/(?<!@ ?)\b(\d+) ?rm\b/)?.[1] ?? 0); const mia = suyas.length ? pautaDe([...suyas, ...todas], o) : null; p = rBase && { ...(mia?.series.length === rBase.series.length ? { ...rBase, series: rBase.series.map((z, j) => { const y = mia.series[j], { rir: _r, rirMax: _m, rpe: _p, ...w } = z; return { ...w, rir: y.rir, ...(y.rirMax !== undefined && { rirMax: y.rirMax }), ...(y.rpe && { rpe: y.rpe }) } }), sinEsfuerzo: mia.sinEsfuerzo, tec: rBase.tec ?? mia.tec } : rBase), ...(rm > 1 && rBase.series.length && !rBase.series.some((z) => z.amrap || z.seg) && { series: rBase.series.map(() => ({ repMin: rm, repMax: rm, rir: 0 })) }) }; p = p && { ...p, crudo: [...rBase.crudo, ...reps] } } else if (k && p && rBase?.series.length && !suyas.some((z) => /\d+\s*(o\s*\d+\s*)?x/i.test(z.join(' '))) && p.series.length !== rBase.series.length && p.series.every((z) => z.repMin === p.series[0].repMin)) p = { ...p, series: rBase.series.map((_, j) => p.series[Math.min(j, p.series.length - 1)]) }
          if (diario.some((f) => /descarga/i.test(f.w[w].join(' ')))) ses.semanas[w].descarga = true
          if (!p?.series.length) { const d = delDiario(porEj === 1 ? nd : diario.filter((f) => SERIE.test(llano(f.rot)) && (!f.sub || uno(f.sub) === e.id)), w, diario); if (d) p = { ...d, crudo: [...(p?.crudo ?? []), d.txt] } }
          if (!p?.series.length) { const suyo = diario.filter((f) => /\d ?[ªº]/.test(f.sub) && uno(f.rot) === e.id).map((f) => f.w[w][1].match(/\d+(?:\.0)?/g)?.map(Number)).filter((z) => z?.length && z.every((y) => y > 0 && y <= 30)); if (suyo.length) p = { series: suyo.slice(0, 12).map((z) => { const t = z.reduce((a, b) => a + b, 0); return { repMin: t, repMax: t, rir: 0 } }), crudo: suyo.slice(0, 12).map((z) => z.join('+')), tec: suyo[0].length > 1 ? 'rp' : null } }
          const nada = !suyas.length && !base.length; if (!p || (!p.series.length && !nada)) dudas++; if (p?.dudas) dudas += 0.5; if (p?.sinEsfuerzo) sinE = true; if (p?.tec) tecs.push(p.tec)
          ap.push(p?.series ?? []); cr.push((p?.crudo ?? []).join(' · ').replace(/\s+/g, ' ').slice(0, 160)); if (p?.tec) ap.at(-1).tec = p.tec }
        const pa = pausa ? pausa.w.map((z) => segs(z.join(' '))).filter((z) => z !== null) : [], cue = cabeza.slice(e.i0, e.i1).filter((f) => /^notas?\b|^note/.test(llano(f.rot)) && f.sub && !/^\d+$/.test(f.sub)).map((f) => f.sub).join('. ')
        return { id: e.id, alt: [...new Set(e.alt)].filter((z) => z !== e.id), debil: !!e.debil, generico: e.generico, txt: S(e.txt), a1: e.a1, ap, crudo: cr, descanso: pa.length ? pa[0] : null, dudas, sinEsfuerzo: sinE, cue, grupo: ex.length > 1 ? grupo : 0, ...(e.cita && { cita: true }) } })
      // el recuento de lo ya hecho repite los mismos nombres sin pauta: no son ejercicios nuevos
      const vacio = (i) => !i.ap.some((a) => a.length) && !i.crudo.some((c) => /\d+\s*x|\d+\s*(-|\/)/i.test(c)); if (items.every(vacio) && items.every((i) => ses.items.some((z) => z.id === i.id))) continue
      ses.items.push(...items.filter((i) => !(vacio(i) && ses.items.some((z) => z.id === i.id) && i.crudo.every((c) => !c || /recuento/i.test(c)))))
    }
    // «en jump set con B» dentro del bloque de A, cuando B tiene además su propio bloque: solo es una referencia cruzada
    for (const i of ses.items.filter((z) => z.cita)) { const k = ses.items.indexOf(i), otro = ses.items.slice(Math.max(0, k - 3), k + 4).find((z) => z.id === i.id && z !== i && !z.cita); if (!otro) continue; const a = ses.items.find((z) => z.grupo === i.grupo && !z.cita); if (a && a !== otro) otro.grupo = a.grupo; ses.items.splice(k, 1) }
    if (ses.items.length) sal.push(ses) }
  }
  return sal
}
