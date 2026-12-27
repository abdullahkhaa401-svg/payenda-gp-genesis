import type { Drive } from '../contracts.ts'
import type { Driver } from './driving.ts'
import { angle, clamp, sample } from './track.ts'

// Braking distance, preferred corner speed and distance to start a pass.
// Fixed profiles make replays deterministic without adjusting to player progress.
const styles = [
  [0.72,24,22], [0.65,25,26], [0.82,23,24], [0.72,25,21],
  [0.68,23,28], [0.80,24,19], [0.74,23,25], [0.87,22,20]
]

function openLane(car:Driver, field:Driver[], lane:number) {
  const {x,z,yaw}=sample(car.distance)
  const cos=Math.cos(yaw), sin=Math.sin(yaw)
  for (const other of field) {
    if (other===car || other.finish) continue
    const dx=other.x-x, dz=other.z-z
    const ahead=-sin*dx-cos*dz
    if (ahead < -8 || ahead > 22) continue
    if (Math.abs(dx*cos-dz*sin-lane)<2.2) return false
  }
  return true
}

export function pilot(car:Driver, field:Driver[], skill:number): Drive {
  const [braking,corner,passing]=styles[Number(car.id.slice(3))] ?? styles[0]
  const ahead = 5 + Math.min(4,car.speed*0.28) + car.speed*0.38
  const cos=Math.cos(car.yaw), sin=Math.sin(car.yaw)
  let lane = car.lane
  let target = car.finish ? 18 : 44 + 5*skill
  let nearest = passing
  for (const other of field) {
    if (other===car || other.finish) continue
    const dx=other.x-car.x, dz=other.z-car.z
    const front=-sin*dx-cos*dz
    if (front < -5 || front>=nearest) continue
    const side=cos*dx-sin*dz
    if (front<3.9 && Math.abs(side)<3.2) {
      lane=side>0 ? -3.2 : 3.2
      break
    }
    if (front>=3.9 && Math.abs(side)<2.8 && (other.speed+0.15<car.speed || other.speed<1)) {
      nearest=front
      const pass=-Math.sign(car.lane)*3.6
      if (openLane(car,field,pass)) lane=pass
      else if (openLane(car,field,0)) lane=0
      else if (openLane(car,field,-pass)) lane=-pass
      else target=Math.min(target,Math.max(6,other.speed-1))
      if (front<10) target=Math.min(target,Math.max(2,other.speed-1+(front-4)*0.6))
      if (other.speed<1 && front<16 && Math.abs(side)>0.12) lane=side>0?-4.1:4.1
    }
  }
  const to = sample(car.distance+ahead,lane)
  const error = angle(Math.atan2(car.x-to.x,car.z-to.z)-car.yaw)
  const bend = Math.abs(angle(sample(car.distance+ahead+car.speed*braking).yaw - car.yaw))
  if (bend>0.4 || Math.abs(error)>0.35) target = Math.min(target,corner+skill-0.5)
  return {
    type:'drive', steer:clamp(error*2.6,-1,1),
    throttle:clamp((target-car.speed)*0.55)*skill,
    brake:clamp((car.speed-target)*0.28)
  }
}
