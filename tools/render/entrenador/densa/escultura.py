"""Mide el brazo de una escultura (radio en cada altura y cada giro) y lo guarda en base/brazo-escultura.npz. Uso: escultura.py brazo.ply. La malla es «Muscular Man Sculpt» (public/maniqui/LICENCIA.md), centrada y en dm; no se guarda en el repositorio. Necesita trimesh y embreex"""
import sys; from forma import *; from atl import BASE,PUB
JS={'9a7b36':[(1.95,13.95,-.40),(3.22,12.10,-.62),(4.58,10.32,-.02)]}          # hombro, codo y muñeca en la escultura
class Falsa: pass
FI=np.arange(-.1,2.2,.01); TH=np.radians(np.arange(0,360,3.))
def mapa(m,J,esc=1):
    """radio del brazo en cada altura y cada giro alrededor de su línea, medido con rayos desde dentro"""
    M=Falsa(); M.c={'juntas':dict(zip(('bra1.L','ant1.L','mano.L'),[np.array(j) for j in J]))}; v=m.vertices; H,C,U=[np.array(j) for j in J]
    k=v[:,0]>H[0]-.6; M.B=v[k]; br=Brazo(M); C_=np.stack([np.interp(FI,br.t,br.c[:,j]) for j in range(3)],1); i=np.searchsorted(br.t,np.clip(FI,0,2.24)).clip(1,449)
    d=br.e1[i][:,None]*np.cos(TH)[None,:,None]+br.e2[i][:,None]*np.sin(TH)[None,:,None]; O=np.repeat(C_[:,None],len(TH),1); 
    # el primer punto en que el rayo sale de la carne
    loc,ir,it=m.ray.intersects_location(O.reshape(-1,3),d.reshape(-1,3),multiple_hits=True); D=np.linalg.norm(loc-O.reshape(-1,3)[ir],axis=1); sal=(m.face_normals[it]*d.reshape(-1,3)[ir]).sum(1)>0; R=np.full(O.shape[0]*O.shape[1],np.inf); np.minimum.at(R,ir[sal&(D>.12)],D[sal&(D>.12)]); R[~np.isfinite(R)]=np.nan; return br,R.reshape(len(FI),len(TH))
if __name__=='__main__':
    import trimesh; _,R=mapa(trimesh.load(sys.argv[1]),JS['9a7b36']); np.savez_compressed(BASE+'brazo-escultura.npz',**{'9a7b36':R})
