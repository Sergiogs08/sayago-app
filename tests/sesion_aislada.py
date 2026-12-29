"""Usar solo con dist-mock en el puerto 4230. Ver docs/COACH-ARENA.md."""
import time,json,os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
 c=b.new_context(service_workers='block',viewport={'width':390,'height':844})
 p=c.new_page()
 p.set_default_timeout(12000)
 p.on('pageerror',lambda e: print('error', str(e)[:90]))
 uid='00000000-0000-4000-8000-000000000001'
 def session(ttl):
  return dict(access_token='fixture',refresh_token='fixture-refresh',token_type='bearer',expires_in=ttl,expires_at=int(time.time())+ttl,user={'id':uid,'email':'fixture@example.invalid'})
 hits=[]
 def mock(route):
  url=route.request.url
  if '/auth/v1/token' in url:
   hits.append('refresh')
   return route.fulfill(json=session(3600))
  if '/perfiles' in url:return route.fulfill(json={'id':uid,'rol':'atleta','nombre':'Prueba'})
  route.fulfill(status=503,json={'message':'fixture offline'})
 p.route('https://fixture.invalid/**',mock)
 print('inicio');p.goto('http://127.0.0.1:4230/',wait_until='domcontentloaded');print('abierta')
 p.evaluate("s=>localStorage.setItem('sayago-sesion',JSON.stringify(s))",session(-10))
 p.reload(wait_until='domcontentloaded')
 p.wait_for_function("localStorage.getItem('sayago-acceso')!==null")
 assert hits and json.loads(p.evaluate("localStorage.getItem('sayago-acceso')"))['usuario']['id']==uid
 print('renovación y recuperación sin metadatos OK')
 p.evaluate("localStorage.setItem('sayago-acceso', JSON.stringify({modo:'servidor',usuario:{id:'otra',rol:'preparador'}}))")
 p.reload(wait_until='domcontentloaded')
 p.wait_for_function("JSON.parse(localStorage.getItem('sayago-acceso')).usuario.rol==='atleta'")
 print('cambio de cuenta OK')
 p.evaluate("localStorage.removeItem('sayago-sesion')")
 p.reload(wait_until='domcontentloaded')
 p.wait_for_selector('input[type=password]')
 print('sin sesión requiere entrar OK')
 b.close()
