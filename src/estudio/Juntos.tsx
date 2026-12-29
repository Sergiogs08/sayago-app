import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'wouter'
import { nuevoId } from '../datos/almacen.ts'
import { corta } from '../dominio/fechas.ts'
import { aplica, deshacerLoMio, diferencia, lugar, manda, RITMOS, soloNuevo, type Cambio, type Lugar } from '../dominio/juntos.ts'
import { ENTERA, type Anotador } from '../dominio/pista.ts'
import type { Figura, Toma } from '../dominio/tipos.ts'
import { trazosBuenos } from '../dominio/validar.ts'
import { useMarco, useSujeto } from '../ui/contexto.tsx'
import { useDespierta } from '../ui/despierta.ts'
import { Trazo } from '../ui/iconos.tsx'
import { Dialogo } from '../ui/piezas.tsx'
import { correccionNueva } from './acciones.ts'
import { Escenario, tiempo, useArchivo, useMesa } from './Escenario.tsx'
import { Habla } from './habla.ts'
import { useSala } from './Esperan.tsx'
import type { Otro, Sala } from './sala.ts'
import { Escribir, Estilo, useRueda, useSolo, useTrazos, Utiles, UTILES } from './taller.tsx'

type T = Toma & { id: string }
/** Solo con cuentas de verdad: en la demostración no hay nadie al otro lado */
export const puedeJuntos = (modo: string, t: Toma) => modo === 'servidor' && !!t.lista && !t.sinVideo
/** Ver una serie juntos. El vídeo se mueve, se amplía y se dibuja a la vez en los dos aparatos. */
export function Juntos({ tomaId }: { tomaId: string }) {
  const { x, base } = useSujeto(), [, ir] = useLocation(), t = x.tomas.find((q) => q.id === tomaId), s = useSala(x.id, !!t && !t.sinVideo); useSolo()
  if (!t || t.sinVideo) return createPortal(<main className="estudio"><div className="estudio-nada"><p>{t ? 'El vídeo de esta serie se liberó para ahorrar espacio.' : 'Este vídeo ya no está.'}</p><button type="button" className="boton" onClick={() => ir(`${base}/tecnica`)}>Volver a la técnica</button></div></main>, document.body)
  return s ? <Dentro key={t.id} t={t} s={s} /> : null
}

const NADA: Lugar = { k: 0, de: '', coach: false, pos: 0, anda: false, ritmo: 1, vista: ENTERA }
function Dentro({ t, s }: { t: T; s: Sala }) {
  const { d, x, base, soyPreparador } = useSujeto(), { avisar } = useMarco(), [, ir] = useLocation(), ej = d.ejercicios.get(t.ejercicioId), nom = soyPreparador ? x.ficha.nombre.split(' ')[0]! : 'Tu preparador'
  const a = useArchivo(t.archivo.ruta), { m, hay, pon, pinta } = useMesa(), nadie = useRef<Anotador | null>(null), [fs, ponFs] = useState<Figura[]>([]), lista = useRef(fs), [ritmo, ponRitmo] = useState(1), [sale, ponSale] = useState(false), [avisado, ponAv] = useState(false), [pideVoz, ponPide] = useState(false)
  const ajenas = useRef(new Set<string>()), quitadas = useRef(new Set<string>()), hay1 = useRef<Lugar>(NADA), aplicando = useRef(false), cola = useRef<{ fig: Map<string, Figura | null>; h: number }>({ fig: new Map(), h: 0 }), deshace = useRef(false), ultimo = useRef(0), suelto = useRef(0)
  const o: Otro | null = s.otro, aqui = !!o && o.toma === t.id; useDespierta(true)

  // ——— Trazos: viaja solo lo que cambia ———
  const suelta = useCallback(() => { const c = cola.current; clearTimeout(c.h); c.h = 0; if (!c.fig.size) return; s.di('fig', { pon: [...c.fig.values()].filter(Boolean), quita: [...c.fig].filter(([, f]) => !f).map(([id]) => id) }); c.fig.clear() }, [s])
  const figuras = useCallback((n: Figura[]) => { lista.current = n; ponFs(n) }, [])
  const cambia = useCallback((n: Figura[]) => {
    const nuevas = deshace.current ? deshacerLoMio(lista.current, n, ajenas.current) : n, c = diferencia(lista.current, nuevas), q = cola.current; figuras(nuevas)
    for (const f of c.pon) { ajenas.current.delete(f.id); quitadas.current.delete(f.id); q.fig.set(f.id, f) } for (const id of c.quita) { quitadas.current.add(id); q.fig.set(id, null) }
    if (!q.h) q.h = window.setTimeout(suelta, 90) // arrastrar un trazo no puede mandar sesenta mensajes por segundo
  }, [figuras, suelta])
  const z = useTrazos(m, { activo: !!a.url, figuras: fs, cambia, pos: () => m.current?.pos ?? 0, g: null, an: nadie, para: () => m.current?.para() })
  const conMio = (f: () => void) => { deshace.current = true; try { f() } finally { deshace.current = false } }, mia = { ...z, deshacer: () => conMio(z.deshacer), rehacer: () => conMio(z.rehacer) }
  useEffect(() => { const q = m.current; if (!q) return; q.figuras = fs; q.elegida = z.elegida; q.ritmo = ritmo; q.pide() }, [fs, z.elegida, ritmo, hay]) // eslint-disable-line

  // ——— Dónde está el vídeo ———
  const mandaLugar = useCallback(() => { clearTimeout(suelto.current); suelto.current = 0; ultimo.current = performance.now(); const l = hay1.current; if (l.k) s.di('lugar', { l }) }, [s])
  const mira = useCallback(() => {
    const q = m.current; if (!q || aplicando.current || !q.dur) return; const l = hay1.current, v = q.vista, w = l.vista
    if (q.marcha === l.anda && q.ritmo === l.ritmo && v.z === w.z && v.x === w.x && v.y === w.y && (q.marcha || Math.abs(q.pos - l.pos) < 0.003)) return
    hay1.current = { k: l.k + 1, de: s.sesion, coach: soyPreparador, pos: q.pos, anda: q.marcha, ritmo: q.ritmo, vista: v }
    if (q.marcha !== l.anda || performance.now() - ultimo.current > 90) mandaLugar(); else if (!suelto.current) suelto.current = window.setTimeout(mandaLugar, 90)
  }, [s, soyPreparador, mandaLugar]) // eslint-disable-line
  const coloca = useCallback((l: Lugar) => {
    const q = m.current; if (!q) return; aplicando.current = true; ponRitmo(l.ritmo); q.ritmo = l.ritmo; q.aVista(l.vista)
    if (!l.anda) q.ir(l.pos); else if (!q.marcha || Math.abs(q.pos - l.pos) > 0.25 * Math.max(1, l.ritmo)) { q.ir(l.pos); q.anda() }
    hay1.current = l.anda ? l : { ...l, pos: q.dur ? q.pos : l.pos }; aplicando.current = false; q.pide()
  }, []) // eslint-disable-line
  useEffect(() => { const q = m.current; if (!q) return; q.alCambiar = () => { mira(); pinta() }; const listo = () => coloca(hay1.current); q.a.v.addEventListener('loadeddata', listo); return () => q.a.v.removeEventListener('loadeddata', listo) }, [hay, mira, coloca]) // eslint-disable-line
  useEffect(() => { mira() }, [ritmo, mira])
  // Quien le dio a reproducir recuerda por dónde va: si al otro se le para la red, se vuelve a juntar solo
  useEffect(() => { const h = setInterval(() => { const q = m.current, l = hay1.current; if (q?.marcha && l.de === s.sesion) { hay1.current = { ...l, pos: q.pos }; mandaLugar() } }, 2000); return () => clearInterval(h) }, [s, mandaLugar]) // eslint-disable-line

  // ——— Lo que llega ———
  useEffect(() => {
    const recibe = (c: Cambio, foto: boolean) => { const r = foto ? soloNuevo(lista.current, c, quitadas.current, soyPreparador) : c; for (const f of r.pon) { ajenas.current.add(f.id); quitadas.current.delete(f.id) } for (const id of r.quita) { ajenas.current.add(id); quitadas.current.add(id) } figuras(aplica(lista.current, r)) }
    const fuera = [
      s.oye('fig', (q) => recibe({ pon: trazosBuenos(q.pon), quita: Array.isArray(q.quita) ? q.quita.filter((i): i is string => typeof i === 'string') : [] }, !!q.foto)),
      s.oye('lugar', (q) => { const l = lugar(q.l); if (l && manda(l, hay1.current)) coloca(l) }),
      s.oye('punto', (q) => { const v = m.current; if (!v) return; v.punto = typeof q.x === 'number' && typeof q.y === 'number' && q.x >= 0 ? [q.x, q.y] : null; v.pide() }),
    ]; return () => fuera.forEach((f) => f())
  }, [s, coloca, figuras, soyPreparador]) // eslint-disable-line
  // Al entrar el otro, se le pone al día y se le pide lo suyo. Pedirlo hace falta: si uno se cae y vuelve en un segundo, el otro ni se entera
  const alDia = useCallback(() => { const f = lista.current, q = [...quitadas.current]; for (let i = 0; i < Math.max(f.length, q.length); i += 40) s.di('fig', { pon: f.slice(i, i + 40), quita: q.slice(i, i + 40), foto: true }); mandaLugar() }, [s, mandaLugar])
  useEffect(() => s.oye('hola', alDia), [s, alDia])
  const quien = aqui ? o.sesion : ''
  useEffect(() => { if (!quien) { const v = m.current; if (v) { v.punto = null; v.pide() } return } alDia(); s.di('hola', {}) }, [quien, s, alDia]) // eslint-disable-line

  // ——— Puntero ———
  const pun = useRef({ t: 0, h: 0 }), senala = () => { const w = pun.current, va = () => { w.h = 0; w.t = performance.now(); const p = m.current?.punto; s.di('punto', p ? { x: p[0], y: p[1] } : { x: -1, y: -1 }) }; if (performance.now() - w.t > 110) va(); else if (!w.h) w.h = window.setTimeout(va, 110) }, usa = z.util === 'senala'
  const dedos = { ...z.dedos, onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => { z.dedos.onPointerDown(e); if (usa) senala() }, onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => { z.dedos.onPointerMove(e); if (usa) senala() }, onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => { z.dedos.onPointerUp(e); if (usa) senala() }, onPointerLeave: () => { z.dedos.onPointerLeave(); if (usa) senala() } }
  useEffect(() => { if (!usa) s.di('punto', { x: -1, y: -1 }) }, [usa, s])
  useRueda(m, '.estudio .escenario')

  // ——— Voz ———
  const [h, ponH] = useState<Habla | null>(null), [, vozPinta] = useState(0), hablo = !!h?.abierto, clave = 'sayago-voz-' + d.usuario.id, [acepto, ponAcepto] = useState(() => sessionStorage.getItem(clave) === '1'), conVoz = acepto && o?.oye ? quien : ''
  useEffect(() => { const q = new Habla(s, !soyPreparador); q.alCambiar = () => vozPinta((n) => n + 1); ponH(q); return () => q.cierra() }, [s, soyPreparador])
  // La voz va por su lado: un corte breve de la sala no la tira
  useEffect(() => { if (h) h.acepta = acepto; if (conVoz) { h?.otro(conVoz); return } const w = setTimeout(() => h?.otro(''), 4000); return () => clearTimeout(w) }, [h, conVoz, acepto])
  const acepta = () => { sessionStorage.setItem(clave, '1'); if (h) h.acepta = true; ponAcepto(true) }
  useEffect(() => { s.entra(t.id, hablo, acepto) }, [s, t.id, hablo, acepto]); useEffect(() => () => { clearTimeout(cola.current.h); clearTimeout(suelto.current); clearTimeout(pun.current.h); s.sal() }, [s]) // eslint-disable-line
  const hablar = async () => { ponPide(false); acepta(); try { await h?.abre() } catch (e) { avisar((e as Error).message) } }

  // ——— Salir ———
  const vuelve = () => ir(`${base}/tecnica/${t.ejercicioId}`), salir = () => soyPreparador && fs.length ? ponSale(true) : vuelve()
  const alEstudio = async () => { const p = x.correcciones.find((c) => c.tomaId === t.id && c.estado === 'borrador'), id = p?.id ?? nuevoId(), { id: _i, ...c } = p ?? { id: '', ...correccionNueva(x, t) }; if (await d.guardar('correccion', id, x.id, { ...c, figuras: aplica(c.figuras, { pon: fs, quita: [] }) })) ir(`${base}/estudio/${id}`) }

  const q = m.current, pos = q?.pos ?? 0, dur = q?.dur || t.archivo.dur || 0, anda = !!q?.marcha, alternar = () => { if (q?.marcha) q.para(); else q?.anda() }, v = q?.vista.z ?? 1
  const tecla = useRef<(e: KeyboardEvent) => void>(() => {}); tecla.current = (e) => {
    if ((e.target as Element).closest('input, textarea, select') || document.querySelector('dialog[open]')) return; const k = e.key, hace = (f: () => void) => { e.preventDefault(); f() }
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') return hace(e.shiftKey ? mia.rehacer : mia.deshacer); if (e.ctrlKey || e.metaKey || e.altKey) return
    if (k === ' ') return hace(alternar); if (k === 'ArrowLeft') return hace(() => q?.paso(e.shiftKey ? -10 : -1)); if (k === 'ArrowRight') return hace(() => q?.paso(e.shiftKey ? 10 : 1)); if (k === '0') return hace(() => q?.aVista(ENTERA)); if ((k === 'Delete' || k === 'Backspace') && z.elegida) return hace(() => z.quitar([z.elegida!])); if (k === 'Escape') return z.suelta()
    const u = UTILES.find((w) => w[3].toLowerCase() === k.toLowerCase()); if (u) hace(() => z.ponUtil(u[0]))
  }
  useEffect(() => { const f = (e: KeyboardEvent) => tecla.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])

  const estado = s.estado === 'entrando' ? 'Entrando' : s.estado === 'cortada' ? 'Sin conexión. Volviendo a entrar' : !aqui ? `${nom} todavía no está` : o.micro && h?.estado === 'viva' ? `${nom} te habla` : `${nom} está aquí`
  const llamada = `Estoy en Técnica para ver contigo la serie de ${(ej?.nombre ?? 'técnica').toLowerCase()}. Entra cuando puedas.`
  return createPortal(<main className="estudio juntos" aria-label={`Ver juntos ${ej?.nombre ?? 'la serie'}`}>
    <header className="estudio-cab"><button type="button" className="icono" aria-label="Salir" onClick={salir}><Trazo n="cerrar" /></button><div className="crece"><h1>{ej?.nombre ?? 'Serie'}, {corta(t.fecha)}</h1><p className={'chica recorta quien' + (aqui ? ' esta' : '')} role="status"><i aria-hidden="true" />{estado}</p></div>
      <button type="button" className={'boton chico' + (hablo ? ' hablando' : '')} aria-pressed={hablo} onClick={() => hablo ? h?.calla() : ponPide(true)}><Trazo n="micro" />{hablo ? 'Callar' : 'Hablar'}</button></header>
    <Utiles z={mia} />
    <div className="estudio-centro">
      <Escenario a={a} mesa={pon} etiqueta="La serie que veis juntos. Los dos podéis dibujar encima." data-util={z.util} {...dedos}>
        {v > 1.01 && <button type="button" className="boton chico entero num" onClick={() => q?.aVista(ENTERA)}>{v.toFixed(1).replace('.', ',')}×, ver entero</button>}
        {z.util === 'angulo' && <p className="pista-util">Toca los tres puntos: extremo, articulación, extremo.</p>}
      </Escenario>
      {z.estilo && <Estilo z={z} enVideo />}
    </div>
    <footer className="estudio-pie">
      {s.estado === 'dentro' && !aqui && (o ? <div className="tira-juntos"><p className="crece">{nom} está en otra serie.</p><Link href={`${base}/tecnica/juntos-${o.toma}`} className="boton chico principal">Ir a esa serie</Link></div> : <div className="tira-juntos"><p className="crece">{avisado ? 'Mensaje enviado. Cuando entre, veréis lo mismo.' : soyPreparador ? `${nom} no sabe que estás aquí.` : 'Tu preparador no sabe que estás aquí.'}</p>{!avisado && <button type="button" className="boton chico principal" onClick={() => { ponAv(true); void d.enviarMensaje(x.id, llamada) }}>Avisar por mensaje</button>}</div>)}
      {aqui && o.micro && !acepto && <div className="tira-juntos" role="status"><p className="crece">{nom} quiere hablarte. Para conectaros, Google verá tu dirección de internet, no lo que habláis.</p><button type="button" className="boton chico principal" onClick={acepta}>Oír</button></div>}
      {aqui && hablo && !o.oye && <p className="suave chica" role="status">Esperando a que {soyPreparador ? nom : 'tu preparador'} acepte oírte</p>}
      {h?.muda && <div className="tira-juntos"><p className="crece">{nom} te está hablando.</p><button type="button" className="boton chico principal" onClick={() => h.suena()}>Oír</button></div>}
      {aqui && (hablo || o.micro) && h?.estado === 'falla' && <div className="tira-juntos" role="alert"><p className="crece">La voz no conecta entre estas dos redes. Llamaos por teléfono: el vídeo y los dibujos siguen juntos aquí.</p><button type="button" className="boton chico" onClick={() => h.reintenta()}>Probar otra vez</button></div>}
      {hablo && !!o?.oye && h?.estado === 'conectando' && <p className="suave chica" role="status">Conectando la voz</p>}
      <div className="rail"><input type="range" className="linea-tiempo" aria-label="Momento del vídeo" min={0} max={dur || 1} step={0.001} value={Math.min(pos, dur || 1)} style={{ ['--p' as string]: dur ? pos / dur : 0 }} onChange={(e) => q?.ir(+e.target.value)} />{dur > 0 && <span className="muescas" aria-hidden="true">{fs.filter((f) => f.dura >= 0).map((f) => <i key={f.id} style={{ left: `${(f.en / dur) * 100}%` }} />)}</span>}</div>
      <div className="mandos"><span className="num reloj">{tiempo(pos, true)}<small> / {tiempo(dur)}</small></span>
        <div className="fila"><button type="button" className="util" aria-label="Fotograma anterior" onClick={() => q?.paso(-1)}><Trazo n="atras" /></button><button type="button" className="util grande" aria-label={anda ? 'Parar' : 'Reproducir'} disabled={!a.url} onClick={alternar}><Trazo n={anda ? 'pausa' : 'ver'} /></button><button type="button" className="util" aria-label="Fotograma siguiente" onClick={() => q?.paso(1)}><Trazo n="delante" /></button></div>
        <button type="button" className="util ancha num" aria-label={`Velocidad ${ritmo}. Cambiar`} onClick={() => ponRitmo(ritmo === 0.1 ? 2 : RITMOS[RITMOS.indexOf(ritmo as 1) - 1]!)}>{String(ritmo).replace('.', ',')}×</button></div>
    </footer>
    {pideVoz && <Dialogo titulo="Hablar" cerrar={() => ponPide(false)}><p>Tu voz va directa y cifrada de tu aparato al suyo. No se graba ni se guarda.</p><p className="suave">Para conectaros, un servidor de Google ve la dirección de internet de los dos, y cada uno conoce la del otro. Google no oye lo que habláis.</p><button type="button" className="boton principal lleno" onClick={() => void hablar()}><Trazo n="micro" />Abrir el micrófono</button></Dialogo>}
    {sale && <Dialogo titulo="Lo que habéis dibujado" cerrar={() => ponSale(false)}><p>{fs.length === 1 ? 'Hay un trazo' : `Hay ${fs.length} trazos`} sobre esta serie. Puedes seguir en el estudio y enviárselo como corrección.</p><button type="button" className="boton principal lleno" onClick={() => void alEstudio()}>Seguir en el estudio</button><button type="button" className="boton lleno" onClick={vuelve}>Salir sin guardarlos</button></Dialogo>}
    {z.rotulo && <Escribir titulo="Texto sobre el vídeo" max={60} cerrar={() => z.ponRotulo(null)} hecho={(k) => { const r = z.rotulo!; z.poner(z.nueva('texto', [r.x, r.y], r.dos, k)); z.ponRotulo(null) }} />}
  </main>, document.body)
}
