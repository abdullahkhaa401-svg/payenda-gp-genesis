import test from 'node:test'
import assert from 'node:assert/strict'
import { createSimulation } from './index.ts'
import { angle, checkpoint, length, margin, progress, project, sample } from './track.ts'
import { barrier, contact, drive, grid } from './driving.ts'

function start(mode='race') {
  const sim = createSimulation()
  sim.command({mode})
  sim.command('start')
  if (mode!=='practice') sim.step(3)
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
  assert.equal(checkpoint(1,196),2)
  assert.equal(checkpoint(2,197),2)
})

test('wall and car contacts separate chassis and reduce impact speed',()=>{
  const [a,b] = grid(2)
  Object.assign(a,{x:-11,z:-50,yaw:Math.PI/2,speed:20})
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
  assert.equal(frame.cars.length,mode==='race' ? 8 : 1)
  for (let i=0;i<60*210 && frame.phase==='racing';i++) {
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

const gas={type:'drive',throttle:1,steer:0,brake:0}
const braking={type:'drive',throttle:0,steer:0,brake:1}

test('holding brake selects reverse, wrong-way alert and signed wheel rotation',()=>{
  const sim=start('practice')
  sim.command(braking)
  const stationary=sim.step(0.4)
  assert.ok(stationary.cars[0].wheelAngles.every(v=>v===0))
  const reverse=sim.step(1)
  assert.equal(reverse.cars[0].gear,-1)
  assert.ok(reverse.cars[0].speed<0 && reverse.cars[0].wheelAngles.every(v=>v>0))
  assert.equal(reverse.wrongWay,true)
  assert.equal(reverse.cars[0].lap,1)
  sim.command(gas)
  const forward=sim.step(2)
  assert.ok(forward.cars[0].speed>0)
  assert.equal(forward.wrongWay,false)
  assert.equal(forward.cars[0].lap,1)
  sim.dispose()
})

test('seven AI drivers finish and retain order and gaps on cooldown',()=>{
  const sim=start()
  const late=sim.step(150)
  assert.equal(late.cars[0].rank,8)
  const rivals=late.cars.slice(1).sort((a,b)=>a.rank-b.rank)
  assert.equal(rivals[0].gap,0)
  assert.ok(rivals.every((car,i)=>car.lap===3 && car.rank===i+1 && car.speed<20))
  assert.ok(rivals.every((car,i)=>!i || car.gap>rivals[i-1].gap))
  const later=sim.step(15)
  for (const [i,c] of later.cars.entries()) if(i) {
    assert.equal(c.rank,late.cars[i].rank)
    assert.equal(c.gap,late.cars[i].gap)
  }
  sim.dispose()
})

test('sensitivity, throttle response, steering return, damping and braking pitch',()=>{
  const sim=start('practice')
  sim.command({sensitivity:0.5})
  sim.command(gas)
  const steady=sim.step(2).cars[0]
  assert.ok(steady.acceleration>0 && steady.pitch>0)
  sim.command({...gas,steer:1})
  const mild=sim.step(0.12).cars[0]
  sim.command({sensitivity:1.5})
  const hard=sim.step(0.12).cars[0]
  assert.ok(hard.steer>mild.steer && hard.angularSpeed>0)
  assert.ok(hard.roll<0 && hard.slip>0)
  sim.command(braking)
  const stop=sim.step(0.25).cars[0]
  assert.ok(stop.steer<hard.steer && stop.speed<hard.speed && stop.pitch<0)
  sim.dispose()
})

test('kerbs, runoff, extreme wall contact and automatic speed limit',()=>{
  const [road,kerb,grass]=grid(3)
  for(const [index,car] of [road,kerb,grass].entries()) {
    Object.assign(car,{x:[0,7,8.7][index],z:-50,distance:50,speed:20})
    drive(car,gas,1/60)
    barrier(car)
  }
  assert.ok(Math.abs(kerb.suspension)>Math.abs(road.suspension))
  assert.ok(road.speed>grass.speed && !road.offTrack && grass.offTrack)
  Object.assign(grass,{x:12,yaw:-Math.PI/2})
  barrier(grass)
  assert.ok(grass.impact>0 && grass.x<margin)
  for(let i=0;i<1200;i++) {
    road.z=-50
    drive(road,gas,1/60)
    assert.ok(road.speed<=62)
  }
})

for(const mode of ['practice','timeTrial']) test(mode+' recovery cannot earn a record',()=>{
  const sim=start(mode)
  sim.command(gas)
  const before=sim.step(1)
  sim.command('recover')
  let frame=sim.step(0)
  assert.equal(frame.valid,false)
  assert.equal(frame.elapsed,before.elapsed)
  assert.ok(frame.cars[0].z>before.cars[0].z)
  for(let i=0;i<6000 && frame.phase==='racing' && frame.cars[0].lap===1;i++) {
    const car=frame.cars[0]
    const target=sample(project(car).s+15)
    const error=angle(Math.atan2(car.x-target.x,car.z-target.z)-car.yaw)
    sim.command({...gas,steer:error*2.7,throttle:car.speed<29?1:0})
    frame=sim.step(1/60)
  }
  assert.equal(frame.bestLap,0)
  assert.equal(frame.valid,false)
  assert.equal(frame.phase,mode==='practice'?'racing':'finished')
  if(mode==='practice') assert.equal(frame.cars[0].lap,2)
  sim.command('reset')
  assert.equal(sim.step(0).valid,true)
  sim.dispose()
})

test('head-on wall contact redirects gradually and returns to asphalt under power',()=>{
  for (const side of [-1,1]) {
    const [car]=grid(1)
    Object.assign(car,{x:side*9.85,z:-90,speed:30,yaw:-side*Math.PI/2})
    for (let i=0;i<180;i++) {
      const yaw=car.yaw
      drive(car,gas,1/60)
      barrier(car)
      assert.ok(Math.abs(car.yaw-yaw)<0.08)
      assert.ok(Math.abs(car.x)<=margin)
    }
    assert.equal(car.offTrack,false)
    assert.ok(car.speed>10)
  }
})

test('driver profiles and safe passing differ from free running',async()=>{
  const {pilot}=await import('./driving.ts')
  const [slow,fast,cautious]=grid(3)
  Object.assign(fast,{distance:50,z:-50,x:2.4,yaw:0,speed:30})
  Object.assign(slow,{distance:62,z:-62,x:2.4,yaw:0,speed:10})
  assert.ok(pilot(fast,[fast,slow],1).steer>pilot(fast,[fast],1).steer)
  for (const c of [fast,cautious]) Object.assign(c,{distance:185,z:-185,yaw:0,speed:24})
  assert.notEqual(pilot(fast,[fast],1).throttle,pilot(cautious,[cautious],1).throttle)
})
