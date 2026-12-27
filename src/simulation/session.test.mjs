import test from 'node:test'
import assert from 'node:assert/strict'
import { createSimulation } from './index.ts'
import { angle, checkpoint, length, margin, progress, project, sample } from './track.ts'
import { barrier, contact, grid } from './driving.ts'

function start(mode='race') {
  const sim = createSimulation()
  sim.command({mode})
  sim.command('start')
  return sim
}

test('deterministic controls, throttle, steering, wheel spin, braking and restart',()=>{
  function run() {
    const sim = start('timeTrial')
    sim.command({type:'drive', throttle:1, steer:0, brake:0})
    const first = sim.step(1).cars[0]
    assert.ok(first.speed>10 && first.z<0 && first.wheelSpin<0)
    sim.command({type:'drive', throttle:0, steer:1, brake:1})
    const second = sim.step(0.2).cars[0]
    assert.ok(second.yaw>0 && second.steer>0 && second.speed<first.speed)
    sim.command('reset')
    sim.command('start')
    assert.equal(sim.step(0.1).cars[0].speed,0)
    sim.dispose()
    return [first,second]
  }
  assert.deepEqual(run(),run())
})

test('reverse crossings do not advance gates',()=>{
  assert.equal(progress(1,length-3),-3)
  assert.equal(progress(-3,2),2)
  assert.equal(checkpoint(1,2),1)
  assert.equal(checkpoint(1,181),2)
  assert.equal(checkpoint(2,182),2)
})

test('wall and car contacts separate chassis and reduce impact speed',()=>{
  const [a,b] = grid(2)
  Object.assign(a,{x:-9,z:-50,yaw:Math.PI/2,speed:20})
  barrier(a)
  assert.ok(Math.abs(a.x)<=margin && a.speed<20)
  Object.assign(a,{x:0,z:-40,yaw:0,speed:30})
  Object.assign(b,{x:0,z:-44,yaw:0,speed:10})
  contact(a,b)
  assert.ok(a.z-b.z>4 && a.speed<30 && b.speed>10)
})

// A test-only driver uses public touch commands, without moving or teleporting any car.
for (const mode of ['race','timeTrial']) test('complete '+mode,()=>{
  const sim = start(mode)
  let frame = sim.step(0)
  const laps = new Set()
  assert.equal(frame.cars.length,mode==='race' ? 6 : 1)
  for (let i=0;i<60*150 && frame.phase==='racing';i++) {
    const car=frame.cars[0]
    laps.add(car.lap)
    const pos=project(car)
    const target=sample(pos.s+15)
    const direction=angle(Math.atan2(car.x-target.x,car.z-target.z)-car.yaw)
    sim.command({type:'drive',steer:direction*2.7, throttle:car.speed<29?1:0,brake:0})
    frame=sim.step(1/60)
  }
  assert.equal(frame.phase,'finished')
  assert.equal(laps.size,mode==='race'?3:1)
  assert.ok(frame.bestLap>0)
  assert.equal(new Set(frame.cars.map(c=>c.rank)).size,frame.cars.length)
  if(mode==='race') assert.ok(frame.cars.slice(1).every(c=>c.lap>=2))
  assert.deepEqual(sim.step(1),frame)
  console.log(mode,frame.elapsed,frame.cars.map(c=>c.lap))
  sim.dispose()
})

test('launch brake holds until accelerator input while rivals move around the player',()=>{
  const sim=start()
  const before=sim.step(0).cars[0]
  const field=sim.step(12).cars
  assert.equal(field[0].x,before.x)
  assert.equal(field[0].z,before.z)
  assert.ok(field.slice(1).every(c=>c.z < -20))
  sim.dispose()
})

test('straight rolling and four independent tyre arcs in left and right turns',()=>{
  for (const steer of [-1,1]) {
    const sim = start('timeTrial')
    sim.command({type:'drive',steer:0,throttle:1,brake:0})
    const straight = sim.step(1).cars[0]
    assert.deepEqual(straight.wheelAngles,Array(4).fill(straight.wheelSpin))
    sim.command({type:'drive',steer,throttle:1,brake:0})
    const [fl,fr,rl,rr] = sim.step(0.3).cars[0].wheelAngles
    assert.ok(fl < rl && fr < rr)
    assert.ok((fl-fr)*steer > 0 && (rl-rr)*steer > 0)
    assert.deepEqual(straight.wheelAngles,Array(4).fill(straight.wheelSpin))
    sim.dispose()
  }
})
