import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource/marcellus/400.css'
import './estilos/base.css'
import { App } from './ui/App.tsx'
import { aplicarTema } from './ui/contexto.tsx'

aplicarTema()
createRoot(document.getElementById('raiz')!).render(<App />)
