import * as T from 'three'
import { Batch, lettering } from './geometry.ts'
import { paints, accents, frontSteering, type Car } from '../contracts.ts'

const black='#121621',carbon='#282e39', white='#ffffff'
const V=T.Vector3

// Keep each decal parallel to its sidepod stripe, including both slopes.
function sideStripe(side:number){
  return new T.Matrix4().makeRotationY(.042*side)
    .multiply(new T.Matrix4().makeRotationX(.155))
    .setPosition(.801*side,.388,-.207)
}

function wheel(distant=false) {
  const b=new Batch()
  const disc=(r:number,w:number,c:string)=>b.add(new T.CylinderGeometry(r,r,w,24).rotateZ(Math.PI/2),c)
  if(distant){
    b.add(new T.CylinderGeometry(.35,.35,.345,12).rotateZ(Math.PI/2),'#151820')
    b.add(new T.CylinderGeometry(.185,.185,.35,8).rotateZ(Math.PI/2),'#636772')
    return b.mesh()
  }
  disc(.35,.325,'#151820')
  disc(.245,.345,'#414651')
  disc(.212,.35,black)
  disc(.079,.384,'#353841')
  disc(.049,.403,'#b6b9c2')
  disc(.028,.407,'#e0ae3e')
  for(const groove of [-.087,.087])
    b.add(new T.CylinderGeometry(.3507,.3507,.006,24,1,true).rotateZ(Math.PI/2).translate(groove,0,0),'#070a0f')
  for(const side of [-1,1]){
    for(const [r,t,c] of [[.32,.032,'#151820'],[.279,.009,'#ffffbc'],[.232,.008,'#aaaeba']] as const)
      b.add(new T.TorusGeometry(r,t,5,24).rotateY(Math.PI/2).translate(.16*side,0,0),c)
    for(let i=0;i<2;i++)
      b.add(new T.TorusGeometry(.293,.013,3,8,.62).rotateZ(Math.PI*i).rotateY(Math.PI/2).translate(.171*side,0,0),'#ffd05e')
    for(let i=0;i<5;i++)
      b.add(new T.BoxGeometry(.013,.017,.013).translate(.195*side,0,.064).rotateX(i*2*Math.PI/5),'#cecfd6')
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

function steeringUnit(){
  const b=new Batch()
  b.box(black,0,0,0,.277,.123,.037)
  b.box('#0d3951',0,.01,.021,.104,.069,.009)
  for(let j=0;j<5;j++) b.box(j<3?'#39eddb':'#f3d548',-.04+.007*j,0,.026,.004,.013+.008*j,.002)
  for(let j=0;j<3;j++) b.box('#c0e7ff',.028,.026-.012*j,.026,.027,.003,.002)
  for(const s of [-1,1]) b.add(new T.CylinderGeometry(.015,.017,.015,9)
    .rotateX(Math.PI/2).translate(.063*s,-.022,.027),s===1?'#dd7046':'#7baae6')
  for(const s of [-1,1]){
    b.rod(carbon,new V(.14*s,-.07,.01),new V(.143*s,.066,.01),.024)
    for(let j=0;j<3;j++) b.add(new T.CylinderGeometry(.011,.011,.01,8)
      .rotateX(Math.PI/2).translate(.094*s,.04-.035*j,.022),['#27a1ff','#ff3344','#ffc829'][j])
    b.add(new T.SphereGeometry(.043,10,6).scale(.86,1.26,.92).translate(.153*s,0,.037),'#242834')
    b.rod(carbon,new V(.15*s,-.02,.05),new V(.2*s,-.094,.268),.038)
  }
  for(let j=0;j<11;j++)
    b.box(j<5?'#00ff90':j<9?'#ff5041':'#517fff',.011*(j-5),.056,.024,.007,.005,.005)
  const wheel=b.mesh()
  wheel.position.set(0,.669,-.342)
  return wheel
}

export function buildCar(){
  const fixed=new Batch(), body=new Batch(), accent=new Batch()
  fixed.box(black,0,.093,.29,1.53,.065,2.41)
  for(let i=-3;i<=3;i++)
    fixed.add(new T.BoxGeometry(.018,.143,.58).rotateX(-.14).translate(.158*i,.128,1.707),black)
  fixed.add(new T.BoxGeometry(1.19,.034,.56).rotateX(-.14).translate(0,.19,1.707),carbon)
  fixed.add(new T.CylinderGeometry(.082,.066,.32,14).rotateX(Math.PI/2).translate(0,.43,1.873),'#787c83')
  fixed.add(new T.CylinderGeometry(.067,.067,.02,14).rotateX(Math.PI/2).translate(0,.43,2.026),'#080911')
  accent.add(new T.BoxGeometry(.133,.023,1.19).rotateX(.455).translate(0,.741,1.198),white)
  accent.box(white,0,.995,.506,.13,.029,.31)
  accent.box(white,0,1.06,.564,.323,.054,.078)
  loft(body,0,[[-2.48,.092,.145,.24],[-1.45,.16,.21,.424],[-.66,.31,.135,.562],[.68,.33,.12,.558],[1.85,.19,.13,.42]])
  loft(body,0,[[.37,.209,.34,.995],[.66,.204,.35,.993],[1.76,.096,.25,.454]])
  fixed.box(black,0,.851,.367,.248,.181,.027)
  fixed.box(black,0,.55,-.063,.46,.07,.75)
  fixed.box(black,0,.54,1.937,.098,.876,.13)
  fixed.box(carbon,0,.96,1.99,1.52,.058,.342)
  // Twin swan-neck mounts and a slotted rear flap.
  for(const s of [-1,1]){
    fixed.rod(carbon,new V(.124*s,.31,1.71),new V(.124*s,.875,1.85),.026)
    fixed.rod(carbon,new V(.124*s,.875,1.85),new V(.124*s,.948,2.038),.023)
  }
  accent.add(new T.BoxGeometry(1.46,.018,.073).rotateX(-.36).translate(0,.982,2.171),white)
  fixed.add(new T.BoxGeometry(1.34,.027,.166).rotateX(-.15).translate(0,.652,1.906),black)
  accent.box(white,0,.826,1.947,1.55,.06,.33)
  fixed.box('#ff351f',0,.321,2.012,.16,.115,.026)
  for(let i=0;i<3;i++)
    fixed.box(i===1?carbon:black,0,.103+i*.052,-2.39+i*.143,1.94,.035,.16)
  for(const s of [-1,1]){
    loft(body,.537*s,[[-.468,.254,.132,.462],[.04,.276,.125,.541],[.85,.168,.137,.332],[1.16,.092,.137,.239]])
    fixed.box(black,.54*s,.307,-.472,.398,.191,.024)
    for(let l=0;l<4;l++) fixed.box('#343e49',.54*s,.249+l*.041,-.487,.362,.009,.012)
    loft(accent,.534*s,[[-.57,.172,.399,.445],[-.47,.259,.4,.478],[-.23,.212,.438,.511]])
    loft(body,.43*s,[[-.139,.175,.13,.403],[.732,.192,.122,.363],[1.36,.105,.156,.244]])
    fixed.add(new T.BoxGeometry(.025,.1,.294).rotateZ(-s*.29).translate(s*.338,.491,-.22),carbon)
    fixed.add(new T.BoxGeometry(.034,.032,.377).rotateX(-.23).translate(s*.443,.177,-2.27),carbon)
    accent.add(new T.BoxGeometry(.099,.027,.344).rotateX(-.27).rotateY(s*.188).translate(s*.748,.21,-2.243),white)
    for(let k=0;k<3;k++)fixed.add(new T.BoxGeometry(.012,.017,.195).rotateX(-.28).translate(.783*s,.865+k*.038,1.98),carbon)
    fixed.rod(carbon,new V(.26*s,.59,-.28),new V(.26*s,.645,.14),.024)
    fixed.rod(black,new V(.109*s,.49,.166),new V(.218*s,.616,.311),.052)
    loft(accent,s*.95,[[-2.487,.022,.076,.14],[-2.27,.025,.076,.278],[-2.035,.026,.074,.339]])
    accent.add(new T.BoxGeometry(.66,.025,.111).rotateX(-.3).translate(s*.568,.261,-2.064),white)
    accent.add(new T.BoxGeometry(.048,.014,1.14).rotateX(-.175).translate(s*.029,.349,-1.955),white)
    accent.add(new T.BoxGeometry(.05,.018,.784).rotateX(-.17).translate(s*.11,.505,-1.04),white)
    accent.add(new T.BoxGeometry(.076,.024,.8).rotateX(.25).rotateY(-.13*s).translate(s*.666,.459,.397),white)
    accent.add(new T.BoxGeometry(.027,.094,.51).applyMatrix4(sideStripe(s)),white)
    accent.add(new T.BoxGeometry(.019,.085,.794).rotateX(.227).rotateY(-.131*s).translate(s*.766,.257,.415),white)
    for(let j=0;j<6;j++)
      fixed.add(new T.BoxGeometry(.131,.025,.024).rotateX(.255).rotateY(-s*.12).translate(s*.481,.539-j*.013,.088+j*.052),black)
    for(let j=0;j<3;j++) fixed.box(carbon,s*(.782+j*.047),.127,-.399,.017,.118,.396,s*.082)
    accent.box(white,.803*s,.117,.222,.025,.036,1.39)
    accent.box(white,.745*s,1,1.976,.075,.067,.427)
    accent.box(white,.704*s,.96,2.16,.145,.055,.022)
    fixed.add(new T.BoxGeometry(.025,.014,1.11).rotateX(-.173).translate(s*.067,.355,-1.948),white)
    fixed.box(carbon,.78*s,.148,-.19,.065,.095,.581)
    fixed.box(white,.781*s,.201,-.19,.067,.018,.58)
    body.box(white,.754*s,.794,1.976,.047,.442,.421)
    fixed.box(white,.942*s,.222,-2.114,.075,.03,.16)
    fixed.box(white,.729*s,.77,2.18,.037,.088,.02)
    fixed.rod(black,new V(s*.24,.49,-.49),new V(s*.544,.65,-.433),.016)
    accent.box(white,s*.55,.66,-.433,.194,.078,.069)
    for(const z of [-1.463,1.492]) for(const y of [.234,.445]) for(const dz of [-.34,.34])
      fixed.rod(carbon,new V(.104*s,y,z+dz),new V(.813*s,y*.75+.081,z),.023)
    fixed.rod(black,new V(.25*s,.555,.29),new V(.244*s,.818,-.14),.032)
  }
  fixed.rod(black,new V(0,.54,-.55),new V(0,.829,-.409),.023)
  fixed.add(new T.TorusGeometry(.25,.03,7,18,Math.PI).rotateX(-Math.PI/2).translate(0,.818,-.14),black)
  const helmet=new Batch()
  helmet.add(new T.SphereGeometry(.187,18,12).translate(0,.695,.067),'#ffe13b')
  helmet.add(new T.TorusGeometry(.182,.009,4,18).rotateX(Math.PI/2).translate(0,.758,.067),carbon)
  helmet.add(new T.TorusGeometry(.174,.016,5,18).rotateY(Math.PI/2).translate(0,.695,.067),'#ffffff')
  helmet.add(new T.SphereGeometry(.196,18,10).scale(1,.39,1).translate(0,.715,.05),'#152738')
  const driver=helmet.mesh(28,0x6b90ad)
  const shell=body.mesh(46,0x85858c)
  const group=new T.Group(),chassis=new T.Group(),trim=accent.mesh(34,0x4d4d4d)
  const steering=steeringUnit()
  chassis.add(shell,fixed.mesh(),driver,trim,steering)
  group.add(chassis)
  const wing=lettering('PAYENDA  RACING',1.36,.24)
  wing.position.set(0,.994,1.99)
  wing.rotation.x=-Math.PI/2
  chassis.add(wing)
  for (const s of [-1,1]) {
    const mark=lettering('AP27',1.14,.118)
    mark.position.x=.016*s
    mark.rotation.y=Math.PI*s/2
    mark.applyMatrix4(sideStripe(s))
    chassis.add(mark)
  }
  const badge=lettering('27',.44,.23)
  badge.position.set(0,.46,-1.30)
  badge.rotation.x=-Math.PI/2-.175
  chassis.add(badge)
  const tire=wheel(),coarse=wheel(true)
  const wheels=[-1.463,1.492].flatMap(z=>[-.83,.83].map(x=>{
    const pivot=new T.Group()
    pivot.position.set(x,.35,z)
    const reduced=coarse.clone()
    reduced.visible=false
    pivot.add(tire.clone(),reduced)
    group.add(pivot)
    return pivot
  }))
  return {group,wheels,shell,driver,trim,chassis,steering}
}

type Model=ReturnType<typeof buildCar>

// Clones share buffers, tyres, labels and the fixed material. Only paints vary.
export function rival(source:Model):Model {
  const group=source.group.clone()
  const chassis=group.children[0] as T.Group
  const shell=chassis.children[0] as Model['shell']
  const trim=chassis.children[3] as Model['trim']
  shell.material=shell.material.clone()
  trim.material=trim.material.clone()
  return {group,chassis,shell,trim,wheels:group.children.slice(1,5) as T.Group[],
    driver:chassis.children[2] as Model['driver'],steering:chassis.children[4] as Model['steering']}
}

export function pose(model:Model,car:Car,paint:string,garage:boolean,cockpit:boolean,time:number,distant=false){
  const {group,chassis,driver,shell,trim,steering,wheels}=model
  group.position.set(garage?0:car.x,0,garage?0:car.z)
  group.rotation.y=garage?0:car.yaw
  shell.material.color.set(paint)
  trim.material.color.set(accents[paints.findIndex(p=>p===paint)]??accents[0])
  driver.visible=!cockpit
  for(let i=4;i<chassis.children.length;i++)chassis.children[i].visible=!distant
  chassis.rotation.set(garage?0:car.pitch,0,garage?0:car.roll)
  const vibration=Math.max(0,(Math.abs(car.speed)-35)*.00011)*Math.sin(time*91)
  chassis.position.y=garage?0:car.suspension+vibration
  steering.rotation.z=garage?0:car.steer*2.5
  const angles=frontSteering(car.steer)
  for(let k=0;k<4;k++){
    const pivot=wheels[k]
    pivot.rotation.y=!garage && k<2?angles[k]:0
    pivot.children[0].visible=!distant
    pivot.children[1].visible=distant
    pivot.children[distant?1:0].rotation.x=garage?0:car.wheelAngles[k]
  }
}
