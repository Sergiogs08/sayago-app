"""Junta las medidas de apoyos.mts y escribe src/maniqui/apoyos.ts. Solo entra lo que mide igual durante todo el gesto: si varía, es otra parte del cuerpo que pasa por ahí."""
import sys, pathlib
NO = set('''abduccion fondos-maquina curl-femoral-pie gemelo-burro bulgara bulgara-multipower patada-triceps remo-manc prensa-horizontal-una:1 curl-predicador curl-scott-ez curl-scott-manc curl-femoral-sentado-una:1 extension-cuad-una:1 rotacion-tronco:1 rotacion-tronco:2'''.split())
sal = {}
for f in sys.argv[1:]:
    for l in open(f):
        id_, *c = l.rstrip('\n').split('\t'); v = []
        for i, x in enumerate(c):
            q = [float(a) for a in x.split() if a != '-']; e = 0
            if len(q) == 5: d = sorted(q); q = d[1:] if d[4] - d[1] <= .05 < d[1] - d[0] else d[:4] if d[3] - d[0] <= .05 < d[4] - d[3] else q  # una medida suelta no cuenta
            if len(q) >= 4 and max(q) - min(q) <= .13 and id_ not in NO and f'{id_}:{i}' not in NO: e = min(q, key=abs) if min(q) * max(q) > 0 else 0
            v.append(round(e, 2) if .04 < abs(e) < .95 else 0)
        while v and not v[-1]: v.pop()
        if v: sal[id_] = v
t = '/** Medido con `tools/maniqui/apoyos.mts`: cuánto se corre cada cojín por su normal, en decímetros, para que la piel apoye en él. No se toca a mano. */\nexport const APOYOS: Record<string, number[]> = {\n' + ''.join(f"  '{k}': [{', '.join(f'{x:g}' for x in v)}],\n" for k, v in sorted(sal.items())) + '}\n'
(pathlib.Path(__file__).parents[2] / 'src/maniqui/apoyos.ts').write_text(t); print(len(sal), 'ejercicios'); print(' '.join(f'{k}:{v}'.replace(' ', '') for k, v in sorted(sal.items()) if max(map(abs, v)) > .28))
