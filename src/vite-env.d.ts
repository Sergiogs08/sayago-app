/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />
interface ImportMetaEnv { readonly VITE_SUPABASE_URL?: string; readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string; readonly VITE_STUN?: string }
/** Los atletas inventados solo existen al desarrollar y en las pruebas (`npm run build:pruebas`): la app publicada ni los ofrece ni los lleva dentro */
declare const __DEMO__: boolean
