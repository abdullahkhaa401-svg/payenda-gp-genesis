import * as T from 'three'

// A three-tap radial filter only at the image edges. Never blur the road centre or DOM HUD.
export function speedPass(renderer:T.WebGLRenderer) {
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
  const size=new T.Vector2()
  const screen=new T.Scene()
  const view=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const shader=new T.ShaderMaterial({
    uniforms:{picture:{value:target.texture},amount:{value:0}},
    depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 texCoord;
      void main(){
        texCoord=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 texCoord;
      uniform sampler2D picture;
      uniform float amount;
      void main(){
        vec2 delta=texCoord-vec2(.5,.52);
        float rim=smoothstep(.27,.67,length(delta));
        vec2 stepUV=delta*rim*amount*.025;
        vec3 color=texture2D(picture,texCoord).rgb;
        if (rim>.001) {
          color=.56*color+.27*texture2D(picture,texCoord-stepUV).rgb
                          +.17*texture2D(picture,texCoord-stepUV*2.).rgb;
        }
        gl_FragColor=vec4(color*(1.-.13*amount*rim),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),shader)
  screen.add(quad)
  let active=false
  return {
    render(scene:T.Scene,camera:T.Camera,high:boolean,speed:number){
      if(!high || speed<=23 || !renderer.extensions.has('EXT_color_buffer_float')){
        if(active && !high)target.setSize(1,1)
        active=active&&high
        renderer.render(scene,camera)
        return
      }
      active=true
      renderer.getDrawingBufferSize(size)
      target.setSize(size.x,size.y)
      shader.uniforms.amount.value=T.MathUtils.smoothstep(speed,23,59)
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      renderer.setRenderTarget(null)
      renderer.render(screen,view)
    },
    dispose(){
      target.dispose()
      quad.geometry.dispose()
      shader.dispose()
    }
  }
}
