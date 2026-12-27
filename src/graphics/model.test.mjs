import test from 'node:test'
import assert from 'node:assert/strict'
import {buildCar,pose,rival} from './car.ts'
import {cameraRig} from './camera.ts'
import {frontSteering,paints,accents,cameras,defaults} from '../contracts.ts'

const car={x:0,z:0,yaw:0,speed:33,steer:.21,pitch:-.021,roll:.026,suspension:.011,
  wheelAngles:[-1,-1.1,-.95,-1.05],impact:0}

test('AP27 shares geometry, separates finishes, steering, chassis and wheel spin',()=>{
  // Text drawing belongs to the browser suite. Only the geometry is needed here.
  globalThis.document={createElement:()=>({getContext:()=>({fillText(){}})})}
  try{
    const source=buildCar()
    const rivalCar=rival(source)
    assert.equal(source.shell.geometry,rivalCar.shell.geometry)
    assert.notEqual(source.shell.material,rivalCar.shell.material)
    for(const [i,paint] of paints.entries()){
      pose(source,car,paint,false,false,1)
      assert.equal(source.shell.material.color.getHexString(),paint.slice(1))
      assert.equal(source.trim.material.color.getHexString(),accents[i].slice(1))
    }
    assert.equal(source.chassis.rotation.x,car.pitch)
    assert.equal(source.chassis.rotation.z,car.roll)
    for(const [k,wheel] of source.wheels.entries()){
      assert.equal(wheel.rotation.y,k<2?frontSteering(car.steer)[k]:0)
      assert.equal(wheel.children[0].rotation.x,car.wheelAngles[k])
      assert.equal(wheel.position.y,.35)
    }
    pose(source,car,paints[0],true,false,1)
    assert.equal(source.chassis.position.y,0)
    assert.equal(source.steering.rotation.z,0)
  }finally{delete globalThis.document}
})

test('four camera poses remain finite across transitions and garage resize',()=>{
  const {camera,update}=cameraRig()
  const frame={cars:[car],phase:'garage',elapsed:0,settings:{...defaults}}
  update(frame,390,844)
  assert.ok(camera.view.enabled)
  frame.phase='racing'
  const depths=[]
  for(const mode of cameras){
    frame.settings.camera=mode
    for(let j=0;j<60;j++){
      frame.elapsed+=1/60
      update(frame,844,390)
      assert.ok(camera.position.toArray().every(Number.isFinite))
      assert.ok(camera.position.y>.35)
      assert.equal(camera.view.enabled,false)
    }
    depths.push(camera.position.z.toFixed(2))
  }
  assert.equal(new Set(depths).size,4)
})
