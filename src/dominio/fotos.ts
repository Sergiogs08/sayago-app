import type { Comida } from './tipos.ts'
/** Fotos de platos de los planes de Sergio (public/comidas). `ve` dice qué alimentos se ven, para elegir sola la más parecida. */
export interface Foto { id: string; nombre: string; ve: string[] }
export const FOTOS: Foto[] = [
  { id: 'arroz-pollo-verdura', nombre: 'Arroz, pollo y verdura', ve: ['arroz', 'ave', 'verde'] },
  { id: 'pan-huevos-pavo-naranja', nombre: 'Pan, huevos, pavo y naranja', ve: ['pan', 'huevo', 'fiambre', 'naranja', 'nueces'] },
  { id: 'yogur-avena-pera', nombre: 'Yogur, avena, pera y almendras', ve: ['yogur', 'avena', 'pera', 'almendras'] },
  { id: 'pasta-ternera-verdura', nombre: 'Pasta, ternera y verdura', ve: ['pasta', 'res', 'verde'] },
  { id: 'pasta-pollo-verdura', nombre: 'Pasta, pollo y verdura', ve: ['pasta', 'ave', 'verde'] },
  { id: 'avena-leche-frutos', nombre: 'Avena, leche y frutos rojos', ve: ['avena', 'leche', 'rojos', 'huevo', 'cacahuete'] },
  { id: 'yogur-avena-frutos', nombre: 'Yogur, avena y frutos rojos', ve: ['yogur', 'avena', 'rojos', 'nueces'] },
  { id: 'pan-cacahuete-manzana', nombre: 'Pan con crema de cacahuete y manzana', ve: ['pan', 'cacahuete', 'manzana'] },
  { id: 'avena-yogur-frutos-cacahuete', nombre: 'Avena, yogur, frutos rojos y cacahuete', ve: ['avena', 'yogur', 'rojos', 'cacahuete'] },
  { id: 'bocata-jamon-cocido-pera', nombre: 'Sándwich de jamón cocido y pera', ve: ['pan', 'fiambre', 'pera', 'almendras'] },
  { id: 'pasta-salmon', nombre: 'Pasta, salmón y brócoli', ve: ['pasta', 'salmon', 'verde'] },
  { id: 'pan-revuelto-pavo', nombre: 'Pan con huevo revuelto y pavo', ve: ['pan', 'huevo', 'fiambre', 'nueces'] },
  { id: 'arroz-cerdo', nombre: 'Arroz, cerdo y brócoli', ve: ['arroz', 'cerdo', 'verde'] },
  { id: 'pan-pavo-manzana', nombre: 'Pan, pavo, manzana y nueces', ve: ['pan', 'fiambre', 'manzana', 'nueces'] },
  { id: 'patata-salmon', nombre: 'Patata, salmón y verdura', ve: ['patata', 'salmon', 'verde'] },
  { id: 'tortitas-avena', nombre: 'Tortitas de avena con plátano', ve: ['avena', 'huevo', 'platano', 'cacahuete'] },
  { id: 'yogur-mandarina-tortitas', nombre: 'Yogur, mandarina y tortitas de arroz', ve: ['yogur', 'naranja', 'tortitas'] },
  { id: 'rollitos-pollo', nombre: 'Rollitos de pollo y verdura', ve: ['wrap', 'ave', 'verde'] },
  { id: 'tortitas-platano', nombre: 'Tortitas de arroz y plátano', ve: ['tortitas', 'platano'] },
  { id: 'arroz-ternera-verdura', nombre: 'Arroz con ternera y verdura', ve: ['arroz', 'res', 'verde'] },
  { id: 'tostadas-francesas', nombre: 'Tostadas francesas con plátano', ve: ['pan', 'huevo', 'platano', 'cacahuete', 'leche'] },
  { id: 'yogur-avena-manzana', nombre: 'Yogur, avena y manzana', ve: ['yogur', 'avena', 'manzana'] },
  { id: 'pasta-pollo-tomate', nombre: 'Pasta con pollo y tomate', ve: ['pasta', 'ave', 'tomate'] },
  { id: 'batido-tortitas', nombre: 'Vaso de leche o batido y tortitas', ve: ['leche', 'tortitas'] },
  { id: 'patata-ternera-verdura', nombre: 'Patata, ternera y verdura', ve: ['patata', 'res', 'verde'] },
  { id: 'pasta', nombre: 'Pasta', ve: ['pasta'] },
  { id: 'avena-manzana-cacahuete', nombre: 'Avena con manzana y cacahuete', ve: ['avena', 'manzana', 'cacahuete'] },
  { id: 'bocata-pavo-naranja', nombre: 'Sándwich de pavo y naranja', ve: ['pan', 'fiambre', 'naranja'] },
  { id: 'pasta-bolonesa', nombre: 'Pasta con carne y tomate', ve: ['pasta', 'picada', 'tomate'] },
  { id: 'batido-platano-tortitas', nombre: 'Leche, plátano y tortitas', ve: ['leche', 'platano', 'tortitas'] },
  { id: 'tortilla-patata', nombre: 'Tortilla de patata y verdura', ve: ['huevo', 'patata', 'verde'] },
  { id: 'avena-leche', nombre: 'Avena y leche', ve: ['avena', 'leche'] },
  { id: 'tostada-huevo-pavo-platano', nombre: 'Tostada de huevo y pavo, y plátano', ve: ['pan', 'huevo', 'fiambre', 'platano'] },
  { id: 'yogur-avena', nombre: 'Yogur, avena y cacahuete', ve: ['yogur', 'avena', 'cacahuete'] },
  { id: 'arroz', nombre: 'Arroz', ve: ['arroz'] },
  { id: 'tostada-huevo-pavo-naranja', nombre: 'Tostada de huevo y pavo, y naranja', ve: ['pan', 'huevo', 'fiambre', 'naranja'] },
  { id: 'yogur-manzana-cacahuete', nombre: 'Yogur, manzana y cacahuete', ve: ['yogur', 'manzana', 'cacahuete'] },
  { id: 'hamburguesa-patata', nombre: 'Hamburguesa, patata y verdura', ve: ['patata', 'picada', 'verde'] },
  { id: 'patata-rellena', nombre: 'Patata rellena de carne', ve: ['patata', 'picada', 'tomate', 'verde'] },
  { id: 'revuelto-pollo', nombre: 'Revuelto de pollo y verdura', ve: ['huevo', 'ave', 'verde', 'pan'] },
  { id: 'yogur-platano-cacahuete', nombre: 'Yogur, plátano y cacahuete', ve: ['yogur', 'platano', 'cacahuete'] },
  { id: 'arroz-pollo-tomate', nombre: 'Arroz con pollo y tomate', ve: ['arroz', 'ave', 'tomate', 'verde'] },
  { id: 'batido-manzana', nombre: 'Leche o batido y manzana', ve: ['leche', 'manzana'] },
  { id: 'cereales-leche-manzana', nombre: 'Cereales, leche y manzana', ve: ['cereales', 'leche', 'manzana'] },
  { id: 'bocadillo-jamon', nombre: 'Bocadillo de jamón', ve: ['pan', 'jamon'] },
  { id: 'patata-pollo', nombre: 'Patata y pollo', ve: ['patata', 'ave'] },
  { id: 'patata-ave-verdura', nombre: 'Patata, pollo o pavo y verdura', ve: ['patata', 'ave', 'verde'] },
  { id: 'arroz-pollo', nombre: 'Arroz y pollo', ve: ['arroz', 'ave'] },
  { id: 'arroz-ternera', nombre: 'Arroz y ternera', ve: ['arroz', 'res'] },
  { id: 'patata-ternera', nombre: 'Patata y ternera', ve: ['patata', 'res'] },
  { id: 'pasta-pollo', nombre: 'Pasta y pollo', ve: ['pasta', 'ave'] },
  { id: 'pasta-ternera', nombre: 'Pasta y ternera', ve: ['pasta', 'res'] },
  { id: 'patata-pescado', nombre: 'Patata y pescado blanco', ve: ['patata', 'blanco', 'verde'] },
  { id: 'arroz-pescado', nombre: 'Arroz y pescado blanco', ve: ['arroz', 'blanco', 'verde'] },
  { id: 'crema-arroz-platano', nombre: 'Crema de arroz y plátano', ve: ['crema', 'platano'] },
  { id: 'crema-arroz-manzana', nombre: 'Crema de arroz y manzana', ve: ['crema', 'manzana'] },
  { id: 'crema-arroz', nombre: 'Crema de arroz', ve: ['crema'] },
  { id: 'pan-pavo-cacahuete-platano', nombre: 'Pan con pavo, cacahuete y plátano', ve: ['pan', 'fiambre', 'cacahuete', 'platano'] },
  { id: 'avena-platano', nombre: 'Avena, plátano y yogur', ve: ['avena', 'platano', 'yogur', 'cacahuete'] },
  { id: 'tostada-huevo-aguacate', nombre: 'Tostada con huevo y aguacate', ve: ['pan', 'huevo', 'aguacate', 'naranja'] },
  { id: 'taper-arroz-pollo', nombre: 'Táper de arroz y pollo', ve: ['arroz', 'ave', 'tomate'] },
  { id: 'tostada-huevo-platano', nombre: 'Tostada, huevos y plátano', ve: ['pan', 'huevo', 'platano'] },
  { id: 'bocata-pavo-manzana', nombre: 'Sándwich de pavo y manzana', ve: ['pan', 'fiambre', 'manzana'] },
]

/** Alimentos que en el plato se ven igual */
const SE_VE: Record<string, string> = {
  pollo: 'ave', pavo: 'ave', conejo: 'ave', ternera: 'res', 'ternera-picada': 'picada', 'hamburguesa-ternera': 'picada', 'lomo-cerdo': 'cerdo', merluza: 'blanco', bacalao: 'blanco', 'pescado-blanco': 'blanco', dorada: 'blanco', salmon: 'salmon',
  huevo: 'huevo', claras: 'huevo', jamon: 'jamon', 'pavo-loncheado': 'fiambre', 'jamon-cocido': 'fiambre', arroz: 'arroz', 'arroz-integral': 'arroz', pasta: 'pasta', avena: 'avena', muesli: 'avena', patata: 'patata', boniato: 'patata',
  pan: 'pan', 'pan-blanco': 'pan', 'pan-molde': 'pan', 'tortilla-trigo': 'wrap', 'crema-arroz': 'crema', tortitas: 'tortitas', 'cereales-maiz': 'cereales', aguacate: 'aguacate', nueces: 'nueces', almendras: 'almendras', 'crema-cacahuete': 'cacahuete',
  brocoli: 'verde', judias: 'verde', calabacin: 'verde', espinacas: 'verde', tomate: 'verde', ensalada: 'verde', pimiento: 'verde', verdura: 'verde', zanahoria: 'verde', champinones: 'verde', 'tomate-triturado': 'tomate',
  platano: 'platano', manzana: 'manzana', naranja: 'naranja', mandarina: 'naranja', pera: 'pera', 'frutos-rojos': 'rojos', fresas: 'rojos',
  'yogur-griego': 'yogur', 'yogur-griego-entero': 'yogur', 'yogur-natural': 'yogur', 'yogur-proteico': 'yogur', 'queso-batido': 'yogur', skyr: 'yogur', leche: 'leche', 'leche-entera': 'leche', 'leche-desnatada': 'leche', 'bebida-avena': 'leche', 'bebida-soja': 'leche',
}
/** No se ven o no cambian el plato */
const INVISIBLE = new Set(['aceite', 'miel', 'whey', 'mermelada', 'cacao', 'chocolate', 'azucar', 'ketchup', 'chia'])
const POCO: Record<string, number> = { verde: 0.5, tomate: 0.4, leche: 0.5, nueces: 0.35, almendras: 0.35, cacahuete: 0.5 }
const peso = (t: string) => POCO[t] ?? 1
export const SIN_FOTO = 'ninguna'
/** La elegida por el preparador o, si no, la que mejor casa con los alimentos. Enseñar algo que no lleva pesa más que dejarse algo. Si nada se parece, ninguna. */
export function fotoDe(c: Pick<Comida, 'foto' | 'items' | 'libre'>): Foto | null {
  if (c.foto) return FOTOS.find((f) => f.id === c.foto) ?? null
  if (c.libre) return null
  const lleva = new Set(c.items.filter((i) => !INVISIBLE.has(i.alimentoId)).map((i) => SE_VE[i.alimentoId] ?? i.alimentoId)), total = [...lleva].reduce((a, t) => a + peso(t), 0)
  if (!total) return null
  let mejor: Foto | null = null, nota = 0
  for (const f of FOTOS) {
    const si = f.ve.reduce((a, t) => a + (lleva.has(t) ? peso(t) : 0), 0), sobra = f.ve.reduce((a, t) => a + (lleva.has(t) ? 0 : peso(t)), 0)
    const n = si / total - (0.7 * sobra) / total
    if (si / total >= 0.55 && n > nota + 1e-9) { mejor = f; nota = n }
  }
  return nota >= 0.4 ? mejor : null
}
export const rutaFoto = (f: Foto) => `/comidas/${f.id}.webp`
