"""La zona lumbar en la piel. El erector va debajo del dorsal y de la fascia, así que «el músculo que se ve debajo» lo dejaba sin sitio:
aquí se le da el suyo, la cuña a los lados de la columna, de la cintura a las últimas costillas. El sacro queda sin músculo.
uso: 5b-lumbar.py piel.npz (lo corrige)"""
import sys, numpy as np
from scipy import sparse
def ady(v, f): a = sparse.coo_matrix((np.ones(3 * len(f), 'f4'), (f.ravel(), np.roll(f, 1, 1).ravel())), (len(v),) * 2).tocsr(); a = ((a + a.T) > 0).astype('f4'); return sparse.diags(1 / np.maximum(np.asarray(a.sum(1)).ravel(), 1)).astype('f4') @ a
D = dict(np.load(sys.argv[1])); v, f, et = D['v'], D['f'], D['id'].astype(int).copy(); PA = [str(x) for x in D['pa']]; E, G = PA.index('erectores') + 1, PA.index('gluteo_mayor') + 1
n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); atras = np.bincount(f.ravel(), np.repeat(n[:, 1], 3), len(v)) > 0
x, z = np.abs(v[:, 0]), v[:, 2]; t = np.clip((z - .992) / (1.175 - .992), 0, 1); ancho = .060 * (1 - t ** 1.7) + .002
cu = atras & (z > .985) & (z < 1.175) & (x < ancho) & (D['brazo'] < .5); print('antes', (et == E).sum())
et[(et == E) & (z < .985)] = 0; et[cu] = E
q = (z > .86) & (z < 1.24) & (x < .13) & atras; u = np.flatnonzero(q); O = np.zeros((len(v), len(PA) + 1), 'f4'); O[np.arange(len(v)), et] = 1; a = ady(v, f)[u]
for _ in range(14): O[u] = a @ O
e1 = O[u].argmax(1); m1 = O[u, e1]; O[u, e1] = -1; e2 = O[u].argmax(1); m2 = np.maximum(O[u, e2], 0)
D['id'][u] = e1; D['id2'][u] = e2; D['mez'][u] = m2 / (m1 + m2); np.savez(sys.argv[1], **D); print('ahora', (D['id'] == E).sum(), 'glúteo', (D['id'] == G).sum())
