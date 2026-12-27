import * as T from 'three'
import {buildCar} from '../graphics/car'
import {paints,accents} from '../contracts'

export function mount(canvas:HTMLCanvasElement,reduced:MediaQueryList) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  const world=new T.Scene(), camera=new T.PerspectiveCamera(27,1,.1,60)
  const model=buildCar()
  const key=new T.DirectionalLight(0xffeee5,2.6)
  key.position.set(-5,7,-4)
  const rim=new T.DirectionalLight(0xff5220,4.7)
  rim.position.set(3,2,5)
  const edge=new T.DirectionalLight(0xb3d7ff,2)
  edge.position.set(-2,3,4)
  world.add(model.group,key,rim,edge,new T.HemisphereLight(0xffffff,0x86869d,1.23))
  const map=document.createElement('canvas')
  map.width=map.height=128
  const ctx=map.getContext('2d')!
  const fade=ctx.createRadialGradient(64,64,10,64,64,64)
  fade.addColorStop(0,'#000');fade.addColorStop(.58,'#000e');fade.addColorStop(1,'#0000')
  ctx.fillStyle=fade;ctx.fillRect(0,0,128,128)
  const shadow=new T.Mesh(new T.PlaneGeometry(3.9,7.8),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(map),transparent:true,depthWrite:false
  }))
  shadow.rotation.x=-Math.PI/2
  model.group.add(shadow)
  let page=-1, lite=false, angle=-.7, goal=0, frame=0, previous=0, drag:number|null=null
  const events=new AbortController(), opt={signal:events.signal}
  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    const narrow=matchMedia('(max-width:800px),(max-aspect-ratio:1/1)').matches && !(w>h && h<=540)
    renderer.setPixelRatio(Math.min(devicePixelRatio,lite?1:1.65,Math.sqrt((lite?460000:1750000)/(w*h))))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    const d=5.45/(2*Math.tan(27*Math.PI/360)*camera.aspect*(narrow?.95:.60))
    camera.position.set(-.84,.26,-.53).normalize().multiplyScalar(Math.max(d,4.85))
    camera.position.y+=.45
    camera.lookAt(0,.45,0)
    camera.setViewOffset(w,h,narrow?0:-.18*w,narrow?-.093*h:-.02*h,w,h)
    camera.updateProjectionMatrix()
    draw()
  }
  function draw(){
    model.group.rotation.y=angle
    renderer.render(world,camera)
  }
  function animate(now:number){
    frame=0
    if(document.hidden)return
    const delta=goal-angle
    angle+=delta*(1-Math.exp(-Math.min(100,now-previous)*.008))
    previous=now
    if(Math.abs(delta)<.002)angle=goal
    draw()
    if(angle!==goal)frame=requestAnimationFrame(animate)
  }
  function move(){
    if(lite||reduced.matches){angle=goal;draw();return}
    if(!frame){previous=performance.now();frame=requestAnimationFrame(animate)}
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    drag=e.clientX
    goal=angle
  },opt)
  canvas.addEventListener('pointermove',e=>{
    if(!e.isPrimary||drag===null)return
    goal+=(e.clientX-drag)*6/canvas.clientWidth
    drag=e.clientX
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;angle=goal;draw()})
  },opt)
  canvas.addEventListener('lostpointercapture',()=>drag=null,opt)
  canvas.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      goal+=e.key==='ArrowLeft'?-.4:.4
      move()
    }
  },opt)
  window.addEventListener('resize',size,opt)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)move()},opt)
  return {
    set(index:number,paint:number,low:boolean){
      const resize=lite!==low||page===-1
      lite=low
      model.shell.material.color.set(paints[paint])
      model.trim.material.color.set(accents[paint])
      if(page!==index){page=index;goal=[-.13,.55,2.12][index]}
      if(resize)size()
      move()
    },
    dispose(){
      events.abort()
      cancelAnimationFrame(frame)
      world.traverse(item=>{
        if(item instanceof T.Mesh){item.geometry.dispose();item.material.map?.dispose();item.material.dispose()}
      })
      renderer.dispose()
    }
  }
}
