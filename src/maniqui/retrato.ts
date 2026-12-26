/** Perfil facial para la topología 19. Coordenadas de reposo en decímetros.
 * El mismo desplazamiento actúa en la pasada de sombras y en la visible.
 * Se conservan las coordenadas originales para texturas y gestos. */
export const forma = `
float zona(vec2 d,vec2 ancho){vec2 q=d/ancho;return exp(-dot(q,q));}
vec3 retrato(vec3 p){
  // Refuerzos suaves sobre la superficie de reposo, sin trasladar articulaciones ni agarres.
  if(p.y<7.1){
    float lateral=abs(p.x);
    if(p.y>2. && lateral<3.){
      float hombro=zona(vec2(lateral-2.27,p.y-5.92),vec2(.52,.56));
      float dorsal=zona(vec2(lateral-1.42,p.y-4.39),vec2(.40,1.04));
      p.x+=sign(p.x)*(.055*hombro+.043*dorsal)*smoothstep(.2,.8,lateral);
      p.y+=.036*hombro;
      p.z+=.039*zona(vec2(lateral-.87,p.y-5.58),vec2(.72,.42))*smoothstep(.6,1.35,p.z);
    }
    return p;
  }
  if(abs(p.x)>1.1) return p;
  float x=abs(p.x), y=p.y, z=p.z;
  float frente=smoothstep(.55,1.26,z);
  float menton=zona(vec2(x,y-7.4),vec2(.39,.25))*frente;
  float mandibula=zona(vec2(x-.46,y-7.6),vec2(.25,.36))*smoothstep(.2,.8,z);
  float nariz=zona(vec2(x,y-8.19),vec2(.19,.24))*frente;
  float ojos=zona(vec2(x-.313,y-8.44),vec2(.235,.17))*frente;
  float labios=zona(vec2(x,y-7.765),vec2(.32,.145))*frente;
  float sien=smoothstep(8.65,9.34,y);
  float fleco=sien*smoothstep(.82,1.55,z);
  p.y-=.114*smoothstep(9.05,9.87,y);
  p.x*=1.+.012*mandibula-.078*menton-.049*nariz+.079*labios+.025*ojos-.05*sien;
  p.y+=.023*menton-.018*mandibula-.042*nariz+.010*labios+.025*ojos;
  p.y+=.035*zona(vec2(x-.26,y-7.75),vec2(.115,.12))*frente;
  p.y+=.018*zona(vec2(x-.31,y-8.67),vec2(.17,.085))*frente;
  p.y+=-.048*(y-8.44)*ojos+.10*(y-7.77)*labios+.036*fleco;
  p.z+=.078*menton+.031*mandibula+.003*nariz+.025*ojos+.021*labios-.28*fleco;
  return p;
}`

/** Tintes en luz lineal, con bordes suaves para que no parpadeen al alejar la cámara. */
export const pigmento = `
  if(vR.y>5.45){
    c*=mix(vec3(1.),vec3(1.23,.97,.78),smoothstep(5.45,7.94,vR.y)*(1.-smoothstep(8.42,8.9,vR.y)));
  }
  if(vR.y>7.12){
    float cabello=smoothstep(7.48,8.98,vR.y-.54*smoothstep(-.1,.38,vR.z))*(1.-smoothstep(.60,1.09,vR.z));
    c=mix(c,c*vec3(.40,.30,.23)+vec3(.009,.005,.002),cabello);
    if(vR.z>.25){
    vec2 f=vec2(abs(vR.x),vR.y);
    float ax=f.x, y=f.y, frente=smoothstep(.78,1.21,vR.z);
    float pielCara=frente*(1.-pelo)*smoothstep(7.14,7.36,y);
    float arco=8.655+.046*exp(-pow(abs(ax-.39)/.14,2.))-.095*smoothstep(.44,.57,ax);
    float ceja=(1.-smoothstep(.034,.079,abs(y-arco)+.035*smoothstep(.31,.53,ax)))*smoothstep(.09,.17,ax)*(1.-smoothstep(.46,.555,ax))*pielCara;
    float mandibula=1.-smoothstep(7.37,7.72,y-.39*smoothstep(.29,.70,ax));
    mandibula=max(mandibula,.65*smoothstep(.51,.68,ax)*(1.-smoothstep(7.87,8.35,y)));
    float bigote=(1.-smoothstep(.03,.094,abs(y-7.93+.09*smoothstep(.07,.30,ax))))*(1.-smoothstep(.2,.31,ax));
    float barba=smoothstep(7.14,7.32,y)*max(mandibula,bigote)*smoothstep(.34,.99,vR.z)*(1.-smoothstep(.70,.78,ax));
    float iris=1.-smoothstep(.037,.061,length(f-vec2(.318,8.435)));
    float boca=(1.-smoothstep(.036,.104,abs(y-7.765)+.065*smoothstep(.10,.29,ax)))*(1.-smoothstep(.18,.30,ax));
    c=mix(c,c*.65+vec3(.056,.05,.045),pielCara*.82);
    c=mix(c,c*vec3(1.05,1.,.96),frente);
    c*=mix(vec3(1.),vec3(1.04,.74,.72),boca*frente);
    c=mix(c,c*vec3(.39,.31,.26)+vec3(.008,.005,.003),barba*(.47+.40*su));
    c=mix(c,c*vec3(.18,.13,.09),ceja*(.84+.28*su));
    c=mix(c,c*vec3(.45,.66,.85),iris*frente);
    c+=vec3(.35)*frente*(1.-smoothstep(.004,.012,length(vec2(vR.x+.014-sign(vR.x)*.318,y-8.449))));
    c*=mix(vec3(1.),vec3(1.14,.99,.86),pelo*smoothstep(8.42,8.86,y));
    c=mix(c,c*vec3(.53,.50,.47),pelo*smoothstep(.53,1.1,vR.z)*smoothstep(8.55,9.12,y));
    if(uPersonal>.5){
      // Proyección frontal corregida en los puntos de referencia de ojos, nariz, boca y mentón.
      float x=vR.x;
      float yd=8.435-y;
      float fy=291.+yd*338.+13.*exp(-pow(abs(yd-.26)/.14,2.))+3.*x;
      float fx=275.+x*(332.-33.*smoothstep(.42,.82,ax))+3.*yd;
      float borde=189.-56.*smoothstep(455.,580.,fy)-89.*smoothstep(564.,676.,fy);
      float recorte=1.-smoothstep(borde-38.,borde+6.,abs(fx-272.));
      fy=min(fy,673.);
      float salto=max(0.,abs(fx-272.)-borde+32.);
      fx-=sign(fx-272.)*salto*.82;
      fx=clamp(fx,272.-borde,272.+borde);
      vec2 frontal=vec2(clamp(fx,12.,532.),clamp(fy,5.,710.));
      float ly=clamp(172.+yd*301.,92.,532.);
      float lx=clamp(470.+(vR.z-1.72)*310.,85.,349.+64.*smoothstep(193.,303.,ly));
      float basePerfil=399.+.31*lx;
      float recortePerfil=1.-smoothstep(basePerfil-40.,basePerfil+4.,ly);
      ly-=max(0.,ly-basePerfil+42.)*.69;
      ly=min(ly,basePerfil-6.);
      vec2 lateral=vec2(544.+lx,ly);
      vec3 aFrente=texture(uCara,frontal/vec2(1024.,720.)).rgb;
      vec3 aPerfil=texture(uCara,lateral/vec2(1024.,720.)).rgb;
      float lado=max(1.-recorte,max(smoothstep(.43,.64,ax),smoothstep(.19,.42,ax)*(1.-smoothstep(7.46,7.85,y))));
      vec3 albedo=mix(aFrente,aPerfil,lado);
      float masc=smoothstep(7.23,7.36,y)*(1.-smoothstep(8.94,9.12,y))*smoothstep(.50,1.01,vR.z)*(1.-smoothstep(.63,.78,ax));
      float ojera=(1.-smoothstep(.09,.17,abs(y-8.435)))*(1.-smoothstep(.14,.20,abs(ax-.317)));
      float perfil=1.-smoothstep(.61,.76,ax);
      float fotoluz=clamp(dot(c,vec3(.30,.60,.10)),.018,.47);
      float gris=dot(albedo,vec3(.26,.65,.09));
      vec3 base=mix(vec3(gris),albedo,.48);
      vec3 caraFoto=base*(.53+.47*smoothstep(.04,.44,fotoluz))+.006;
      float mascara=masc*(1.-lado*(1.-recortePerfil))*(1.-smoothstep(637.,673.,fy)) *(1.-smoothstep(.12,.72,uGes.y)*ojera)*(1.-smoothstep(.06,.68,pelo)*smoothstep(8.8,9.05,y));
      float barbaCorta=(1.-smoothstep(7.32,7.66,y-.21*smoothstep(.22,.63,ax)));
      caraFoto*=1.-barbaCorta*.21;

      c=mix(c,caraFoto,mascara*(.67+.29*perfil)*(1.-.23*barbaCorta));
    }
    }
  }
`

/** La textura se integra solo si existe durante la compilación. */
export async function textura(version: string): Promise<ImageBitmap | null> {
  const opcional = import.meta.glob<string>('./personal19.webp', { eager:true, query:'?url', import:'default' })
  const ruta = opcional['./personal19.webp']
  if (version !== '19' || !ruta) return null
  try {
    const respuesta = await fetch(ruta)
    if (!respuesta.ok) return null
    return await createImageBitmap(await respuesta.blob(), { colorSpaceConversion:'none', premultiplyAlpha:'none' })
  } catch { return null }
}
