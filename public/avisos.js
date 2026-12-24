/* Parte del service worker: enseña los avisos y abre la pantalla que toca */
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json() } catch { /* aviso vacío */ }
  e.waitUntil((async () => {
    const vs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const apple = /AppleWebKit/.test(navigator.userAgent) && !/Chrom/.test(navigator.userAgent) // Apple retira el permiso si un aviso no se enseña
    if (!apple && vs.some((v) => v.focused && v.visibilityState === 'visible')) return // ya lo está viendo en la app
    await self.registration.showNotification(d.titulo || 'SAYAGO', { body: d.texto || 'Tienes novedades.', tag: d.tema || 'sayago', renotify: true, icon: '/iconos/icono-192.png', badge: '/iconos/aviso-96.png', lang: 'es', data: { ir: typeof d.ir === 'string' && d.ir.startsWith('/') && !d.ir.startsWith('//') ? d.ir : '/' } })
  })())
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const ir = new URL(e.notification.data?.ir || '/', self.location.origin).href
  e.waitUntil((async () => { const v = (await self.clients.matchAll({ type: 'window' }))[0]; if (v) { await v.focus(); v.postMessage({ sayago: 'ir', ir: new URL(ir).pathname }) } else await self.clients.openWindow(ir) })())
})
