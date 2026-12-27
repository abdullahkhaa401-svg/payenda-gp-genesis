import type { Frame } from '../contracts'
import { clock, record } from './storage'
import type { Translate } from './language'

export function createHud(root: HTMLElement,t: Translate) {
  const controls = ['left','right','brake','gas'] as const
  root.innerHTML = `<div class="race" dir="ltr">
    <div class="metrics"><div>${t('pos')}<b></b></div><div>${t('lap')}<b></b></div>
    <div>${t('lapTime')}<b></b></div></div>
    <div class="splits"><div>${t('best')} <b></b></div><div>${t('gap')} <b></b></div></div>
    <div class="race-tools">
      <button data-action="recover" aria-label="${t('recover')}" title="${t('recover')}"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10a8 8 0 1 1 1 7M4 4v7h7" stroke="currentColor" fill="none" stroke-width="2.6"/></svg></button>
      <button data-action="camera" class="cam" aria-label="${t('camera')}"></button>
      <button data-action="pause" aria-label="${t('pause')}"></button>
    </div>
    <div class="notice" role="status"></div>
    <div class="dash"><b></b> km/h <b></b><meter min="0" max="15000" aria-label="RPM"></meter></div>
    <div class="pedals">${controls.map(key=>`<button data-key="${key}" aria-label="${t(key)}">${key==='left'||key==='right'?'':t(key)}</button>`).join('')}</div>
  </div>`
  const [pos,lap,time,best,gap,speed,gear] = root.querySelectorAll('b')
  const meter = root.querySelector('meter')!
  const notice = root.querySelector<HTMLElement>('.notice')!
  const write = (el:HTMLElement,text:string) => { if(el.textContent !== text) el.textContent = text }
  let last = -1
  return (frame:Frame) => {
    const car = frame.cars[0]
    const count = Math.ceil(frame.countdown)
    const go = frame.settings.mode!=='practice' && frame.elapsed<0.85 && !count
    const message = count ? String(count) : go ? t('go') : frame.wrongWay ? t('wrong') : frame.valid?'':t('pit')
    if (notice.textContent!==message) {
      notice.textContent = message
      notice.className = 'notice '+(count?'count':go?'green':frame.wrongWay?'warn':'invalid')
    }
    if (frame.elapsed-last<0.04) return
    last = frame.elapsed
    write(pos,car.rank+'/'+frame.cars.length)
    write(lap,frame.totalLaps?car.lap+'/'+frame.totalLaps:String(car.lap))
    write(time,clock(frame.lapTime))
    write(best,record(frame.bestLap))
    gap.parentElement!.hidden = frame.cars.length===1
    write(gap,'+'+car.gap.toFixed(2))
    write(speed,String(Math.round(Math.abs(car.speed)*3.6)))
    write(gear,car.gear<0?'R':String(car.gear||'N'))
    meter.value = car.rpm
  }
}
