import struct,json,numpy as np,gzip
class Malla:
    def __init__(s,f):
        b=s.b=bytearray(open(f,'rb').read()); n=struct.unpack('<I',b[:4])[0]; s.c=json.loads(b[4:4+n]); o=4+n; v=s.c['v']; s.of={}
        def t(k,dt,cnt,sh=None):
            nonlocal o; a=np.frombuffer(b,dt,cnt,o).copy(); s.of[k]=(o,dt); o+=a.nbytes; return a.reshape(sh) if sh else a
        s.pos=t('pos','<i2',v*4,(-1,4)); s.peso=t('peso','u1',v*8,(-1,8)); s.trato=t('trato','u1',v*4,(-1,4)); s.dato=t('dato','i1',v*4,(-1,4)); s.uv=t('uv','<u2',v*2,(-1,2)); s.tri=t('tri','<u4' if s.c.get('ancho')==4 else '<u2',s.c['t']*3,(-1,3)); o+=-o&3; g=s.c['gesto']['n']; o+=g*4+g*15; o+=-o&3
        N=127; r=s.c['rig']
        def p(k,dt,cnt,sh=None):
            nonlocal o; a=t(k,dt,cnt,sh); o+=-o&3; return a
        s.pa=p('pa','<i4',N); s.t0=p('t0','<f4',N*3,(-1,3)); p('q0','<f4',N*4); p('pre','<f4',N*4); p('e0','<f4',N*3); s.base=p('base','<i2',r['n']*3,(-1,3)); s.cara=p('cara','<u2',r['caras']*3,(-1,3)); s.ba=p('ba','<u2',r['cuerpo']*2,(-1,2)); s.bx=p('bx','u1',r['cuerpo'])
        e=s.c['escala']; s.B=s.base/32767*e; s.V=s.pos[:,:3]/32767*e; s.N=s.dato[:,:3]/127.; s.mus=s.trato[:,3].astype(int); s.por=s.pos[:,3].astype('<u2')&63; s.inf=s.pos[:,3].astype('<u2')>>6; s.r=r
    def pon(s,k,a):
        o,dt=s.of[k]; x=np.ascontiguousarray(a).astype(dt).tobytes(); s.b[o:o+len(x)]=x
    def guarda(s,f): open(f+'.bin','wb').write(s.b); open(f+'.sgz','wb').write(gzip.compress(bytes(s.b),9,mtime=0))
def normales(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); o=np.zeros_like(V)
    for j in range(3): np.add.at(o,F[:,j],n)
    return o/(np.linalg.norm(o,axis=1,keepdims=True)+1e-12)
