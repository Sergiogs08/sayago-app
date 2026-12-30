import type { Rol } from './tipos.ts'
import type { Avance } from './progreso.ts'
type Id = NonNullable<Avance['camino']>
/** Por dónde empezar, según lo que ya se sabe. Las lecciones van en el orden en que hacen falta. */
export const CAMINOS: { id: Id; t: string; q: string; ls: string[] }[] = [
  { id: 'cero', t: 'Empiezo de cero', q: 'Un recorrido corto por lo que usarás cada día.', ls: ['orientarse', 'peso', 'sesion-entera', 'marcar-comida', 'enviar-revision', 'mensaje'] },
  { id: 'conozco', t: 'Ya he usado apps así', q: 'Lo que aquí funciona de otra manera.', ls: ['rir', 'ghost', 'equivalencias', 'comparar-periodos', 'video-en-sesion', 'cuanto-ver'] },
  { id: 'solo', t: 'Prefiero explorar', q: 'Sin recorrido. La ayuda está en el «?» de cada pantalla.', ls: [] },
]
const PREPARADOR = ['radar', 'situacion', 'responder-revision', 'borrador', 'aprobar', 'corregir-video', 'invitar']
export const caminoDe = (a: Avance, rol: Rol): string[] => rol === 'preparador' ? PREPARADOR : CAMINOS.find((c) => c.id === (a.camino ?? 'cero'))?.ls ?? []
