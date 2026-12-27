"""Run with Python Playwright and Chromium against npm run dev."""
from playwright.sync_api import sync_playwright
from shutil import which
import os

with sync_playwright() as engine:
    browser = engine.chromium.launch(executable_path=which('chromium'),
        args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport=dict(width=800,height=480),has_touch=True)
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
    # Observe the running simulation without exposing any test hooks in production.
    def observe(route):
        response = route.fetch()
        body = response.text().replace('sim.step(0)', '(window.simTest = sim).step(0)')
        route.fulfill(response=response,body=body)
    page.route('**/src/main.ts*',observe)
    page.set_default_timeout(45000)
    def click(action):
        page.locator('[data-action="'+action+'"]').dispatch_event('click')
    try:
        page.goto(os.getenv("DEV_URL","http://localhost:5173").rstrip('/') + '/play.html')
        click('garage')
        click('paint2')
        click('home')
        click('start')
        page.wait_for_selector('main.racing')
        page.evaluate("simTest.step(3)")
        page.keyboard.down('ArrowUp')
        page.wait_for_function('simTest.step(0).cars[0].speed>2')
        page.keyboard.up('ArrowUp')
        for _ in range(4):
            camera = page.evaluate('simTest.step(0).settings.camera')
            click('camera')
            page.wait_for_function('old => simTest.step(0).settings.camera !== old',arg=camera)
        click('pause')
        page.wait_for_selector('main.paused')
        click('resume')
        page.wait_for_selector('main.racing')
        click('pause')
        click('reset')
        page.set_viewport_size(dict(width=390,height=844))
        click('start')
        page.wait_for_selector("main.racing")
        page.evaluate("simTest.step(3)")
        gas=page.locator('[data-key=gas]').bounding_box()
        touch=page.context.new_cdp_session(page)
        touch.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[
            dict(x=gas['x']+gas['width']/2,y=gas['y']+gas['height']/2)]))
        page.wait_for_function('simTest.step(0).cars[0].speed>1')
        touch.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        print('keyboard, camera cycle, pause/resume, reset, touch passed')
        page.evaluate("""async () => {
          const {pilot} = await import('/src/simulation/driving.ts')
          const {project} = await import('/src/simulation/track.ts')
          let frame = simTest.step(0)
          for(let i=0;i<18000 && frame.phase==='racing';i++){
            const field = frame.cars.map(c=>({...c,distance:project(c).s,lane:-2.4}))
            simTest.command(pilot(field[0],field,1))
            frame = simTest.step(1/60)
          }
          if(frame.phase!=='finished') throw Error(JSON.stringify(frame))
        }""")
        page.wait_for_selector('main.finished')
        print(page.locator('main').inner_text())
        assert page.evaluate("JSON.parse(localStorage.getItem('payenda-v1')).race > 0")
        click('retry')
        page.wait_for_selector('main.racing')
        assert not errors, errors
    finally:
        print(errors[:3])
        browser.close()
