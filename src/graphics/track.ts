import {scenery,asphalt,skyline} from './environment.ts'
import * as T from 'three'
import { circuit } from '../contracts.ts'
import { Batch, lettering } from './geometry.ts'

const white='#f8fbff', navy='#152238', red='#f12e26'
const corners=circuit.points.map(([x,z])=>new T.Vector3(x,0,z))
const next=(i:number)=>corners[(i+1)%corners.length]
const normal=corners.map((p,i)=>{
  const d=next(i).clone().sub(p).normalize()
  return new T.Vector3(-d.z,0,d.x)
})
// Offset the line through each segment, intersect neighbouring offsets at corners.
const miter=normal.map((n,i)=>{
  const sum=n.clone().add(normal[(i+corners.length-1)%corners.length])
  return sum.divideScalar(sum.dot(n))
})
export function lane(i:number,t:number,offset:number){
  const j=(i+1)%corners.length
  return corners[i].clone().addScaledVector(miter[i],offset)
    .lerp(next(i).clone().addScaledVector(miter[j],offset),t)
}
export function raceway(){
  const world=new T.Group()
  const ground=new Batch(),props=new Batch()
  // Smaller triangles avoid depth interpolation artifacts at bonnet height.
  ground.add(new T.PlaneGeometry(1100,1100,34,34).rotateX(-Math.PI/2).translate(140,-.24,-80),'#7b9e60')
  const edge=circuit.width/2
  corners.forEach((p,i)=>{
    const distance=next(i).distanceTo(p)
    const ribbon=(from:number,to:number,y:number,color:string,start=0,end=1)=>{
      const geo=new T.BufferGeometry().setFromPoints([
        lane(i,start,from),lane(i,start,to),lane(i,end,to),lane(i,end,from)
      ])
      geo.setIndex([0,1,2,0,2,3])
      geo.computeVertexNormals()
      ground.add(geo.translate(0,y,0),color)
    }
    const pieces=Math.ceil(distance/12)
    for(let k=0;k<pieces;k++)ribbon(-edge,edge,0,'#515661',k/pieces,(k+1)/pieces)
    for(const side of [-1,1]){
      function strip(a:number,b:number,y:number,c:string,t=0,u=1){
        ribbon(Math.min(side*a,side*b),Math.max(side*a,side*b),y,c,t,u)
      }
      for (const lateral of [1.55,3.23]) {
        strip(lateral,lateral+.32,.004,'#494e58')
        strip(lateral+.32,lateral+.47,.004,'#4d525c')
      }
      strip(edge-.16,edge,.012,white)
      strip(edge,circuit.barrier,-.012,'#469891')
      strip(edge+2,circuit.barrier,-.009,'#c2af8a')
      const n=Math.ceil(distance/3)
      for(let j=0;j<n;j++) strip(edge,edge+.82,.008,j%2?white:red,j/n,(j+1)/n)
      const a=lane(i,0,side*(circuit.barrier+.2)),b=lane(i,1,side*(circuit.barrier+.2))
      const yaw=Math.atan2(b.x-a.x,b.z-a.z)
      const mid=a.clone().lerp(b,.5)
      props.box('#495466',mid.x,1.189,mid.z,.51,.081,a.distanceTo(b),yaw)
      props.box('#d3d8de',mid.x,.115,mid.z,.49,.215,a.distanceTo(b),yaw)
      const count=Math.ceil(a.distanceTo(b)/7)
      for(let j=0;j<count;j++){
        const mid=a.clone().lerp(b,(j+.5)/count)
        props.box(j%4<2?navy:white,mid.x,.553,mid.z,.4,1.22,a.distanceTo(b)/count+.05,yaw)
        props.box('#66707f',mid.x,1.8,mid.z,.072,1.7,.072)
      }
      props.box('#485263',(a.x+b.x)/2,2.6,(a.z+b.z)/2,.055,.06,a.distanceTo(b),yaw)
      if(i>0 && side===-1){
        const turn=Math.sign(normal[i].clone().cross(normal[(i+1)%normal.length]).y)
        const direction=turn>0?-1:1
        const pos=lane(i,.92,-direction*12.6)
        props.box(navy,pos.x,2.07,pos.z,3.8,1.56,.18,yaw)
        for(const side of [-1,1]) for(const x of [-1,0,1]){
          props.add(new T.BoxGeometry(.21,.765,.047)
            .rotateZ(-side*direction*.65).translate(x,side*.277,.114)
            .rotateY(yaw+Math.PI).translate(pos.x,2.07,pos.z),'#ffcf38')
        }
      }
      if(distance>60) for(const d of [50,100,150]){
        if (d>=distance) continue
        const pos=lane(i,1-d/distance,side*(circuit.barrier+1.8))
        props.box(navy,pos.x,.758,pos.z,.15,1.55,.15)
        props.box(navy,pos.x,1.6,pos.z,2.2,1.1,.18,yaw)
        const mark=lettering(String(d),5.7,.84)
        mark.rotation.y=yaw+Math.PI
        mark.position.set(pos.x,1.6,pos.z)
        mark.translateZ(.106)
        world.add(mark)
      }
    }
  })
  for(let i=0;i<28;i++) for(let k=0;k<2;k++)
    ground.box((i+k)%2?navy:white,i*.5-6.75,.014,k*.5-.25,.5,.01,.5)
  for(let i=0;i<8;i++){
    const x=i%2?2.4:-2.4
    const z=-2.5+i*3.5

    ground.box(white,x,.02,z,2.8,.01,.09)
    for (const s of [-1,1]) ground.box(white,x+s*1.38,.02,z+.5,.07,.01,1)
  }
  for(const x of [-11.31,11.31]) props.box(navy,x,3,0,.47,6,.47)
  props.box(navy,0,5.1,0,23.2,2.14,.64)
  props.box(red,0,4.05,0,23.2,.19,.65)
  const sign=lettering('PAYENDA    /    GP',12,1.59)
  sign.position.set(0,5.1,.333)
  world.add(sign)
  // Pit lane and covered grandstand
  props.box(navy,22,3,-56,13,6,118)
  for(let j=0;j<14;j++){
    props.box('#526479',15.4,2,-j*8,1,3.6,7.52)
    props.box('#add0db',15.4,5,-j*8,1,1.5,7.8)
  }
  props.box(white,21,6.45,-55,16,.48,119)
  props.box(red,13,6.25,-55,.25,.42,119)
  for(let j=0;j<13;j++) {
    props.box([navy,'#607498',red,white][j%4],-16-j,j*.64,-51,1.2,1.1,130)
    props.box(navy,-28,6.5,10-j*10,.38,13,.38)
  }
  props.box(white,-22,13,-50,17,.49,136)
  const animate=scenery(world,props)
  const sky=skyline()
  const road=asphalt(ground.mesh(2,0)),buildings=props.mesh(6,0)
  road.receiveShadow=true
  buildings.castShadow=true
  const detailed=[road.material,buildings.material]
  const basic=[new T.MeshBasicMaterial({vertexColors:true}),new T.MeshLambertMaterial({vertexColors:true})]
  const roadMesh:T.Mesh=road,buildingsMesh:T.Mesh=buildings
  world.add(road,buildings,sky)
  function update(time:number,low:boolean){
    roadMesh.material=low?basic[0]:detailed[0]
    buildingsMesh.material=low?basic[1]:detailed[1]
    animate(time,low)
  }
  function dispose(){
    detailed[0].map?.dispose()
    for(const material of [...basic,...detailed])material.dispose()
  }
  return {world,update,sky,dispose}
}
