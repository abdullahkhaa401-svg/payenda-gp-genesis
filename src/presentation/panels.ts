import { icon,route } from './marks'
import { accents, cameras, paints, type Frame, type Settings } from '../contracts'
import { clock, record, type Profile } from './storage'
import type { Translate } from './language'

export type Panel = 'home' | 'garage' | 'options'
export const button = (action:string, text:string, cls='') =>
  `<button data-action="${action}" class="${cls}">${text}</button>`

function options(s:Settings,t:Translate) {
  function select(key:'camera'|'quality'|'fps'|'language', values:readonly (number|string)[], names:string[]) {
    return `<label>${t(key)}
      <select name="${key}">${values.map((value,i) =>
        `<option value="${value}" ${s[key]===value?'selected':''}>${names[i]}</option>`).join('')}</select></label>`
  }
  const qualities = ['auto','low','medium','high'] as const
  const sliders = ['volume','engineVolume','effectsVolume','sensitivity'] as const
  return `<h2>${t('options')}</h2><div class="settings"><fieldset><legend>${t('display')}</legend>
    ${select('camera',cameras,cameras.map(t))}
    ${select('quality',qualities,qualities.map(t))}
    ${select('fps',[30,60],['30','60'])}
    ${select('language',['fa','en'],['فارسی','English'])}
    <label>${t('shake')}<input name="shake" type="checkbox" ${s.shake?'checked':''}></label>
    </fieldset><fieldset><legend>${t('mix')}</legend>
    ${sliders.map(key => `<label><span>${t(key)} <output dir="ltr">${Math.round(s[key]*100)}%</output></span><input name="${key}" dir="ltr" type="range"
      min="${key==='sensitivity'?50:0}" max="${key==='sensitivity'?150:100}" value="${Math.round(s[key]*100)}"></label>`).join('')}
    <p>${t('drive')} WASD<br>${t('camera')} C · ${t('pause')} Esc · ${t('recover')} R<br>${t('keys')}</p></fieldset>
  </div><div class="links">${button('defaults',t('defaults'))}${button('home',t('back'),'primary')}</div>`
}

export function content(panel:Panel, frame:Frame, profile:Profile, t:Translate) {
  const {mode,paint} = profile.settings
  const best = mode==='practice' ? profile.bestLap : profile[mode]
  const exit = button('reset',t('exit'))
  const setup = button('options',icon('options')+t('options'))
  if (panel==='options') return options(profile.settings,t)
  if (frame.phase==='paused') return `<h2>${t('paused')}</h2>
    ${button('resume',t('resume'),'primary')}${button('retry',t('retry'))}${setup}${exit}`
  if (frame.phase==='finished') return `<h2>${t('results')}</h2>
    <div class="summary">${t('pos')} <b dir="ltr">P${frame.cars[0].rank} / ${frame.cars.length}</b></div>
    <div class="summary">${t('total')} <b>${clock(frame.elapsed)}</b></div>
    <div class="summary">${t('best')} <b>${record(frame.bestLap)}</b></div>
    <div class="summary">${t('pb')} <b>${record(best)}</b></div>
    ${frame.valid?'':`<p>${t('ineligible')}</p>`}
    ${button('retry',t('retry'),'primary')}${exit}`
  if (panel==='garage') {
    const names = (['black','white','red','silver'] as const).map(t)
    return `<h2 dir="ltr">AP27</h2><p>${t('spec')}</p>
      <div class="summary">${t('paint')}<b>${names[paints.indexOf(paint as typeof paints[number])]}</b></div>
      <div class="paints">${paints.map((color,i) => `<button data-action="paint${i}" aria-label="${names[i]}"
        aria-pressed="${color===paint}" style="background:linear-gradient(120deg,${color} 60%,${accents[i]} 60%)"></button>`).join('')}</div>
      <label>${t('rotate')}<input type="range" dir="ltr" name="garageAngle" min="-180" max="180" value="${Math.round(profile.settings.garageAngle*180/Math.PI)}"></label>
      ${button('home',t('back'))}`
  }
  const description = t(mode==='race'?'grid':mode==='practice'?'free':'solo')
  const start = t(mode==='race'?'start':mode==='practice'?'startPractice':'startTrial')
  return `<h1 dir="ltr">GENESIS <i>2027</i></h1>
    <div class="modes">${(['race','timeTrial','practice'] as const).map(key =>
      `<button data-action="${key}" aria-pressed="${mode===key}" class="${mode===key?'on':''}">${icon(key)}${t(key)}</button>`).join('')}</div>
    <div class="details">${route}<div>${description}<br>
    ${t(mode==='practice'?'best':'timing')} <b dir="ltr">${record(best)}</b></div></div>
    ${button('start',start+icon('start'),'primary')}
    <div class="links">${button('garage',icon('garage')+t('garage'))}${setup}</div>`
}
