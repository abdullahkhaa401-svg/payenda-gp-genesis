import { cameras, defaults, paints, type Settings } from '../contracts'

const key = 'payenda-v1'
export interface Profile {
  settings: Settings
  race: number
  timeTrial: number
  bestLap: number
}

export function restore(): Profile {
  const profile: Profile = {settings:{...defaults}, race:0, timeTrial:0, bestLap:0}
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}')
    for (const name of ['race','timeTrial','bestLap'] as const) {
      if (Number.isFinite(data[name]) && data[name] > 0) profile[name] = data[name]
    }
    const s = data.settings || {}
    const inRange = (n:number,low=0,high=1) => Number.isFinite(n) && n>=low && n<=high
    profile.settings = {
      camera: cameras.includes(s.camera) ? s.camera : defaults.camera,
      paint: paints.includes(s.paint) ? s.paint : defaults.paint,
      mode: ['race','timeTrial','practice'].includes(s.mode) ? s.mode : defaults.mode,
      quality: ['auto','low','medium','high'].includes(s.quality) ? s.quality : defaults.quality,
      language: s.language === 'en' ? 'en' : 'fa',
      shake: typeof s.shake === 'boolean' ? s.shake : defaults.shake,
      fps: s.fps===30 ? 30 : 60,
      engineVolume: inRange(s.engineVolume) ? s.engineVolume : defaults.engineVolume,
      effectsVolume: inRange(s.effectsVolume) ? s.effectsVolume : defaults.effectsVolume,
      volume: inRange(s.volume) ? s.volume : defaults.volume,
      sensitivity: inRange(s.sensitivity,0.5,1.5) ? s.sensitivity : defaults.sensitivity,
      garageAngle: 0
    }
  } catch { /* Storage can be unavailable in private browsing. */ }
  return profile
}

export function save(profile: Profile) {
  try { localStorage.setItem(key, JSON.stringify(profile)) } catch { /* Session only. */ }
}

export function clock(seconds: number) {
  const ticks = Math.floor(seconds*100)
  const pad = (n:number) => String(n).padStart(2,'0')
  return pad(Math.floor(ticks/6000))+':'+pad(Math.floor(ticks/100)%60)+'.'+pad(ticks%100)
}

export const record = (seconds: number) => seconds ? clock(seconds) : '--:--.--'
