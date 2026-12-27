import { cameras, paints, type Command, type Frame, type Settings, type View } from '../contracts'
import { engine } from './audio'
import { restore, save } from './storage'
import './style.css'

function clock(seconds: number) {
  const ticks = Math.floor(seconds*100)
  return [Math.floor(ticks/6000), Math.floor(ticks/100)%60, ticks%100]
    .map(n => String(n).padStart(2,'0')).join(':').replace(/:(\d\d)$/,'.$1')
}

export function createPresentation(root: HTMLElement, send:(action:Command)=>void): View {
  const profile = restore()
  send(profile.settings)
  const audio = engine()
  const controller = new AbortController()
  const {signal} = controller
  let frame: Frame
  let panel: 'home' | 'garage' | 'options' = 'home'
  let hud: HTMLElement[] = []
  const touches = new Map<number, HTMLElement>()
  const t = (fa:string,en:string) => profile.language === 'fa' ? fa : en
  const button = (action:string, text:string, cls='') =>
    `<button data-action="${action}" class="${cls}">${text}</button>`
  const cameraNames = () => [t('تعقیب','Chase'),t('کابین','Cockpit'),t('دماغه','Nose'),t('هوایی','Aerial')]
  const settings = () => ({...frame.settings,...profile.settings})

  function drive() {
    const keys = [...touches.values()].map(el => el.dataset.key)
    const down = (name:string) => Number(keys.includes(name))
    send({type:'drive',steer:down('left')-down('right'),throttle:down('gas'),brake:down('brake')})
  }
  function release() {
    if (!touches.size) return
    touches.forEach(el => el.classList.remove('held'))
    touches.clear()
    drive()
  }
  function raceHud() {
    const controls = [['left',t('فرمان به چپ','Steer left')],['right',t('فرمان به راست','Steer right')],['brake',t('ترمز','Brake')],['gas',t('گاز','Gas')]]
    return `<div class="race" dir="ltr">
      <div class="metrics"><div>${t('جایگاه','POS')}<b></b></div><div>${t('دور','LAP')}<b></b></div>
      <div>${t('زمان','TIME')}<b></b></div></div>
      <div class="race-tools">${button('camera','','cam')}${button('pause','')}</div>
      <div class="dash"><b></b> km/h <b></b><meter min="0" max="15000" aria-label="RPM"></meter></div>
      <div class="pedals">${controls.map(([key,label])=>`<button data-key="${key}" aria-label="${label}">${key==='left'||key==='right'?'':label}</button>`).join('')}</div>
    </div>`
  }

  function content() {
    const {mode,camera,paint,volume} = settings()
    const back = button('home',t('بازگشت','Back'))
    const options = button('options',t('تنظیمات','Settings'))
    const exit = button('reset',t('منوی اصلی','Main menu'))
    if (panel==='options') return `<h2>${t('تنظیمات','Settings')}</h2>
      <label>${t('دوربین','Camera')}<select dir="auto">${cameraNames().map((name,i) =>
      `<option value="${cameras[i]}" ${camera===cameras[i]?'selected':''}>${name}</option>`).join('')}</select></label>
      <label>${t('صدای موتور','Engine volume')}<input dir="ltr" type="range" min="0" max="100" value="${Math.round(volume*100)}"></label>
      <p>${t('حرکت با کلیدهای جهت یا','Drive with arrows or')} WASD<br>${t('دوربین','Camera')} C &nbsp; / &nbsp; ${t('توقف','Pause')} Esc</p>${back}`
    if (frame.phase==='paused') return `<h2>${t('توقف مسابقه','Paused')}</h2>
      ${button('resume',t('ادامه','Resume'),'primary')}${options}${exit}`
    if (frame.phase==='finished') return `<h2>${t('نتیجه مسابقه','Results')}</h2>
      <div class="summary">${t('جایگاه','Position')} <b dir="ltr">P${frame.cars[0].rank} / ${frame.cars.length}</b></div>
      <div class="summary">${t('زمان کل','Total time')} <b>${clock(frame.elapsed)}</b></div>
      <div class="summary">${t('بهترین دور','Best lap')} <b>${clock(frame.bestLap)}</b></div>
      <div class="summary">${t('رکورد شخصی','Personal best')} <b>${clock(profile[mode])}</b></div>
      ${button('retry',t('مسابقه دوباره','Race again'),'primary')}${exit}`
    if (panel==='garage') {
      const names = [t('نارنجی','Orange'),t('فیروزه‌ای','Turquoise'),t('آبی','Blue'),t('طلایی','Gold')]
      return `<h2>${t('گاراژ','Garage')}</h2><p>AP27 &nbsp; / &nbsp; ${t('رنگ بدنه','Livery')}</p>
        <div class="paints">${paints.map((color,i) => `<button data-action="paint${i}" aria-label="${names[i]}"
          aria-pressed="${color===paint}" style="background:${color}"></button>`).join('')}</div>${back}`
    }
    return `<h1 dir="ltr">GENESIS<br><i>2027</i></h1>
      <div class="modes">${button('race',t('مسابقه','Grand Prix'),mode==='race'?'on':'')}
      ${button('timeTrial',t('زمان‌گیری','Time trial'),mode==='timeTrial'?'on':'')}</div>
      <div class="details">${mode==='race'?t('۳ دور','3 laps'):t('۱ دور','1 lap')} &nbsp; / &nbsp;
      ${t('رکورد','Best')} <b dir="ltr">${profile[mode]?clock(profile[mode]):'--:--.--'}</b></div>
      ${button('start',t('شروع مسابقه','Start race')+' <span>❯❯</span>','primary')}
      <div class="links">${button('garage',t('گاراژ','Garage'))}${options}</div>`
  }

  function draw() {
    const focus = document.activeElement instanceof HTMLButtonElement ? document.activeElement.dataset.action : ''
    document.documentElement.lang = profile.language
    root.dir = t('rtl','ltr')
    root.className = frame.phase
    if (frame.phase==='racing') {
      root.innerHTML = raceHud()
      hud = Array.from(root.querySelectorAll('b'))
      root.querySelector('.cam')!.setAttribute('aria-label',t('دوربین','Camera'))
      root.querySelector('[data-action=pause]')!.setAttribute('aria-label',t('توقف','Pause'))
    } else {
      root.innerHTML = `<header dir="ltr"><strong><i></i>PAYENDA GP</strong>${button('lang',t('EN','فارسی'))}</header>
        <section>${content()}</section><footer dir="ltr">AP27 &nbsp; / &nbsp; GENESIS 2027</footer>`
      if (focus) (root.querySelector<HTMLButtonElement>(`[data-action="${focus}"]`) ||
        root.querySelector<HTMLButtonElement>('section button'))?.focus({preventScroll:true})
    }
  }

  function change(update: Partial<Settings>) {
    Object.assign(profile.settings,update)
    save(profile)
    send(update)
  }
  function nextCamera() {
    change({camera:cameras[(cameras.indexOf(settings().camera)+1)%cameras.length]})
  }
  root.addEventListener('click', event => {
    const action = (event.target as Element).closest('button')?.dataset.action
    if (!action) return
    switch(action) {
      case 'lang': profile.language = profile.language==='fa'?'en':'fa'; save(profile); break
      case 'home': case 'options': case 'garage': panel = action; break
      case 'race': case 'timeTrial': change({mode:action}); break
      case 'retry': send('reset'); audio.unlock(); send('start'); return
      case 'resume': case 'start': audio.unlock(); send(action); return
      case 'pause': case 'reset': send(action); return
      case 'camera': nextCamera(); return
      default: if (action.startsWith('paint')) change({paint:paints[Number(action.slice(5))]})
    }
    draw()
  },{signal})
  root.addEventListener('input', event => {
    const element = event.target
    if (element instanceof HTMLInputElement) change({volume:element.valueAsNumber/100})
    if (element instanceof HTMLSelectElement) change({camera:element.value as Settings['camera']})
  },{signal})
  root.addEventListener('pointerdown', event => {
    const el = event.target as HTMLElement
    if (!el.dataset.key) return
    event.preventDefault()
    el.setPointerCapture(event.pointerId)
    touches.set(event.pointerId, el)
    el.classList.add('held')
    drive()
  },{signal})
  root.addEventListener('lostpointercapture', event => {
    const el = touches.get(event.pointerId)
    if (!el) return
    touches.delete(event.pointerId)
    if (![...touches.values()].includes(el)) el.classList.remove('held')
    drive()
  },{signal})
  window.addEventListener('blur', release, {signal})
  window.addEventListener('keydown', event => {
    if (!frame || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.code==='KeyC' && frame.phase==='racing') nextCamera()
    if (event.key==='Escape') {
      if (panel!=='home') { panel='home'; draw() }
      else if (frame.phase==='racing') send('pause')
      else if (frame.phase==='paused') { audio.unlock(); send('resume') }
    }
  },{signal})
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && frame?.phase==='racing') {
      release()
      audio.update(0,0)
      send('pause')
    }
  },{signal})

  return {
    render(next) {
      const transition = frame?.phase !== next.phase
      frame = next
      const car = frame.cars[0]
      const {mode,volume} = frame.settings
      if (transition) {
        release()
        panel='home'
        if (frame.phase==='finished' && (!profile[mode] || frame.elapsed<profile[mode])) {
          profile[mode] = frame.elapsed
          save(profile)
        }
        draw()
      }
      if (transition || frame.phase==='racing') audio.update(car.rpm,frame.phase==='racing'?volume:0)
      if (frame.phase!=='racing') return
      const values = [car.rank+'/'+frame.cars.length,car.lap+'/'+frame.totalLaps,clock(frame.elapsed),
        String(Math.round(Math.abs(car.speed)*3.6)),car.gear<0?'R':String(car.gear||'N')]
      values.forEach((text,i)=>{ if (hud[i].textContent!==text) hud[i].textContent=text })
      root.querySelector('meter')!.value = car.rpm
    },
    dispose() {
      release()
      controller.abort()
      audio.dispose()
      root.replaceChildren()
    }
  }
}
