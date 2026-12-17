import * as T from 'three'

// The architectural shadow map is cached. Render a second depth map for
// moving subjects only, with a smaller footprint for fingers, feet and wheels.
export function movingShadows(renderer,camera,scene,sun,actors){
  const moving=[]
  for(const group of actors)group.traverse(o=>{
    if(o.isMesh&&(o.castShadow||o.isSkinnedMesh)){
      o.layers.enable(3)
      o.castShadow=false
      moving.push(o)
    }
  })
  const pixel=1/1536
  const target=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536)})
  const view=new T.OrthographicCamera(-34,34,34,-34,.2,170)
  view.layers.set(3)
  const center=new T.Vector3(),direction=new T.Vector3()
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
  const matrix=new T.Matrix4()
  const uniforms={mobileDepth:{value:target.depthTexture},viewToLight:{value:matrix},darkness:{value:0},groundPlane:{value:new T.Vector4()}}
  function render(low,time){
    for(const o of moving)o.castShadow=false
    uniforms.darkness.value=low?0:[.57,.52,.12][time]
    if(low)return
    camera.getWorldDirection(center).multiplyScalar(11).add(camera.position)
    center.y=0
    direction.subVectors(sun.position,sun.target.position).setLength(80)
    view.position.copy(center).add(direction)
    view.lookAt(center)
    const old=renderer.shadowMap.enabled
    renderer.shadowMap.enabled=false
    scene.overrideMaterial=depth
    renderer.setRenderTarget(target);renderer.render(scene,view)
    scene.overrideMaterial=null
    renderer.shadowMap.enabled=old
    renderer.setRenderTarget(null)
    matrix.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse).multiply(camera.matrixWorld)
    const m=camera.matrixWorld.elements
    uniforms.groundPlane.value.set(m[1],m[5],m[9],m[13])
  }
  return {render,uniforms,shader:`
    uniform sampler2D mobileDepth;
    uniform mat4 viewToLight;
    uniform vec4 groundPlane;
    uniform float darkness;
    float contact(vec3 p,vec3 n){
      if(dot(groundPlane,vec4(p,1.))>.24||dot(groundPlane.xyz,n)<.73)return 1.;
      vec3 q=(viewToLight*vec4(p+.024*n,1.)).xyz*.5+.5;
      float edge=max(abs(q.x-.5),abs(q.y-.5));
      if(edge>=.5||q.z<=.0||q.z>=1.)return 1.;
      float weight=0.;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        float d=textureLod(mobileDepth,q.xy+vec2(float(x),float(y))*${pixel},0.).r;
        weight+=smoothstep(.00009,.00034,q.z-d);
      }
      return 1.-darkness*weight*(1.-smoothstep(.4,.5,edge))/9.;
    }
  `}
}
