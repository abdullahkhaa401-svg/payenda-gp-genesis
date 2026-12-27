import { createSimulation } from './simulation'
import { createGraphics } from './graphics'
import { createPresentation } from './presentation'

const canvas = document.querySelector('canvas')!
const root = document.querySelector('main')!
const boot = document.querySelector<HTMLElement>('#boot')!
function notice(message: string) {
  boot.querySelector('span')!.textContent = message
  boot.querySelector('button')!.hidden = false
  boot.hidden = false
}

function start() {
  const graphics = createGraphics(canvas)
  const sim = createSimulation()
  const ui = createPresentation(root, action => sim.command(action))
  const tick = 1 / 60
  let frame = sim.step(0)
  let previous = performance.now()
  let nextRender = 0
  let pending = 0
  let request = 0
  let lost = false
  const events = new AbortController()
  const options = {signal:events.signal}

  function pause() {
    sim.command('pause')
    frame = sim.step(0)
    ui.render(frame)
    pending = 0
    previous = performance.now()
  }
  function schedule() {
    if (!lost && !document.hidden && !request) {
      previous = performance.now()
      nextRender = 0
      request = requestAnimationFrame(animate)
    }
  }
  function stop() {
    cancelAnimationFrame(request)
    request = 0
    pause()
  }
  function animate(now: number) {
    try {
      pending += Math.max(0, Math.min((now - previous) / 1000, 0.25))
      previous = now
      // Simulation substeps the batch at 60 Hz. Only allocate its final snapshot.
      const ticks = Math.floor(pending / tick)
      if (ticks) {
        frame = sim.step(ticks * tick)
        pending -= ticks * tick
      }
      // Keep input and simulation at 60 Hz even with the 30 FPS visual cap.
      if (now + 0.75 >= nextRender) {
        const interval = 1000 / frame.settings.fps
        nextRender = now - nextRender > interval ? now + interval : nextRender + interval
        graphics.render(frame)
        ui.render(frame)
        if (!lost) boot.hidden = true
      }
      request = requestAnimationFrame(animate)
    } catch (error) {
      console.error(error)
      notice('اجرای بازی متوقف شد · Rendering interrupted')
      ui.dispose()
      sim.dispose()
      graphics.dispose()
      events.abort()
    }
  }

  document.addEventListener('visibilitychange', () => document.hidden ? stop() : schedule(), options)
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    lost = true
    stop()
    notice('در انتظار بازگشت پردازش گرافیکی · Waiting for graphics recovery')
  }, options)
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false
    schedule()
  }, options)
  schedule()
  import.meta.hot?.dispose(() => {
    events.abort()
    cancelAnimationFrame(request)
    ui.dispose()
    graphics.dispose()
    sim.dispose()
  })
}

try {
  if (!window.WebGL2RenderingContext) throw Error('WebGL 2 unavailable')
  start()
} catch (error) {
  console.error(error)
  notice('آغاز بازی ممکن نشد. پشتیبانی WebGL 2 را بررسی کنید. · Check WebGL 2 support.')
}
