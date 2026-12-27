import type { Drive } from '../contracts.ts'
import { clamp } from './track.ts'

const idle: Drive = { type:'drive', throttle:0, brake:0, steer:0 }
const keys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space'])

export function controls(active:()=>boolean) {
  const pressed = new Set<string>()
  let touch = idle
  function clear() {
    pressed.clear()
    touch = idle
  }
  function down(event:KeyboardEvent) {
    if (!active() || !keys.has(event.code) || event.ctrlKey || event.altKey || event.metaKey) return
    if (event.target instanceof HTMLElement && event.target.closest('input,select,textarea,[contenteditable=true]')) return
    event.preventDefault()
    pressed.add(event.code)
  }
  function up(event:KeyboardEvent) { pressed.delete(event.code) }
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown',down)
    window.addEventListener('keyup',up)
    window.addEventListener('blur',clear)
  }
  const held = (a:string,b:string) => Number(pressed.has(a) || pressed.has(b))
  return {
    clear,
    set(value:Drive) { if (active()) touch = {...value} },
    read():Drive {
      return {
        type:'drive',
        steer:clamp(held('KeyA','ArrowLeft')-held('KeyD','ArrowRight')+(touch.steer||0),-1,1),
        throttle:Math.max(held('KeyW','ArrowUp'),clamp(touch.throttle||0)),
        brake:Math.max(held('KeyS','ArrowDown'),Number(pressed.has('Space')),clamp(touch.brake||0))
      }
    },
    dispose() {
      clear()
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown',down)
        window.removeEventListener('keyup',up)
        window.removeEventListener('blur',clear)
      }
    }
  }
}
