import * as T from 'three'
import type {buildCar} from './car.ts'

// Capture one small static environment per location, excluding all dynamic cars.
// MeshStandardMaterial filters the cube for rough reflections on the painted panels.
export function paintLighting(renderer:T.WebGLRenderer,scene:T.Scene,sun:T.DirectionalLight,
    paint:ReturnType<typeof buildCar>,mirror:T.Group,actors:T.Group[]) {
  const captures=new Map<boolean,T.WebGLCubeRenderTarget>()
  const base=paint.shell.material,accent=paint.trim.material
  const enamel=new T.MeshStandardMaterial({metalness:.48,roughness:.23,vertexColors:true,envMapIntensity:1.35})
  const alloy=new T.MeshStandardMaterial({metalness:.62,roughness:.28,vertexColors:true,envMapIntensity:1.55})
  const shell:T.Mesh=paint.shell,trim:T.Mesh=paint.trim
  const mirroredShell=mirror.children[0].children[0] as T.Mesh
  const mirroredTrim=mirror.children[0].children[3] as T.Mesh
  const lightOffset=new T.Vector3(9,15,-9)
  scene.add(sun.target)
  sun.shadow.mapSize.set(512,512)
  const ortho=sun.shadow.camera
  Object.assign(ortho,{left:-9,right:9,top:9,bottom:-9,near:.5,far:48})
  ortho.updateProjectionMatrix()
  sun.shadow.bias=-.00037
  sun.shadow.normalBias=.024
  renderer.shadowMap.type=T.PCFShadowMap
  for(const actor of actors)actor.traverse(child=>{
    if(child instanceof T.Mesh && !child.material.transparent)child.castShadow=true
  })
  function reset(){
    for(const probe of captures.values())probe.dispose()
    captures.clear()
  }
  renderer.domElement.addEventListener('webglcontextrestored',reset)
  return {
    update(high:boolean,menu:boolean){
      sun.target.position.copy(paint.group.position)
      sun.position.copy(lightOffset).add(sun.target.position)
      sun.castShadow=renderer.shadowMap.enabled=high
      if(high&&!captures.has(menu)){
        const probe=new T.WebGLCubeRenderTarget(64)
        const camera=new T.CubeCamera(.1,690,probe)
        camera.position.copy(paint.group.position)
        camera.position.y=.85
        const visible=actors.map(actor=>actor.visible)
        for(const actor of actors)actor.visible=false
        mirror.visible=false
        renderer.shadowMap.enabled=false
        try{
          camera.update(renderer,scene)
          captures.set(menu,probe)
        }finally{
          actors.forEach((actor,i)=>actor.visible=visible[i])
          mirror.visible=true
          renderer.shadowMap.enabled=true
        }
      }
      base.color.copy(paint.shell.material.color)
      accent.color.copy(paint.trim.material.color)
      if(high){
        const environment=captures.get(menu)!.texture
        if(enamel.envMap!==environment){
          enamel.envMap=alloy.envMap=environment
          enamel.needsUpdate=alloy.needsUpdate=true
        }
        enamel.color.copy(base.color)
        alloy.color.copy(accent.color)
      }
      mirroredShell.material=shell.material=high?enamel:base
      mirroredTrim.material=trim.material=high?alloy:accent
    },
    dispose(){
      renderer.domElement.removeEventListener('webglcontextrestored',reset)
      reset()
      sun.shadow.dispose()
      for(const material of [enamel,alloy,base,accent])material.dispose()
    }
  }
}
