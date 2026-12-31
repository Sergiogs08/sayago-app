/* De dónde se viene al abrir la ficha de un cliente: «volver» deja otra vez en esa lista y no siempre en la misma. */
const LISTAS: Record<string, string> = { '/equipo': 'Radar', '/clientes': 'Clientes', '/planificar': 'Planificar', '/planificar/intervenciones': 'Cambios', '/planificar/reglas': 'Reglas', '/estudio': 'Estudio', '/mensajes': 'Mensajes', '/negocio': 'Negocio', '/equipo/nutricion': 'Nutrición' }
let ultima = '/clientes'
export const recuerda = (ruta: string) => { if (LISTAS[ruta]) ultima = ruta }
export const origen = () => ({ ir: ultima, t: LISTAS[ultima]! })
