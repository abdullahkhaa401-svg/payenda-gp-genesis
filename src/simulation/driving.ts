import type { Car, Drive } from '../contracts.ts'
import { angle, clamp, margin, project, sample } from './track.ts'

export type Driver = { -readonly [P in keyof Car]: Car[P] } & {
  wheelAngles:number[]
  distance:number, nextGate:number, finish:number, drift:number, lane:number
}

export function grid(count:number): Driver[] {
  return Array.from({length:count}, (_,i) => {
    const distance = -i*4
    const lane = count === 1 ? 0 : i%2 ? 2.4 : -2.4
    return {
      id:i ? 'ai-'+i : 'player', rank:i+1, lane, distance, ...sample(distance,lane),
      speed:0, drift:0, steer:0, wheelSpin:0, wheelAngles:[0,0,0,0], rpm:1200, gear:1, lap:1, nextGate:1, finish:0
    }
  })
}

export function pilot(car:Driver, field:Driver[], skill:number): Drive {
  const ahead = 9 + car.speed*0.38
  let lane = car.lane
  let target = 44 + 5*skill
  for (const other of field) {
    if (other===car || other.finish) continue
    const dx=other.x-car.x, dz=other.z-car.z
    const front = -Math.sin(car.yaw)*dx - Math.cos(car.yaw)*dz
    const side = Math.cos(car.yaw)*dx - Math.sin(car.yaw)*dz
    if (Math.abs(front)<4.5 && Math.abs(side)<3) {
      lane = side>0 ? -2.8 : 2.8
      break
    }
    if (front>=4.5 && front<21 && Math.abs(side)<2.4 && other.speed+1<car.speed) {
      const road=project(other)
      const lateral = (other.x-road.x)*Math.cos(road.yaw) - (other.z-road.z)*Math.sin(road.yaw)
      lane = lateral>0 ? -2.4 : 2.4

      if (front<9) target = Math.min(target,Math.max(8,other.speed-1))
    }
  }
  const to = sample(car.distance+ahead,lane)
  const error = angle(Math.atan2(car.x-to.x,car.z-to.z)-car.yaw)
  const bend = Math.abs(angle(sample(car.distance+ahead+car.speed*0.72).yaw - car.yaw))
  if (bend>0.4 || Math.abs(error)>0.35) target = Math.min(target,22+skill*3)
  return {
    type:'drive', steer:clamp(error*2.6,-1,1),
    throttle:clamp((target-car.speed)*0.55)*skill,
    brake:clamp((car.speed-target)*0.28)
  }
}

// AP27 hub spacing and rolling radius in metres.
const halfTrack=0.83, wheelbase=2.955, radius=0.35

export function drive(car:Driver, input:Drive, dt:number) {
  const grip = project(car).offset>margin-0.6 ? 0.68 : 1
  const straight = (13*input.throttle*(1-input.brake)-25*input.brake)*grip
  const loss = 0.85 + 0.0032*car.speed**2 + Math.abs(car.drift)*0.7 + (1-grip)*16
  car.speed = clamp(car.speed + (straight-loss)*dt,0,62)
  const speed = car.speed
  const maxSteer = 0.50/(1 + speed*0.037)
  car.steer += (input.steer*maxSteer-car.steer)*(1-Math.exp(-12*dt))
  const rate = clamp(speed*Math.tan(car.steer)/wheelbase,-1.58,1.58)
  car.yaw += rate*dt
  // Lateral momentum persists under hard steering and braking.
  car.drift += (speed*rate - (10-3*input.brake)*grip*car.drift)*dt
  car.x += (-Math.sin(car.yaw)*speed + Math.cos(car.yaw)*car.drift)*dt
  car.z += (-Math.cos(car.yaw)*speed - Math.sin(car.yaw)*car.drift)*dt
  // Each front hub sweeps a wider arc than the corresponding rear hub.
  const left = speed-rate*halfTrack, right = speed+rate*halfTrack
  const cross = rate*wheelbase
  car.wheelAngles[0] -= Math.hypot(left,cross)*dt/radius
  car.wheelAngles[1] -= Math.hypot(right,cross)*dt/radius
  car.wheelAngles[2] -= left*dt/radius
  car.wheelAngles[3] -= right*dt/radius
  car.wheelSpin -= speed*dt/radius
  car.gear = Math.min(7,1+Math.floor(speed/9))
  car.rpm = Math.round(1200 + 4300*Math.min(1,speed/9) + 610*(speed%9))
}

// Two discs per chassis approximate the front and rear axles.
export function contact(a:Driver,b:Driver, held=false) {
  if (a.finish || b.finish || Math.abs(a.x-b.x)>5 || Math.abs(a.z-b.z)>5) return
  for (const i of [-1.1,1.1]) for (const j of [-1.1,1.1]) {
    const dx = a.x-i*Math.sin(a.yaw)-b.x+j*Math.sin(b.yaw)
    const dz = a.z-i*Math.cos(a.yaw)-b.z+j*Math.cos(b.yaw)
    const d = Math.hypot(dx,dz)
    if (d>=2.05) continue
    const nx = d ? dx/d : 1, nz = d ? dz/d : 0
    const push = (2.05-d)/2
    if (!held) {
      a.x += nx*push
      a.z += nz*push
    }
    b.x -= nx*push*(held?2:1)
    b.z -= nz*push*(held?2:1)
    const na = -nx*Math.sin(a.yaw)-nz*Math.cos(a.yaw)
    const nb = -nx*Math.sin(b.yaw)-nz*Math.cos(b.yaw)
    const impulse = Math.max(0,(b.speed*nb-a.speed*na)*0.56)
    if (!held) a.speed = Math.max(0,a.speed+na*impulse)
    b.speed = Math.max(0,b.speed-nb*impulse)
  }
}

export function barrier(car:Driver) {
  const road = project(car)
  if (road.offset>margin) {
    const nx=(car.x-road.x)/road.offset, nz=(car.z-road.z)/road.offset
    car.x=road.x + nx*(margin-0.08)
    car.z=road.z + nz*(margin-0.08)
    const normal = -Math.sin(car.yaw)*nx-Math.cos(car.yaw)*nz
    car.speed *= 1-0.52*Math.max(0,normal)
    car.drift=0
    if (normal>0) car.yaw += angle(road.yaw-car.yaw)*0.58
  }
  return road.s
}
