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
  ground.box('#7b9e60',80,-.14,-80,1100,.2,1100)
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
    ribbon(-edge,edge,0,'#515661')
    for(const side of [-1,1]){
      function strip(a:number,b:number,y:number,c:string,t=0,u=1){
        ribbon(Math.min(side*a,side*b),Math.max(side*a,side*b),y,c,t,u)
      }
      for (const lateral of [1.55,3.23]) {
        strip(lateral,lateral+.32,.004,'#494e58')
        strip(lateral+.32,lateral+.47,.004,'#4d525c')
      }
      strip(edge-.16,edge,.012,white)
      strip(edge,edge+4,-.012,'#469891')
      strip(edge+4,edge+7,-.015,'#c2af8a')
      const n=Math.ceil(distance/3)
      for(let j=0;j<n;j++) strip(edge,edge+.82,.008,j%2?white:red,j/n,(j+1)/n)
      const a=lane(i,0,side*(edge+7)),b=lane(i,1,side*(edge+7))
      const yaw=Math.atan2(b.x-a.x,b.z-a.z)
      const count=Math.ceil(a.distanceTo(b)/7)
      for(let j=0;j<count;j++){
        const mid=a.clone().lerp(b,(j+.5)/count)
        props.box(j%4<2?navy:white,mid.x,.553,mid.z,.4,1.22,a.distanceTo(b)/count+.05,yaw)
        props.box('#66707f',mid.x,1.8,mid.z,.072,1.7,.072)
      }
      props.box('#485263',(a.x+b.x)/2,2.6,(a.z+b.z)/2,.055,.06,a.distanceTo(b),yaw)
      if(distance>90) for(const d of [50,100,150]){
        if (d>=distance) continue
        const pos=lane(i,1-d/distance,side*(edge+2))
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
  for(let i=0;i<24;i++) for(let k=0;k<2;k++)
    ground.box((i+k)%2?navy:white,i*.5-5.75,.014,k*.5-.25,.5,.01,.5)
  for(let i=0;i<6;i++){
    const x=i%2?2.4:-2.4
    const z=-2.5+i*4
    if(z>=20)break
    ground.box(white,x,.02,z,2.8,.01,.09)
    for (const s of [-1,1]) ground.box(white,x+s*1.38,.02,z+.5,.07,.01,1)
  }
  for(const x of [-8,8]) props.box(navy,x,3,0,.47,6,.47)
  props.box(navy,0,5.1,0,16.5,2.14,.64)
  props.box(red,0,4.05,0,16.5,.19,.65)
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
  // Deterministic alpine backdrop
  for(let i=0;i<140;i++){
    const a=i*2.4,d=190+(i*71)%113,h=4+i%5,x=80+d*Math.cos(a),z=-80+d*Math.sin(a)
    props.box('#755441',x,1,z,.45,2,.45)
    props.add(new T.ConeGeometry(h*.41,h,6).translate(x,h*.5+1,z),i%2?'#246c4d':'#275745')
    if(i<32) props.add(new T.ConeGeometry(123,36+(i*31)%92,7).translate(80+390*Math.cos(a),0,-80+390*Math.sin(a)),'#617f98')
  }
  world.add(ground.mesh(2,0),props.mesh(6,0))
  return world
}
