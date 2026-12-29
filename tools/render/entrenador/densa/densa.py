"""Lee y escribe atletaNN.bin entero, y parte los triángulos grandes de una zona sin abrir costuras"""
import struct,json,gzip,numpy as np
class Densa:
    def __init__(s,f):
        b=open(f,'rb').read(); n=struct.unpack('<I',b[:4])[0]; c=s.c=json.loads(b[4:4+n]); s.o=4+n; r=c['rig']; v=c['v']
        def t(dt,sh,al=False):
            k=int(np.prod(sh)); a=np.frombuffer(b,dt,k,s.o).reshape(sh).copy(); s.o+=a.nbytes; 
            if al: s.o+=-s.o&3
            return a
        s.pos,s.peso,s.trato,s.dato,s.uv=t('<i2',(v,4)),t('u1',(v,8)),t('u1',(v,4)),t('i1',(v,4)),t('<u2',(v,2)); s.tri=t('<u2' if c['ancho']==2 else '<u4',(c['t'],3)).astype(int); s.o+=-s.o&3; g=c['gesto']['n']; s.gi,s.gd=t('<u4',(g,)),t('i1',(g,15)); s.o+=-s.o&3
        N=127; s.fijo=[t('<i4',(N,)),t('<f4',(N,3)),t('<f4',(N,4)),t('<f4',(N,4)),t('<f4',(N,3))]; s.base=t('<i2',(r['n'],3),1); s.cara=t('<u2',(r['caras'],3),1).astype(int); s.ba=t('<u2',(r['cuerpo'],2),1).astype(int); s.bx=t('u1',(r['cuerpo'],),1)
        q,w=r['filas'],r['pesos']; s.fil=[t('<u2',(q,),1),t('<f4',(q,)),t('<u2',(q,),1),t('<u2',(w,),1),t('<f2',(w,),1)]
        s.zo=[[t('<u2',(z['p'],),1),t('<f4',(z['k'],)),t('<f4',(z['a'],z['k'])),t('i1',(z['k'],z['p'],3),1)] for z in r['zonas']]; assert s.o==len(b),(s.o,len(b))
        e=c['escala']; s.B=s.base/32767*e; s.V=s.pos[:,:3]/32767*e; s.N=s.dato[:,:3]/127.
        s.W=np.zeros((v,len(r['piel']))); [np.add.at(s.W,(np.arange(v),s.peso[:,k]),s.peso[:,4+k]/255.) for k in range(4)]; s.UV=s.uv/65535.; s.cual=np.stack([(s.pos[:,3].astype('<u2')&63),(s.pos[:,3].astype('<u2')>>6),s.trato[:,3],s.dato[:,3]],1).astype(int); s.ao=s.trato[:,:3].astype(float)
        s.madres=np.zeros((0,2),int); s.cara0=s.cara.copy()
    def parte(s,vale,L):
        """una pasada: divide las aristas de más de L dm con los dos extremos dentro"""
        r=s.c['rig']; nb=len(s.B); do=r['cuerpo']; F=s.cara; ed=np.sort(np.stack([F,np.roll(F,-1,1)],-1).reshape(-1,2),1); u=np.unique(ed,axis=0); la=np.linalg.norm(s.B[u[:,0]]-s.B[u[:,1]],axis=1); k=(la>L)&vale[u].all(1); u=u[k]; key=u[:,0]*nb+u[:,1]; m=len(u); print('aristas',m)
        if not m: return False
        # punto nuevo: el medio, arrimado a los planos tangentes de sus dos extremos (Phong), para que la superficie quede curva y no plana
        from malla import normales; n=normales(s.B,F); a,b=u.T; me=(s.B[a]+s.B[b])/2; pa=me-((me-s.B[a])*n[a]).sum(1)[:,None]*n[a]; pb=me-((me-s.B[b])*n[b]).sum(1)[:,None]*n[b]; pn=me*.35+.65*(pa+pb)/2
        def busca(x,y): h=np.minimum(x,y)*nb+np.maximum(x,y); i=np.searchsorted(key,h); i=np.minimum(i,m-1); return np.where(key[i]==h,i,-1)
        def corta(T,id_):  # id_: nº de punto nuevo por arista (0-1,1-2,2-0) o -1
            sal=[]; h=id_>=0; c=h.sum(1); sal.append(T[c==0]); q=c==3; t,i=T[q],id_[q]; sal+= [np.c_[t[:,0],i[:,0],i[:,2]],np.c_[i[:,0],t[:,1],i[:,1]],np.c_[i[:,2],i[:,1],t[:,2]],i]
            for j in range(3):
                q=(c==1)&h[:,j]; t,i=np.roll(T[q],-j,1),id_[q][:,j]; sal+=[np.c_[t[:,0],i,t[:,2]],np.c_[i,t[:,1],t[:,2]]]
                q=(c==2)&~h[:,(j+2)%3]; t=np.roll(T[q],-j,1); i0,i1=id_[q][:,j],id_[q][:,(j+1)%3]; sal+=[np.c_[i0,t[:,1],i1],np.c_[t[:,0],i0,i1],np.c_[t[:,0],i1,t[:,2]]]
            return np.concatenate(sal)
        idb=np.stack([busca(F[:,j],F[:,(j+1)%3]) for j in range(3)],1); s.cara=corta(F,np.where(idb>=0,idb+nb,-1))
        # lo que se pinta
        bv=np.where(s.bx<128,s.ba[:,0],s.ba[:,1]); puro=(s.bx==0)|(s.bx==255)|(s.ba[:,0]==s.ba[:,1]); bv=np.r_[np.where(puro,bv,-1),np.full(len(s.V)-do,-1)]; T=s.tri; x,y=T,np.roll(T,-1,1); bx_,by_=bv[x],bv[y]; e_=np.where((bx_>=0)&(by_>=0),busca(np.maximum(bx_,0),np.maximum(by_,0)),-1)
        nv=len(s.V); rk=np.minimum(x,y).astype(np.int64)*nv+np.maximum(x,y); vivos=np.unique(rk[e_>=0]); q=len(vivos); ii,jj=vivos//nv,vivos%nv; idr=np.where(e_>=0,np.searchsorted(vivos,rk),-1); bn=np.zeros(q,int); bn[idr[e_>=0]]=e_[e_>=0]
        T=corta(T,np.where(idr>=0,idr+nv,-1)); mapa=np.r_[np.arange(do),np.arange(do,nv)+q,np.arange(q)+do]; s.tri=mapa[T]; s.gi=mapa[s.gi].astype('<u4')
        mete=lambda A,new:np.concatenate([A[:do],new,A[do:]])
        dV=pn[bn]-me[bn]; nn=s.N[ii]+s.N[jj]; nn/=np.linalg.norm(nn,axis=1,keepdims=True); s.V=mete(s.V,(s.V[ii]+s.V[jj])/2+dV); s.N=mete(s.N,nn); s.W=mete(s.W,(s.W[ii]+s.W[jj])/2); s.UV=mete(s.UV,(s.UV[ii]+s.UV[jj])/2); s.cual=mete(s.cual,np.c_[s.cual[ii,0],(s.cual[ii,1]+s.cual[jj,1])//2,s.cual[ii,2],s.cual[ii,3]]); s.ao=mete(s.ao,(s.ao[ii]+s.ao[jj])/2)
        s.ba=np.r_[s.ba,np.c_[bn+nb,bn+nb]]; s.bx=np.r_[s.bx,np.zeros(q,'u1')]; s.B=np.r_[s.B,pn]; s.madres=np.r_[s.madres,u]; r.update(n=len(s.B),caras=len(s.cara),cuerpo=do+q); s.c.update(v=len(s.V),t=len(s.tri)); return True
    def guarda(s,f):
        c=s.c; r=c['rig']; e=c['escala']; al=lambda x:x+b'\0'*(-len(x)&3); c['ancho']=4 if len(s.V)>65535 else 2; r['madres']=len(s.madres); r['caras']=len(s.cara0)
        h=json.dumps(c,separators=(',',':')).encode(); h+=b' '*(-len(h)&3); o=struct.pack('<I',len(h))+h; pos=np.zeros((len(s.V),4),'<i2'); pos[:,:3]=np.round(s.V/e*32767); pos[:,3]=((np.clip(s.cual[:,1],0,511)<<6)|(s.cual[:,0]&63)).astype('<u2').view('<i2')
        k=np.argsort(-s.W,1)[:,:4]; w=np.take_along_axis(s.W,k,1); w/=w.sum(1,keepdims=True); w=np.round(w*255).astype(int); w[:,0]+=255-w.sum(1); k=np.where(w>0,k,0)
        o+=pos.tobytes()+np.c_[k,w].astype('u1').tobytes()+np.c_[np.clip(np.round(s.ao),0,255),s.cual[:,2]].astype('u1').tobytes()+np.c_[np.round(np.clip(s.N,-1,1)*127),s.cual[:,3]].astype('i1').tobytes()+np.round(s.UV*65535).astype('<u2').tobytes()+s.tri.astype('<u4' if c['ancho']==4 else '<u2').tobytes(); o=al(o); o+=s.gi.tobytes()+s.gd.tobytes(); o=al(o)
        for a in s.fijo: o+=a.tobytes()
        o+=al(np.round(s.B/e*32767).astype('<i2').tobytes())+al(s.cara0.astype('<u2').tobytes())+al(s.ba.astype('<u2').tobytes())+al(s.bx.astype('u1').tobytes())
        for a in s.fil: o+=al(a.tobytes())
        for p,ee,pr,bb in s.zo: o+=al(p.astype('<u2').tobytes())+ee.tobytes()+pr.tobytes()+al(bb.tobytes())
        o+=al(s.madres.astype('<u2').tobytes())
        open(f+'.bin','wb').write(o); g=gzip.compress(o,9,mtime=0); open(f+'.sgz','wb').write(g); print('puntos',len(s.V),'caras',len(s.tri),'cuerpo',r['cuerpo'],'MB',round(len(o)/1e6,2),'gz',round(len(g)/1e6,2))
