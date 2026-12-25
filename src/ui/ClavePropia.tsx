import { useDatos } from '../datos/almacen.ts'
import { claveRecien } from '../datos/servidor.ts'
import { Hueco } from '../escena/Escena.tsx'
import { FormClave } from './Ajustes.tsx'
import { useMarco } from './contexto.tsx'

/** Primera entrada con la contraseña que le dieron: aquí se guardan datos de salud, así que pone la suya antes de seguir */
export function ClavePropia({ listo }: { listo: () => void }) {
  const d = useDatos(), { salir } = useMarco()
  return <main className="acceso"><section className="portada"><Hueco pose={{ giro: 22, y: 0.94, alto: 1.3 }} /><header className="portada-texto"><p className="pista">Hola, {d.usuario.nombre.split(' ')[0]}</p><h1 className="medio">Elige tu contraseña</h1></header></section>
    <div className="acceso-caja pila ancha"><p>La que tienes es provisional y fácil de adivinar. Pon una que solo sepas tú: vale una frase corta, como tres palabras seguidas.</p><FormClave sabida={claveRecien()} listo={listo} /><button type="button" className="enlace" onClick={() => void salir()}>Salir</button></div></main>
}
