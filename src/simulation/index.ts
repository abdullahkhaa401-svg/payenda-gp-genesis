import { paints, type Frame, type Settings, type Simulation } from '../contracts.ts'
import { barrier, contact, drive, grid, pilot, type Driver } from './driving.ts'
import { checkpoint, lastGate, length, progress } from './track.ts'
import { controls } from './controls.ts'

export function createSimulation(): Simulation {
  let settings:Settings = { camera:'chase', paint:paints[0], volume:0.5, mode:'race' }
  let phase:Frame['phase'] = 'garage'
  let cars = grid(1)
  let launchBrake = true
  let elapsed=0, lapStart=0, bestLap=0
  const input = controls(()=>phase==='racing')
  const totalLaps = () => settings.mode==='race' ? 3 : 1

  function advance(car:Driver) {
    const before = car.distance
    car.distance = progress(before,barrier(car))
    const base = (car.lap-1)*length
    car.nextGate = checkpoint(car.nextGate,car.distance-base)
    if (car.nextGate <= lastGate) return
    if (car===cars[0]) {
      const lap = elapsed-lapStart
      bestLap = bestLap ? Math.min(bestLap,lap) : lap
    }
    if (car.lap===totalLaps()) {
      car.finish = elapsed
      if (car===cars[0]) {
        phase='finished'
        input.clear()
      }
    } else {
      if (car===cars[0]) lapStart=elapsed
      car.lap++
      car.nextGate=1
    }
  }

  function tick(dt:number) {
    elapsed += dt
    const actions = cars.map((car,i)=>i ? pilot(car,cars,1-i*0.045) : input.read())
    if (actions[0].throttle>0) launchBrake=false
    for (const [i,car] of cars.entries()) {
      drive(car,actions[i],dt)
    }
    for (let i=0;i<cars.length;i++) {
      for (let j=i+1;j<cars.length;j++) contact(cars[i],cars[j],i===0 && launchBrake)
    }
    for (const car of cars) {
      // Finished AI remains visible on a cooldown lap, outside the rankings update.
      if (car.finish) car.distance = progress(car.distance,barrier(car))
      else advance(car)
    }
    const order = [...cars].sort((a,b) =>
      (a.finish||Infinity)-(b.finish||Infinity) || b.distance-a.distance)
    order.forEach((car,i)=>car.rank=i+1)
  }

  return {
    command(action) {
      if (typeof action==='object') {
        if ('type' in action) input.set(action)
        else settings = {...settings,...action,mode:phase==='garage' && action.mode || settings.mode}
      } else if (action==='reset') {
        phase='garage'
        launchBrake=true
        cars=grid(1)
        elapsed=lapStart=bestLap=0
        input.clear()
      } else if (action==='start' && phase==='garage') {
        cars=grid(settings.mode==='race' ? 6 : 1)
        phase='racing'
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
        cars:cars.map(({id,x,z,yaw,speed,steer,wheelSpin,wheelAngles,gear,rpm,lap,rank})=>
          ({id,x,z,yaw,speed,steer,wheelSpin,wheelAngles:[...wheelAngles],gear,rpm,lap,rank}))
      }
    },
    dispose:input.dispose
  }
}
