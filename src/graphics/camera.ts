import * as T from 'three'
import type {Frame} from '../contracts.ts'

export function cameraRig(){
  const camera=new T.PerspectiveCamera(55,1,.049,700)
  const target=new T.Vector3()
  const offset=new T.Vector3()
  let yaw=0,prior=-1,mode='',lift=0,aim=0
  function update(frame:Frame,width:number,height:number){
    const car=frame.cars[0]
    const settings=frame.settings
    camera.aspect=width/height
    camera.clearViewOffset()
    if(frame.phase==='garage'){
      prior=-1
      const portrait=camera.aspect<1
      camera.fov=32
      camera.position.set(5.8,2.12,-4.58)
        .multiplyScalar(Math.max(.86,(portrait?1.38:2.22)/camera.aspect))
      camera.lookAt(0,.49,0)
      camera.setViewOffset(width,height,portrait?0:-.186*width,portrait?.17*height:0,width,height)
    } else {
      const time=frame.elapsed
      const dt=Math.min(.1,Math.max(0,time-prior))
      const reset=prior<0 || time<prior || !time || (dt===0 && mode!==settings.camera)
      prior=time
      const alpha=reset?1:1-Math.exp(-dt*13)
      if(!reset && mode!==settings.camera) lift=1
      if(reset) lift=0
      mode=settings.camera
      const d=Math.max(1,.81/camera.aspect)
      let high=2.9*d,behind=6.75*d,angle=.19,fov=56
      if(mode==='cockpit'){high=.956;behind=.084;angle=.133;fov=81}
      if(mode==='tcam'){high=1.435;behind=.81;angle=.212;fov=75}
      if(mode==='nose'){high=.429;behind=-2.56;angle=.033;fov=80}
      offset.y+=(high-offset.y)*alpha
      offset.z+=(behind-offset.z)*alpha
      aim+=(angle-aim)*alpha
      const delta=car.yaw-yaw
      yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(mode==='chase'?alpha:1)
      const speed=Math.abs(car.speed)
      camera.fov+=(fov+Math.min(10,speed*.175)-camera.fov)*alpha
      const tremor=settings.shake?Math.sin(time*69)*(Math.max(0,speed-29)*.00016+car.impact*.04):0
      const x=Math.sin(yaw),z=Math.cos(yaw)
      // Lift through the transition so the lens clears wings, roll hoop and driver.
      lift*=Math.exp(-dt*7)
      const y=offset.y+4*lift*(1-lift)*1.45+tremor
      camera.position.set(car.x+x*offset.z,y,car.z+z*offset.z)
      target.set(camera.position.x-x*12,y-aim*12-tremor,camera.position.z-z*12)
      camera.lookAt(target)
    }
    camera.updateProjectionMatrix()
  }
  return {camera,update}
}
