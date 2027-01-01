import { Isotipo, Palabra } from './Isotipo.tsx'
import { useEffect, useState, type FormEvent } from 'react'
import { claveSecreta, configurado, entrar, explicar, recuperar, registrar } from '../datos/servidor.ts'
import { completo, delEnlace as delLargo, DICE, guardada, mirar, olvida, type Mirada } from '../datos/invitacion.ts'
import { instalada } from './instalar.ts'
import { EnlacePrivacidad, Quien } from './Privacidad.tsx'
import { Clave } from './Clave.tsx'
import { Frontis } from './Frontis.tsx'
import type { Usuario } from '../dominio/tipos.ts'

type Vista = 'entrar' | 'invitacion' | 'recuperar'
/** Los códigos viajan detrás de la almohadilla del enlace: el navegador no los envía a ningún servidor */
const delEnlace = (): [Vista, string] => {
  const h = location.hash.slice(1), c = delLargo(); if (c) return ['invitacion', c]; if (h.startsWith('acceso=')) return ['recuperar', h.slice(7)]
  // la app recién instalada: en Android encuentra la invitación que se abrió en Chrome; en iPhone pide el código. Quien ya entró alguna vez va a su acceso de siempre.
  const g = guardada(); return g ? ['invitacion', g.codigo] : instalada() && !localStorage.getItem('sayago-conocido') ? ['invitacion', ''] : ['entrar', '']
}

export function Acceso({ demo, entrar: dentro }: { /** solo al desarrollar y en las pruebas */ demo?: (rol: Usuario['rol'] | 'opositor') => void; entrar: (u: Usuario) => void }) {
  const [[vista, inicial], ponV] = useState(delEnlace), [codigo, ponC] = useState(inicial), [correo, ponCorreo] = useState(''), [clave, ponClave] = useState('')
  const [error, ponE] = useState(''), [ocupado, ponO] = useState(false), [inv, ponInv] = useState<Mirada | null>(null), vale = inv?.estado === 'vale' ? inv : null
  useEffect(() => { ponInv(null); if (!configurado || vista !== 'invitacion' || !completo(codigo)) return; let v = true; mirar(codigo).then((i) => { if (!v) return; ponInv(i); ponE(i.estado === 'vale' ? '' : DICE[i.estado]) }).catch((e) => { if (v) ponE(explicar(e)) }); return () => { v = false } }, [codigo, vista])
  const pega = async () => { try { const t = await navigator.clipboard.readText(); ponC((delLargo('#' + (t.split('#')[1] ?? '')) || t).trim().slice(0, 30)) } catch { ponE('Mantén pulsada la casilla y elige Pegar.') } }
  const ir = (v: Vista) => { ponV([v, '']); ponE(''); ponClave('') }
  const enviar = async (e: FormEvent) => {
    e.preventDefault(); if (ocupado) return
    if (vista !== 'entrar' && clave.length < 10) return ponE('La contraseña necesita al menos 10 caracteres.')
    ponO(true); ponE('')
    try {
      const u = vista === 'entrar' ? await entrar(correo, clave) : vista === 'invitacion' ? await registrar(codigo, correo, clave) : await recuperar(codigo, clave)
      olvida(); localStorage.setItem('sayago-conocido', '1'); history.replaceState(null, '', location.pathname); dentro(u)
    } catch (x) { ponE(explicar(x)); ponO(false) }
  }
  return (
    <main className="acceso portico">
      <Frontis />
      <div className="portico-dentro">
        <p className="rotulo" aria-label="SAYAGO"><Isotipo t={64} /><Palabra t={40} /></p>
        {claveSecreta && <p className="error" role="alert">La clave configurada es la secreta. Cámbiala por la pública (publishable) en el servidor web y genera una secreta nueva en Supabase.</p>}
        {configurado && <form className="pila" onSubmit={(e) => void enviar(e)}>
          <h1>{vista === 'entrar' ? 'Entra en tu cuenta' : vista === 'invitacion' ? (vale ? `Hola, ${vale.nombre!.split(' ')[0]}` : 'Activa tu cuenta') : 'Recupera tu cuenta'}</h1>
          {vista === 'invitacion' && <p className="suave">{vale ? `${vale.preparador ? `${vale.preparador} te ha invitado. ` : ''}Elige con qué correo o nombre de usuario vas a entrar, y una contraseña que solo sepas tú.` : 'Escribe el código que viste al abrir el enlace de tu preparador. Si copiaste el código, pulsa Pegar.'}</p>}
          {vista === 'recuperar' && <PedirCodigo />}
          {vista === 'invitacion' && !vale && <div className="campo"><label htmlFor="codigo-inv"><span>Código de activación</span></label><div className="clave-caja con-pegar"><input id="codigo-inv" value={codigo} onChange={(e) => ponC(e.target.value)} autoCapitalize="characters" autoComplete="one-time-code" autoCorrect="off" spellCheck={false} maxLength={40} placeholder="ABCD-EFGH" required /><button type="button" onClick={() => void pega()}>Pegar</button></div></div>}
          {vista === 'recuperar' && <label className="campo"><span>Código que te ha mandado</span><input value={codigo} onChange={(e) => ponC(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} required /></label>}
          {(vista === 'entrar' || vale) && <label className="campo"><span>Correo o usuario</span><input type="text" inputMode="email" value={correo} onChange={(e) => ponCorreo(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required /></label>}
          {(vista !== 'invitacion' || vale) && <Clave rotulo={vista === 'entrar' ? 'Contraseña' : 'Contraseña, 10 caracteres o más'} v={clave} alCambiar={ponClave} nueva={vista !== 'entrar'} />}
          {vista === 'invitacion' && vale?.responsable && <div className="suave chica">Responsable de tus datos: <Quien r={vale.responsable} /></div>}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="boton principal lleno" disabled={ocupado || (vista === 'invitacion' && !vale)}>{ocupado ? 'Un momento' : vista === 'entrar' ? 'Entrar' : vista === 'invitacion' ? vale ? 'Activar mi cuenta' : 'Seguir' : 'Guardar y entrar'}</button>
          <div className="enlaces">{vista !== 'entrar' && <button type="button" className="enlace" onClick={() => ir('entrar')}>Ya tengo cuenta</button>}{vista !== 'invitacion' && <button type="button" className="enlace" onClick={() => ir('invitacion')}>Tengo una invitación</button>}{vista === 'entrar' && <button type="button" className="enlace" onClick={() => ir('recuperar')}>He olvidado la contraseña</button>}</div>
        </form>}
        {__DEMO__ && demo && <div className="fila"><button type="button" className="boton crece" onClick={() => demo('atleta')}>Entrar como atleta</button><button type="button" className="boton crece" onClick={() => demo('preparador')}>Entrar como preparador</button><button type="button" className="boton crece" onClick={() => demo('opositor')}>Entrar como opositor</button></div>}
        {vista === 'entrar' && !instalada() && <a className="enlace" href="/instalar" style={{ display: 'block', textAlign: 'center', paddingBlock: 12 }}>¿Cómo instalar SAYAGO?</a>}
        <p className="legal"><EnlacePrivacidad r={vale?.responsable} /></p>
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
