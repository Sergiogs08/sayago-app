"""mira.py salida.png alto lista: cada elemento es fichero.npz(v,f) ; ángulos"""
import bpy,sys,numpy as np; from mathutils import Vector
def render(out, meshes, angs, H=700, W=350, zoom=None, cen=None, samples=12, color=(.55,.42,.34)):
    from PIL import Image
    ims=[]
    bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.samples=samples; S.cycles.use_denoising=True; S.render.resolution_x=W; S.render.resolution_y=H; S.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.18,.19,.21,1)
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co
    def luz(p,e,t): l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=t; o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector((0,0,1.1))-o.location).to_track_quat('-Z','Y').to_euler()
    luz((-2.2,-2.2,3.4),130,.8); luz((2.6,-1.2,2.0),25,1.5); luz((1.5,2.5,2.8),90,.8)
    mt=bpy.data.materials.new('m'); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*color,1); b.inputs['Roughness'].default_value=.42
    pv=bpy.data.objects.new('p',None); S.collection.objects.link(pv); import math
    for v,f in meshes:
        me=bpy.data.meshes.new('x'); u=np.c_[v[:,0],-v[:,2],v[:,1]]; me.from_pydata(u.tolist(),[],f.tolist()); me.polygons.foreach_set('use_smooth',np.ones(len(f),bool)); me.materials.append(mt); o=bpy.data.objects.new('x',me); S.collection.objects.link(o); o.parent=pv
        lo,hi=u.min(0),u.max(0); c=cen if cen is not None else ((lo[2]+hi[2])/2); cam.ortho_scale=zoom or (hi[2]-lo[2])*1.04; co.location=(0,-6,c); co.rotation_euler=(math.pi/2,0,0)
        for a in angs:
            pv.rotation_euler=(0,0,math.radians(a)); S.render.filepath=out+'.t.png'; bpy.ops.render.render(write_still=True); ims.append(Image.open(out+'.t.png').convert('RGB'))
        bpy.data.objects.remove(o)
    n=len(ims); s=Image.new('RGB',(W*n,H)); [s.paste(i,(k*W,0)) for k,i in enumerate(ims)]; s.save(out)
