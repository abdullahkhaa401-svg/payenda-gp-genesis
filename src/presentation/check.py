"""Run against Vite using python and playwright with Chromium installed."""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(has_touch=True, viewport={"width":360,"height":640})
    page.route('http://localhost:5173/fixture', lambda route: route.fulfill(
        content_type='text/html',body='<meta charset="utf-8"><main></main>'))
    page.goto('http://localhost:5173/fixture')
    page.set_default_timeout(15000)
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))

    def action(name):
        page.locator('[data-action='+name+']').click()

    def render(phase):
        page.evaluate('phase => ui.render({...frame,phase})', phase)

    def mount():
        page.evaluate("""async () => {
          const mod = await import('/src/presentation/index.ts')
          window.commands = []
          const {defaults}=await import('/src/contracts.ts')
          window.frame={settings:defaults,countdown:0,valid:true,lapTime:10,
          cars:[{speed:20,throttle:1,brake:0,slip:0,gap:0,impact:0,rpm:4000,gear:2,rank:1,lap:1}],totalLaps:3,elapsed:107,bestLap:30}
          window.ui=mod.createPresentation(document.querySelector('main'),a=>commands.push(a))
        }""")
        render('garage')

    page.evaluate('''() => {
      window.contexts=[]
      window.AudioContext=class extends AudioContext {
        constructor() {super();contexts.push(this)}
      }
    }''')
    mount()
    assert page.evaluate('contexts.length') == 0
    assert page.locator('main').get_attribute('dir')=='rtl'
    for width,height in [(320,568),(812,375),(1440,900),(360,640)]:
        page.set_viewport_size(dict(width=width,height=height))
        assert page.evaluate("""() => Array.from(document.querySelectorAll('button')).every(el=>{
          const box=el.getBoundingClientRect()
          return box.right<=innerWidth && box.x>=0 && box.bottom<=innerHeight && box.y>=0
        })""")
    action('lang')
    assert page.evaluate('contexts.length') == 1
    action('garage')
    for i in range(4):
        action('paint'+str(i))
    action('paint2')
    page.locator('input[name=garageAngle]').press('End')
    assert page.evaluate('commands.at(-1).garageAngle===Math.PI')
    action('home')
    action('options')
    page.locator('[name=camera]').select_option('nose')
    page.locator('[name=fps]').select_option('30')
    page.locator('[name=quality]').select_option('high')
    page.locator('[name=shake]').uncheck()
    for name in ['sensitivity','volume','engineVolume','effectsVolume']:
        page.locator('[name='+name+']').press('End')
    page.locator('[name=language]').select_option('fa')
    page.locator('[name=language]').select_option('en')
    page.keyboard.press('Escape')
    for mode in ['practice','timeTrial','race']:
        action(mode)
        assert page.evaluate('commands.at(-1).mode')==mode
    page.locator('[data-action=start]').focus()
    page.keyboard.press('Enter')
    assert page.evaluate('commands.at(-1)')=='start'
    page.evaluate('frame.countdown=3')
    render('racing')
    assert page.locator('.notice').inner_text()=='3'
    for width,height in [(320,568),(800,360),(360,640)]:
        page.set_viewport_size(dict(width=width,height=height))
        assert page.evaluate('''() => {
          const box=name=>document.querySelector(name).getBoundingClientRect()
          return box('.metrics').right <= box('.race-tools').left &&
                 (box('.dash').bottom<=box('.pedals').top ||
                  box('.dash').left>=box('[data-key=right]').right)
        }''')
    page.evaluate('frame.countdown=0;frame.wrongWay=true')
    render('racing')
    assert page.locator('.notice').inner_text()=='Wrong way'
    page.keyboard.press('r')
    assert page.evaluate('commands.at(-1)')=='recover'
    action('recover')
    assert page.evaluate('commands.at(-1)')=='recover'
    assert '72' in page.locator('.dash').inner_text()
    session=page.context.new_cdp_session(page)
    points=[]
    for idx,key in enumerate(['gas','left']):
        area=page.locator('[data-key='+key+']').bounding_box()
        points.append(dict(id=idx,x=area['x']+10,y=area['y']+10))
        session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=points))
    assert page.evaluate('commands.at(-1)')==dict(type='drive',steer=1,brake=0,throttle=1)
    session.send('Input.dispatchTouchEvent',dict(type='touchCancel',touchPoints=[]))
    page.wait_for_function("commands.at(-1).steer===0 && commands.at(-1).throttle===0")
    page.keyboard.press('Escape')
    assert page.evaluate('commands.at(-1)')=='pause'
    render('paused')
    action('resume')
    render('finished')
    assert '01:47.00' in page.locator('main').inner_text()
    page.evaluate('ui.dispose()')
    page.wait_for_function('contexts[0].state==="closed"')
    mount()
    assert page.evaluate('commands[0]')==dict(camera='nose',paint='#db212c',language='en',
        volume=1,engineVolume=1,effectsVolume=1,sensitivity=1.5,shake=False,garageAngle=0,
        mode='race',fps=30,quality='high')
    assert '01:47.00' in page.locator('main').inner_text()
    page.evaluate('frame.elapsed=4;frame.valid=false')
    render('finished')
    assert '01:47.00' in page.locator('main').inner_text()
    assert 'Recovery used' in page.locator('main').inner_text()
    render('garage')
    action('options')
    action('defaults')
    assert page.locator('main').get_attribute('dir')=='rtl'
    page.evaluate("ui.dispose();localStorage.setItem('payenda-v1','{')")
    mount()
    assert page.evaluate("commands[0].fps") == 60
    page.evaluate('void (window.AudioContext=class {constructor(){throw Error("Audio blocked")}})')
    action('lang')
    assert page.locator('main').get_attribute('dir')=='ltr'
    assert not errors, errors
    browser.close()
    print('PASS')
