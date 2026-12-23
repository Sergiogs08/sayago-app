import * as THREE from 'three'
import { RELIEVE, RUIDO } from './glsl.ts'

interface Superficie { color: string; rugosidad: number; metal?: number; escala?: number; contraste?: number; relieve?: number; /** GLSL extra: puede modificar `col`, `rug` y `alt` usando `P` (posición local en metros) */ extra?: string; uniforms?: Record<string, { value: unknown }>; emision?: string }
let n = 0
/** Material sólido con grano procedural: piedra, hierro, caucho… sin texturas que descargar */
export function superficie({ color, rugosidad, metal = 0, escala = 3, contraste = 0.3, relieve = 0.004, extra = '', uniforms = {}, emision }: Superficie) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rugosidad, metalness: metal, ...(emision && { emissive: emision }) })
  const f = (x: number) => x.toFixed(5)
  const decl = Object.entries(uniforms).map(([k, u]) => `uniform ${typeof u.value === 'number' ? 'float' : u.value instanceof THREE.Vector2 ? 'vec2' : u.value instanceof THREE.Vector4 ? 'vec4' : 'vec3'} ${k};`).join('')
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNo=normal;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP;varying vec3 vNo;${decl}${RUIDO}${RELIEVE}float gAlt;float gRug;vec3 gEmi;`)
      .replace('#include <color_fragment>', `vec3 P=vP;float grano=fbm(P*${f(escala)});float alt=grano;float rug=${f(rugosidad)}+(grano-.5)*.25;vec3 col=diffuseColor.rgb*(1.+(grano-.5)*${f(contraste * 2)});gEmi=vec3(0.);
${extra}
diffuseColor.rgb=col;gAlt=alt;gRug=rug;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRug,.04,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=relieve(normal,-vViewPosition,gAlt,${f(relieve)});`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gEmi;')
  }
  const clave = `sup-${extra ? n++ : ''}-${escala}-${contraste}-${relieve}-${rugosidad}`
  m.customProgramCacheKey = () => clave
  return m
}
export const ORO = '#b8924c'
export const oro = () => new THREE.MeshStandardMaterial({ color: ORO, metalness: 0.95, roughness: 0.38 })

/** Haz de luz visible en el aire */
export function haz(radio: number, alto: number, color: string, fuerza = 0.2) {
  const g = new THREE.CylinderGeometry(radio * 0.12, radio, alto, 40, 1, true)
  g.translate(0, -alto / 2, 0)
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: new THREE.Color(color) }, uF: { value: fuerza }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vN,vV;varying float y;varying vec3 vW;void main(){y=uv.y;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 p=viewMatrix*w;vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 vN,vV;varying float y;varying vec3 vW;uniform vec3 uC;uniform float uF,uT;${RUIDO}void main(){float b=pow(abs(dot(normalize(vN),normalize(vV))),2.2);float n=.55+.9*ruido(vW*1.6+vec3(0.,-uT*.12,uT*.05));gl_FragColor=vec4(uC,b*uF*n*smoothstep(0.,.35,y)*(.35+.65*y));}`,
  })
  return new THREE.Mesh(g, m)
}
export function polvo(cantidad: number, caja: [number, number, number], color: string, tam = 0.012) {
  const p = new Float32Array(cantidad * 3)
  for (let i = 0; i < cantidad; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = (Math.random() - 0.5) * caja[k]
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3))
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color) }, uS: { value: tam }, uH: { value: 800 } },
    vertexShader: 'uniform float uT,uS,uH;varying float a;void main(){vec3 p=position;p.y+=sin(uT*.21+position.x*9.)*.09;p.x+=sin(uT*.17+position.z*7.)*.09;vec4 v=modelViewMatrix*vec4(p,1.);a=.35+.65*fract(position.x*91.7);gl_PointSize=min(uS*uH/-v.z,9.);a*=smoothstep(.25,.9,-v.z);gl_Position=projectionMatrix*v;}',
    fragmentShader: 'uniform vec3 uC;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(uC,a*.5*smoothstep(.5,.08,d));}',
  })
  const o = new THREE.Points(g, m)
  o.frustumCulled = false
  return o
}
