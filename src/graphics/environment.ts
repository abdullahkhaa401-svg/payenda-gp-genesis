import * as T from 'three'
import { Batch, lettering } from './geometry.ts'

// A tiled aggregate texture, projected in world metres rather than stretched around bends.
export function asphalt(mesh:ReturnType<Batch['mesh']>){
  const size=256,data=new Uint8Array(size*size*4)
  let seed=281
  for(let k=0;k<data.length;k+=4){
    seed=(seed*48271)%2147483647
    const x=(k/4)%size,y=Math.floor(k/(4*size))
    const wear=8*Math.sin(x*.19635)+5*Math.sin(y*.098175+x*.049087)
    const seam=(x===111||y===51)?-23:0
    data[k]=data[k+1]=data[k+2]=179+seed%62+Math.round(wear)+seam
    data[k+3]=255
  }
  const map=new T.DataTexture(data,size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=2
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  const pos=mesh.geometry.getAttribute('position')
  const uv=new Float32Array(pos.count*2)
  for(let i=0;i<pos.count;i++){
    uv[i*2]=pos.getX(i)/11
    uv[i*2+1]=pos.getZ(i)/11
  }
  mesh.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  mesh.material.map=map
  return mesh
}

export function skyline(){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=512
  const ctx=canvas.getContext('2d')!
  const sky=ctx.createLinearGradient(0,0,0,290)
  sky.addColorStop(0,'#174493')
  sky.addColorStop(.62,'#579fea')
  sky.addColorStop(.9,'#c9edff')
  sky.addColorStop(1,'#f4e5d3')
  ctx.fillStyle=sky
  ctx.fillRect(0,0,1024,512)
  for(let i=0;i<95;i++){
    const x=48+i*157%918,y=150+i*73%86
    const cloud=ctx.createRadialGradient(x,y,0,x,y,49)
    cloud.addColorStop(0,'#fff6')
    cloud.addColorStop(1,'#fff0')
    ctx.save()
    ctx.translate(0,.877*y)
    ctx.scale(1,.123)
    ctx.fillStyle=cloud
    ctx.fillRect(x-49,y-49,98,98)
    ctx.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const dome=new T.Mesh(new T.SphereGeometry(650,32,18),new T.MeshBasicMaterial({
    map,fog:false,side:T.BackSide,depthWrite:false,toneMapped:false
  }))
  dome.renderOrder=-2
  return dome
}

export function scenery(world:T.Group,props:Batch){
  const detail=new Batch()
  const flags=new T.Group()
  const fabric=new T.PlaneGeometry(2.88,1.55,8,1).translate(1.44,0,0)
  const colors=['#f7353a','#f5b743','#17549c'].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}))
  for(let j=0;j<12;j++){
    const flag=new T.Mesh(fabric,colors[j%3])
    const x=j<8?13:294,z=j<8?-j*14:-95-(j-8)*8
    const y=j<8?10:6
    props.box('#4c5869',x,y/2,z,.1,y+2,.1)
    flag.position.set(x,y,z)
    flag.rotation.y=1.02
    flags.add(flag)
  }
  for(let j=0;j<6;j++) {
    const sign=lettering(j%2?'AURORA   //   27':'PAYENDA  RACING',14,1.55)
    sign.rotation.y=-Math.PI/2
    sign.position.set(13.69,4.6,-j*18-7)
    props.box(j%2?'#e93f2b':'#14182c',14,4.6,sign.position.z,.58,2.1,17.9)
    world.add(sign)
  }
  // Folded roof trusses, terrace rails and pit service equipment.
  for(let j=0;j<13;j++){
    const z=10-j*10
    detail.rod('#33485f',new T.Vector3(-28,9,z),new T.Vector3(-14,12.76,z),.15)
    detail.rod('#536d81',new T.Vector3(-27,8.4,z),new T.Vector3(-27,12.7,z-9.85),.089)
    detail.box('#1c3145',-14.29,12.43,z-4,.28,.32,9.98)
    detail.box('#f9e7b4',-14.2,12.18,z-4,.22,.1,7.2)
  }
  for(let j=0;j<14;j++){
    const z=-j*8
    detail.box('#263954',14.75,2,z,.35,3.46,6.9)
    detail.box('#14202f',14.51,2.48,z,.13,.72,6.95)
    for(let k=0;k<4;k++)detail.box('#718397',14.48,.41+k*.43,z,.15,.065,6.93)
    detail.box('#ffb631',14.42,3.17,z,.16,.12,5.7)
    detail.box('#334458',14.06,7.19,z,.28,1.26,7.91)
    detail.box('#6a9cb6',13.89,7.19,z,.19,.95,7.61)
  }
  detail.box('#c8d4dd',18,7.97,-52,11,.31,113)
  for(let j=0;j<6;j++){
    const y=8.33+j*1.52
    detail.box(j%2?'#7996af':'#305171',19,y,-102,10,1.45,15)
    detail.box('#d8d9da',19,y+.74,-102,11,.19,16)
  }
  detail.box('#122335',19,17.18,-102,12,.42,17)
  detail.box('#d95732',13.02,16.39,-102,.2,.99,16.73)
  detail.box('#26384d',19,19.35,-102,.17,5,.17)
  for(let i=0;i<440;i++){
    const row=i%10
    const x=-16-row,y=row*.64+1,z=9-(i*73)%121-i%3*.18
    detail.box(['#cc3132','#ffd546','#f3f6ff','#2e4184','#101425'][(i*27%71)%5],x,y,z,.32,.67,.45)
    detail.box('#56444b',x,y+.456,z,.234,.235,.24)
  }
  for(let i=0;i<235;i++){
    const a=i*2.4,d=219+(i*71)%113,h=5+i%9,x=140+d*Math.cos(a),z=-80+d*Math.sin(a)
    props.box('#755441',x,1,z,.45,2,.45)
    props.add(new T.ConeGeometry(h*.34,h,6).translate(x,h*.5+1,z),i%2?'#246c4d':'#275745')
    if(i<42){
      const peak=53+(i*31)%77
      const px=140+362*Math.cos(a),pz=-80+362*Math.sin(a)
      props.add(new T.ConeGeometry(101,peak,6).translate(px,peak*.5-4,pz),'#59708b')
      props.add(new T.ConeGeometry(21,.2*peak,6).translate(px,.9*peak-3,pz),'#f6faff')
    }
  }
  for(let i=0;i<26;i++){
    const x=36+i*3.7,z=-123+18*Math.sin(i),h=5+i%7
    props.add(new T.ConeGeometry(3,h,7).translate(x,h*.5,z),'#346b51')
  }
  const crowd=detail.mesh(1,0)
  world.add(crowd,flags)
  return (time:number,low:boolean)=>{
    crowd.visible=!low
    flags.visible=!low
    if(low)return
    const pos=fabric.getAttribute('position')
    for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getX(i)*.11*Math.sin(pos.getX(i)*2.62-time*7))
    pos.needsUpdate=true
  }
}
