import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import './estilos/base.css'
import './estilos/estudio.css'
import './estilos/marco.css'
import './estilos/acabado.css'
import { vigilaVersion } from './ui/version.ts'
import { instalada, sistema } from './ui/instalar.ts'
import { App } from './ui/App.tsx'
import { Red } from './ui/Red.tsx'
import { aplicarTema } from './ui/contexto.tsx'
import { vigilar } from './datos/fallos.ts'

aplicarTema(); vigilar()
// En iOS la hora y la batería se pintan siempre en blanco: en el tema claro necesitan una franja oscura detrás
if (instalada() && sistema() === 'ios') document.documentElement.dataset.ios = ''
if (import.meta.env.PROD) vigilaVersion()
createRoot(document.getElementById('raiz')!).render(<Red total><App /></Red>)
