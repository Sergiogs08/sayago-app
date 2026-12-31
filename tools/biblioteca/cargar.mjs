/* Sube las filas ya preparadas por la puerta temporal. Se puede cortar y repetir: lo que ya está igual no se duplica.
   URL=… CLAVE_PUBLICA=… LLAVE=… node tools/biblioteca/cargar.mjs FILAS.json */
import { readFileSync } from 'node:fs'
const filas = JSON.parse(readFileSync(process.argv[2])), { URL: U, CLAVE_PUBLICA: K, LLAVE } = process.env, t = { nuevas: 0, cambiadas: 0, iguales: 0 }
const sube = async (xs) => { for (let k = 0; ; k++) { const r = await fetch(`${U}/rest/v1/rpc/biblioteca_cargar`, { method: 'POST', headers: { apikey: K, 'content-type': 'application/json' }, body: JSON.stringify({ llave: LLAVE, filas: xs }) }).catch((e) => ({ ok: false, status: 0, text: async () => e.message })); if (r.ok) return r.json(); const m = await r.text(); if (k >= 4 || (r.status >= 400 && r.status < 500)) throw new Error(`${xs[0].ficha.ref}: ${r.status} ${m.slice(0, 200)}`); await new Promise((q) => setTimeout(q, 1000 * 2 ** k)) } }
for (let i = 0; i < filas.length; i += 10) { const r = await sube(filas.slice(i, i + 10)); for (const k in t) t[k] += r[k] }
console.log(JSON.stringify({ filas: filas.length, ...t }))
