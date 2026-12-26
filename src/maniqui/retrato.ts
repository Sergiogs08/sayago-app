/** Atleta genérico para la malla 19. Coordenadas de reposo en decímetros.
 * La silueta se aplica antes del esqueleto en la imagen y la sombra.
 * Las coordenadas de la piel y los puntos de contacto siguen en su espacio original. */
export const forma = `
float zona(vec2 d,vec2 ancho){vec2 q=d/ancho;return exp(-dot(q,q));}
vec3 retrato(vec3 p){
  float x=abs(p.x), y=p.y, z=p.z;
  if(y>7.){
    float cabeza=smoothstep(7.,7.65,y);
    // Perfil neutro, pelo corto, mandíbula menos angulosa.
    p.x*=1.-.044*cabeza;
    p.y-=.245*smoothstep(8.99,9.98,y);
    p.z-=.32*smoothstep(8.76,9.6,y)*smoothstep(.65,1.58,z);
    p.z-=.052*smoothstep(1.38,1.7,z)*cabeza;
  } else if(y>1.55 && x<4.2){
    float borde=smoothstep(1.55,2.3,y)*(1.-smoothstep(6.52,7.,y));
    float tronco=1.-smoothstep(1.63,2.1,x);
    float pecho=zona(vec2(x-.88,y-5.31),vec2(.91,.83))*smoothstep(.45,1.52,z);
    float ala=zona(vec2(x-1.42,y-4.45),vec2(.58,1.02))*(1.-smoothstep(.12,1.1,z));
    float cintura=zona(vec2(x-1.28,y-2.69),vec2(.61,.72));
    p.x+=sign(p.x)*borde*tronco*(.148*ala-.044*cintura);
    p.x-=.073*p.x*borde*pecho;
    p.y+=.105*borde*pecho*(5.72-y);
    p.z-=borde*tronco*(.145*pecho+.065*ala);
    // Deltoides y brazo en sus ejes locales, sin desplazar el codo.
    float deltoide=zona(vec2(x-2.16,y-5.86),vec2(.64,.62));
    float u=.7071*(x-1.87-y+5.88), v=.7071*(x-1.87+y-5.88);
    float brazo=zona(vec2(u-1.48,v),vec2(.84,1.06))*smoothstep(1.83,2.4,x)*(1.-smoothstep(2.1,2.68,u));
    float radial=.184*brazo*v;
    float corte=borde*(1.-smoothstep(3.82,4.2,x));
    p.x+=sign(p.x)*corte*(.162*deltoide+radial);
    p.y+=corte*(.097*deltoide+radial);
    p.z+=corte*(z-.19)*(.23*brazo+.105*deltoide);
  } else if(y<=1.55 && y> -6.5 && x<3.){
    // Transiciones suaves a través del pantalón. Se mantiene la rótula libre.
    float muslo=(1.-smoothstep(2.45,3.,x))*smoothstep(-3.,-1.81,y)*(1.-smoothstep(-.44,1.34,y));
    float eje=1.03-.13*y;
    float exterior=smoothstep(eje-.25,eje+.58,x);
    p.x+=sign(p.x)*muslo*(x-eje)*(.048+.084*exterior);
    p.z+=muslo*(z-.21)*.084;
    float gemelo=smoothstep(-6.5,-5.1,y)*(1.-smoothstep(-4.75,-3.29,y));
    p.x+=sign(p.x)*gemelo*(x-(1.44-.126*(y+3.06)))*.061;
    p.z+=gemelo*(z-.28)*.083;
  }
  return p;
}`

/** Acabado de grafito sobre la escultura base, sin mapas faciales externos. */
export const pigmento = `
  if(vR.y>7.){
    float mechon=smoothstep(8.59,9.15,vR.y);
    c*=1.-.43*pelo*mechon;
    float faz=smoothstep(.78,1.24,vR.z)*(1.-pelo)*smoothstep(7.08,7.47,vR.y);
    c=mix(c,c*.83+vec3(.024,.022,.021),faz);
    vec2 ojo=vec2(abs(vR.x)-.318,vR.y-8.435);
    float pupila=1.-smoothstep(.037,.067,length(ojo));
    c*=1.-.62*pupila*faz*(1.-smoothstep(.1,.55,uGes.y));
    c+=vec3(.14)*faz*(1.-smoothstep(.004,.015,length(ojo-vec2(-.015,.014))))*(1.-smoothstep(.05,.42,uGes.y));
  }
`
