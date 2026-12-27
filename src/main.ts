import { createSimulation } from './simulation'
import { createGraphics } from './graphics'
import { createPresentation } from './presentation'

const canvas = document.querySelector('canvas')!
const root = document.querySelector('main')!

function start() {
  const graphics = createGraphics(canvas)
  const sim = createSimulation()
  const ui = createPresentation(root, action => sim.command(action))
  const tick = 1 / 60
  let frame = sim.step(0)
  let previous = performance.now()
  let pending = 0
  let request = 0

  function pause() {
    if (document.hidden) {
      sim.command('pause')
      pending = 0
    }
    previous = performance.now()
  }
  function animate(now: number) {
    pending += Math.max(0, Math.min((now - previous) / 1000, 0.1))
    previous = now
    while (pending >= tick) {
      frame = sim.step(tick)
      pending -= tick
    }
    graphics.render(frame)
    ui.render(frame)
    request = requestAnimationFrame(animate)
  }

  document.addEventListener('visibilitychange', pause)
  request = requestAnimationFrame(animate)
  import.meta.hot?.dispose(() => {
    document.removeEventListener('visibilitychange', pause)
    cancelAnimationFrame(request)
    ui.dispose()
    graphics.dispose()
    sim.dispose()
  })
}

if (document.createElement('canvas').getContext('webgl2')) {
  start()
} else {
  root.firstElementChild!.textContent = 'برای اجرای بازی WebGL 2 را فعال کنید. · Please enable WebGL 2.'
}
