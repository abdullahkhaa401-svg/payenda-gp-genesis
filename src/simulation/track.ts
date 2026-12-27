import { circuit } from '../contracts.ts'

export type Point = { x: number, z: number }
export const clamp = (v:number, lo=0, hi=1) => Math.max(lo, Math.min(hi, v))
export const angle = (a:number) => Math.atan2(Math.sin(a),Math.cos(a))

let distance = 0
const segments = circuit.points.map(([x,z], i, path) => {
  const [x2,z2] = path[(i+1)%path.length]
  const length = Math.hypot(x2-x,z2-z)
  const segment = { x,z,start:distance,length,yaw:Math.atan2(x-x2,z-z2),dx:(x2-x)/length,dz:(z2-z)/length }
  distance += length
  return segment
})
export const length = distance
export const asphalt = circuit.width/2
export const margin = circuit.barrier - 1.12

export function sample(s:number, lane=0) {
  s = ((s % length) + length) % length
  const {x,z,dx,dz,start,yaw} = segments.find(seg => s < seg.start + seg.length) ?? segments[0]
  return {x:x + (s-start)*dx - lane*dz, z:z + (s-start)*dz + lane*dx, yaw}
}

export function project(point:Point) {
  let best = Infinity, x=0, z=0, s=0, yaw=0
  for (const seg of segments) {
    const along = clamp((point.x-seg.x)*seg.dx + (point.z-seg.z)*seg.dz, 0, seg.length)
    const px = seg.x + along*seg.dx, pz = seg.z + along*seg.dz
    const dist2 = (point.x-px)**2 + (point.z-pz)**2
    if (dist2 < best) {
      best = dist2
      x=px
      z=pz
      s=seg.start + along
      yaw=seg.yaw
    }
  }
  return { x,z,s,yaw,offset:Math.sqrt(best) }
}

// Unwrap the nearest segment across the line. Going backwards costs distance.
export function progress(previous:number, s:number) {
  return s + Math.round((previous-s)/length)*length
}

// Each track vertex must be passed in sequence before the line counts.
export function checkpoint(next:number, travelled:number, before=0) {
  const threshold = segments[next]?.start ?? length
  return before < threshold && travelled >= threshold ? next+1 : next
}
export const lastGate = segments.length
