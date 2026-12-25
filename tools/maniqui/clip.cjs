// Graba un ejercicio fotograma a fotograma, con el mismo rodaje y la misma vida que el reproductor.
// uso: node tools/maniqui/clip.cjs salida.mp4 ejercicio desde hasta [ancho alto fps kg fijo]   (fijo: sin cambios de plano) — necesita `npx vite` en 5173 y ffmpeg
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process')
const [,, S, id, a = 0, b = 9.4, W = 540, H = 675, FPS = 25, kg = 0, fijo = ''] = process.argv, U = process.env.U || 'http://127.0.0.1:5173/', N = 3
;(async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'clip')), n = Math.round((b - a) * FPS), br = await chromium.launch()
  await Promise.all(Array.from({ length: N }, async (_, w) => {
    const p = await br.newPage(); await p.routeWebSocket(/.*/, () => {}); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(U + 'iconos/').catch(() => {})
    await p.evaluate(async ([id, W, H, kg0, fijo]) => {
      const [E, M, X, B, C, R, T, V, D] = await Promise.all(['maniqui/escena.ts', 'maniqui/motor.ts', 'maniqui/ejercicios.ts', 'dominio/biblioteca.ts', 'dominio/carga.ts', 'maniqui/rodaje.ts', 'maniqui/mates.ts', 'maniqui/vida.ts', 'maniqui/Demo.tsx'].map((q) => import(`/src/${q}`)))
      const c = await M.cargarCuerpo(), l = document.createElement('canvas'); l.width = W; l.height = H; const e = new M.Escultura(l, c); e.ponSala(await M.cargarSala())
      const d = X.DEMOS[id], ej = B.EJERCICIOS.find((q) => q.id === id), kg = kg0 || C.deMuestra(ej), base = { ...E.encuadre(c, d, kg), lente: R.OBJETIVO }, oro = [E.oroLados(E.oroDe(ej), d), E.oroLados(E.oroDe(ej), d, true)], pl = R.planosDe(c, d, ej, kg), libre = ej.equipo === 'barra' || ej.equipo === 'mancuernas'
      window.pinta = (t0, dt, previo) => { const carne = new V.Inercia(); let sigue = null; for (let i = previo; i >= 0; i--) { const t = Math.max(0, t0 - i * dt), n = Math.floor(t / V.CICLO), q = d.quieto ? { k: 0.5 - 0.5 * Math.cos(t * 1.6) } : D.momento(t, d.baja), tr = V.trance(t, d, libre, ej.equipo === 'mancuernas'), otro = !!d.alterna && n % 2 === 1, { r, piezas } = E.plantea(c, d, q.k, otro, kg, 1, d.quieto ? Math.sin(t * 1.6) : D.aire(t, d.baja) * (1 + 0.5 * V.cansa(t)), tr.vivo), act = d.quieto ? 0.7 : d.baja ? 1 - q.k : q.k, o = oro[otro ? 1 : 0], y = carne.paso(E.contrae(c, r, o, 0.75 + act * 0.35), (r.manos[0].p[1] + r.manos[1].p[1]) / 2, i === previo ? 0 : dt, kg, tr.tiembla, t, o)
        let m = n % pl.reduce((x, z) => x + z.reps, 0), j = 0; while (m >= pl[j].reps) m -= pl[j++].reps; const P = fijo ? pl[0] : pl[j], av = fijo ? 0.5 : (m + (t % V.CICLO) / V.CICLO) / P.reps, zo = P.empuja[0] + (P.empuja[1] - P.empuja[0]) * av, x = P.foco && T.mas(r.p[P.foco[0]], [0, P.foco[2] ?? 0, 0]), s = 1 - Math.exp(-3.6 * dt); if (x) sigue = sigue ? T.mas(T.por(sigue, 1 - s), T.por(x, s)) : x
        if (!i) { let en = E.enmarca(base, P.giro + P.deriva * (av - 0.5), P.alza, W / H); en.radio /= zo; if (P.foco) en = { ...en, centro: T.mas(T.por(x, 0.45), T.por(sigue, 0.55)), radio: P.foco[1] / zo }; e.pintar(r, piezas, o, 0.25 + act * 0.75, { ...en, sala: 1, bruma: P.bruma, cala: P.cala ? 1 : 0, gesto: tr.gesto, comba: y.comba }, y.hincha); return l.toDataURL('image/jpeg', 0.93) } } }
    }, [id, +W, +H, +kg, fijo])
    for (let i = w; i < n; i += N) { const x = await p.evaluate(([t, dt]) => window.pinta(t, dt, 40), [+a + i / FPS, 1 / FPS]); fs.writeFileSync(path.join(d, String(i).padStart(4, '0') + '.jpg'), Buffer.from(x.split(',')[1], 'base64')) }
  })); await br.close()
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(d, '%04d.jpg'), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', S]); fs.rmSync(d, { recursive: true }); console.log(S, n, 'fotogramas')
})().catch((e) => { console.log(e.message.slice(0, 900)); process.exit(1) })
