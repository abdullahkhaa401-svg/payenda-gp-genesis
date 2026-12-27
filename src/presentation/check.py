"""Run against Vite using python and playwright with Chromium installed."""
from playwright.sync_api import sync_playwright
from os import getenv

fixture = getenv('PAYENDA_DEV_URL','http://localhost:5173').rstrip('/') + '/fixture'


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(has_touch=True, reduced_motion="reduce", viewport={"width":360,"height":640})
    page.route(fixture, lambda route: route.fulfill(
        content_type='text/html',body='<meta charset="utf-8"><main></main>'))
    page.goto(fixture)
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
      window.contexts=[]; window.voices=0
      window.AudioContext=class extends AudioContext {
        constructor() {super();contexts.push(this)}
        createOscillator() { voices++; return super.createOscillator() }
      }
    }''')
    mount()
    assert page.evaluate('contexts.length') == 0
    assert page.locator('main').get_attribute('dir')=='rtl'
    assert page.locator('.site').get_attribute('href')=='./'
    for width,height in [(320,568),(568,320),(812,375),(1440,900),(360,640)]:
        page.set_viewport_size(dict(width=width,height=height))
        assert page.evaluate("""() => Array.from(document.querySelectorAll('button,a')).every(el=>{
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
    for width,height in [(320,568),(568,320),(800,360),(360,640)]:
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
    page.wait_for_timeout(550)
    # Count actual Web Audio voices for a shift and a steady frame.
    before = page.evaluate('voices')
    page.evaluate('frame.elapsed+=1; frame.cars[0].gear=3; frame.cars[0].rpm=13500')
    render('racing')
    render('racing')
    assert page.evaluate('voices') == before+1
    assert page.locator('.rpm.redline').get_attribute('aria-valuenow')=='13500'
    assert page.locator('.dash b').last.inner_text()=='3'
    page.evaluate('frame.elapsed=107')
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
    for how in ['blur','pagehide','pause','Escape']:
        session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=points[:1]))
        page.wait_for_function("commands.at(-1).throttle===1")
        if how=='Escape':
            page.keyboard.press('Escape')
        elif how=='pause':
            page.locator('[data-action=pause]').dispatch_event('click')
        else:
            page.evaluate("name=>window.dispatchEvent(new Event(name))",how)
        assert page.evaluate("commands.filter(cmd=>cmd.type==='drive').at(-1)") == dict(
            type='drive',steer=0,brake=0,throttle=0)
        session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        if how!='blur':
            assert page.evaluate('commands.at(-1)')=='pause'
            render('paused')
            action('resume')
            render('racing')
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
