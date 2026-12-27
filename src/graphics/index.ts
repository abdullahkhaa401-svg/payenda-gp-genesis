import * as T from 'three'
import type { View } from '../contracts'

export function createGraphics(canvas: HTMLCanvasElement): View {
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true})
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 30)
  camera.position.z = 5
  const wheel = new T.Group()
  wheel.rotation.set(-0.32, -0.58, 0)
  scene.add(wheel, new T.HemisphereLight(0xffffff, 0x687083, 1.6))
  const key = new T.DirectionalLight(0xffffff, 4)
  key.position.set(-3,5,2)
  scene.add(key)
  const rubber = new T.MeshStandardMaterial({color:0x191a1c})
  const metal = new T.MeshStandardMaterial({color:0x555960, metalness:0.4})
  const accent = new T.MeshBasicMaterial({color:0xff5324})
  function add(shape:T.BufferGeometry, material:T.Material, z:number) {
    const mesh = new T.Mesh(shape, material)
    mesh.position.z = z
    wheel.add(mesh)
    return mesh
  }
  const cylinder = (radius:number, depth:number) =>
    new T.CylinderGeometry(radius,radius,depth,96).rotateX(Math.PI/2)
  add(cylinder(1.11,0.78), rubber, 0)
  for (const z of [-0.39,0.39]) add(new T.TorusGeometry(0.92,0.19,32,96),rubber,z)
  add(cylinder(0.74,0.92),metal,0)
  add(cylinder(0.68,0.94),rubber,0)
  for (let i=0;i<14;i++) {
    const angle = i*Math.PI/7
    const spoke = add(new T.BoxGeometry(0.59,0.056,0.08),metal,0.5)
    spoke.rotation.z = angle+0.17
    spoke.position.set(0.41*Math.cos(angle),0.41*Math.sin(angle),0.5)
  }
  add(cylinder(0.18,0.16),metal,0.51)
  add(cylinder(0.105,0.04),accent,0.6)
  add(new T.TorusGeometry(0.94,0.014,8,128),accent,0.581)
  add(new T.TorusGeometry(0.84,0.033,8,96,1.2),accent,0.57)
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect = innerWidth/innerHeight
    camera.updateProjectionMatrix()
    const compact = innerWidth < 760
    wheel.position.set(compact ? 0 : camera.aspect*0.65, compact ? -0.48 : 0,0)
    wheel.scale.setScalar(compact ? Math.min(0.62,camera.aspect*1.13) : Math.min(1,camera.aspect*0.63))
  }
  resize()
  window.addEventListener('resize',resize)
  return {
    render(frame) {
      accent.color.set(frame.settings.paint)
      wheel.rotation.z = -frame.elapsed*2
      renderer.render(scene,camera)
    },
    dispose() {
      window.removeEventListener('resize',resize)
      wheel.children.forEach(mesh => (mesh as T.Mesh).geometry.dispose())
      for (const material of [metal,rubber,accent]) material.dispose()
      renderer.dispose()
    }
  }
}
