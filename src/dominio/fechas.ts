/** Fechas locales en formato AAAA-MM-DD. Se opera a mediodía para que los cambios de hora no muevan el día. */
const p = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
export const hoy = () => iso(new Date())
export const aFecha = (s: string) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12) }
export const sumar = (s: string, dias: number) => { const d = aFecha(s); d.setDate(d.getDate() + dias); return iso(d) }
export const diasEntre = (a: string, b: string) => Math.round((aFecha(b).getTime() - aFecha(a).getTime()) / 864e5)
/** 1 = lunes … 7 = domingo */
export const diaSemana = (s: string) => aFecha(s).getDay() || 7
export const lunes = (s: string) => sumar(s, 1 - diaSemana(s))
const f = (o: Intl.DateTimeFormatOptions) => { const x = new Intl.DateTimeFormat('es-ES', o); return (s: string) => x.format(aFecha(s)) }
export const corta = f({ day: 'numeric', month: 'short' })
export const larga = f({ weekday: 'long', day: 'numeric', month: 'long' })
/** «mié, 23 dic»: cabe en una línea de lista */
export const dia = f({ weekday: 'short', day: 'numeric', month: 'short' })
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
export const hace = (s: string, ref = hoy()) => { const d = diasEntre(s, ref); return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : d < 14 ? `hace ${d} días` : `hace ${Math.round(d / 7)} semanas` }
export const num = (n: number, dec = 1) => n.toLocaleString('es-ES', { maximumFractionDigits: dec, useGrouping: 'always' as never })
