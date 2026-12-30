import { semanasDe } from '../../dominio/bloque.ts'
import type { Rutina } from '../../dominio/tipos.ts'
import { useMarco } from '../../ui/contexto.tsx'
import { copiaSemana } from './pauta.ts'

export function CopiaSemana({ r, k, pon }: { r: Rutina; k: number; pon: (r: Rutina) => void }) {
  const { avisar } = useMarco(), n = semanasDe(r); if (n < 2) return null
  return <label className="fila chica"><span className="suave">Copiar en la semana {k + 1} la</span><select value="" onChange={(e) => { if (e.target.value === '') return; const j = +e.target.value; pon(copiaSemana(r, k, j)); avisar(`La semana ${k + 1} queda como la ${j + 1}. «Deshacer» la recupera.`) }}><option value="">semana…</option>{Array.from({ length: n }, (_, j) => j).filter((j) => j !== k).map((j) => <option key={j} value={j}>semana {j + 1}{r.bloque?.semanas[j]?.nombre ? `, ${r.bloque.semanas[j]!.nombre}` : ''}</option>)}</select></label>
}
