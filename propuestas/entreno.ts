/* Entreno, dirección A terminada. Maqueta navegable con datos de ejemplo: no guarda nada. */
import '@fontsource/marcellus/400.css'
import '@fontsource-variable/archivo/wdth.css'
import { estado, mover, n, type Campo } from './estado.ts'

const tema = new URLSearchParams(location.search).get('tema') === 'oscuro' ? 'oscuro' : 'claro', raiz = document.documentElement
raiz.dataset.tema = tema
raiz.style.setProperty('--mando', `url(/estudio/mando-${tema}.webp)`); raiz.style.setProperty('--boton', `url(/estudio/boton-${tema}.webp)`); raiz.style.setProperty('--mascara', 'url(/estudio/pecho-mascara.webp)')

/** Iconos propios en caja de 24: masa (r) y trazo (t) */
const ICONOS: [string, string][] = [
  ['Hoy', '<path class="r" d="M5.500 16.500a6.500 6.500 0 0 1 13 0Z"/><path class="t" d="M5.500 16.500a6.500 6.500 0 0 1 13 0M2.500 16.500h19M7 20h10M12 4.200v2.300M4.900 8.200l1.500 1.500M19.100 8.200l-1.500 1.500"/>'],
  ['Entreno', '<rect class="r" x="5.700" y="4.800" width="3.600" height="14.400" rx="1.300"/><rect class="r" x="14.700" y="4.800" width="3.600" height="14.400" rx="1.300"/><rect class="t" x="5.700" y="4.800" width="3.600" height="14.400" rx="1.300"/><rect class="t" x="14.700" y="4.800" width="3.600" height="14.400" rx="1.300"/><path class="t" d="M9.300 12h5.400M5.700 8H4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h1.700M18.300 8H20a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1.700M1.200 12H3M21 12h1.800"/>'],
  ['Dieta', '<path class="r" d="M3 11.500h18c0 4-2.300 7-5.600 8.300H8.600C5.300 18.500 3 15.500 3 11.500Z"/><path class="t" d="M3 11.500h18c0 4-2.300 7-5.600 8.300H8.600C5.300 18.500 3 15.500 3 11.500ZM12 8.700c0-3.100 1.900-5 5.200-5.200 0 3.300-2 5.200-5.200 5.200ZM11.500 8.700c-.3-1.900-1.500-3-3.600-3.200"/>'],
  ['Cuerpo', '<path class="r" d="M6.800 13.700c1.700 1.500 4 1.300 5.200-.5 1.200 1.800 3.500 2 5.200.5l-.9 2.900.6 4.200H7.100l.6-4.200Z"/><path class="t" d="M9.700 3v1.700c0 .9-.5 1.500-1.400 1.700l-2.500.7C4.100 7.600 3.200 8.800 3.200 10.500v3h3.500l1 3.100-.6 4.200h9.800l-.6-4.200 1-3.100h3.500v-3c0-1.700-.9-2.900-2.600-3.400l-2.500-.7c-.9-.2-1.400-.8-1.400-1.700V3M6.700 13.500c1.800 1.600 4.100 1.500 5.300-.3 1.200 1.800 3.500 1.900 5.300.3M12 9.300v7.200"/>'],
  ['Progreso', '<path class="r" d="M3 20.500v-5h6v-5h6v-5h6v15Z"/><path class="t" d="M3 20.500v-5h6v-5h6v-5h6v15ZM3.500 9.500l5.700-5.200M9.200 7.900V4.300H5.600"/>'],
  ['Revisión', '<path class="r" d="M4 6.500a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v7.500a3 3 0 0 1-3 3h-5l-4.500 3.700V17H7a3 3 0 0 1-3-3Z"/><path class="t" d="M4 6.500a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v7.500a3 3 0 0 1-3 3h-5l-4.500 3.700V17H7a3 3 0 0 1-3-3ZM8.700 10.400l2.300 2.300 4.300-4.700"/>'],
]
const app = document.getElementById('app')!, MAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.500v15M4.500 12h15"/></svg>', MENOS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 12h15"/></svg>'
const boton = (c: Campo, s: number, t: string) => `<button class="mando" data-c="${c}" data-s="${s}" aria-label="${t}">${s > 0 ? MAS : MENOS}</button>`
const cifras = (t: string, antes = t) => [...t].map((q, i) => q === ',' ? '<span class="coma">,</span>' : `<span class="cifra${antes[i] !== q ? ' n' : ''}">${q}</span>`).join('')
app.innerHTML = `
<div class="escena"><img src="/estudio/pecho-${tema}.webp" alt="Escultura de un torso con el pectoral en oro, el músculo que trabajas" fetchpriority="high"><div class="destello"></div></div>
<main class="losa">
  <header class="cab"><h1>${estado.ejercicio}</h1><div class="serie"><span id="cual">Serie ${estado.serie} de ${estado.total}</span><span class="pasos">${Array.from({ length: estado.total }, (_, i) => `<i class="${i < estado.serie - 1 ? 'si' : i === estado.serie - 1 ? 'ya' : ''}"></i>`).join('')}</span></div></header>
  <section class="kg">${boton('kg', -1, 'Bajar kilos')}<div class="valor" aria-live="polite"><span data-v="kg">${cifras(n(estado.kg))}</span><span class="unidad">kg</span></div>${boton('kg', 1, 'Subir kilos')}</section>
  <p class="antes">Última vez ${n(estado.antes.kg)} kg × ${estado.antes.reps}, RIR ${estado.antes.rir}</p>
  <section class="pozos"><div class="pozo">${boton('reps', -1, 'Bajar repeticiones')}<div><div class="valor" data-v="reps">${cifras(String(estado.reps))}</div><p>reps</p></div>${boton('reps', 1, 'Subir repeticiones')}</div>
  <div class="pozo">${boton('rir', -1, 'Bajar RIR')}<div><div class="valor" data-v="rir">${cifras(String(estado.rir))}</div><p>RIR</p></div>${boton('rir', 1, 'Subir RIR')}</div></section>
  <button class="guardar" id="guardar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg><span>Guardar serie</span></button>
  <nav aria-label="Secciones"><svg width="0" height="0" style="position:absolute"><linearGradient id="oro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--oro-a)"/><stop offset="1" style="stop-color:var(--oro-b)"/></linearGradient></svg>${ICONOS.map(([t, d]) => `<a href="#" class="${t === 'Entreno' ? 'aqui' : ''}"${t === 'Entreno' ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>${t}</a>`).join('')}</nav>
</main>`

let reloj = 0
app.addEventListener('click', (e) => {
  const b = (e.target as Element).closest('button'); if (!b) return
  navigator.vibrate?.(b.id ? 18 : 7)
  if (b.dataset.c) {
    const c = b.dataset.c as Campo, s = +b.dataset.s!, antes = n(estado[c]); mover(c, s)
    const v = app.querySelector<HTMLElement>(`[data-v=${c}]`)!, t = n(estado[c]); v.innerHTML = cifras(t, antes.length === t.length ? antes : ''); v.classList.remove('sube', 'baja'); void v.offsetWidth; v.classList.add(s > 0 ? 'sube' : 'baja')
  } else if (!app.classList.contains('guardada')) {
    app.classList.add('guardada'); const p = app.querySelectorAll('.pasos i'), x = b.querySelector('span')!; p[estado.serie - 1]!.className = 'si'; x.textContent = 'Serie guardada'
    let q = 120; const pinta = () => { x.textContent = `Descanso ${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}` }
    setTimeout(() => { pinta(); reloj = window.setInterval(() => { q--; pinta(); if (!q) clearInterval(reloj) }, 1000) }, 1400)
  }
})
await Promise.all([document.fonts.ready, app.querySelector('img')!.decode()])
document.body.dataset.listo = '1'
