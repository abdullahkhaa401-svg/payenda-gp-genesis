import * as T from 'three'

// Bake static primitives into a single draw call with per-vertex colours.
export class Batch {
  private positions: number[] = []
  private colors: number[] = []
  private normals: number[] = []
  add(shape: T.BufferGeometry, tint: string) {
    const color = new T.Color(tint)
    const {position,normal} = shape.attributes
    for(let i=0;i<(shape.index?.count ?? position.count);i++) {
      const j = shape.index?.getX(i) ?? i
      this.positions.push(position.getX(j),position.getY(j),position.getZ(j))
      this.normals.push(normal.getX(j),normal.getY(j),normal.getZ(j))
      this.colors.push(color.r,color.g,color.b)
    }
    shape.dispose()
  }
  box(color:string,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0) {
    this.add(new T.BoxGeometry(w,h,d).rotateY(yaw).translate(x,y,z),color)
  }
  rod(color:string,a:T.Vector3,b:T.Vector3,r:number) {
    const mid=a.clone().lerp(b,.5)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
    this.add(new T.CylinderGeometry(r,r,a.distanceTo(b),6).applyQuaternion(q).translate(mid.x,mid.y,mid.z),color)
  }
  mesh(shininess=8,specular=0x111111) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    return new T.Mesh(geo,new T.MeshPhongMaterial({vertexColors:true,shininess,specular}))
  }
}

export function lettering(value:string,width:number,height:number) {
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=128
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='white'
  ctx.textAlign='center'
  ctx.font='italic 1000 105px Arial,sans-serif'
  ctx.fillText(value,512,101,980)
  const map=new T.CanvasTexture(canvas)
  return new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
}
