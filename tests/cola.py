"""Prueba sin servicios externos. Solo dist-mock y PostgreSQL en memoria."""
from playwright.sync_api import sync_playwright
import json, os, sys, time, subprocess
from pathlib import Path
base=Path(sys.argv[1])
db=subprocess.Popen(['node',base/'rls-aislado.mjs',base/'funciones.sql','--cola'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
for line in db.stdout:
    if line.strip()=='LISTO': break
else: raise RuntimeError('No arrancó PostgreSQL')
def sync(op):
    db.stdin.write(json.dumps(op)+'\n')
    db.stdin.flush()
    return json.loads(db.stdout.readline())
uid='00000000-0000-4000-8000-000000000003'
session=dict(access_token='fixture',refresh_token='fixture-refresh',token_type='bearer',expires_in=3600,expires_at=int(time.time())+3600,user={'id':uid,'email':'prueba@example.invalid'})
sent=[]
def route(r):
    url=r.request.url
    if '/perfiles' in url:return r.fulfill(json={'id':uid,'nombre':'Prueba','rol':'atleta'})
    if '/rpc/sincronizar' in url:
        op=r.request.post_data_json
        data=sync(op)
        assert not data['rechazadas']
        sent.extend(op['operaciones'])
        return r.fulfill(json=data)
    return r.fulfill(json=[])
try:
 with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
    c=browser.new_context(service_workers='block',viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    p=c.new_page()
    p.set_default_timeout(16000)
    p.route('https://fixture.invalid/**',route)
    p.goto('http://127.0.0.1:4230/',wait_until='domcontentloaded')
    p.evaluate("s=>localStorage.setItem('sayago-sesion',JSON.stringify(s))",session)
    p.reload(wait_until='domcontentloaded')
    p.get_by_role('button',name='Saltar',exact=True).first.click()
    vaso=p.get_by_text('Agua · + 250 ml',exact=True).first
    vaso.wait_for()
    c.set_offline(True)
    p.wait_for_function('!navigator.onLine')
    vaso.click()
    p.wait_for_function("document.querySelector('.sg-grid button strong[aria-live]')?.textContent.includes('25')")
    p.wait_for_timeout(500)
    assert not sent
    print('Guardado sin red')
    c.set_offline(False)
    for i in range(80):
        p.wait_for_timeout(150)
        if sent:break
    assert len(sent)==1, len(sent)
    rows=sync({'desde':0,'operaciones':[]})['cambios']
    assert [r['datos']['agua'] for r in rows if r['clase']=='dia']==[0.25]
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function("document.querySelector('.sg-grid button strong[aria-live]')?.textContent.includes('25')")
    assert len(sent)==1
    print('OK 250 ml recuperados de PostgreSQL, una sola escritura tras reconectar y recargar')
    browser.close()
finally:
 db.stdin.close()
 db.wait(timeout=10)
