"""De atleta25 a atleta27: brazos de escultura, cuello y cráneo de escaneo, y los mapas de la piel al día. Uso: todo.py (escribe en public/maniqui)"""
import os,shutil,subprocess,sys,tempfile
from cabeza import *; from brazo import brazos
if __name__=='__main__':
    d=tempfile.mkdtemp()+'/'; A,B,C=PUB+'atleta25.bin',d+'b',d+'c'; brazos(Malla(A),B); z=np.load(BASE+'cabeza-posada.npz'); mezcla(Malla(B+'.bin'),*[z[k].astype(float) for k in('X1','X2','w')],C,.45)
    subprocess.run([sys.executable,os.path.dirname(os.path.abspath(__file__))+'/pinta.py',C+'.bin',A,'27',PUB+'piel-t25.webp',d+'h'],check=True)
    [shutil.copy(d+'h'+e,PUB+'atleta27'+e) for e in('.bin','.sgz')]; [shutil.copy(PUB+f'{n}25.webp',PUB+f'{n}27.webp') for n in('piel-f','zapato')]
