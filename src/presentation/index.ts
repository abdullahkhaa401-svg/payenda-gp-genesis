import { icon,logo } from './marks'
import { cameras, defaults, paints, type Command, type Frame, type Settings, type View } from '../contracts'
import { engine } from './audio'
import { restore, save } from './storage'
import { createHud } from './hud'
import { translate } from './language'
import { button, content, type Panel } from './panels'
import './style.css'

export function createPresentation(root: HTMLElement, send:(action:Command)=>void): View {
  const profile = restore()
  send({...profile.settings})
  const audio = engine()
  const controller = new AbortController()
  const {signal} = controller
  let frame: Frame
  let panel: Panel = 'home'
  let hud: ReturnType<typeof createHud> | undefined
  const touches = new Map<number, HTMLElement>()
  function drive() {
    const keys = [...touches.values()].map(el => el.dataset.key)
    const down = (name:string) => Number(keys.includes(name))
    send({type:'drive',steer:down('left')-down('right'),throttle:down('gas'),brake:down('brake')})
  }
  function release() {
    if (!touches.size) return
    const previous=[...touches]
    touches.clear()
    for (const [id,el] of previous) {
      el.classList.remove('held')
      if (el.hasPointerCapture(id)) el.releasePointerCapture(id)
    }
    drive()
  }
  function draw() {
    const t = translate(profile.settings.language)
    const focus = document.activeElement instanceof HTMLButtonElement ? document.activeElement.dataset.action : ''
    document.documentElement.lang = profile.settings.language
    root.dir = profile.settings.language==='fa'?'rtl':'ltr'
    root.className = frame.phase
    root.dataset.panel = panel
    if (frame.phase==='racing') {
      hud = createHud(root,t)
    } else {
      hud = undefined
      root.innerHTML = `<header dir="ltr"><strong>${logo}PAYENDA GP</strong>
        <small>1.0 RC2</small>
        ${frame.phase==='garage' && panel==='home' ?
          `<a class="site" href="./" dir="${root.dir}" aria-label="${t('site')}" title="${t('site')}">${icon('left')}<span>${t('site')}</span></a>` : ''}
        ${button('lang',icon('lang')+t('lang'))}</header>
        <section>${content(panel,frame,profile,t)}</section>
        <footer dir="ltr">PAYENDA RACING <span>AP27</span></footer>`
      if (focus) (root.querySelector<HTMLButtonElement>(`[data-action="${focus}"]`) ||
        root.querySelector<HTMLButtonElement>('section button'))?.focus({preventScroll:true})
    }
  }
  function change(update: Partial<Settings>) {
    profile.settings = {...profile.settings,...update}
    if (update.garageAngle===undefined) save(profile)
    send(update)
  }
  function nextCamera() {
    change({camera:cameras[(cameras.indexOf(profile.settings.camera)+1)%cameras.length]})
  }
  function recover() {
    if (frame.phase==='racing' && !frame.countdown) send('recover')
  }
  root.addEventListener('click', event => {
    const action = (event.target as Element).closest('button')?.dataset.action
    if (!action) return
    if (action==='pause' || action==='reset') release()
    audio.interact(profile.settings)
    switch(action) {
      case 'lang': change({language:profile.settings.language==='fa'?'en':'fa'}); break
      case 'home': case 'options': case 'garage':
        if (panel==='garage') change({garageAngle:0})
        panel=action
        break
      case 'defaults':
        change({...defaults,mode:profile.settings.mode,paint:profile.settings.paint})
        save(profile)
        break
      case 'race': case 'timeTrial': case 'practice': change({mode:action}); break
      case 'retry': send('reset'); send('start'); return
      case 'resume': case 'start': case 'pause': case 'reset': send(action); return
      case 'camera': nextCamera(); return
      case 'recover': recover(); return
      default: if (action.startsWith('paint')) change({paint:paints[Number(action.slice(5))]})
    }
    draw()
  },{signal})
  root.addEventListener('input', event => {
    const el = event.target
    if (el instanceof HTMLInputElement) {
      if (el.name==='shake') change({shake:el.checked})
      else if (el.name==='garageAngle') change({garageAngle:el.valueAsNumber*Math.PI/180})
      else {
        change({[el.name]:el.valueAsNumber/100})
        const output=el.closest('label')?.querySelector('output')
        if(output) output.value=el.value+'%'
      }
    }
    if (el instanceof HTMLSelectElement) {
      change({[el.name]:el.name==='fps'?Number(el.value):el.value})
      if (el.name==='language') draw()
    }
  },{signal})
  root.addEventListener('pointerdown', event => {
    const el = event.target as HTMLElement
    if (!el.dataset.key || frame.phase!=='racing') return
    event.preventDefault()
    el.setPointerCapture(event.pointerId)
    touches.set(event.pointerId, el)
    el.classList.add('held')
    drive()
  },{signal})
  function lift(event:PointerEvent) {
    const el = touches.get(event.pointerId)
    if (!el) return
    touches.delete(event.pointerId)
    if (![...touches.values()].includes(el)) el.classList.remove('held')
    drive()
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture'] as const) {
    root.addEventListener(name,lift,{signal})
  }
  window.addEventListener('blur', release, {signal})
  window.addEventListener('pagehide', () => {
    release()
    audio.mute()
    if (frame?.phase==='racing') send('pause')
  }, {signal})
  window.addEventListener('keydown', event => {
    if (!frame || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.code==='KeyC' && frame.phase==='racing') nextCamera()
    if (event.code==='KeyR') recover()
    if (event.key==='Escape') {
      if (panel!=='home') {
        if (panel==='garage') change({garageAngle:0})
        panel='home'
        draw()
      }
      else if (frame.phase==='racing') { release(); send('pause') }
      else if (frame.phase==='paused') { audio.interact(profile.settings); send('resume') }
    }
  },{signal})
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && frame?.phase==='racing') {
      release()
      audio.mute()
      send('pause')
    }
  },{signal})

  return {
    render(next) {
      const transition = frame?.phase !== next.phase
      frame = next
      const {mode} = frame.settings
      if (frame.valid && frame.bestLap>0 && (!profile.bestLap || frame.bestLap<profile.bestLap)) {
        profile.bestLap=frame.bestLap
        save(profile)
      }
      if (transition) {
        release()
        panel='home'
        if (frame.phase==='finished' && frame.valid && mode!=='practice' && frame.elapsed>0 &&
            (!profile[mode] || frame.elapsed<profile[mode])) {
          profile[mode] = frame.elapsed
          save(profile)
        }
        draw()
      }
      if (transition || frame.phase==='racing') audio.update(frame)
      hud?.(frame)
    },
    dispose() {
      release()
      controller.abort()
      audio.dispose()
      root.replaceChildren()
    }
  }
}
