// Si la app no llega a pintarse, no se queda en blanco: primero lo intenta sola una vez y después ofrece un botón. Solo toca los archivos de la app; los entrenos y lo pendiente de enviar están en otro sitio y no se borran nunca desde aquí.
(function () {
  var K = 'sayago-rescate', pintada = function () { var r = document.getElementById('raiz'); return r && r.firstElementChild && !r.querySelector('.abre') }
  function repara() {
    return fetch('/sw.js', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0 // sin conexión no se borra nada: lo guardado es lo único que hay
      return Promise.all([window.caches ? caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return /precache/.test(k) }).map(function (k) { return caches.delete(k) })) }) : 0, navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (q) { return q.unregister() })) }) : 0]) }).then(function () { location.reload() })
  }
  window.sayagoRepara = repara
  function mira() {
    if (pintada()) { try { localStorage.removeItem(K) } catch (e) { } return }
    var ya = 0; try { ya = +localStorage.getItem(K) || 0 } catch (e) { }
    if (Date.now() - ya > 6e5) { try { localStorage.setItem(K, Date.now()) } catch (e) { return boton() } return repara().catch(boton) }
    boton()
  }
  function boton() {
    if (pintada() || document.getElementById('rescate')) return
    var d = document.createElement('div'); d.id = 'rescate'; d.setAttribute('role', 'alert'); d.innerHTML = '<p>SAYAGO tarda más de la cuenta.</p><button type="button">Volver a cargar</button><p class="n">Tus entrenos guardados no se tocan.</p>'
    d.querySelector('button').onclick = function () { repara().catch(function () { d.querySelector('p').textContent = 'No hay conexión. Prueba cuando la tengas.' }) }
    document.body.appendChild(d); var h = setInterval(function () { if (pintada()) { clearInterval(h); d.remove() } }, 500)
  }
  addEventListener('load', function () { setTimeout(mira, 12000) })
})()
