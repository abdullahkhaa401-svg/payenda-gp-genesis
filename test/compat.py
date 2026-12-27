"""Firefox compatibility and WebGL-disabled Chromium fallback."""
from playwright.sync_api import sync_playwright
from shutil import which
import os
with sync_playwright() as p:
 for name in os.getenv('BROWSERS','chromium,webkit').split(','):
    b=getattr(p,name).launch(timeout=20000) if name!='chromium' else p.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
    t=b.new_page(viewport=dict(width=960,height=580))
    errors=[]
    t.on('pageerror',lambda error:errors.append(str(error)))
    assert t.goto(os.getenv('SITE_URL','http://localhost:3000/')).status==200
    t.wait_for_selector('#load',state='hidden')
    t.click('a[href="#ap27"]')
    t.wait_for_selector('h1:has-text("AP27")')
    flat=bool(t.locator('body.flat').count())
    print(name,'fallback',flat,flush=True)
    if flat:
        assert t.evaluate("""async()=>{const img=new Image();img.src='ap27.webp';await img.decode();return img.width>0}""")
    t.click('.launch')
    t.wait_for_selector('main.garage, #boot button:visible')
    print('game',t.locator('main').get_attribute('class') or t.inner_text('#boot'),errors)
    assert not errors
    b.close()
