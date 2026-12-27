"""Run from project root against the local Vite development server using Playwright."""
from os import getenv
from playwright.sync_api import sync_playwright
from shutil import which

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport=dict(width=640,height=360))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    url = getenv('VITE_URL','http://localhost:5173')+'/graphics-check'
    page.route(url,lambda r:r.fulfill(content_type='text/html',body='<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas>'))
    page.goto(url)
    page.evaluate("""async()=>{
      const {createGraphics}=await import('/src/graphics/index.ts')
      const {paints,cameras,defaults}=await import('/src/contracts.ts')
      const canvas=document.querySelector('canvas')
      const g=createGraphics(canvas)
      const gl=canvas.getContext('webgl2')
      const cars=Array.from({length:8},(_,k)=>({
        id:'p'+k,x:k%2?2.4:-2.4,z:-10-k*7,yaw:0,speed:54,
        wheelAngles:[.1,.4,.2,.3],steer:.08,impact:0,roll:0,pitch:0,suspension:0,
        offTrack:false,slip:.67
      }))
      window.draw=([quality,i,phase])=>{
        g.render({phase,elapsed:3+i/5,cars,
          settings:{...defaults,quality,paint:paints[i%4],camera:cameras[i%4]}})
        const pixels=new Uint8Array(128*4)
        gl.readPixels(canvas.width/2-64,canvas.height/2,128,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        if(!pixels.some((x,n)=>n%4!==3 && x>5))throw Error('Blank frame')
        if(gl.isContextLost() || gl.getError()!==gl.NO_ERROR)throw Error('WebGL error')
        return [canvas.width,canvas.height]
      }
      window.dispose=()=>g.dispose()
    }""")
    for phase in ('garage','racing'):
        for i,quality in enumerate(('auto','high','low','medium','high','low','high','low')):
            print(phase,quality,page.evaluate('args=>draw(args)',[quality,i,phase]),flush=True)
    page.set_viewport_size(dict(width=390,height=844))
    page.wait_for_timeout(150)
    print('portrait',page.evaluate('draw(["low",0,"garage"])'))
    page.evaluate('dispose()')
    assert not errors,errors
    browser.close()
