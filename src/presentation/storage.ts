import { cameras, paints, type Settings } from '../contracts'

const key = 'payenda-v05'
export interface Profile {
  language: 'fa' | 'en'
  settings: { -readonly [K in keyof Settings]?: Settings[K] }
  race: number
  timeTrial: number
}

export function restore(): Profile {
  const profile: Profile = {language:'fa', settings:{}, race:0, timeTrial:0}
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}')
    if (data.language === 'en') profile.language = 'en'
    for (const mode of ['race','timeTrial'] as const) {
      if (Number.isFinite(data[mode]) && data[mode] > 0) profile[mode] = data[mode]
    }
    const {camera, paint, mode, volume} = data.settings || {}
    if (cameras.includes(camera)) profile.settings.camera = camera
    if (paints.includes(paint)) profile.settings.paint = paint
    if (mode === 'race' || mode === 'timeTrial') profile.settings.mode = mode
    if (Number.isFinite(volume) && volume >= 0 && volume <= 1) profile.settings.volume = volume
  } catch { /* Private storage may be unavailable. */ }
  return profile
}

export function save(profile: Profile) {
  try { localStorage.setItem(key, JSON.stringify(profile)) } catch { /* Session only. */ }
}
