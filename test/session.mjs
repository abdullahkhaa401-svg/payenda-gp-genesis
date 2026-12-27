import test from 'node:test'
import assert from 'node:assert/strict'
import {createSimulation} from '../src/simulation/index.ts'

test('clock, pause and garage reset preserve paint', () => {
  const sim = createSimulation()
  assert.equal(sim.step(0).phase,'garage')
  sim.command({paint:'#abcdef'})
  sim.command('start')
  assert.equal(sim.step(3).elapsed,0)
  const before = sim.step(1/60)
  assert.equal(before.elapsed,1/60)
  sim.command('pause')
  assert.equal(sim.step(1/60).elapsed,before.elapsed)
  sim.command('resume')
  assert.equal(sim.step(1/60).elapsed,2/60)
  sim.command('reset')
  assert.equal(sim.step(0).elapsed,0)
  assert.equal(sim.step(0).settings.paint,'#abcdef')
  sim.dispose()
})
