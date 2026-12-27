import * as T from 'three'
import { Batch, lettering } from './geometry'

const black='#121621',carbon='#282e39', white='#ffffff'
const V=T.Vector3

function wheel() {
  const b=new Batch()
  const disc=(r:number,w:number,c:string)=>b.add(new T.CylinderGeometry(r,r,w,32).rotateZ(Math.PI/2),c)
  disc(.35,.33,'#151820')
  disc(.245,.345,'#414651')
  disc(.212,.35,black)
  disc(.066,.397,'#c0c3cc')
  for(const side of [-1,1]){
    for(const [r,t,c] of [[.32,.032,'#151820'],[.279,.009,'#ffffbc'],[.232,.008,'#aaaeba']] as const)
      b.add(new T.TorusGeometry(r,t,6,32).rotateY(Math.PI/2).translate(.16*side,0,0),c)
    for(let i=0;i<9;i++)
      b.add(new T.BoxGeometry(.018,.024,.178).translate(.18*side,0,.126).rotateX(i*2*Math.PI/9),i===0?'#ced1da':'#555c69')
  }
  return b.mesh(12,0x090909)
}

// Chamfered sections from nose to engine cover. Widths are half spans.
function loft(batch:Batch,x:number,sections:number[][]) {
  const points=sections.map(([z,w,base,top])=>
    [[-w,base],[-w,top-.04],[-w*.72,top],[w*.72,top],[w,top-.04],[w,base]].map(([dx,y])=>[x+dx,y,z]))
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(2),3))
  const indices:number[]=[]
  for(let i=0;i<points.length-1;i++) for(let j=0;j<6;j++){
    const a=i*6+j,b=i*6+(j+1)%6
    indices.push(a,a+6,b,a+6,b+6,b)
  }
  const end=6*(points.length-1)
  for(let j=1;j<5;j++) indices.push(0,j,j+1,end,end+j+1,end+j)
  geo.setIndex(indices)
  geo.computeVertexNormals()
  batch.add(geo,white)
}

export function buildCar(){
  const fixed=new Batch(), body=new Batch()
  fixed.box(black,0,.093,.29,1.53,.085,2.41)
  loft(body,0,[[-2.48,.092,.145,.24],[-1.45,.16,.21,.424],[-.66,.31,.135,.562],[.68,.33,.12,.558],[1.85,.19,.13,.42]])
  loft(body,0,[[.37,.209,.34,.995],[.66,.204,.35,.993],[1.76,.096,.25,.454]])
  fixed.box(black,0,.851,.367,.248,.181,.027)
  fixed.box(black,0,.55,-.063,.46,.07,.75)
  fixed.box(black,0,.54,1.937,.098,.876,.13)
  fixed.box(carbon,0,.96,1.99,1.52,.058,.342)
  body.box(white,0,.826,1.947,1.55,.06,.33)
  fixed.box('#ff351f',0,.321,2.012,.16,.115,.026)
  for(let i=0;i<3;i++)
    fixed.box(i===1?carbon:black,0,.103+i*.052,-2.39+i*.143,1.94,.035,.16)
  for(const s of [-1,1]){
    loft(body,.537*s,[[-.468,.254,.132,.462],[.04,.276,.125,.541],[.85,.168,.137,.332],[1.16,.092,.137,.239]])
    fixed.box(black,.54*s,.307,-.472,.398,.191,.024)
    body.box(white,.955*s,.217,-2.27,.045,.261,.421)
    fixed.add(new T.BoxGeometry(.025,.014,1.11).rotateX(-.173).translate(s*.067,.355,-1.948),white)
    fixed.box(carbon,.78*s,.148,-.19,.065,.095,.581)
    fixed.box(white,.781*s,.201,-.19,.067,.018,.58)
    body.box(white,.754*s,.794,1.976,.047,.442,.421)
    fixed.box(white,.942*s,.222,-2.114,.075,.03,.16)
    fixed.box(white,.729*s,.77,2.18,.037,.088,.02)
    fixed.rod(black,new V(s*.24,.49,-.49),new V(s*.544,.65,-.433),.016)
    body.box(white,s*.55,.66,-.433,.194,.078,.069)
    for(const z of [-1.463,1.492]) for(const y of [.234,.445]) for(const dz of [-.34,.34])
      fixed.rod(carbon,new V(.104*s,y,z+dz),new V(.813*s,y*.75+.081,z),.023)
    fixed.rod(black,new V(.25*s,.555,.29),new V(.244*s,.818,-.14),.032)
  }
  fixed.rod(black,new V(0,.54,-.55),new V(0,.829,-.409),.023)
  fixed.add(new T.TorusGeometry(.25,.03,7,18,Math.PI).rotateX(-Math.PI/2).translate(0,.818,-.14),black)
  const helmet=new Batch()
  helmet.add(new T.SphereGeometry(.187,18,12).translate(0,.695,.067),'#ffe13b')
  helmet.add(new T.SphereGeometry(.196,18,10).scale(1,.39,1).translate(0,.715,.05),'#152738')
  const driver=helmet.mesh(28,0x6b90ad)
  const shell=body.mesh(46,0x85858c)
  const group=new T.Group()
  group.add(shell,fixed.mesh(),driver)
  const wing=lettering('P A Y E N D A',1.36,.21)
  wing.position.set(0,.994,1.99)
  wing.rotation.x=-Math.PI/2
  group.add(wing)
  for (const s of [-1,1]) {
    const mark=lettering('AP27',.6,.18)
    mark.position.set(.82*s,.342,-.037)
    mark.rotation.y=Math.PI*s/2
    group.add(mark)
  }
  const badge=lettering('27',.44,.23)
  badge.position.set(0,.46,-1.30)
  badge.rotation.x=-Math.PI/2-.175
  group.add(badge)
  const tire=wheel()
  const wheels=[-1.463,1.492].flatMap(z=>[-.83,.83].map(x=>{
    const pivot=new T.Group()
    pivot.position.set(x,.35,z)
    pivot.add(tire.clone())
    group.add(pivot)
    return pivot
  }))
  return {group,wheels,shell,driver}
}
