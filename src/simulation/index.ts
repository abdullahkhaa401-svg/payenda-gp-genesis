import { defaults, type Car, type Frame, type Settings, type Simulation } from '../contracts.ts'
import { barrier, contact, drive, grid, pilot, type Driver } from './driving.ts'
import { checkpoint, lastGate, length, progress, project, sample } from './track.ts'
import { controls } from './controls.ts'
import { standings } from './timing.ts'

function snapshot(car:Driver): Car {
  const {id,x,z,yaw,speed,steer,wheelSpin,wheelAngles,gear,rpm,lap,rank,angularSpeed,
    acceleration,throttle,brake,suspension,roll,pitch,slip,impact,offTrack,gap}=car
  return {id,x,z,yaw,speed,steer,wheelSpin,wheelAngles:[...wheelAngles],gear,rpm,lap,rank,
    angularSpeed,acceleration,throttle,brake,suspension,roll,pitch,slip,impact,offTrack,gap}
}

export function createSimulation(): Simulation {
  let settings:Settings = {...defaults}
  let phase:Frame['phase'] = 'garage'
  let cars = grid(1)
  let rank = standings(cars)
  let offsets = cars.map(car=>project(car).offset)
  let launchBrake = true
  let elapsed=0, lapStart=0, bestLap=0, countdown=0
  let valid=true, wrongWay=false
  const input = controls(()=>phase==='racing')
  const totalLaps = () => settings.mode==='race' ? 3 : settings.mode==='practice' ? 0 : 1

  // Only consider clear grid-sized slots behind the car. Never advance a gate.
  function recover(car:Driver) {
    for (let back=2;back<=58;back+=7) {
      const distance=car.distance-back
      const point=sample(distance)
      if (cars.some(other=>other!==car && Math.hypot(other.x-point.x,other.z-point.z)<6)) continue
      Object.assign(car,point,{distance,speed:0,steer:0,drift:0,slip:0,angularSpeed:0,
        exitTime:0,acceleration:0,reverseHold:0,offTrack:false,throttle:0,brake:0,rpm:1200,gear:1,
        stuck:0,monitor:distance,roll:0,pitch:0,suspension:0,impact:0})
      offsets[cars.indexOf(car)]=0
      if (car===cars[0]) {
        valid=false
        wrongWay=false
        input.clear()
      }
      return
    }
  }

  function advance(car:Driver,dt:number,index:number) {
    const before = car.distance
    const road=project(car)
    if (road.offset>15) {
      recover(car)
      return
    }
    if (car===cars[0]) wrongWay=car.speed*Math.cos(car.yaw-road.yaw)<-1
    car.distance = progress(before,barrier(car,road))
    offsets[index]=road.offset
    if (car.finish) return
    if (car!==cars[0]) {
      if (car.distance>car.monitor+3) {
        car.monitor=car.distance
        car.stuck=0
      } else if ((car.stuck+=dt)>4) {
        recover(car)
        return
      }
    }
    const base = (car.lap-1)*length
    car.nextGate = checkpoint(car.nextGate,car.distance-base,before-base)
    if (car.nextGate <= lastGate) return
    // Resolve photo finishes by the sub-step time each car crosses the line.
    const crossing = elapsed - dt*(car.distance-base-length)/(car.distance-before)
    if (car===cars[0] && valid) {
      const lap = crossing-lapStart
      bestLap = bestLap ? Math.min(bestLap,lap) : lap
    }
    if (car.lap===totalLaps()) {
      car.finish = crossing
      if (car===cars[0]) {
        elapsed=crossing
        phase='finished'
        input.clear()
      }
    } else {
      if (car===cars[0]) lapStart=crossing
      car.lap++
      car.nextGate=1
    }
  }

  function tick(dt:number) {
    if (countdown>0) {
      const wait=Math.min(countdown,dt)
      countdown-=wait
      if (countdown<1e-9) countdown=0
      dt-=wait
      if (dt<1e-9) return
    }
    elapsed += dt
    const actions = cars.map((car,i)=>i ? pilot(car,cars,1-i*0.035) : input.read())
    if (actions[0].throttle>0 || actions[0].brake>0) launchBrake=false
    for (let i=0;i<cars.length;i++) drive(cars[i],actions[i],dt,i ? 1 : settings.sensitivity,offsets[i])
    for (let i=0;i<cars.length;i++) {
      for (let j=i+1;j<cars.length;j++) contact(cars[i],cars[j],i===0 && launchBrake)
    }
    for (let i=cars.length-1;i>=0;i--) advance(cars[i],dt,i)
    rank(elapsed)
  }

  return {
    command(action) {
      if (typeof action==='object') {
        if ('type' in action) input.set(action)
        else settings = {...settings,...action,mode:phase==='garage' && action.mode || settings.mode}
      } else if (action==='reset') {
        phase='garage'
        launchBrake=valid=true
        wrongWay=false
        cars=grid(1)
        elapsed=lapStart=bestLap=countdown=0
        input.clear()
      } else if (action==='start' && phase==='garage') {
        cars=grid(settings.mode==='race' ? 8 : 1)
        offsets=cars.map(car=>project(car).offset)
        rank=standings(cars)
        countdown=settings.mode==='practice' ? 0 : 3
        phase='racing'
      } else if (action==='recover' && phase==='racing' && countdown===0) {
        recover(cars[0])
        rank(elapsed)
      } else if (action==='pause' && phase==='racing') {
        phase='paused'
        input.clear()
      } else if (action==='resume' && phase==='paused') {
        phase='racing'
      }
    },
    step(seconds) {
      while (phase==='racing' && seconds>1e-10 && Number.isFinite(seconds)) {
        const dt=Math.min(1/60,seconds)
        tick(dt)
        seconds-=dt
      }
      return {
        phase, elapsed, settings, totalLaps:totalLaps(), lapTime:elapsed-lapStart, bestLap,
        countdown, valid, wrongWay, cars:cars.map(snapshot)
      }
    },
    dispose:input.dispose
  }
}
