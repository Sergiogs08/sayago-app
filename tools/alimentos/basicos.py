"""Alimentos básicos de más: los que alguien sin dieta apunta a diario y no estaban en la lista de la app.

  python3 -I tools/alimentos/basicos.py tools/alimentos/basicos.txt sr.json public/alimentos src/dominio/alimentos-mas.ts

`basicos.txt`: id|Nombre|grupo|medida|gramos|fuente.  `u:` nombre exacto y `u?:` patrón en USDA SR Legacy (dominio público);
`o:` patrón sobre los nombres del catálogo de Open Food Facts (ODbL): vale la mediana de los productos que encajan, con seis como poco; `[a-b]` deja solo los que tienen entre a y b kcal, para no mezclar lo seco con lo preparado.
`=` valores puestos a mano, solo para el alcohol destilado de 40º (0,316 g de alcohol por ml, 7 kcal por gramo).
USDA mezcla julios y calorías: manda la unidad que cuadra con 4/4/9. Los hidratos van sin fibra, como en la etiqueta europea. Lo que no cuadra o no tiene bastantes fichas se queda fuera y se dice."""
import sys, re, json, statistics as st, unicodedata
L, SR, OFF, SAL = sys.argv[1:5]
llano = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')
sr = json.load(open(SR)); off = []
for i in range(1, 6):
    for l in open(f'{OFF}/{i}.txt', encoding='utf8'):
        a = l.rstrip('\n').split('\t')
        if 'd' not in a[12] and all(a[4:7]): off.append((llano(a[1]), [float(v) if v else None for v in a[3:11]]))
r = lambda v, d=1: None if v is None else round(v, d)
def usda(t, pat):
    ns = [n for n in sr if re.search(t, n)] if pat else [t] if t in sr else []
    if not ns: return None
    vs = []
    for n in ns:
        _, e, p, c, g, fi, na, sa = sr[n]; p, c, g, fi = p or 0, c or 0, g or 0, fi or 0; est = 4 * p + 4 * c + 9 * g
        k = e if abs(e - est) <= abs(e / 4.184 - est) else e / 4.184
        vs.append([k, p, max(0, c - fi), g, fi, None, sa, None if na is None else na * 2.5 / 1000])
    return med(vs), len(ns)
med = lambda vs: [st.median(q) if len(q := [v[i] for v in vs if v[i] is not None]) >= max(1, len(vs) * .4) else None for i in range(8)]
sal, mal, ids = [], [], set()
for l in open(L, encoding='utf8'):
    if l[0] == '#' or not l.strip(): continue
    i, nom, gr, un, gm, fu = l.rstrip('\n').split('|', 5); t, q = fu.split(':', 1) if ':' in fu else ('=', fu[1:])
    if t == '=': x = ([*map(float, q.split(',')), None, None, None, None], 1)
    elif t[0] == 'u': x = usda(q, t == 'u?')
    else:
        lo, hi = 0, 1e9
        if z := re.match(r'\[(\d+)-(\d+)\]', q): lo, hi = int(z[1]), int(z[2]); q = q[z.end():]
        si, *no = q.split('!', 1); si = re.compile(si); no = re.compile(no[0]) if no else None
        vs = [v for n, v in off if lo <= v[0] <= hi and si.search(n) and not (no and no.search(n))]; x = (med(vs), len(vs)) if len(vs) >= 6 else None
    if not x: mal.append(f'{i}: sin fuente ({fu[:70]})'); continue
    v, n = x; est = 4 * v[1] + 4 * v[2] + 9 * v[3] + 2 * (v[4] or 0)
    if abs(est - v[0]) > max(18, .16 * v[0]) and not re.search('vino|cerveza|ron|whisky|gine|vodka|licor|cava|vermut|sidra|alcohol|copa|cubata|sangria|tinto|cacao|chicle|eritri|xilit|caramelo|clara', i): mal.append(f'{i}: no cuadra {[r(q) for q in v]} {est:.0f} n={n}'); continue
    if i in ids: mal.append(f'{i}: repetido'); continue
    ids.add(i); f = lambda q, d=1: '' if q is None else ('%.*f' % (d, q)).rstrip('0').rstrip('.') if d else '%.0f' % q
    sal.append('|'.join([i, nom, gr[0], f(v[0], 0), *[f(q) for q in v[1:7]], f(v[7], 2), un, gm]))
open(SAL, 'w', encoding='utf8').write(f'''import type {{ Alimento }} from './tipos.ts'

/* Generado por tools/alimentos/basicos.py. No se edita a mano.
   Valores medios por 100 g. Frescos y cocinados: USDA FoodData Central, SR Legacy (dominio público). Preparados y envasados: mediana de productos de Open Food Facts (ODbL 1.0).
   id|nombre|grupo|kcal|proteína|hidratos|grasa|fibra|azúcares|saturadas|sal|medida|gramos de esa medida. Vacío es «sin dato». */
const TABLA = `{chr(10).join(sal)}`
const GRUPO = {{ p: 'proteína', h: 'hidratos', g: 'grasa', v: 'verdura', f: 'fruta', l: 'lácteo', o: 'otro' }} as const
export const ALIMENTOS_MAS: Alimento[] = TABLA.split('\\n').map((l) => {{
  const [id, nombre, g, kcal, p, h, gr, fib, az, sat, sal, u, n] = l.split('|') as string[], r = Object.fromEntries(([['fib', fib], ['az', az], ['sat', sat], ['sal', sal]] as const).flatMap(([k, v]) => v ? [[k, +v]] : []))
  return {{ id: 'm-' + id!, nombre: nombre!, grupo: GRUPO[g as keyof typeof GRUPO], kcal: +kcal!, p: +p!, h: +h!, g: +gr!, ...r, ...(u && {{ unidad: {{ nombre: u, gramos: +n! }} }}) }}
}})
''')
print(len(sal), 'alimentos'); print('\n'.join(mal))
