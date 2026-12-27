import { icon } from './marks'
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
      ${(['recover','camera','pause'] as const).map(name =>
        `<button data-action="${name}" aria-label="${t(name)}" title="${t(name)}">${icon(name)}</button>`).join('')}
    </div>
    <div class="notice" role="status"></div>
    <div class="dash"><b aria-label="${t('speed')}"></b><span>km/h</span><b aria-label="${t('gear')}"></b>
      <div class="rpm" role="meter" aria-label="RPM" aria-valuemin="0" aria-valuemax="15000"><i></i></div></div>
    <div class="pedals">${controls.map(key=>`<button data-key="${key}" aria-label="${t(key)}">${key==='left'||key==='right'?icon(key):t(key)}</button>`).join('')}</div>
  </div>`
  const [pos,lap,time,best,gap,speed,gear] = root.querySelectorAll('b')
  const meter = root.querySelector<HTMLElement>('.rpm')!
  const fill = meter.querySelector('i')!
  const notice = root.querySelector<HTMLElement>('.notice')!
  const write = (el:HTMLElement,text:string) => { if(el.textContent !== text) el.textContent = text }
  let last = -1
  return (frame:Frame) => {
    const car = frame.cars[0]
    const count = Math.ceil(frame.countdown)
    const go = frame.settings.mode!=='practice' && frame.elapsed<0.85 && !count
    const message = count ? String(count) : go ? t('go') : frame.wrongWay ? t('wrong') : car.offTrack ? t('offTrack') : frame.valid?'':t('pit')
    if (notice.textContent!==message) {
      notice.textContent = message
      notice.className = 'notice '+(count?'count':go?'green':frame.wrongWay || car.offTrack?'warn':'invalid')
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
    const rpm=Math.min(15000,Math.round(car.rpm))
    meter.setAttribute('aria-valuenow',String(rpm))
    fill.style.transform='scaleX('+rpm/15000+')'
    meter.classList.toggle('redline', rpm>13000)
  }
}
