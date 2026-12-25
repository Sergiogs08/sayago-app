import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { num } from '../dominio/fechas.ts'
import { NOMBRE_JUNTA, PUNTOS, patronDe, resume, Seguidor, type Repe } from '../dominio/repes.ts'
import type { Ejercicio } from '../dominio/tipos.ts'
import { motor } from '../escena/motor.ts'
import { leerPref } from '../ui/contexto.tsx'
import { Trazo } from '../ui/iconos.tsx'
import { sonar } from '../ui/sonido.ts'
import { Pintor } from './dibujo.ts'
import { abrirOjo, aligera, mira, type Vista } from './ojo.ts'
import { Barras } from './Barras.tsx'

type Fase = 'carga' | 'busca' | 'listo' | 'cuenta' | 'fin' | 'fallo'
const seg = (s: number) => num(s, 1) + ' s'
/** Lo medido, en frases que se pueden enviar tal cual */
export function enTexto(id: string, rs: Repe[]): string {
  const r = resume(id, rs), [, a, b] = patronDe(id)!; if (!r) return ''
  return [`${r.n} ${r.n === 1 ? 'repetición' : 'repeticiones'}.`, `Recorrido medio, ${Math.round(r.g)}°; el de la técnica, ${Math.abs(b - a)}°.`, r.n > 3 && `Subida: ${seg(r.primera)} al empezar y ${seg(r.ultima)} la última.`].filter(Boolean).join(' ')
}
/** El detector se cuelga con anchos que no son múltiplos de 4, como los 270 de una cámara vertical 9:16 */
const medidas = (w: number, h: number) => [Math.max(32, Math.round(w / 16) * 16), Math.max(32, Math.round(h / 16) * 16)] as const
let conVoz: boolean | null = null
const di = (t: string) => { try { if (!conVoz || !('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; u.rate = 1.15; speechSynthesis.speak(u) } catch { /* sin voz: queda el sonido */ } }

/** La cámara cuenta. Con `src`, en vez de la cámara mira un vídeo ya grabado. Nada de lo que ve se guarda ni se envía. */
export default function Camara({ ej, src, usar, boton, cerrar }: { ej: Ejercicio; src?: string; /** qué se hace con lo contado */ usar?: (rs: Repe[]) => void; boton: (n: number) => string; cerrar: () => void }) {
  const caja = useRef<HTMLDialogElement>(null), v = useRef<HTMLVideoElement>(null), atras = useRef<HTMLCanvasElement>(null), delante = useRef<HTMLCanvasElement>(null), tubo = useRef<HTMLDivElement>(null), salir = useRef(cerrar); salir.current = cerrar
  const [fase, ponFase] = useState<Fase>('carga'), [av, ponAv] = useState(0), [cara, ponCara] = useState<'user' | 'environment'>('user'), [rs, ponRs] = useState<Repe[]>([]), [cuenta, ponC] = useState(3), [error, ponE] = useState(''), [voz, ponVoz] = useState(() => conVoz ??= leerPref().sonido), [vuelta, ponV] = useState(0)
  const f = useRef(fase); f.current = fase; const [junta] = patronDe(ej.id)!, lado = junta === 'h' ? 'de frente' : 'de lado', n = rs.length, res = fase === 'fin' ? resume(ej.id, rs) : null, total = res?.n ?? n
  useLayoutEffect(() => { const d = caja.current!; if (!d.open) d.showModal(); motor.duerme(true); if (!motor.quieto) d.animate({ clipPath: ['inset(46% 12% 34% 12% round 18px)', 'inset(0 0 0 0 round 0px)'] }, { duration: 520, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }); return () => { d.close(); motor.duerme(false); try { speechSynthesis.cancel() } catch { /* sin voz */ } } }, [])
  useEffect(() => {
    let vivo = true, s: MediaStream | null = null, h = 0, ojo: PoseLandmarker | null = null, ult = -1, visto = 0, desde = 0, golpe = 0, lentos = 0, nadie = 0, malas = 0, cont = new Seguidor(ej.id), nT = 0
    const q = v.current!, foto = document.createElement('canvas'), pintor = new Pintor(atras.current!, delante.current!, junta, ej.primarios[0]!), pasa = (x: Fase) => { f.current = x; ponFase(x) }
    ponRs([]); pasa('carga')
    const acaba = () => { if (f.current !== 'cuenta') return; pasa('fin'); ponRs([...cont.repes]); sonar('ejercicio'); q.pause(); const r = resume(ej.id, cont.repes); if (r) di(`${r.n}. Serie terminada`) }; fin.current = acaba
    const pinta = () => {
      h = requestAnimationFrame(pinta); if (!ojo || q.readyState < 2 || f.current === 'fin') return; const t = src ? q.currentTime : performance.now() / 1000; if (src ? t === ult : q.currentTime === ult) return; ult = q.currentTime
      const k = Math.min(1, 480 / Math.max(q.videoWidth, q.videoHeight)), [w, al] = medidas(q.videoWidth * k, q.videoHeight * k); if (foto.width !== w || foto.height !== al) { foto.width = w; foto.height = al } foto.getContext('2d')!.drawImage(q, 0, 0, w, al)
      const t0 = performance.now(); let z: Vista | null = null; try { z = mira(ojo, foto) } catch { if (++malas > 4) { ponE('El detector se ha parado en este dispositivo. Apunta la serie a mano.'); ojo = null; return pasa('fallo') } } const tarda = performance.now() - t0; lentos = lentos * 0.9 + tarda * 0.1; if (++nT > 25 && lentos > 320 && !src) aligera(ojo)
      const bien = !!z && PUNTOS[junta].some((p) => p.every((i) => (z!.p[i]!.visibility ?? 1) > 0.55 && z!.p[i]!.x > 0.01 && z!.p[i]!.x < 0.99 && z!.p[i]!.y > 0.01 && z!.p[i]!.y < 0.995))
      if (f.current === 'busca') { if (!bien) visto = 0; else if (!visto) visto = t; else if (t - visto > 0.9) { pasa('listo'); ponC(3); sonar('cuenta') } }
      if (f.current === 'cuenta') {
        if (!desde) desde = t; const r = z && cont.mete(t, z.w)
        if (r) { golpe = 1; const m = cont.repes.length; ponRs([...cont.repes]); sonar('serie', Math.min(10, m - 1)); di(String(m)) }
        // La serie acaba sola: quieto un rato, o fuera de la imagen
        nadie = bien ? 0 : nadie || t; if (!src && cont.repes.length && (t - Math.max(cont.movido, cont.repes.at(-1)!.t) > 6 || (nadie && t - nadie > 3.5))) return acaba()
      }
      golpe *= 0.88; const p = f.current === 'cuenta' ? Math.max(0, Math.min(1.12, cont.p)) : 0; tubo.current?.style.setProperty('--p', p.toFixed(3)); pintor.pinta(q, foto, z, { p, golpe, espejo: !src && cara === 'user', t, grados: 0 })
    }
    void (async () => {
      const oj = abrirOjo((k) => { if (vivo) ponAv(k) })
      try {
        if (src) { if (!src.startsWith('blob:')) q.crossOrigin = 'anonymous'; q.src = src; q.muted = true; q.load() }
        else { if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotFoundError' }); s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cara, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } }); if (!vivo) return s.getTracks().forEach((t) => t.stop()); q.srcObject = s; await q.play().catch(() => {}) }
      } catch (e) { oj.catch(() => {}); if (vivo) { ponE((e as Error).name === 'NotFoundError' ? 'Este dispositivo no tiene cámara.' : 'SAYAGO no tiene permiso para usar la cámara. Dáselo en los ajustes del navegador y vuelve a entrar.'); pasa('fallo') } return }
      try { ojo = await oj } catch { if (vivo) { ponE('No se ha podido descargar el detector. Hace falta conexión la primera vez.'); pasa('fallo') } return }
      if (!vivo) return; if (src) { cont = new Seguidor(ej.id); q.onended = acaba; pasa('cuenta'); await q.play().catch(() => {}) } else pasa('busca'); pinta()
    })()
    return () => { vivo = false; cancelAnimationFrame(h); s?.getTracks().forEach((t) => t.stop()); q.onended = null; q.srcObject = null; if (src) { q.removeAttribute('src'); q.load() } }
  }, [cara, src, vuelta]) // eslint-disable-line
  const fin = useRef(() => {})
  useEffect(() => { if (fase !== 'listo') return; di(cuenta ? String(cuenta) : 'Ya'); const h = setTimeout(() => { if (cuenta > 1) { ponC(cuenta - 1); sonar('cuenta') } else { sonar('marca'); di('Ya'); ponFase('cuenta') } }, 1000); return () => clearTimeout(h) }, [fase, cuenta])
  const cifra = fase === 'listo' ? cuenta : fase === 'cuenta' || fase === 'fin' ? total : null
  const dice = fase === 'carga' ? (av < 1 ? 'Preparando el detector. Solo tarda la primera vez.' : 'Encendiendo') : fase === 'busca' ? `Apoya el móvil y ponte ${lado}, con el cuerpo entero dentro` : fase === 'listo' ? 'Te veo. Colócate' : fase === 'cuenta' ? src ? 'Mirando el vídeo' : (n ? 'Al parar, la serie se cierra sola' : 'Cuando quieras') : ''
  return (
    <dialog ref={caja} className={'ojo ' + fase} aria-label={`Contar ${ej.nombre} con la cámara`} onCancel={(e) => { e.preventDefault(); cerrar() }}>
      <video ref={v} playsInline muted aria-hidden="true" /><canvas ref={atras} aria-hidden="true" />
      {cifra !== null && <b key={fase === 'listo' ? 'l' + cuenta : 'n' + total} className={'ojo-cifra' + (cifra > 9 ? ' dos' : cifra ? '' : ' cero')} role="status" aria-label={fase === 'listo' ? String(cuenta) : `${total} repeticiones`}>{cifra}</b>}
      <canvas ref={delante} aria-hidden="true" /><i className="ojo-sombra" />
      <header><button type="button" className="boton redondo" aria-label="Cerrar la cámara" onClick={cerrar}><Trazo n="cerrar" /></button><h2>{ej.nombre}</h2><span className="fila" style={{ gap: 6 }}>
        <button type="button" className="boton redondo" aria-label="Contar en voz alta" aria-pressed={voz} onClick={() => { conVoz = !voz; ponVoz(!voz) }}><Trazo n={voz ? 'voz' : 'mudo'} /></button>{!src && <button type="button" className="boton redondo" aria-label="Girar la cámara" onClick={() => ponCara(cara === 'user' ? 'environment' : 'user')}><Trazo n="girar" /></button>}</span></header>
      {fase === 'cuenta' && <div ref={tubo} className="ojo-tubo" role="img" aria-label={`Recorrido de ${NOMBRE_JUNTA[junta]} frente al de la técnica`}><i /><span>Técnica</span></div>}
      <footer>
        {fase === 'fallo' ? <div className="ojo-losa pila"><p className="error" role="alert">{error}</p><button type="button" className="boton lleno" onClick={cerrar}>Volver</button></div>
          : fase === 'fin' ? <div className="ojo-losa pila">{res ? <><Barras rs={rs} esp={Math.abs(patronDe(ej.id)![2] - patronDe(ej.id)![1])} />
            <dl><div><dt>Recorrido medio</dt><dd>{Math.round(res.g)}°</dd><dd>La técnica, {Math.abs(patronDe(ej.id)![2] - patronDe(ej.id)![1])}°</dd></div>{res.n > 3 && <div><dt>Última subida</dt><dd>{seg(res.ultima)}</dd><dd>Al empezar, {seg(res.primera)}</dd></div>}</dl>{res.corta < 0.8 && <p className="chica suave">La más corta se quedó en el {Math.round(res.corta * 100)} % de tu recorrido.</p>}
            {usar && <button type="button" className="boton principal lleno" onClick={() => usar(rs)}>{boton(res.n)}</button>}</> : <p>No he visto ninguna repetición completa. Prueba {lado}, con más luz y el cuerpo entero dentro.</p>}
            <button type="button" className="boton lleno" onClick={() => ponV(vuelta + 1)}>Contar otra vez</button><p className="chica suave">Es una medida aproximada. El vídeo no se {src ? 'envía a ningún sitio' : 'guarda ni sale del móvil'}.</p></div>
          : <>{n > 0 && <Barras rs={rs} esp={Math.abs(patronDe(ej.id)![2] - patronDe(ej.id)![1])} />}<p>{dice}</p>{fase === 'carga' && <i className="ojo-carga" style={{ ['--p' as string]: av }} />}{fase === 'cuenta' && n > 0 && <button type="button" className="boton lleno" onClick={() => fin.current()}>Terminar la serie</button>}</>}
      </footer>
    </dialog>
  )
}
