/** Perfil facial para la topología 19. Coordenadas de reposo en decímetros.
 * El mismo desplazamiento actúa en la pasada de sombras y en la visible.
 * Se conservan las coordenadas originales para texturas y gestos. */
export const forma = `
float zona(vec2 d,vec2 ancho){vec2 q=d/ancho;return exp(-dot(q,q));}
vec3 retrato(vec3 p){
  if(p.y<7.1 || abs(p.x)>1.1) return p;
  float x=abs(p.x), y=p.y, z=p.z;
  float frente=smoothstep(.55,1.26,z);
  float menton=zona(vec2(x,y-7.4),vec2(.39,.25))*frente;
  float mandibula=zona(vec2(x-.46,y-7.6),vec2(.25,.36))*smoothstep(.2,.8,z);
  float nariz=zona(vec2(x,y-8.19),vec2(.19,.24))*frente;
  float ojos=zona(vec2(x-.313,y-8.44),vec2(.235,.17))*frente;
  float labios=zona(vec2(x,y-7.765),vec2(.32,.145))*frente;
  float sien=smoothstep(8.65,9.34,y);
  float fleco=sien*smoothstep(.82,1.55,z);
  p.x*=1.+.046*mandibula-.051*menton-.055*nariz+.051*labios+.059*ojos-.05*sien;
  p.y+=.023*menton-.018*mandibula-.042*nariz+.010*labios+.027*ojos;
  p.y+=.035*zona(vec2(x-.26,y-7.75),vec2(.115,.12))*frente;
  p.y+=.018*zona(vec2(x-.31,y-8.67),vec2(.17,.085))*frente;
  p.y+=-.045*(y-8.44)*ojos+.10*(y-7.77)*labios+.065*fleco;
  p.z+=.078*menton+.031*mandibula+.017*nariz+.059*ojos+.021*labios-.19*fleco;
  return p;
}`

/** Tintes en luz lineal, con bordes suaves para que no parpadeen al alejar la cámara. */
export const pigmento = `
  if(vR.y>7.12 && vR.z>.25){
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
    c*=mix(vec3(1.),vec3(1.15,.96,.80),pelo*smoothstep(8.42,8.86,y));
    c=mix(c,c*vec3(.55,.54,.51),pelo*smoothstep(.53,1.1,vR.z)*smoothstep(8.55,9.12,y));
  }
`
