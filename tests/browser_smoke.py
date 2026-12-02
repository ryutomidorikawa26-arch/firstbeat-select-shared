# Browser requests are intercepted and forwarded to the local SQLite test server.
import urllib.request, urllib.error, subprocess, time, pathlib
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
proc=subprocess.Popen(['node',str(root/'tests/local-server.mjs')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.4)
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
  errors=[]
  def forward(route):
   r=route.request; target=r.url.replace('https://firstbeat.test','http://127.0.0.1:18766',1)
   h={k:v for k,v in r.headers.items() if k in ('authorization','content-type')}
   q=urllib.request.Request(target,data=r.post_data_buffer,headers=h,method=r.method)
   try:
    with urllib.request.urlopen(q,timeout=5) as x: route.fulfill(status=x.status,body=x.read(),content_type=x.headers.get('Content-Type','text/plain'))
   except urllib.error.HTTPError as x: route.fulfill(status=x.code,body=x.read(),content_type=x.headers.get('Content-Type','text/plain'))
  def join():
   context=b.new_context(viewport={'width':390,'height':844});context.route('https://firstbeat.test/**',forward);a=context.new_page();a.on('pageerror',lambda e:errors.append(str(e)));a.goto('https://firstbeat.test/',timeout=8000);a.locator('#roomKey').wait_for(timeout=5000);a.fill('#roomKey','test-shared-secret');a.click('#join');a.locator('#accept:enabled').wait_for(timeout=10000);return a
  a=join();c=join();assert a.locator('#position').inner_text().split('ID ')[-1]!=c.locator('#position').inner_text().split('ID ')[-1];print('distinct reservations')
  a.click('#accept');a.wait_for_function("document.getElementById('accepted').textContent==='1'",timeout=10000);c.click('#reject');c.wait_for_function("document.getElementById('rejected').textContent==='1'",timeout=10000);c.wait_for_function("document.getElementById('accepted').textContent==='1'",timeout=12000);a.wait_for_function("document.getElementById('rejected').textContent==='1'",timeout=12000);print('shared counts')
  a.screenshot(path=str(root/'shared-smoke.png'));a.locator('#undo:enabled').wait_for(timeout=10000);a.click('#undo');c.wait_for_function("document.getElementById('accepted').textContent==='0'",timeout=12000);print('undo sync')
  a.reload();a.locator('#app').wait_for(timeout=10000);assert a.locator('#rejected').inner_text()=='1';assert not errors,errors;print('reload + no JS errors');b.close()
finally:
 proc.terminate();proc.wait(timeout=5)
