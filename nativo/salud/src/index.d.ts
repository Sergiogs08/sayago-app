export interface DiaLeido { fecha: string; v: Record<string, number>; completo: boolean; entrenos?: { tipo: string; ini: number; fin: number; min: number; km?: number; kcal?: number; fc?: number; app?: string }[]; hrvm?: 'sdnn' | 'rmssd'; origen?: string[] }
export interface PluginSalud {
  /** `actualizar`: el móvil puede, pero Health Connect falta o es antiguo. `fondo`: el sistema permite leer con la app cerrada. */
  estado(): Promise<{ de: 'apple' | 'android'; disponible: 'si' | 'actualizar' | 'no'; fondo: boolean; aparato: string }>
  /** `concedidas` es null en iOS: el sistema no dice si se ha negado la lectura. `falta`: todavía hay algo que preguntar. */
  permisos(o: { metricas: string[] }): Promise<{ concedidas: string[] | null; falta: boolean; fondo: boolean }>
  pedir(o: { metricas: string[]; fondo: boolean }): Promise<{ concedidas: string[] | null; fondo: boolean }>
  /** Resúmenes de esos días, los dos incluidos, en la zona horaria del móvil. Un día sin nada no viene. */
  leer(o: { desde: string; hasta: string; metricas: string[] }): Promise<{ dias: DiaLeido[]; zona: string }>
  /** Guarda en el llavero lo que hace falta para mandar resúmenes con la app cerrada, y lo pone en marcha */
  fondo(o: { url: string; clave: string; llave: string; metricas: string[] }): Promise<{ activo: boolean }>
  /** Quita la llave y para las lecturas con la app cerrada */
  apagar(): Promise<void>
  abrirAjustes(): Promise<void>
}
export const Salud: PluginSalud
