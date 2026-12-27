import type { Car, Drive } from '../contracts.ts'
import { angle, asphalt, clamp, margin, project, sample } from './track.ts'

export type Driver = { -readonly [P in keyof Car]: Car[P] } & {
  wheelAngles:number[]
  exitAngle:number, exitTime:number, reverseHold:number, stuck:number, monitor:number,
  distance:number, nextGate:number, finish:number, drift:number, lane:number
}

export function grid(count:number): Driver[] {
  return Array.from({length:count}, (_,i) => {
    const distance = -i*3.5
    const lane = count === 1 ? 0 : i%2 ? 2.4 : -2.4
    return {
      id:i ? 'ai-'+i : 'player', rank:i+1, lane, distance, ...sample(distance,lane),
      exitAngle:0, exitTime:0, reverseHold:0, stuck:0, monitor:distance, angularSpeed:0, acceleration:0,
      roll:0, pitch:0, suspension:0, slip:0, impact:0, offTrack:false, gap:0,
      throttle:0, brake:0, speed:0, drift:0, steer:0, wheelSpin:0, wheelAngles:[0,0,0,0], rpm:1200, gear:1, lap:1, nextGate:1, finish:0
    }
  })
}

export { pilot } from './opponents.ts'

// AP27 hub spacing and rolling radius in metres.
const halfTrack=0.83, wheelbase=2.955, radius=0.35

export function drive(car:Driver, input:Drive, dt:number, sensitivity=1, surface=project(car).offset) {
  const smooth = (rate:number) => 1-Math.exp(-rate*dt)
  const before = car.speed
  const grip = (surface>asphalt ? 0.58 : 1)*(1-0.18*car.slip)
  car.impact *= Math.exp(-7*dt)
  car.throttle += (input.throttle-car.throttle)*smooth(18)
  car.brake += (input.brake-car.brake)*smooth(21)

  // Holding the brake from rest selects reverse. AI never uses reverse.
  if (input.brake>0.6 && input.throttle===0 && before<=0 && car.id==='player') {
    car.reverseHold += dt
  } else car.reverseHold=0
  const reversing = car.reverseHold>=0.5
  const force = reversing ? -8*car.brake : 13*car.throttle*(1-car.brake)
  const loss = 0.85 + 0.0032*before**2 + Math.abs(car.drift)*0.5 + (surface>asphalt ? 4.8 : 0)
  const braking = !reversing && before>=0 ? 25*car.brake*grip : 0
  const free = before + force*grip*dt
  car.speed = clamp(Math.sign(free)*Math.max(0,Math.abs(free)-(loss+braking)*dt),-9,62)
  const speed = car.speed
  const abs = Math.abs(speed)
  const maxSteer = 0.50/(1 + abs*0.037)
  car.steer += (input.steer*maxSteer*sensitivity-car.steer)*smooth(12)
  let rate = clamp(speed*Math.tan(car.steer)/wheelbase,-1.58,1.58)*Math.sqrt(grip)
  // Bias the chassis away from the barrier briefly instead of snapping its yaw.
  if (car.exitTime>0) {
    const exit = clamp(angle(car.exitAngle-car.yaw)*8,-4.5,4.5)
    const blend = clamp(car.exitTime*8)*clamp(abs/0.6)
    rate += (exit-rate)*blend
    car.exitTime -= dt
  }
  car.angularSpeed=rate
  car.yaw += rate*dt
  // Lateral momentum persists under hard steering and braking.
  const correcting = Math.sign(input.steer)!==Math.sign(car.drift) || Math.abs(input.steer)<0.12
  const damping = (10-3*car.brake)*grip + (correcting ? 6*car.slip : 0)
  car.drift += (speed*rate - damping*car.drift)*dt
  car.drift = clamp(car.drift,-abs*0.5,abs*0.5)
  car.x += (-Math.sin(car.yaw)*speed + Math.cos(car.yaw)*car.drift)*dt
  car.z += (-Math.cos(car.yaw)*speed - Math.sin(car.yaw)*car.drift)*dt
  car.slip = clamp(Math.abs(car.drift)/7)
  car.acceleration = (speed-before)/dt
  car.roll += (clamp(-speed*rate*0.0018,-0.065,0.065)-car.roll)*smooth(8)
  car.pitch += (clamp(car.acceleration*0.0026,-0.055,0.04)-car.pitch)*smooth(9)
  const kerb = Math.abs(surface-asphalt)<1.1
  const wave = Math.sin(car.distance*2.6)
  const bounce = (kerb ? 0.045 : surface>asphalt ? 0.022 : 0.003)*wave*clamp(abs/20)
  car.suspension += (bounce-car.suspension)*smooth(34)

  // Each front hub sweeps a wider arc than the corresponding rear hub.
  const left = speed-rate*halfTrack, right = speed+rate*halfTrack
  const cross = rate*wheelbase
  car.wheelAngles[0] -= Math.sign(speed)*Math.hypot(left,cross)*dt/radius
  car.wheelAngles[1] -= Math.sign(speed)*Math.hypot(right,cross)*dt/radius
  car.wheelAngles[2] -= left*dt/radius
  car.wheelAngles[3] -= right*dt/radius
  car.wheelSpin -= speed*dt/radius
  car.gear = speed<0 ? -1 : Math.min(7,1+Math.floor(abs/9))
  car.rpm = Math.round(1200 + 4300*Math.min(1,abs/9) + 610*(abs%9))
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
    a.impact=Math.max(a.impact,clamp(impulse/13))
    b.impact=Math.max(b.impact,clamp(impulse/13))
    if (!held) a.speed = clamp(a.speed+na*impulse,a.speed<0?-9:0,62)
    b.speed = clamp(b.speed-nb*impulse,b.speed<0?-9:0,62)
  }
}

export function barrier(car:Driver, road=project(car)) {
  car.offTrack=road.offset>asphalt
  // Allow for the axle nearest the wall, even when broadside.
  const limit = margin-1.1*Math.abs(Math.sin(car.yaw-road.yaw))
  if (road.offset>limit) {
    const nx=(car.x-road.x)/road.offset, nz=(car.z-road.z)/road.offset
    car.x=road.x + nx*(limit-0.08)
    car.z=road.z + nz*(limit-0.08)
    const normal = Math.sign(car.speed)*(-Math.sin(car.yaw)*nx-Math.cos(car.yaw)*nz)
    car.impact=Math.max(car.impact,clamp(Math.abs(car.speed)*normal/24))
    if (car.exitTime<=0) car.speed *= 1-0.58*Math.max(0,normal)
    car.drift=0
    if (normal>0 && car.exitTime<=0) {
      const side = Math.sign(nx*Math.cos(road.yaw)-nz*Math.sin(road.yaw))
      car.exitAngle=road.yaw+side*Math.sign(car.speed)*0.19
      car.exitTime=0.35+Math.abs(angle(car.exitAngle-car.yaw))/4.5
    }
  }
  return road.s
}
