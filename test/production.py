"""Chromium production smoke test. Run with npm run preview -- --port 3000."""
from playwright.sync_api import sync_playwright
from shutil import which
import os

url = os.getenv('PAYENDA_URL','http://localhost:3000').rstrip('/') + '/play.html'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=which('chromium'),
        args=['--enable-unsafe-swiftshader','--enable-precise-memory-info'])
    page = browser.new_page(viewport={'width':854,'height':480},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.set_default_timeout(60000)
    def click(key):
        page.locator('[data-action="'+key+'"]').click()
    def shot(key):
        if os.environ.get('CAPTURE'):
            page.screenshot(path=os.environ['CAPTURE']+'/'+key+'.png')
    assert page.goto(url).status==200
    page.wait_for_selector('main.garage')
    page.evaluate("localStorage.setItem('payenda-v1','{broken')")
    page.reload()
    page.wait_for_selector('main.garage')
    shot('garage-rc')
    click('options')
    page.select_option('[name=quality]','low')
    page.select_option('[name=fps]','30')
    page.select_option('[name=language]','en')
    click('home')
    click('garage')
    for i in range(4):
        click('paint'+str(i))
    click('home')
    page.reload()
    page.wait_for_selector('main.garage')
    saved=page.evaluate("JSON.parse(localStorage.getItem('payenda-v1')).settings")
    assert saved['language']=='en' and saved['quality']=='low' and saved['fps']==30
    assert saved['paint']=='#aabac6'
    click('practice')
    click('start')
    page.wait_for_selector('main.racing')
    page.keyboard.down('w')
    page.wait_for_timeout(600)
    page.keyboard.up('w')
    page.keyboard.press('r')
    page.keyboard.press('Escape')
    page.wait_for_selector('main.paused')
    click('reset')
    click('race')
    click('start')
    page.wait_for_selector('main.racing')
    shot('start-rc')
    page.keyboard.down('w')
    # Count actual calls to the WebGL renderer over the sample period.
    print(page.evaluate("""async () => {
        const gl = document.querySelector('canvas').getContext('webgl2')
        const raw = gl.clear
        let clears = 0, raf = 0, painted = 0
        gl.clear = function(...args) { clears++; return raw.apply(gl,args) }
        const begin = performance.now(), bytes = performance.memory.usedJSHeapSize
        while(performance.now() - begin < 8000) {
          await new Promise(requestAnimationFrame)
          raf++
          if(clears>0) painted++
          clears = 0
        }
        gl.clear = raw
        return {raf,painted,ms:performance.now()-begin,bytes,endBytes:performance.memory.usedJSHeapSize}
    }"""),flush=True)
    page.keyboard.up('w')
    shot('road-rc')
    page.evaluate("""() => {
      const gl=document.querySelector('canvas').getContext('webgl2')
      const ext=gl.getExtension('WEBGL_lose_context')
      if(!ext) throw Error('Context loss unavailable')
      ext.loseContext()
      setTimeout(()=>ext.restoreContext(),1500)
    }""")
    page.wait_for_selector('#boot',state='visible')
    page.wait_for_selector('#boot',state='hidden')
    page.wait_for_selector('main.paused')
    click('reset')
    page.set_viewport_size(dict(width=390,height=844))
    shot('portrait-rc')
    click('timeTrial')
    click('start')
    page.wait_for_selector('main.racing')
    click('pause')
    click('reset')
    assert not errors,errors
    print('production passed',flush=True)
    browser.close()
