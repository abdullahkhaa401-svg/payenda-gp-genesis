import * as T from 'three'
import {paints, type View} from '../contracts'
import {cameraRig} from './camera'
import {paintLighting} from './lighting'
import {speedPass} from './speed'
import {tyreEffects} from './effects'
import {buildCar,pose,rival} from './car'
import {raceway} from './track'
import {Batch,lettering} from './geometry'

function studio(){
  const group=new T.Group()
  const b=new Batch()
  b.box('#0e1928',0,4,8,50,16,.1)
  b.box('#121e2e',-8,4,0,.1,16,50)
  for(let j=-9;j<8;j++) b.box('#192736',-7.89,4,j, .12,16,.94)
  const floor=new T.Mesh(new T.PlaneGeometry(65,65),new T.MeshPhongMaterial({
    color:0x233040,transparent:true,opacity:.85,shininess:18,specular:0x53647a
  }))
  floor.receiveShadow=true
  floor.rotation.x=-Math.PI/2
  floor.renderOrder=1
  const panel=lettering('PAYENDA   /   RACING',9,1.08)
  panel.position.set(-7.68,1.98,-.12)
  panel.rotation.y=Math.PI/2
  panel.material.opacity=.55
  const ring=new T.Mesh(new T.RingGeometry(3.19,3.218,96),new T.MeshBasicMaterial({color:0xeeb857}))
  ring.rotation.x=-Math.PI/2
  ring.position.y=.006
  for(let i=-6;i<=6;i++){
    b.box('#64788c',i,.001,0,.005,.002,16)
    b.box('#64788c',0,.001,i,16,.002,.005)
  }
  group.add(b.mesh(),floor,panel,ring)
  const light=new T.MeshBasicMaterial({color:0xd2efff})
  for(const y of [.3,3.5,3.66]) {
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
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
  const {camera,update}=cameraRig()
  const scene=new T.Scene()
  const track=raceway(),garage=studio(),shadow=contact(),effects=tyreEffects()
  const sun=new T.DirectionalLight(0xfff4df,2.4)
  sun.position.set(4,7,-4)
  const rim=new T.DirectionalLight(0xb2dfff,3.5)
  rim.position.set(-4,2,3)
  const fog=new T.FogExp2(0xc7e6ff,.00272)
  renderer.toneMapping=T.AgXToneMapping
  renderer.toneMappingExposure=1.27
  scene.background=new T.Color(0x101824)
  scene.add(track.world,garage,effects.group,sun,rim,new T.HemisphereLight(0xe9f6ff,0xb6b9c0,1.68))
  const player=buildCar()
  const mirror=player.group.clone()
  mirror.scale.y=-1
  garage.add(mirror)
  const models=[player,...Array.from({length:7},()=>rival(player))]
  const pool=new Map<string,typeof player>()
  for(const model of models){
    model.group.add(shadow.clone())
    scene.add(model.group)
  }
  const lighting=paintLighting(renderer,scene,sun,player,mirror,models.map(model=>model.group))
  const speed=speedPass(renderer)
  let dirty=true
  let last='',quality=''
  function resize(){ dirty=true }
  window.addEventListener('resize',resize)
  canvas.addEventListener('webglcontextrestored',resize)
  return {
    render(frame) {
      if(document.hidden)return
      const menu=frame.phase==='garage'
      const {paint,camera:mode,garageAngle,quality:setting}=frame.settings
      const preset=setting==='auto'?(navigator.hardwareConcurrency<=4?'low':'medium'):setting
      const low=preset==='low'
      if(dirty || quality!==preset){
        quality=preset
        dirty=true
        renderer.toneMapping=low?T.LinearToneMapping:T.AgXToneMapping
        renderer.toneMappingExposure=low?1:1.27
        const area=low?230400:preset==='high'?2073600:1070000
        renderer.setPixelRatio(Math.min(preset==='high'?Math.max(1.4,devicePixelRatio):devicePixelRatio,low?1:preset==='high'?2:1.4,
          Math.sqrt(area/(innerWidth*innerHeight))))
        renderer.setSize(innerWidth,innerHeight,false)
      }
      if(frame.phase!=='racing'){
        const key=frame.phase+paint+mode+garageAngle+frame.elapsed
        if(!dirty && key===last)return
        last=key
      } else last=''
      dirty=false
      garage.visible=menu
      track.world.visible=!menu
      rim.visible=menu
      scene.fog=menu?null:fog
      mirror.visible=!low
      mirror.rotation.y=garageAngle
      for(const model of models)model.group.visible=false
      if(menu)pool.clear()
      const focus=frame.cars[0]
      const detailDistance=low?0:preset==='high'?54:31
      frame.cars.forEach((car,i)=>{
        if(menu && i>0)return
        const model=pool.get(car.id)??models[i]
        pool.set(car.id,model)
        const distance2=(car.x-focus.x)**2+(car.z-focus.z)**2
        if(distance2>285**2)return
        model.group.visible=true
        pose(model,car,i===0?paint:paints[i%paints.length],menu,
          !menu && i===0 && mode==='cockpit',frame.elapsed,distance2>detailDistance**2)
        if(menu)model.group.rotation.y=garageAngle
      })
      update(frame,innerWidth,innerHeight)
      if(!menu){
        track.sky.position.copy(camera.position)
        track.update(frame.elapsed,low)
      }
      effects.update(frame,!low)
      const high=preset==='high'
      lighting.update(high,menu)
      speed.render(scene,camera,high && !menu,Math.abs(focus.speed))
    },
    dispose(){
      window.removeEventListener('resize',resize)
      canvas.removeEventListener('webglcontextrestored',resize)
      scene.add(shadow)
      const resources=new Set<T.Material|T.Texture|T.BufferGeometry>()
      scene.traverse(obj=>{
        if(obj instanceof T.InstancedMesh)obj.dispose()
        if(obj instanceof T.Mesh || obj instanceof T.Sprite){
          resources.add(obj.geometry)
          resources.add(obj.material)
          if(obj.material.map)resources.add(obj.material.map)
        }
      })
      for(const resource of resources)resource.dispose()
      track.dispose()
      lighting.dispose()
      speed.dispose()
      renderer.dispose()
    }
  }
}
