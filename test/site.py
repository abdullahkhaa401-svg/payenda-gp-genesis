"""Exercise the public experience in a new browser context without stored credentials."""
from playwright.sync_api import sync_playwright
import os
from shutil import which
url=os.getenv('SITE_URL','http://localhost:3000/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader','--enable-precise-memory-info'])
 t=b.new_page(viewport=dict(width=1280,height=800),has_touch=True,ignore_https_errors=os.getenv('TEST_PROXY')=='1')
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 t.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
 t.set_default_timeout(45000)
 def shot(name):
    if os.getenv('CAPTURE'):t.screenshot(path='docs/'+name+'.png')
 def click(sel): t.locator(sel).click()
 try:
    assert t.goto(url).status==200
    t.wait_for_selector('#load',state='hidden')
    print('ready ms / JS heap',t.evaluate('[performance.now(),performance.memory.usedJSHeapSize]'),flush=True)
    assert not t.locator('body.flat').count(),errors
    t.wait_for_timeout(1800)
    shot('desktop')
    before=t.screenshot()
    t.mouse.move(820,400);t.mouse.down();t.mouse.move(980,400,steps=6);t.mouse.up()
    t.wait_for_timeout(500)
    assert before!=t.screenshot()
    click('#next')
    assert t.locator('h1').inner_text().startswith('AP27')
    click('#lite')
    for i in range(4):click('#colors button:nth-child('+str(i+1)+')')
    click('nav a[href="#racing"]')
    t.wait_for_selector('h1:has-text("PAYENDA")')
    click('#lang')
    assert t.locator('html').get_attribute('lang')=='en'
    click('#prev')
    click('.brand')
    click('#lang')
    click('#colors button:nth-child(3)')
    for w,h in [(568,320),(360,740),(390,844)]:
        t.set_viewport_size(dict(width=w,height=h))
        t.wait_for_timeout(550)
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if w==390:shot('mobile')
        if w==568:shot('landscape')
    click('.launch')
    t.wait_for_selector('main.garage')
    shot('game-mobile')
    click('a.site')
    t.wait_for_selector('#load',state='hidden')
    assert t.locator('#lite').get_attribute('aria-pressed')=='true'
    print('navigation passed',t.url,flush=True)
    assert not errors,errors
 finally:
    print('errors',errors[:3])
    b.close()
