# Botella de agua del diario (obra propia). Uso: python botella.py vacia|llena salida.png muestras; luego recortar 80,44,320,668 y pasar a webp en src/assets/agua
import bpy, sys, math
modo=sys.argv[1]; out=sys.argv[2]; N=int(sys.argv[3])
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def torno(nom,perf,mat,K=128):
    v=[];f=[]
    for r,z in perf:
        for i in range(K): a=2*math.pi*i/K; v.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(perf)-1):
        for i in range(K): f.append((j*K+i,j*K+(i+1)%K,(j+1)*K+(i+1)%K,(j+1)*K+i))
    m=bpy.data.meshes.new(nom); m.from_pydata(v,[],f); m.update(); o=bpy.data.objects.new(nom,m); sc.collection.objects.link(o); m.materials.append(mat)
    for p in m.polygons: p.use_smooth=True
    e=o.modifiers.new('n','EDGE_SPLIT'); e.split_angle=math.radians(38); return o
def mat(n,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    for q,x in k.items(): b.inputs[q.replace('_',' ')].default_value=x
    return m
vid=mat('vidrio',Roughness=0.0,IOR=1.46,Transmission_Weight=1.0,Base_Color=(.97,.985,.985,1))
ag=mat('agua',Roughness=0.0,IOR=1.33,Transmission_Weight=1.0,Base_Color=(1,1,1,1))
nt=ag.node_tree; va=nt.nodes.new('ShaderNodeVolumeAbsorption'); va.inputs['Color'].default_value=(.32,.70,.90,1); va.inputs['Density'].default_value=1.05; nt.links.new(va.outputs[0],nt.nodes['Material Output'].inputs['Volume'])
ace=mat('acero',Metallic=1.0,Roughness=.26,Base_Color=(.62,.64,.67,1)); neg=mat('goma',Roughness=.55,Base_Color=(.012,.013,.015,1))
def arco(r0,z0,r1,z1,n=14):  # hombro suave
    o=[]
    for i in range(n+1):
        t=i/n; s=t*t*(3-2*t); o.append((r0+(r1-r0)*s,z0+(z1-z0)*t))
    return o
R=.74; g=.045
fuera=[(0,0),(R-.10,0),(R-.04,.015),(R-.01,.05),(R,.11)]+arco(R,2.55,.40,3.02)+[(.40,3.20)]
dentro=[(.40-g,3.20)]+[(max(0,r-g),z-.012) for r,z in reversed(arco(R,2.55,.40,3.02))]+[(R-g,.17),(R-g-.03,.11),(R-g-.12,.085),(0,.08)]
torno('b',fuera+dentro,vid)
if modo=='llena':
    # el agua se solapa un pelo con el cristal para que no quede aire entre los dos
    q=.006; torno('a',[(0,.074),(R-g-.12,.079),(R-g-.03+q,.104),(R-g+q,.165)]+[(r-g+q,z-.012) for r,z in arco(R,2.55,.40,3.02) if z<2.99]+[(0,2.96)],ag)
torno('t',[(0,3.60),(.41,3.60),(.45,3.585),(.465,3.55),(.465,3.13),(.45,3.10),(.41,3.10),(.41,3.2),(0,3.2)],ace)
torno('g',[(.47,3.12),(.475,3.13),(.475,3.17),(.47,3.18)],neg)
bpy.ops.mesh.primitive_torus_add(major_radius=.21,minor_radius=.035,location=(0,0,3.68),rotation=(math.pi/2,0,0),major_segments=80,minor_segments=24); sc.objects[-1].data.materials.append(ace) if False else bpy.context.object.data.materials.append(ace); bpy.ops.object.shade_smooth()
def luz(loc,sx,sy,e,c=(1,1,1)):
    l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=c; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc
    from mathutils import Vector; o.rotation_euler=(Vector((0,0,1.7))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
luz((-3.2,-1.6,2.6),.7,4.2,230,(1,.96,.90)); luz((3.4,.9,2.0),.35,4.4,170,(.82,.91,1)); luz((0,-1.2,6),2.4,1.2,120); luz((0,5,1.7),16,14,(520 if modo=='llena' else 300),(.80,.91,1))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.055,.062,1)
cam=bpy.data.cameras.new('c'); cam.lens=85; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); co.location=(0,-11.4,2.35); from mathutils import Vector; co.rotation_euler=(Vector((0,0,1.88))-Vector(co.location)).to_track_quat('-Z','Y').to_euler(); sc.camera=co
r=sc.render; r.engine='CYCLES'; r.resolution_x=400; r.resolution_y=720; r.film_transparent=True; sc.cycles.film_transparent_glass=True; sc.cycles.samples=N; sc.cycles.use_denoising=True; sc.cycles.max_bounces=16; sc.cycles.transmission_bounces=14; sc.cycles.caustics_reflective=False; sc.cycles.caustics_refractive=False
sc.view_settings.view_transform='AgX'; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.filepath=out; bpy.ops.render.render(write_still=True)
