import { createSimulation } from './simulation'
import { createGraphics } from './graphics'
import { createPresentation } from './presentation'

const sim = createSimulation()
const graphics = createGraphics(document.querySelector('canvas')!)
const ui = createPresentation(document.querySelector('main')!, action => sim.command(action))
const tick = 1 / 60
let frame = sim.step(0)
let previous = performance.now()
let pending = 0
let request = 0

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
request = requestAnimationFrame(animate)
import.meta.hot?.dispose(() => {
  cancelAnimationFrame(request)
  ui.dispose()
  graphics.dispose()
  sim.dispose()
})
