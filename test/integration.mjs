import test from 'node:test'
import assert from 'node:assert/strict'
import { createSimulation } from '../src/simulation/index.ts'
import { paints, cameras } from '../src/contracts.ts'

test('garage changes, race start, touch steering and immutable snapshots', () => {
  const sim = createSimulation()
  sim.command({mode:'timeTrial',paint:paints[2],volume:0})
  sim.command('start')
  const grid = sim.step(0)
  sim.step(grid.countdown)
  assert.equal(grid.totalLaps,1)
  assert.equal(grid.cars.length,1)
  sim.command({type:'drive',steer:0.4,throttle:1,brake:0})
  const car = sim.step(0.6).cars[0]
  assert.ok(car.speed>0 && car.z<0 && car.x<0 && car.steer>0 && car.wheelSpin<0)
  assert.equal(grid.cars[0].speed,0)
  for (const camera of cameras) {
    sim.command({camera})
    assert.equal(sim.step(0).settings.camera,camera)
  }
  sim.command('reset')
  sim.command({mode:'race'})
  sim.command('start')
  const frame = sim.step(0)
  assert.equal(frame.settings.paint,paints[2])
  assert.equal(frame.totalLaps,3)
  assert.equal(frame.cars.length,8)
  assert.equal(new Set(frame.cars.map(c=>c.rank)).size,8)
  assert.equal(frame.cars[0].speed,0)
  sim.dispose()
})

test('practice and recovery never create a timed result', () => {
  const sim = createSimulation()
  sim.command({mode:'practice'})
  sim.command('start')
  const start = sim.step(0)
  assert.equal(start.countdown,0)
  assert.equal(start.totalLaps,0)
  assert.equal(start.cars.length,1)
  sim.command({type:'drive',steer:0,brake:0,throttle:1})
  sim.step(1)
  sim.command('recover')
  assert.equal(sim.step(0).phase,'racing')
  sim.command('reset')
  sim.command({mode:'timeTrial'})
  sim.command('start')
  sim.step(4)
  sim.command('recover')
  assert.equal(sim.step(0).valid,false)
  sim.dispose()
})

test('grid holds until green, including a pause during countdown', () => {
  const sim = createSimulation()
  sim.command('start')
  sim.command({type:'drive',steer:0,brake:0,throttle:1})
  const before = sim.step(1)
  assert.ok(before.countdown > 1.9)
  assert.ok(before.cars.every(c=>c.speed===0))
  sim.command('pause')
  assert.equal(sim.step(10).countdown,before.countdown)
  sim.command('resume')
  assert.equal(sim.step(1).elapsed,0)
  sim.dispose()
})

test('inside front wheel steers more sharply and mirrors across the chassis', async () => {
  const { frontSteering } = await import('../src/contracts.ts')
  assert.deepEqual(frontSteering(0),[0,0])
  for (const angle of [0.001,0.18,0.5,0.75]) {
    const [left,right] = frontSteering(angle)
    assert.ok(left>angle && right<angle && right>0)
    assert.deepEqual(frontSteering(-angle),[-right,-left])
    assert.ok(Math.abs(2.955/Math.tan(right)-2.955/Math.tan(left)-1.66)<1e-8)
  }
})

test('batched rendering preserves 60 Hz trajectories and timing', () => {
  const simulate = (batch) => {
    const sim = createSimulation()
    sim.command('start')
    sim.command({type:'drive',throttle:1,steer:0,brake:0})
    for(let i=0;i<480;i+=batch) sim.step(batch/60)
    const result=sim.step(0)
    sim.dispose()
    return result
  }
  const reference = simulate(1)
  for(const batch of [2,4,15]) {
    const actual = simulate(batch)
    assert.ok(Math.abs(actual.elapsed-reference.elapsed)<1e-8)
    for(const [i,car] of actual.cars.entries()) {
      assert.equal(car.rank,reference.cars[i].rank)
      assert.ok(Math.hypot(car.x-reference.cars[i].x,car.z-reference.cars[i].z)<1e-5)
    }
  }
})
