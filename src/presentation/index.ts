import type { Command, View } from '../contracts'
import './style.css'

export function createPresentation(root: HTMLElement, send:(action:Command)=>void): View {
  root.innerHTML = `<header><strong>/// PAYENDA GP</strong><span>01 &nbsp; / &nbsp; GARAGE</span></header>
    <section><h1>GENESIS<br><em>2027</em></h1>
    <button>Spin wheel ▶</button></section>
    <footer>COMPONENT 001 &nbsp; / &nbsp; SLICK TYRE <time>0.00 s</time></footer>`
  const button = root.querySelector('button')!
  const timer = root.querySelector('time')!
  let running = false
  button.onclick = () => send(running ? 'pause' : timer.dataset.started ? 'resume' : 'start')
  return {
    render(frame) {
      running = frame.phase === 'racing'
      if (running) timer.dataset.started = 'true'
      const label = running ? 'Pause wheel Ⅱ' : 'Spin wheel ▶'
      if (button.textContent !== label) button.textContent = label
      timer.textContent = frame.elapsed.toFixed(2)+' s'
    },
    dispose() { root.replaceChildren() }
  }
}
