import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/martian-mono/wdth.css'
import './estilos/base.css'
import { App } from './ui/App.tsx'

createRoot(document.getElementById('raiz')!).render(<App />)
