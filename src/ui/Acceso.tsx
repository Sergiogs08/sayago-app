import type { Usuario } from '../dominio/tipos.ts'

export function Acceso({ demo }: { demo: (rol: Usuario['rol']) => void; entrar: (u: Usuario) => void }) {
  return (
    <main className="acceso">
      <p className="marca" style={{ position: 'static' }}>SAYAGO</p>
      <button type="button" className="boton principal" onClick={() => demo('atleta')}>Entrar como atleta</button>
      <button type="button" className="boton" onClick={() => demo('preparador')}>Entrar como preparador</button>
    </main>
  )
}
