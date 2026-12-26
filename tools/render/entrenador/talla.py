"""Pelo corto esculpido de la figura: dónde llega y con qué grueso. Coordenadas en cm, reposo del cuerpo antes de bajar el cuello."""
import numpy as np
TOPE,ZC=0.,0.
def s(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def pelo(p,tope,zc):
    """cm por dentro del nacimiento del pelo (>0 dentro) y altura del pelo en ese punto"""
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]-zc; an=np.degrees(np.arctan2(x,z)); ba=np.interp(an,[0,14,24,34,46,56,66,74,80,86,92,118,126,140,160,180],[4.7,4.6,4.1,4.3,6.4,7.2,9.2,11.9,12.7,12.2,11.3,11.7,13.6,15.4,16.2,16.5]); d=y-(tope-ba); arriba=s(tope-7.5,tope-1.5,y); frente=s(70,20,an)
    return d,(.08+.52*arriba+.10*frente*arriba)*s(-.3,2.6,d)
