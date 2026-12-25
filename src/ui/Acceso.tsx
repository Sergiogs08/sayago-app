import { useEffect, useState, type FormEvent } from 'react'
import { claveSecreta, configurado, entrar, explicar, recuperar, registrar, verInvitacion } from '../datos/servidor.ts'
import { EnlacePrivacidad, Quien } from './Privacidad.tsx'
import { Hueco } from '../escena/Escena.tsx'
import type { Musculo } from '../dominio/tipos.ts'
import type { Usuario } from '../dominio/tipos.ts'

type Vista = 'entrar' | 'invitacion' | 'recuperar'
/** Los códigos viajan detrás de la almohadilla del enlace: el navegador no los envía a ningún servidor */
const delEnlace = (): [Vista, string] => { const h = location.hash.slice(1); return h.startsWith('invitacion=') ? ['invitacion', h.slice(11)] : h.startsWith('acceso=') ? ['recuperar', h.slice(7)] : ['entrar', ''] }

/** Mientras nadie entra, la estatua gira y el oro va cambiando de grupo */
const VUELTA: [number, Musculo[]][] = [[22, ['pecho_medio', 'pecho_superior', 'deltoides_anterior']], [112, ['deltoides_lateral', 'triceps', 'gluteo_medio']], [191, ['dorsal', 'trapecio_medio', 'gluteo_mayor']], [270, ['deltoides_lateral', 'biceps', 'cuadriceps']], [349, ['cuadriceps', 'abdomen', 'biceps']]]
function Vitrina() {
  const [n, pon] = useState(0), [, oro] = VUELTA[n % VUELTA.length]!
  useEffect(() => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const h = setInterval(() => { if (!document.hidden) pon((q) => q + 1) }, 7100); return () => clearInterval(h) }, [])
  return <Hueco pose={{ giro: VUELTA[0]![0], ronda: 11, y: 0.93, alto: 1.3, rotulo: 'Sayago', oro: Object.fromEntries(oro.map((m) => [m, 1])) }} />
}

export function Acceso({ demo, entrar: dentro }: { demo: (rol: Usuario['rol']) => void; entrar: (u: Usuario) => void }) {
  const [[vista, inicial], ponV] = useState(delEnlace), [codigo, ponC] = useState(inicial), [correo, ponCorreo] = useState(''), [clave, ponClave] = useState('')
  const [error, ponE] = useState(''), [ocupado, ponO] = useState(false), [inv, ponInv] = useState<Awaited<ReturnType<typeof verInvitacion>>>(null)
  const limpio = codigo.replace(/[^A-Za-z0-9]/g, '')
  useEffect(() => { ponInv(null); if (!configurado || vista !== 'invitacion' || limpio.length !== 20) return; let v = true; verInvitacion(codigo).then((i) => { if (!v) return; ponInv(i); ponE(i ? '' : 'Esta invitación no es válida, ha caducado o ya se ha usado. Pide otra a tu preparador.') }).catch((e) => { if (v) ponE(explicar(e)) }); return () => { v = false } }, [limpio, vista]) // eslint-disable-line
  const ir = (v: Vista) => { ponV([v, '']); ponE(''); ponClave('') }
  const enviar = async (e: FormEvent) => {
    e.preventDefault(); if (ocupado) return
    if (vista !== 'entrar' && clave.length < 10) return ponE('La contraseña necesita al menos 10 caracteres.')
    ponO(true); ponE('')
    try {
      const u = vista === 'entrar' ? await entrar(correo, clave) : vista === 'invitacion' ? await registrar(codigo, correo, clave) : await recuperar(codigo, clave)
      history.replaceState(null, '', location.pathname); dentro(u)
    } catch (x) { ponE(explicar(x)); ponO(false) }
  }
  return (
    <main className="acceso">
      <section className="portada"><Vitrina /><header className="portada-texto"><p className="oculto">SAYAGO</p><p className="suave">Tu entrenamiento, tu dieta y tu preparador, en el mismo sitio.</p></header></section>
      <div className="acceso-caja pila ancha">
        {claveSecreta && <p className="error" role="alert">La clave configurada es la secreta. Cámbiala por la pública (publishable) en el servidor web y genera una secreta nueva en Supabase.</p>}
        {configurado && <form className="pila" onSubmit={(e) => void enviar(e)}>
          <h1>{vista === 'entrar' ? 'Entra en tu cuenta' : vista === 'invitacion' ? (inv ? `Hola, ${inv.nombre.split(' ')[0]}` : 'Crea tu cuenta') : 'Pon una contraseña nueva'}</h1>
          {vista === 'invitacion' && inv && <p className="suave">{inv.preparador ? `${inv.preparador} te ha invitado. ` : ''}Elige con qué correo o nombre de usuario vas a entrar, y una contraseña.</p>}
          {vista !== 'entrar' && <label className="campo"><span>{vista === 'invitacion' ? 'Código de invitación' : 'Código que te ha dado tu preparador'}</span><input value={codigo} onChange={(e) => ponC(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} required /></label>}
          {vista !== 'recuperar' && <label className="campo"><span>Correo o usuario</span><input type="text" inputMode="email" value={correo} onChange={(e) => ponCorreo(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required /></label>}
          <label className="campo"><span>Contraseña{vista !== 'entrar' && ', 10 caracteres o más'}</span><input type="password" value={clave} onChange={(e) => ponClave(e.target.value)} autoComplete={vista === 'entrar' ? 'current-password' : 'new-password'} required /></label>
          {vista === 'invitacion' && inv?.responsable && <div className="suave chica">Responsable de tus datos: <Quien r={inv.responsable} /></div>}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="boton principal lleno" disabled={ocupado}>{ocupado ? 'Un momento' : vista === 'entrar' ? 'Entrar' : vista === 'invitacion' ? 'Crear cuenta' : 'Guardar y entrar'}</button>
          <div className="fila envuelve">{vista !== 'entrar' && <button type="button" className="enlace" onClick={() => ir('entrar')}>Ya tengo cuenta</button>}{vista !== 'invitacion' && <button type="button" className="enlace" onClick={() => ir('invitacion')}>Tengo una invitación</button>}{vista === 'entrar' && <button type="button" className="enlace" onClick={() => ir('recuperar')}>He olvidado la contraseña</button>}</div>
          {vista === 'recuperar' && <p className="suave">Pide a tu preparador un código de acceso. Sirve una vez y dura 24 horas.</p>}
        </form>}
        <section className="pila junta">
          <h2>{configurado ? 'Ver una demostración' : 'Demostración'}</h2>
          <p className="suave">Doce atletas inventados. Lo que toques se queda en este dispositivo.</p>
          <div className="fila"><button type="button" className={'boton crece'} onClick={() => demo('atleta')}>Entrar como atleta</button><button type="button" className="boton crece" onClick={() => demo('preparador')}>Entrar como preparador</button></div>
          <p><EnlacePrivacidad r={inv?.responsable} /></p>
        </section>
      </div>
    </main>
  )
}
