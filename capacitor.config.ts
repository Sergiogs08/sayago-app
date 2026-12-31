import type { CapacitorConfig } from '@capacitor/cli'

/** La app de las tiendas lleva dentro la misma web que se publica en Vercel (`npm run build`). Lo propio de cada sistema está en `nativo/salud`. */
const config: CapacitorConfig = {
  appId: 'com.sayago.app', appName: 'SAYAGO', webDir: 'dist',
  // sin registros en el dispositivo: por la app pasan datos de salud
  loggingBehavior: 'none',
  ios: { contentInset: 'never', backgroundColor: '#08090b' },
  android: { backgroundColor: '#08090b', allowMixedContent: false, webContentsDebuggingEnabled: false },
}
export default config
