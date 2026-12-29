import { nuevoId, type Almacen } from '../datos/almacen.ts'
import type { Expediente } from '../dominio/analisis.ts'
import { archivosDe, estadoCorreccion, nuevoAcuse } from '../dominio/tecnica.ts'
import type { Acuse, Correccion, Eco, Evaluacion, Pasaporte, Toma } from '../dominio/tipos.ts'

type Id = { id: string }
/** Corrección en blanco. Si la serie responde a una que no se ha dado por buena, la nueva continúa ese hilo. */
export const correccionNueva = (x: Expediente, t: Toma & Id): Correccion => ({ ejercicioId: t.ejercicioId, tomaId: t.id, titulo: '', texto: '', errores: [], figuras: [], apuntes: [], estado: 'borrador', creada: new Date().toISOString(), ...(t.de && x.correcciones.some((c) => c.id === t.de && estadoCorreccion(x, c) !== 'conseguida') && { sigue: t.de }) })
/** El atleta ha visto u oído algo. Solo lo anota él: que el preparador lo repase no cuenta. */
export const acusar = (d: Almacen, x: Expediente, sobre: string, tipo: Acuse['tipo'], extra: Partial<Acuse> = {}) => d.usuario.rol === 'preparador' ? Promise.resolve(false) : d.guardar('acuse', 'ac-' + sobre, x.id, { ...(extra.respuesta && x.acuses.get(sobre) ? x.acuses.get(sobre)! : nuevoAcuse(x.acuses.get(sobre), sobre, tipo)), ...extra })
export const ponerPasaporte = (d: Almacen, x: Expediente, ejercicioId: string, p: Partial<Pasaporte>) => { const { id: _i, ...q } = x.pasaportes.get(ejercicioId) ?? { id: '', ejercicioId, criterios: [] }; return d.guardar('pasaporte', `${x.id}:pas:${ejercicioId}`, x.id, { ...q, ...p }) }
export const evaluar = (d: Almacen, x: Expediente, e: Omit<Evaluacion, 'at'>) => d.guardar('evaluacion', nuevoId(), x.id, { ...e, at: new Date().toISOString() })
export const ponerEco = (d: Almacen, x: Expediente, e: Eco & Id, activa: boolean) => { const { id, ...q } = e; return d.guardar('eco', id, x.id, { ...q, activa }) }
export async function borrarEco(d: Almacen, e: Eco & Id) { if (!(await d.borrar('eco', e.id))) return false; await d.quitarArchivos(archivosDe(e)); return true }
/** Borrar una corrección se lleva su voz y las indicaciones que colgaban de ella */
export async function borrarCorreccion(d: Almacen, x: Expediente, c: Correccion & Id) {
  if (!(await d.borrar('correccion', c.id))) return false
  await d.quitarArchivos(archivosDe(c)); for (const e of x.ecos.filter((q) => q.correccionId === c.id)) await borrarEco(d, e); return true
}
/** Borrar una serie la borra en todas partes. Las correcciones que la usaban se quedan con su texto y su voz. */
export async function borrarToma(d: Almacen, t: Toma & Id) { if (!(await d.borrar('toma', t.id))) return false; await d.quitarArchivos(archivosDe(t)); return true }
/** Libera el archivo y deja la ficha: fecha, peso, repeticiones, miniatura y todo lo que se dijo de ella */
export async function liberar(d: Almacen, x: Expediente, t: Toma & Id) { const { id, ...q } = t; if (!(await d.guardar('toma', id, x.id, { ...q, sinVideo: new Date().toISOString() }))) return false; await d.quitarArchivos(archivosDe(t)); return true }
