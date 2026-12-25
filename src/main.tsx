import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import './estilos/base.css'
import { registerSW } from 'virtual:pwa-register'
import { instalada, sistema } from './ui/instalar.ts'
import { App } from './ui/App.tsx'
import { Red } from './ui/Red.tsx'
import { aplicarTema } from './ui/contexto.tsx'
import { vigilar } from './datos/fallos.ts'

aplicarTema(); vigilar()
// En iOS la hora y la batería se pintan siempre en blanco: en el tema claro necesitan una franja oscura detrás
if (instalada() && sistema() === 'ios') document.documentElement.dataset.ios = ''
// La versión nueva espera a que la persona la acepte: nunca recarga a mitad de una serie
if (import.meta.env.PROD) { const actualizar = registerSW({ onNeedRefresh: () => setTimeout(() => dispatchEvent(new CustomEvent('sayago-version', { detail: () => void actualizar(true) })), 1500) }) }
createRoot(document.getElementById('raiz')!).render(<Red total><App /></Red>)
