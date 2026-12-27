"""Run against Vite using python and playwright with Chromium installed."""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(has_touch=True, viewport={"width":360,"height":640})
    page.route('http://localhost:5173/fixture', lambda route: route.fulfill(
        content_type='text/html',body='<meta charset="utf-8"><main></main>'))
    page.goto('http://localhost:5173/fixture')
    page.set_default_timeout(5000)

    def action(name):
        page.locator('[data-action='+name+']').click()

    def render(phase):
        page.evaluate('phase => ui.render({...frame,phase})', phase)

    def mount():
        page.evaluate("""async () => {
          const mod = await import('/src/presentation/index.ts')
          window.commands = []
          window.frame={settings:{camera:'chase',paint:'#ff5024',mode:'race',volume:0.5},
          cars:[{speed:20,rpm:4000,gear:2,rank:1,lap:1}],totalLaps:3,elapsed:107,bestLap:30}
          window.ui=mod.createPresentation(document.querySelector('main'),a=>commands.push(a))
        }""")
        render('garage')

    mount()
    assert page.locator('main').get_attribute('dir')=='rtl'
    for width,height in [(320,568),(812,375),(1440,900),(360,640)]:
        page.set_viewport_size(dict(width=width,height=height))
        assert page.evaluate("""() => Array.from(document.querySelectorAll('button')).every(el=>{
          const box=el.getBoundingClientRect()
          return box.right<=innerWidth && box.x>=0 && box.bottom<=innerHeight && box.y>=0
        })""")
    action('lang')
    action('garage')
    action('paint2')
    action('home')
    action('options')
    page.locator('select').select_option('aerial')
    page.keyboard.press('Escape')
    page.locator('[data-action=start]').focus()
    page.keyboard.press('Enter')
    assert page.evaluate('commands.at(-1)')=='start'
    render('racing')
    assert '72' in page.locator('.dash').inner_text()
    session=page.context.new_cdp_session(page)
    points=[]
    for idx,key in enumerate(['gas','left']):
        area=page.locator('[data-key='+key+']').bounding_box()
        points.append(dict(id=idx,x=area['x']+10,y=area['y']+10))
        session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=points))
    assert page.evaluate('commands.at(-1)')==dict(type='drive',steer=1,brake=0,throttle=1)
    session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    page.wait_for_function("commands.at(-1).steer===0 && commands.at(-1).throttle===0")
    page.keyboard.press('Escape')
    assert page.evaluate('commands.at(-1)')=='pause'
    render('paused')
    action('resume')
    render('finished')
    assert '01:47.00' in page.locator('main').inner_text()
    page.evaluate('ui.dispose()')
    mount()
    assert page.evaluate('commands[0]')==dict(camera='aerial',paint='#425cff')
    assert '01:47.00' in page.locator('main').inner_text()
    browser.close()
    print('PASS')
