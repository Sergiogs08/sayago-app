import { busca, indexa, porCodigo, type Indice } from '../dominio/catalogo.ts'
/* El catálogo vive en su propio hilo: leerlo y buscar en decenas de miles de productos no para la pantalla. */
let x: Indice | undefined, uno: Promise<void> | null = null, resto: Promise<void> | null = null
const trae = async (i: number) => { const r = await fetch(`/alimentos/${i}.txt?v=${__CATALOGO__}`); if (!r.ok) throw new Error('catálogo ' + r.status); x = indexa(await r.text(), x) }
const base = () => uno ??= trae(1).catch((e) => { uno = null; throw e }), entero = () => resto ??= base().then(async () => { for (const i of [2, 3, 4, 5]) await trae(i) }).catch((e) => { resto = null; throw e })
type Pide = { n: number; q?: string; desde?: number; codigo?: string; todo?: boolean }
addEventListener('message', (e: MessageEvent<Pide>) => { const { n, q, desde, codigo, todo } = e.data
  void (todo ? entero() : base()).then(() => postMessage({ n, r: codigo !== undefined ? porCodigo(x!, codigo) : q !== undefined ? { ...busca(x!, q, desde), entero: x!.lineas.length > 70000 } : null })).catch(() => postMessage({ n, error: true })) })
declare const __CATALOGO__: string
