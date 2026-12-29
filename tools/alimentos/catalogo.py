"""Catálogo de productos vendidos en España, sacado del volcado abierto de Open Food Facts (licencia ODbL 1.0).

  D/p*.parquet  volcado `food.parquet` (huggingface.co/datasets/openfoodfacts/product-database), solo filas con España en `countries_tags` o con nombre en español; trae los nombres por idioma
  D/marcas.tsv y D/cab.tsv  filas del volcado .csv.gz de las marcas de suplementos y de comida rápida que se compran aquí aunque su ficha diga otro país
  python3 -I tools/alimentos/catalogo.py D public/alimentos     (necesita pyarrow)

Escribe `1.txt` (lo más usado, se busca al momento y sin conexión) y `2.txt`…`5.txt` (el resto, solo si se pide). Una línea por producto, separada por tabuladores:
código, nombre, marca, kcal, proteína, hidratos, grasa, fibra, azúcares, saturadas, sal, gramos de una ración, marcas (l = se mide en ml, d = las cuentas de la etiqueta no cuadran).
Lo que la ficha no dice va VACÍO, nunca 0. No se corrige ni se completa ningún valor; si la etiqueta solo da kilojulios, se pasan a kilocalorías."""
import sys, re, glob, unicodedata, datetime, collections, pyarrow.parquet as pq
D, O = sys.argv[1], sys.argv[2]
llano = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')
def num(s, tope):
    try: v = float(s)
    except (ValueError, TypeError): return None
    return None if v != v else v if 0 <= v <= tope else 'mal'
def txt(s, n): return re.sub(r'\s+', ' ', re.sub(r'&quot;|&amp;|["\t]', lambda m: '&' if m[0] == '&amp;' else '', re.sub('[™®©]', '', s or ''))).strip(' ,.-')[:n].strip()
f = lambda v: '' if v is None else ('%.2f' % v).rstrip('0').rstrip('.')
NUT = ('energy-kcal', 'energy-kj', 'proteins', 'carbohydrates', 'fat', 'fiber', 'sugars', 'saturated-fat', 'salt')
# Palabras que delatan una ficha en otro idioma aunque diga que está en español
FUERA = re.compile(r"\b(?:au|aux|avec|sans|et|du|des|lait|poulet|fromage|jambon|ble|pates?|riz|noix|amandes?|gout|oeufs?|with|and|the|milk|chicken|cheese|rolled|mit|und|ohne|von|kase|milch|con il|senza|gusto|latte|com|sem|leite|frango|queijo|amb|sense|llet)\b|\b[ld]'[a-z]")
def parquet():
    for a in sorted(glob.glob(D + '/p*.parquet')):
        for r in pq.read_table(a).to_pylist():
            ns = {x['lang']: (x['text'] or '') for x in r['product_name'] or []}; ge = {x['lang']: (x['text'] or '') for x in r['generic_name'] or []}
            nom = ns.get('es') or (ns.get('main') if r['lang'] == 'es' else '') or ''; es = len(nom) > 2 and not FUERA.search(llano(nom))
            # un nombre que es solo la marca o una palabra suelta se entiende mejor con la descripción
            if not es and len(ge.get('es', '')) > 3 and len(ge['es']) < 70: nom, es = ge['es'], True
            nom = nom or ns.get('main') or next(iter(ns.values()), '')
            v = {n['name']: n['100g'] for n in r['nutriments'] or [] if n['name'] in NUT}
            yield dict(cod=r['code'] or '', nom=nom, es=es, mar=(r['brands'] or '').split(',')[0], espana='en:spain' in (r['countries_tags'] or []), cat=','.join(q or '' for q in r['categories_tags'] or []), cant=f"{r['quantity'] or ''} {r['serving_size'] or ''}", v=v, rac=r['serving_quantity'], scans=r['unique_scans_n'] or 0, ano=r['last_modified_t'] or 0, comp=r['completeness'] or 0, marca=False, prod=(r['nutrition_data_per'] or '100g'))
def marcas():
    H = open(D + '/cab.tsv', encoding='utf8').read().rstrip('\n').split('\t'); I = {h: i for i, h in enumerate(H)}
    for l in open(D + '/marcas.tsv', encoding='utf8', errors='replace'):
        a = l.rstrip('\n').split('\t')
        if len(a) != len(H): continue
        g = lambda c: a[I[c]]
        yield dict(cod=g('code').strip(), nom=g('product_name'), es=not FUERA.search(llano(g('product_name'))), mar=g('brands').split(',')[0], espana='en:spain' in g('countries_tags'), cat=g('categories_tags'), cant=g('quantity') + ' ' + g('serving_size'), v={k: g(k + '_100g') for k in NUT}, rac=g('serving_quantity'), scans=num(g('unique_scans_n'), 1e9) or 0, ano=int(g('last_modified_t') or 0), comp=float(g('completeness') or 0), marca=True, prod='100g')
# Marca y no razón social: «GALLETAS GULLON S.A» es Gullón
RAZON = re.compile(r"[\s,]+(?:s\.? ?[al]\.?(?: ?u\.?)?|s\.? ?coop\.?.*|s\.?r\.?l\.?|gmbh.*|n\.?v\.?|b\.?v\.?|ltd\.?|inc\.?|sas|s\.?p\.?a\.?|sa/nv|services.*|españa.*|spain.*|belux.*|iberia.*|iberica.*|ibérica.*|espana.*|technical.*|retail.*|selection)$", re.I)
SUYA = {'galletas gullon': 'Gullón', 'gullon': 'Gullón', 'centros comerciales carrefour': 'Carrefour', 'campofrio': 'Campofrío', 'campofrio food group': 'Campofrío', 'my protein': 'Myprotein', 'el pozo': 'ElPozo', 'elpozo alimentacion': 'ElPozo', 'el corte ingles': 'El Corte Inglés', 'j. d. gross': 'J.D. Gross', 'j.d: gross': 'J.D. Gross', 'j.d. gross': 'J.D. Gross', 'cuetara': 'Cuétara', 'nestle': 'Nestlé', 'mcdonalds': "McDonald's", 'kinder bueno': 'Kinder', 'coca cola': 'Coca-Cola', 'supermercados dia': 'Dia', 'dia': 'Dia', 'corporacion alimentaria penasanta': 'Central Lechera Asturiana', 'asturiana': 'Central Lechera Asturiana', 'gallina blanca star': 'Gallina Blanca', 'lays': "Lay's", 'hipercor': 'El Corte Inglés', 'bonarea': 'bonÀrea', 'hiperdino': 'HiperDino', 'hiper dino': 'HiperDino', 'chocolates valor': 'Valor', 'grupo bimbo': 'Bimbo', 'lidl stiftung & co': 'Lidl', 'aldi supermercados': 'Aldi', 'helados y postres': 'Nestlé'}
def marca(s):
    s = txt(s, 60)
    for _ in range(3): s = RAZON.sub('', s).strip(' ,.-')
    return SUYA.get(llano(s), s)[:40]
# Cadenas de comida: la carta cambia con el país. De fuera solo se queda lo que aquí se llama igual
CADENA = re.compile(r"mcdonald|burger king|kfc|starbucks|domino|subway|five guys|taco bell|popeyes|dunkin|pizza hut|telepizza|goiko|vips|foster")
IGUAL = re.compile(r"big mac|mcflurry|mcchicken|mcmuffin|mcnuggets|chicken nuggets|cheeseburger|^hamburger$|filet.o.fish|big tasty|cbo\b|mcextreme|mcwrap|whopper|long chicken|king fusion|chili cheese bites|onion rings|crispy chicken|zinger|twister|hot wings|tenders|bucket|frappuccino|latte|cappuccino|americano|macchiato|flat white|mocha|cheesecake|muffin|cookie|brownie|donut")
cu = collections.Counter(); vistos = {}; codigos = set(); sal = []
def mete(r):
    cu['leídos'] += 1; cod, nom, mar, cat, v = r['cod'], txt(r['nom'], 80), marca(r['mar']), r['cat'], r['v']
    if cod in codigos: return
    ean = cod.lstrip('0').startswith('84')
    if not (r['espana'] or r['marca'] or ean): cu['no se vende aquí'] += 1; return
    if CADENA.search(llano(mar)) and not r['espana'] and (not IGUAL.search(llano(nom)) or FUERA.search(llano(nom)) or re.search(r'\b(le|la|les|a la|poivre|moyen\w*|petit\w*|grand\w*|frites?|glace\w*|sauce)\b', llano(nom))): cu['carta de otro país'] += 1; return
    if not re.fullmatch(r'\d{8,14}', cod) or len(nom) < 3 or re.search(r'\S@\S+\.\w', nom + ' ' + mar) or not re.search('[A-Za-zÀ-ÿ]{3}', nom) or re.search('[\u0370-\u1fff\u3000-\u9fff]', nom): cu['sin nombre o código'] += 1; return
    k, j, p, h, gr = [num(v.get(c), t) for c, t in (('energy-kcal', 900), ('energy-kj', 3800), ('proteins', 100), ('carbohydrates', 100), ('fat', 100))]
    if k is None and j not in (None, 'mal'): k = round(j / 4.184)
    if k is None or (p, h, gr).count(None) > 1: cu['sin macros'] += 1; return
    ms = [m for m in (p, h, gr) if m is not None]; falta = len(ms) < 3
    if 'mal' in (k, *ms) or sum(ms) > 105: cu['imposible'] += 1; return
    if k == 0 and not any(ms) and not re.search('beverages|water|drinks|sweetener|supplement|spice|condiment|vinegar|salt|tea|coffee|creatin', cat + llano(nom)): cu['todo a cero'] += 1; return
    fib, az, sat, sl = [None if (q := num(v.get(c), 100)) == 'mal' else q for c in ('fiber', 'sugars', 'saturated-fat', 'salt')]
    if az is not None and h is not None and az > h + 1: az = None
    if sat is not None and gr is not None and sat > gr + 1: sat = None
    est = 4 * (p or 0) + 4 * (h or 0) + 9 * (gr or 0) + 2 * (fib or 0)
    libre = re.search('alcohol|sweetener|polyol|chewing|sugar-free|beers|wines|liqueur|confectioner|protein-bar|cand', cat)
    dudoso = (est - k if falta else abs(est - k)) > max(25, .22 * max(est, k)) and not libre
    if dudoso and abs(est - k) > max(120, .5 * max(est, k)): cu['calorías que no cuadran'] += 1; return
    ml = bool(re.search(r'\d\s*(ml|cl|l|litros?)\b', llano(r['cant']))) and bool(re.search('beverages|milks|drinks|juices|waters|oils|sauces|soups|broths|yogurt-drinks', cat)) and 'powder' not in cat
    rac = num(r['rac'], 1000); rac = None if rac in ('mal', 0, None) or rac < 1 else rac
    aqui = r['espana'] or ean; peso = (r['scans'] * (4 if ean or len(cod) == 8 else 1.5) * (1 if r['es'] else .12)) + (9 if ean else 0) + (4 if r['es'] else -4) + (5 if r['marca'] else 0) + (0 if aqui else -3) + (1 if rac else 0) + (1 if r['ano'] > 1.65e9 else 0) + min(2, r['comp'] * 2) - (3 if dudoso else 0) - (2 if not mar else 0) - (4 if falta else 0)
    clave = (re.sub(r'[^a-z0-9ñ]', '', llano(nom)), llano(mar), round(k), *[None if m is None else round(m, 1) for m in (p, h, gr)])
    if nom.isupper(): nom = nom.capitalize()
    fila = (peso, cod, '\t'.join([cod, nom, mar, f(k), f(p), f(h), f(gr), f(fib), f(az), f(sat), f(sl), f(rac), ('l' if ml else '') + ('d' if dudoso else '')])); codigos.add(cod)
    if clave in vistos: cu['repetido'] += 1; i = vistos[clave]; sal[i] = max(sal[i], fila)
    else: vistos[clave] = len(sal); sal.append(fila)
for r in parquet(): mete(r)
for r in marcas(): mete(r)
sal.sort(key=lambda q: (-q[0], q[1])); N = 70000; hoy = datetime.date.today().isoformat()
partes = [sal[:N]]; resto = sal[N:]; m = -(-len(resto) // 4); partes += [resto[i * m:(i + 1) * m] for i in range(4)]
# La misma marca, escrita siempre igual: la forma más repetida que no vaya toda en mayúsculas
fo = collections.defaultdict(collections.Counter); cl = lambda s: re.sub(r'[^a-z0-9ñ]', '', llano(s))
for q in sal: b = q[2].split('\t')[2]; fo[cl(b)][b] += 1 if b != b.upper() and b != b.lower() else .2 if b == b.upper() else .05
mejor = {k: max(c, key=c.get) for k, c in fo.items()}; mejor = {k: b.title().replace("'S", "'s") if b == b.upper() and len(b) > 4 or b == b.lower() and not re.search(r'\d', b) else b for k, b in mejor.items()}
def con(l): a = l.split('\t'); a[2] = mejor[cl(a[2])] if cl(a[2]) else a[2]; return '\t'.join(a)
partes = [[(q[0], q[1], con(q[2])) for q in p] for p in partes]; sal = [q for p in partes for q in p]
for i, q in enumerate(partes, 1): open(f'{O}/{i}.txt', 'w', encoding='utf8').write('\n'.join(x[2] for x in q) + '\n')
nm = len({l[2].split('\t')[2].lower() for l in sal})
open(O + '/LICENCIA.txt', 'w', encoding='utf8').write(f'''Productos de Open Food Facts (https://world.openfoodfacts.org), volcado del {hoy}.
Base de datos con licencia Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/); contenidos, con Database Contents License 1.0.
Esta selección (productos que se venden en España con calorías y al menos dos macros, sin valores imposibles ni repetidos) es una base derivada y se ofrece con la misma licencia ODbL 1.0.
Cómo se hizo: tools/alimentos/catalogo.py. {len(sal)} productos de {nm} marcas.
''')
print(dict(cu), len(sal), nm)
