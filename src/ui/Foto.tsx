import { fotoDe, rutaFoto } from '../dominio/fotos.ts'
import type { Comida } from '../dominio/tipos.ts'

/** Foto del plato: la elegida por el preparador o la que más se parece. Sin parecido, nada. */
export function Foto({ c, clase = '' }: { c: Comida; clase?: string }) {
  const f = fotoDe(c)
  return f ? <img className={'foto ' + clase} src={rutaFoto(f)} alt={f.nombre} width={1080} height={450} loading="lazy" decoding="async" /> : null
}
