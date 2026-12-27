import test from 'node:test'
import assert from 'node:assert/strict'
import { createSimulation } from '../src/simulation/index.ts'
import { paints, cameras } from '../src/contracts.ts'

test('garage changes, race start, touch steering and immutable snapshots', () => {
  const sim = createSimulation()
  sim.command({mode:'timeTrial',paint:paints[2],volume:0})
  sim.command('start')
  const grid = sim.step(0)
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
  assert.equal(frame.cars.length,6)
  assert.equal(new Set(frame.cars.map(c=>c.rank)).size,6)
  assert.equal(frame.cars[0].speed,0)
  sim.dispose()
})
