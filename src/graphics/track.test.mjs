import test from 'node:test'
import assert from 'node:assert/strict'
import { circuit } from '../contracts.ts'
import { lane } from './track.ts'

test('both road edges are continuous offsets of each shared segment',()=>{
  circuit.points.forEach(([x,z],i,points)=>{
    const j=(i+1)%points.length
    const [endX,endZ]=points[j]
    const dx=endX-x,dz=endZ-z
    for (const side of [-1,1]) {
      const offset=side*circuit.width/2
      assert.ok(lane(i,1,offset).distanceTo(lane(j,0,offset))<1e-8)
      for (const t of [0,.5,1]) {
        const p=lane(i,t,offset)
        const signed=((p.z-z)*dx-(p.x-x)*dz)/Math.hypot(dx,dz)
        assert.ok(Math.abs(signed-offset)<1e-8)
      }
    }
  })
})
