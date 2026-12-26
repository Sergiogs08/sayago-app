"""Catálogo de productos vendidos en España, sacado del volcado abierto de Open Food Facts (licencia ODbL 1.0).

  curl -sS https://openfoodfacts-ds.s3.eu-west-3.amazonaws.com/en.openfoodfacts.org.products.csv.gz | gzip -dc | (IFS= read -r h; echo "$h" > D/cab.tsv; LC_ALL=C grep -aF en:spain > D/es.tsv)
  python3 -I tools/alimentos/catalogo.py D public/alimentos

Escribe `1.txt` (lo más usado, se busca al momento y sin conexión) y `2.txt`…`5.txt` (el resto, solo si se pide). Una línea por producto, separada por tabuladores:
código, nombre, marca, kcal, proteína, hidratos, grasa, fibra, azúcares, saturadas, sal, gramos de una ración, marcas (l = se mide en ml, d = las cuentas de la etiqueta no cuadran).
Lo que la ficha no dice va VACÍO, nunca 0. No se corrige ni se completa ningún valor."""
import sys, re, unicodedata, datetime, collections
D, O = sys.argv[1], sys.argv[2]
H = open(D + '/cab.tsv', encoding='utf8').read().rstrip('\n').split('\t'); I = {h: i for i, h in enumerate(H)}
llano = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')
def num(s, tope):
    try: v = float(s)
    except ValueError: return None
    return v if 0 <= v <= tope else 'mal'
def txt(s, n): return re.sub(r'\s+', ' ', re.sub(r'&quot;|&amp;|["\t]', lambda m: '&' if m[0] == '&amp;' else '', s)).strip(' ,.-')[:n].strip()
f = lambda v: '' if v is None else ('%.2f' % v).rstrip('0').rstrip('.')
cu = collections.Counter(); vistos = {}; sal = []
for l in open(D + '/es.tsv', encoding='utf8', errors='replace'):
    a = l.rstrip('\n').split('\t')
    if len(a) != len(H) or 'en:spain' not in a[I['countries_tags']]: continue
    g = lambda c: a[I[c]]
    cu['españa'] += 1
    cod, nom, mar = g('code').strip(), txt(g('product_name'), 80), txt(g('brands').split(',')[0], 40)
    if not re.fullmatch(r'\d{8,14}', cod) or len(nom) < 3 or re.search(r'\S@\S+\.\w', nom + ' ' + mar) or not re.search('[A-Za-zÀ-ÿ]{3}', nom): cu['sin nombre o código'] += 1; continue
    k, p, h, gr = [num(g(c), t) for c, t in (('energy-kcal_100g', 900), ('proteins_100g', 100), ('carbohydrates_100g', 100), ('fat_100g', 100))]
    if None in (k, p, h, gr): cu['sin macros'] += 1; continue
    if 'mal' in (k, p, h, gr) or p + h + gr > 105: cu['imposible'] += 1; continue
    if k == p == h == gr == 0 and not re.search('beverages|water|drinks|sweetener|supplement|spice|condiment|vinegar|salt|tea|coffee|creatin', g('categories_tags') + llano(nom)): cu['todo a cero'] += 1; continue
    fib, az, sat, sl = [num(g(c), 100) for c in ('fiber_100g', 'sugars_100g', 'saturated-fat_100g', 'salt_100g')]
    fib, az, sat, sl = [None if v == 'mal' else v for v in (fib, az, sat, sl)]
    if az is not None and az > h + 1: az = None
    if sat is not None and sat > gr + 1: sat = None
    est = 4 * p + 4 * h + 9 * gr + 2 * (fib or 0); cat = g('categories_tags')
    libre = re.search('alcohol|sweetener|polyol|chewing|sugar-free|beers|wines|liqueur|confectioner|protein-bar|cand', cat)
    dudoso = abs(est - k) > max(25, .22 * max(est, k)) and not libre
    if dudoso and abs(est - k) > max(120, .5 * max(est, k)): cu['calorías que no cuadran'] += 1; continue
    ml = bool(re.search(r'\d\s*(ml|cl|l|litros?)\b', llano(g('quantity') + ' ' + g('serving_size')))) and bool(re.search('beverages|milks|drinks|juices|waters|oils|sauces|soups|broths|yogurt-drinks', cat)) and 'powder' not in cat
    r = num(g('serving_quantity'), 1000); r = None if r in ('mal', 0) or (r is not None and r < 1) else r
    scans = num(g('unique_scans_n'), 1e9) or 0; ano = int(g('last_modified_t') or 0)
    es = cod.lstrip('0').startswith('84') or len(cod) == 8
    peso = scans * (4 if es else 1.5) + (9 if es else 0) + (1 if r else 0) + (1 if ano > 1.65e9 else 0) + min(2, float(g('completeness') or 0) * 2) - (3 if dudoso else 0) - (2 if not mar else 0)
    clave = (re.sub(r'[^a-z0-9ñ]', '', llano(nom)), llano(mar), round(k), round(p, 1), round(h, 1), round(gr, 1))
    fila = (peso, cod, '\t'.join([cod, nom, mar, f(k), f(p), f(h), f(gr), f(fib), f(az), f(sat), f(sl), f(r), ('l' if ml else '') + ('d' if dudoso else '')]))
    if clave in vistos: cu['repetido'] += 1; j = vistos[clave]; sal[j] = max(sal[j], fila)
    else: vistos[clave] = len(sal); sal.append(fila)
sal.sort(key=lambda q: (-q[0], q[1])); N = 60000; hoy = datetime.date.today().isoformat()
partes = [sal[:N]]; resto = sal[N:]; m = -(-len(resto) // 4); partes += [resto[i * m:(i + 1) * m] for i in range(4)]
for i, q in enumerate(partes, 1): open(f'{O}/{i}.txt', 'w', encoding='utf8').write('\n'.join(x[2] for x in q) + '\n')
open(O + '/LICENCIA.txt', 'w', encoding='utf8').write(f'''Productos de Open Food Facts (https://world.openfoodfacts.org), volcado del {hoy}.
Base de datos con licencia Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/); contenidos, con Database Contents License 1.0.
Esta selección (productos vendidos en España con calorías y macros completos, sin valores imposibles ni repetidos) es una base derivada y se ofrece con la misma licencia ODbL 1.0.
Cómo se hizo: tools/alimentos/catalogo.py. {len(sal)} productos.
''')
print(dict(cu), len(sal))
