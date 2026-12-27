import * as T from 'three'
import {paints, type View} from '../contracts'
import {buildCar} from './car'
import {raceway} from './track'
import {Batch} from './geometry'

function studio(){
  const group=new T.Group()
  const b=new Batch()
  b.box('#0e1928',0,4,8,50,16,.1)
  b.box('#121e2e',-8,4,0,.1,16,50)
  for(let j=-9;j<8;j++) b.box('#192736',-7.89,4,j, .12,16,.94)
  const floor=new T.Mesh(new T.PlaneGeometry(65,65),new T.MeshPhongMaterial({
    color:0x233040,transparent:true,opacity:.85,shininess:18,specular:0x53647a
  }))
  floor.rotation.x=-Math.PI/2
  floor.renderOrder=1
  group.add(b.mesh(),floor)
  const light=new T.MeshBasicMaterial({color:0xd2efff})
  for(const y of [.3,3.5]) {
    const strip=new T.Mesh(new T.BoxGeometry(.045,.045,20),light)
    strip.position.set(-7.75,y,0)
    const back=new T.Mesh(new T.BoxGeometry(20,.045,.045),light)
    back.position.set(2.25,y,7.85)
    group.add(strip,back)
  }
  return group
}

function contact(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')!
  const fade=ctx.createRadialGradient(64,64,15,64,64,64)
  fade.addColorStop(0,'#000f')
  fade.addColorStop(.58,'#000b')
  fade.addColorStop(1,'#0000')
  ctx.fillStyle=fade
  ctx.fillRect(0,0,128,128)
  const shadow=new T.Mesh(new T.PlaneGeometry(3.5,6.8),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false
  }))
  shadow.rotation.x=-Math.PI/2
  shadow.position.y=.034
  shadow.renderOrder=2
  return shadow
}

export function createGraphics(canvas:HTMLCanvasElement): View {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  const camera=new T.PerspectiveCamera(55,1,.055,590)
  const scene=new T.Scene()
  const track=raceway(),garage=studio(),shadow=contact()
  const sun=new T.DirectionalLight(0xfff4df,2.1)
  sun.position.set(4,7,-4)
  const rim=new T.DirectionalLight(0xc0e3ff,2.4)
  rim.position.set(-4,2,3)
  const fog=new T.FogExp2(0xc7e6ff,.0038)
  scene.background=new T.Color(0x8ccbf5)
  scene.add(track,garage,sun,rim,new T.HemisphereLight(0xe9f6ff,0xb6b9c0,1.68))
  const models=new Map<string,ReturnType<typeof buildCar>>()
  const player=buildCar()
  const mirror=player.group.clone()
  mirror.scale.y=-1
  garage.add(mirror)
  const target=new T.Vector3()
  let dirty=true
  let last=''
  function resize(){
    camera.aspect=innerWidth/innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(1450000/(innerWidth*innerHeight))))
    renderer.setSize(innerWidth,innerHeight,false)
    dirty=true
  }
  window.addEventListener('resize',resize)
  resize()
  return {
    render(frame) {
      const menu=frame.phase==='garage'
      const {paint,camera:mode}=frame.settings
      const key=frame.phase+paint+mode+frame.elapsed
      if(!dirty && key===last && frame.phase!=='racing') return
      last=key
      dirty=false
      garage.visible=menu
      track.visible=!menu
      rim.visible=menu
      scene.fog=menu ? null : fog
      for(const model of models.values()) model.group.visible=false
      frame.cars.forEach((car,i)=>{
        if(menu && i>0) return
        let model=models.get(car.id)
        if(!model){
          model=i===0?player:buildCar()
          model.group.add(shadow.clone())
          scene.add(model.group)
          models.set(car.id,model)
        }
        model.group.visible=true
        model.shell.material.color.set(i===0?paint:paints[i%paints.length])
        model.group.position.set(menu?0:car.x,0,menu?0:car.z)
        model.group.rotation.y=menu?0:car.yaw
        model.driver.visible=menu || i>0 || mode!=='cockpit'
        model.wheels.forEach((pivot,k)=>{
          pivot.rotation.y=!menu && k<2?car.steer:0
          pivot.children[0].rotation.x=menu?0:(car.wheelAngles?.[k] ?? car.wheelSpin)
        })
      })
      camera.clearViewOffset()
      if(menu){
        const portrait=camera.aspect<1
        camera.fov=32
        camera.position.set(5.8,2.12,-4.58)
          .multiplyScalar(Math.max(.82,(portrait?1.21:2.14)/camera.aspect))
        camera.lookAt(0,.49,0)
        camera.setViewOffset(innerWidth,innerHeight,portrait?0:-.186*innerWidth,portrait?.17*innerHeight:0,innerWidth,innerHeight)
      } else {
        const car=frame.cars[0]
        const yaw=car.yaw
        const d=Math.max(1,.84/camera.aspect)
        const [height,behind,aim,lookY]=mode==='aerial'?[22,9,5,0]:
          mode==='cockpit'?[.92,-.106,10,.46]:
          mode==='hood'?[.64,-.76,12,.3]:[2.86*d,6.55*d,7,.52]
        camera.fov=(mode==='cockpit'?78:56)+Math.min(9,Math.abs(car.speed)*.16)
        const x=Math.sin(yaw),z=Math.cos(yaw)
        camera.position.set(car.x+x*behind,height,car.z+z*behind)
        target.set(car.x-x*aim,lookY,car.z-z*aim)
        camera.lookAt(target)
      }
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
    },
    dispose(){
      window.removeEventListener('resize',resize)
      scene.add(shadow)
      const resources=new Set<T.Material|T.Texture|T.BufferGeometry>()
      scene.traverse(obj=>{
        if(obj instanceof T.Mesh){
          resources.add(obj.geometry)
          resources.add(obj.material)
          if(obj.material.map) resources.add(obj.material.map)
        }
      })
      for(const resource of resources) resource.dispose()
      renderer.dispose()
    }
  }
}
