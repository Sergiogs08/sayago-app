"""Cabeza neutra: devuelve la cabeza a la forma media del modelo corporal, que no es de nadie, y le da un pelo corto esculpido.
uso: neutra.py AQ_origen AQ_destino"""
import bpy,sys,os,pickle; AO,AD=sys.argv[1:3]; sys.argv=[sys.argv[0],AO]; from musculo import *; from talla import pelo; from scipy.spatial import cKDTree
m1=dict(np.load(AO+'/m1.npz')); V,F=m1['V'].astype(float),m1['F']; cd=np.load(AO+'/cara_delta.npz'); B1=np.load(AO+'/base1.npz'); B0=np.load(AO+'/base0.npz'); b1,b0=B1['base_shape'].astype(float),B0['base_shape'].astype(float); print(b1.shape,b0.shape,V.shape)
DH=cd['DH'] if len(cd['DH'])==len(b1) else cd['DH'][cKDTree(b0).query(b1)[1]]; D=np.tensordot(cd['ide'],B1['shape_vectors'][20:40].astype(float),1)+DH
con=b1+D; k=con[:,1]>np.percentile(con[con[:,1]>0,1],100)-24; k&=np.abs(con[:,0])<12; w=s(145,152,V[:,1])
# de la cabeza del modelo a la del personaje: giro, escala y sitio
i=np.flatnonzero((V[:,1]>156)); A_=con[i]; C_=V[i]; ca,cc=A_.mean(0),C_.mean(0); U,S_,Vt=np.linalg.svd((A_-ca).T@(C_-cc)); R_=(Vt.T@np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))])@U.T); e=S_.sum()/((A_-ca)**2).sum(); err=np.linalg.norm((A_-ca)@R_.T*e+cc-C_,axis=1); print('escala',e.round(3),'encaje cm',np.percentile(err,[50,95]).round(3))
N_=V-(D@R_.T*e)*w[:,None]; N_=N_*1.; sim=cKDTree(N_[i]).query(N_[i]*[-1,1,1])[1]; X=(N_[i]+N_[i][sim]*[-1,1,1])/2; N_[i]=N_[i]*(1-w[i,None])+X*w[i,None]
tope,zc=N_[:,1].max(),6.; n=normales(N_,F); d,al=pelo(N_,tope,zc); G=grafo(F,len(V)); al=np.where(N_[:,1]>150,al,0)
for _ in range(3): al=.5*al+.5*(G@al)
N_=N_+n*al[:,None]; print('tope',tope)
G=grafo(F,len(V)); m1['V']=N_; m1['tope']=tope; m1['zc']=zc; np.savez(AD+'/m1.npz',**m1); D_=pickle.load(open(AO+'/partes.pkl','rb')); n=normales(N_,F); CU=lambda y:1.5*s(141,157,y)
for q in D_['partes']:
    if q['tipo']=='piel': vi=q['ba'][:,0]; q['v']=q['v']+(N_-V)[vi]; q['n']=n[vi]
D_['partes']=[q for q in D_['partes'] if q['tipo']!='pelo']; pickle.dump(D_,open(AD+'/partes.pkl','wb'))
if len(sys.argv)>1:
    from mira import render; top=N_[:,1].max(); render(AD+'/cab.png',[(V/100,F),(N_/100,F)],[0,35,90],H=520,W=420,samples=12,zoom=.36,cen=(top-14)/100,color=(.3,.3,.32))
