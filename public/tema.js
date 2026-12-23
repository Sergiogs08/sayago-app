// Aplica el tema guardado antes de pintar
try{var p=JSON.parse(localStorage.getItem('sayago-preferencias')||'{}').tema,o=p==='oscuro'||(p!=='claro'&&matchMedia('(prefers-color-scheme:dark)').matches);document.documentElement.dataset.tema=o?'oscuro':'claro';document.querySelector('meta[name=theme-color]').content=o?'#0a1530':'#d9cbb4'}catch(e){}
