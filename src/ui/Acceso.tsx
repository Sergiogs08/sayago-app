import { Isotipo, Palabra } from './Isotipo.tsx'
import { useEffect, useState, type FormEvent } from 'react'
import { claveSecreta, configurado, entrar, explicar, recuperar, registrar, verInvitacion } from '../datos/servidor.ts'
import { EnlacePrivacidad, Quien } from './Privacidad.tsx'
import { Clave } from './Clave.tsx'
import { Frontis } from './Frontis.tsx'
import type { Usuario } from '../dominio/tipos.ts'

type Vista = 'entrar' | 'invitacion' | 'recuperar'
/** Los códigos viajan detrás de la almohadilla del enlace: el navegador no los envía a ningún servidor */
const delEnlace = (): [Vista, string] => { const h = location.hash.slice(1); return h.startsWith('invitacion=') ? ['invitacion', h.slice(11)] : h.startsWith('acceso=') ? ['recuperar', h.slice(7)] : ['entrar', ''] }

export function Acceso({ demo, entrar: dentro }: { /** solo al desarrollar y en las pruebas */ demo?: (rol: Usuario['rol'] | 'opositor') => void; entrar: (u: Usuario) => void }) {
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
    <main className="acceso portico">
      <Frontis />
      <div className="portico-dentro">
        <p className="rotulo" aria-label="SAYAGO"><Isotipo t={64} /><Palabra t={40} /></p>
        {claveSecreta && <p className="error" role="alert">La clave configurada es la secreta. Cámbiala por la pública (publishable) en el servidor web y genera una secreta nueva en Supabase.</p>}
        {configurado && <form className="pila" onSubmit={(e) => void enviar(e)}>
          <h1>{vista === 'entrar' ? 'Entra en tu cuenta' : vista === 'invitacion' ? (inv ? `Hola, ${inv.nombre.split(' ')[0]}` : 'Crea tu cuenta') : 'Recupera tu cuenta'}</h1>
          {vista === 'invitacion' && inv && <p className="suave">{inv.preparador ? `${inv.preparador} te ha invitado. ` : ''}Elige con qué correo o nombre de usuario vas a entrar, y una contraseña.</p>}
          {vista === 'recuperar' && <PedirCodigo />}
          {vista !== 'entrar' && <label className="campo"><span>{vista === 'invitacion' ? 'Código de invitación' : 'Código que te ha mandado'}</span><input value={codigo} onChange={(e) => ponC(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} required /></label>}
          {vista !== 'recuperar' && <label className="campo"><span>Correo o usuario</span><input type="text" inputMode="email" value={correo} onChange={(e) => ponCorreo(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required /></label>}
          <Clave rotulo={vista === 'entrar' ? 'Contraseña' : 'Contraseña, 10 caracteres o más'} v={clave} alCambiar={ponClave} nueva={vista !== 'entrar'} />
          {vista === 'invitacion' && inv?.responsable && <div className="suave chica">Responsable de tus datos: <Quien r={inv.responsable} /></div>}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="boton principal lleno" disabled={ocupado}>{ocupado ? 'Un momento' : vista === 'entrar' ? 'Entrar' : vista === 'invitacion' ? 'Crear cuenta' : 'Guardar y entrar'}</button>
          <div className="enlaces">{vista !== 'entrar' && <button type="button" className="enlace" onClick={() => ir('entrar')}>Ya tengo cuenta</button>}{vista !== 'invitacion' && <button type="button" className="enlace" onClick={() => ir('invitacion')}>Tengo una invitación</button>}{vista === 'entrar' && <button type="button" className="enlace" onClick={() => ir('recuperar')}>He olvidado la contraseña</button>}</div>
        </form>}
        {__DEMO__ && demo && <div className="fila"><button type="button" className="boton crece" onClick={() => demo('atleta')}>Entrar como atleta</button><button type="button" className="boton crece" onClick={() => demo('preparador')}>Entrar como preparador</button><button type="button" className="boton crece" onClick={() => demo('opositor')}>Entrar como opositor</button></div>}
        <p className="legal"><EnlacePrivacidad r={inv?.responsable} /></p>
      </div>
    </main>
  )
}
/** Primero cómo se consigue el código y después dónde se pone. La app no sabe aún quién es la persona, así que el mensaje sale por donde ella hable con su preparador. */
const PIDE = 'Hola. He olvidado mi contraseña de SAYAGO. ¿Me puedes mandar un código de acceso? Sale en mi ficha, en «Ha olvidado la contraseña».'
function PedirCodigo() {
  const [dicho, pon] = useState('')
  const pide = async () => { try { if (navigator.share) return void await navigator.share({ text: PIDE }); await navigator.clipboard.writeText(PIDE); pon('Mensaje copiado. Pégaselo donde habléis: WhatsApp, correo o SMS.') } catch (e) { if ((e as Error).name !== 'AbortError') pon(PIDE) } }
  return <div className="pasos-codigo pila junta"><ol className="numerada pila junta"><li>Pide un código a tu preparador. Solo él puede dártelo.</li><li>Escríbelo aquí abajo. Sirve una vez y dura 24 horas.</li><li>Elige una contraseña nueva y entras directamente.</li></ol>
    <button type="button" className="boton lleno" onClick={() => void pide()}>Pedirle el código</button>{dicho && <p className="suave chica" role="status">{dicho}</p>}</div>
}
