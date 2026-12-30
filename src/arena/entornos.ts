/** El gimnasio crece con el nivel. Cada entorno se queda para siempre y se puede volver a cualquiera. */
export type Entorno = 'garaje' | 'hierro' | 'fabrica' | 'forja' | 'templo' | 'coliseo' | 'olimpo' | 'santuario'
export const ENTORNOS: { id: Entorno; nivel: number; nombre: string; dice: string }[] = [
  { id: 'garaje', nivel: 1, nombre: 'El garaje', dice: 'Una bombilla, un banco y una barra. No hace falta más para empezar.' },
  { id: 'hierro', nivel: 10, nombre: 'La sala de hierro', dice: 'Suelo de goma, espejos y discos en su sitio.' },
  { id: 'fabrica', nivel: 20, nombre: 'La fábrica', dice: 'Vigas, ladrillo y luz por las ventanas altas.' },
  { id: 'forja', nivel: 30, nombre: 'La forja', dice: 'El horno encendido. Aquí se da forma a lo que ya es duro.' },
  { id: 'templo', nivel: 40, nombre: 'El templo', dice: 'Piedra, silencio y una sola luz desde arriba.' },
  { id: 'coliseo', nivel: 50, nombre: 'El coliseo', dice: 'Gradas vacías. No hay nadie a quien ganar.' },
  { id: 'olimpo', nivel: 75, nombre: 'El Olimpo', dice: 'Columnas blancas por encima de las nubes.' },
  { id: 'santuario', nivel: 100, nombre: 'El santuario del legado', dice: 'Todo lo que has hecho, grabado en las paredes.' },
]
export type Hueco = 'suelo' | 'fondo' | 'pared' | 'rincon' | 'techo' | 'centro'
export const HUECOS: Record<Hueco, string> = { centro: 'Centro', rincon: 'Rincón', pared: 'Pared', fondo: 'Fondo', suelo: 'Suelo', techo: 'Techo' }
export interface Adorno { id: string; hueco: Hueco; nombre: string; /** medalla, jefe, temporada o colección que lo deja; sin ella, viene de serie */ por?: string; como?: string }
/** Todo lo decorativo sale de un logro. Nada se compra y nada se sortea. */
export const ADORNOS: Adorno[] = [
  { id: 'banco', hueco: 'centro', nombre: 'Banco y barra' }, { id: 'rack', hueco: 'centro', nombre: 'Jaula de sentadillas', por: 'medalla:dias:10', como: '10 días entrenados' }, { id: 'pedestal', hueco: 'centro', nombre: 'Pedestal con tu última medalla', por: 'medalla:semanas:12', como: '12 semanas cumplidas' }, { id: 'yunque', hueco: 'centro', nombre: 'Yunque en reposo', por: 'medalla:jefes:3', como: 'Tres desafíos superados' },
  { id: 'discos', hueco: 'rincon', nombre: 'Pila de discos' }, { id: 'mancuernas', hueco: 'rincon', nombre: 'Mancuernero', por: 'medalla:records:10', como: '10 récords propios' }, { id: 'coraza', hueco: 'rincon', nombre: 'Coraza del primer desafío', por: 'medalla:jefes:1', como: 'Primer desafío superado' }, { id: 'piedra', hueco: 'rincon', nombre: 'Piedra fundacional', por: 'temporada:cantera', como: 'Temporada I completa' },
  { id: 'pizarra', hueco: 'pared', nombre: 'Pizarra del plan' }, { id: 'reloj', hueco: 'pared', nombre: 'Reloj de las horas', por: 'coleccion:horas', como: 'Una colección oculta' }, { id: 'panel', hueco: 'pared', nombre: 'Panel de herramientas', por: 'coleccion:herramientas', como: 'Una colección oculta' }, { id: 'contador', hueco: 'pared', nombre: 'Contador de sesiones', por: 'coleccion:redondos', como: 'Una colección oculta' }, { id: 'firma', hueco: 'pared', nombre: 'Placa firmada', por: 'medalla:firma:1', como: 'Una medalla de tu preparador' },
  { id: 'liso', hueco: 'fondo', nombre: 'Pared lisa' }, { id: 'ventanal', hueco: 'fondo', nombre: 'Ventanal', por: 'coleccion:estaciones', como: 'Una colección oculta' }, { id: 'puerta', hueco: 'fondo', nombre: 'La puerta del regreso', por: 'coleccion:regreso', como: 'Una colección oculta' }, { id: 'brujula', hueco: 'fondo', nombre: 'Rosa de los vientos', por: 'temporada:norte', como: 'Temporada II completa' },
  { id: 'goma', hueco: 'suelo', nombre: 'Tarima' }, { id: 'alfombra', hueco: 'suelo', nombre: 'Círculo de fuego', por: 'medalla:racha:13', como: '13 semanas seguidas' }, { id: 'engranaje', hueco: 'suelo', nombre: 'Engranaje de la ciudad', por: 'temporada:hierro', como: 'Temporada III completa' },
  { id: 'bombilla', hueco: 'techo', nombre: 'Luz del entorno' }, { id: 'aro', hueco: 'techo', nombre: 'Aro de luz', por: 'medalla:saber:8', como: 'Ocho lecciones' }, { id: 'estandarte', hueco: 'techo', nombre: 'Estandartes', por: 'medalla:anos:1', como: 'Un año con tu preparador' }, { id: 'astros', hueco: 'techo', nombre: 'Astrolabio', por: 'temporada:mar', como: 'Temporada V completa' },
]
