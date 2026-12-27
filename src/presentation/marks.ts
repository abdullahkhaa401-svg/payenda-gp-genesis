import { circuit } from '../contracts'

// Vector marks drawn specifically for the AP27 interface.
const paths = {
  race:'M5 21V4c5-5 10 4 16-1v11c-6 4-11-5-16 0m0-5c5-5 10 4 16-1M10 3v10m6-8v10',
  timeTrial:'M9 2h6m-3 3V2m6 5 2-2M12 9v5l4-2m4 1a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  practice:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M3 11l6 1 2 8m10-9-6 1-2 8m-2-9h2',
  garage:'M3 21V7l9-4 9 4v14M7 21V10h10v11m-10-7h10m-10 4h10',
  options:'M4 6h3m4 0h9M4 12h10m4 0h2M4 18h5m4 0h7M7 4h4v4H7zM14 10h4v4h-4zM9 16h4v4H9z',
  lang:'M3 12h18M12 3q-8 9 0 18 8-9 0-18m9 9a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  start:'M5 5l7 7-7 7m8-14 7 7-7 7',
  camera:'M3 7h5l2-3h4l2 3h5v13H3zm13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  recover:'M5 10a8 8 0 1 1 1 7M4 4v7h7',
  pause:'M8 5v14m8-14v14',
  left:'M16 4l-8 8 8 8',
  right:'M8 4l8 8-8 8'
}

export function icon(name:keyof typeof paths) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="${name==='pause'?4:1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}

export const logo = `<svg class="badge" viewBox="0 0 60 32" aria-hidden="true">
  <path fill="currentColor" d="M13 1h44L46 21H24l-6 10H6L16 13h23l2-4H9z"/>
  <path fill="#fff" d="M28 24h16l-4 7H24z"/></svg>`

const length = circuit.points.reduce((sum,[x,z],i,all) => {
  const next = all[(i+1)%all.length]
  return sum + Math.hypot(next[0]-x,next[1]-z)
},0)

export const route = `<div dir="ltr" class="route">
  <svg aria-hidden="true" viewBox="-12 -248 304 324">
    <polygon points="${circuit.points.join(' ')}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="14"/>
    <circle r="16" fill="var(--hot)"/>
  </svg>
  ${Math.round(length)} m</div>`
