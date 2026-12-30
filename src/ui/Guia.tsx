import { lazy, Suspense, useEffect, useState } from 'react'

const trae = () => import('../academia/Ayuda.tsx'), Ayuda = lazy(trae)
const llave = (id: string) => 'sayago-academia:visto:' + id
/** El «?» de cada pantalla. Nunca se abre solo: un punto avisa de que hay algo nuevo por aprender. `avisa` se pone solo en la primera pantalla, para no cargar Academy en todas. */
export function Guia({ ruta, id, avisa }: { ruta: string; id: string; avisa?: 'atleta' | 'preparador' | undefined }) {
  const [ve, pon] = useState(false), [hay, ponHay] = useState('')
  useEffect(() => { if (!avisa) return; const t = setTimeout(() => void import('../academia/novedades.ts').then((m) => { const u = m.ultima(id, avisa); if (u && u > (localStorage.getItem(llave(id)) ?? '')) ponHay(u) }).catch(() => {}), 1500); return () => clearTimeout(t) }, [avisa, id])
  return <><button type="button" className="icono" aria-label={hay ? 'Ayuda de esta pantalla, con novedades' : 'Ayuda de esta pantalla'} onPointerDown={() => void trae().catch(() => {})} onClick={() => { if (hay) { try { localStorage.setItem(llave(id), hay) } catch { /* opcional */ } ponHay('') } pon(true) }}><span className={hay ? 'guia-nueva' : ''}>?</span></button>
    {ve && <Suspense fallback={null}><Ayuda ruta={ruta} cerrar={() => pon(false)} /></Suspense>}</>
}
