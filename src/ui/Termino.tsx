import { useState } from 'react'
import { Dialogo } from './piezas.tsx'

/** Las palabras del entreno, explicadas donde salen y sin suponer que nadie las sabe */
const DICE = {
  rir: { t: 'Las que te quedaban', q: ['Al acabar la serie, piensa cuántas repeticiones más habrías podido hacer bien hechas. Ese número es tu margen, y en el plan se llama RIR.', '0 es que no podías ni una más. 2 es que parabas a dos del límite.', 'No hace falta acertar: con unos días se calcula solo. Si no lo sabes, pulsa «No sé» y la serie se guarda igual.'] },
  amrap: { t: 'Todas las que puedas', q: ['En esta serie no hay un número fijo: haz todas las repeticiones que te salgan con buena técnica y apunta cuántas han sido. En el plan se llama AMRAP.', 'Para cuando la siguiente ya no fuera a salir bien.'] },
  rpe: { t: 'Cuánto te ha costado', q: ['Del 1 al 10, cómo de duro ha sido el entreno entero. 10 es que no podías dar más; 5, que has acabado cómodo.', 'Es lo que se conoce como RPE. Le sirve a tu preparador para saber si toca apretar o descansar.'] },
} as const
export function Termino({ t, texto = '¿Qué es?' }: { t: keyof typeof DICE; texto?: string }) {
  const [ab, abre] = useState(false), q = DICE[t]
  return <><button type="button" className="en-linea termino" aria-label={`${texto} ${q.t}`} onClick={() => abre(true)}>{texto}</button>{ab && <Dialogo titulo={q.t} cerrar={() => abre(false)}>{q.q.map((p) => <p key={p}>{p}</p>)}</Dialogo>}</>
}
