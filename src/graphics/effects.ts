import * as T from 'three'
import type {Frame} from '../contracts.ts'

// Fixed resource footprint. Retire old marks and smoke by cycling two ring buffers.
export function tyreEffects(){
  const group=new T.Group()
  const marks=new T.InstancedMesh(new T.PlaneGeometry(.235,1.21).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x11131a,transparent:true,opacity:.42,depthWrite:false}),128)
  marks.count=0
  marks.frustumCulled=false
  group.add(marks)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d')!
  const gradient=ctx.createRadialGradient(32,32,1,32,32,32)
  gradient.addColorStop(0,'#ffff')
  gradient.addColorStop(1,'#fff0')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,64,64)
  const map=new T.CanvasTexture(canvas)
  const puffs=Array.from({length:12},()=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
    sprite.visible=false
    group.add(sprite)
    return {sprite,born:0}
  })
  const cursor=new T.Object3D()
  let particle=0,trail=0,last=-1
  function update(frame:Frame,enabled:boolean){
    group.visible=enabled && frame.phase!=='garage'
    const now=frame.elapsed
    if(!group.visible || !now || now<last){
      marks.count=trail=particle=0
      last=-1
      for(const p of puffs)p.sprite.visible=false
      return
    }
    const c=frame.cars[0]
    if((c.offTrack || c.slip>.44 || c.impact>.35) && Math.abs(c.speed)>3 && now-last>.044){
      last=now
      for(const side of [-1,1]){
        const x=Math.sin(c.yaw),z=Math.cos(c.yaw)
        cursor.position.set(c.x+1.5*x+side*.83*z,.028,c.z+1.5*z-side*.83*x)
        if(!c.offTrack){
          cursor.rotation.y=c.yaw
          cursor.updateMatrix()
          marks.setMatrixAt(trail++%marks.instanceMatrix.count,cursor.matrix)
          marks.count=Math.min(trail,marks.instanceMatrix.count)
          marks.instanceMatrix.needsUpdate=true
        }
        const puff=puffs[particle++%puffs.length]
        puff.born=now
        puff.sprite.visible=true
        puff.sprite.position.copy(cursor.position)
        puff.sprite.material.color.set(c.offTrack?0xcba879:0xffffff)
      }
    }
    for(const {sprite,born} of puffs){
      if(!sprite.visible)continue
      const age=now-born
      sprite.visible=age<.6
      sprite.position.y=.16+age
      sprite.material.opacity=Math.max(0,.37-age*.62)
      sprite.scale.setScalar(.53+age*3)
    }
  }
  return {group,update}
}
