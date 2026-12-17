import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import data from '../assets/sky.hdr'

const times=[
  {light:0xfff2df,sun:3.78,sky:0xd8e7ff,bounce:0xffe3c9,hemi:.98,env:.37,background:1.03,tint:[1.04,1.05,1],fog:0xc7d9e4,density:.00229,dir:[.39,1,.41]},
  {light:0xffad65,sun:3.15,sky:0xf6d9f4,bounce:0xeab09d,hemi:.68,env:.21,background:.63,tint:[1.95,.86,.58],fog:0xe8b7a0,density:.0036,dir:[.56,.59,1.02]},
  {light:0xb3cdff,sun:.22,sky:0xa8c2f5,bounce:0x8d86b5,hemi:.48,env:.093,background:.041,tint:[.4,.58,1.1],fog:0x1c2946,density:.00416,dir:[-.42,1,.41]}
]
export function sky(w,renderer){
  const scene=w.scene
  const hdr=new HDRLoader().parse(data.buffer)
  const tex=new T.DataTexture(hdr.data,hdr.width,hdr.height,T.RGBAFormat,T.HalfFloatType)
  tex.mapping=T.EquirectangularReflectionMapping
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.colorSpace=T.LinearSRGBColorSpace
  tex.needsUpdate=true;tex.flipY=true
  scene.environment=tex
  const dome=new T.Mesh(new T.SphereGeometry(953,64,36),new T.MeshBasicMaterial({map:tex,side:T.BackSide,fog:false,depthWrite:false}))
  dome.rotation.y=1.04;dome.renderOrder=-1000;dome.name='空'
  scene.add(dome)
  scene.fog=new T.FogExp2()
  // Below the horizon, blend into precisely the same haze as the district.
  // This also hides the bottom half of the photographic environment in flight.
  dome.material.onBeforeCompile=s=>{
    s.uniforms.horizon={value:scene.fog.color}
    s.vertexShader='varying float elevation;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nelevation=normalize(position).y;')
    s.fragmentShader='uniform vec3 horizon;varying float elevation;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(horizon,diffuseColor.rgb,smoothstep(-.01,.32,elevation));')
  }
  const sun=new T.DirectionalLight()
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{near:.5,far:425,left:-85,right:85,top:85,bottom:-85})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(3072,3072)
  sun.shadow.bias=-.000075
  sun.shadow.normalBias=.054
  sun.shadow.radius=2.1
  const hemi=new T.HemisphereLight()
  scene.add(sun,sun.target,hemi)
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.toneMapping=T.NeutralToneMapping
  const dir=new T.Vector3()
  const reflectors=new Set()
  function reflections(){
    // Capture the avenue once for specular reflections, with the HDR sky
    // still providing the diffuse illumination.
    const probe=new T.WebGLCubeRenderTarget(512,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
    const capture=new T.CubeCamera(.45,490,probe)
    capture.position.set(0,5.6,-156)
    follow(capture.position)
    capture.update(renderer,scene)
    scene.traverse(obj=>{
      const m=obj.material
      if(!m?.isMeshStandardMaterial || m.roughness>.37&&!m.metalnessMap || (m.transparent&&!m.userData.automotiveGlass&&!m.userData.glazing))return
      m.envMap=probe.texture
      m.needsUpdate=true
      reflectors.add(m)
    })
    apply(0)
  }
  function apply(i){
    const t=times[i]
    dome.material.color.setRGB(...t.tint).multiplyScalar(t.background)
    scene.environmentIntensity=t.env
    sun.color.set(t.light);sun.intensity=t.sun
    hemi.color.set(t.sky);hemi.groundColor.set(t.bounce);hemi.intensity=t.hemi
    scene.fog.color.set(t.fog);scene.fog.density=t.density
    dir.set(...t.dir).normalize().multiplyScalar(220)
    for(const [mat,day,night] of w.lights)mat.emissiveIntensity=T.MathUtils.lerp(day,night,[0,.39,1][i])
    for(const m of reflectors)m.envMapIntensity=(m.userData.automotiveGlass?1.52:1)*[1.26,.74,.135][i]
    for(const m of w.halos)m.opacity=[0,.19,.86][i]
    renderer.shadowMap.needsUpdate=true
  }
  function follow(p){
    dome.position.copy(p)
    if(Math.hypot(sun.target.position.x-p.x,sun.target.position.z-p.z)>10 || renderer.shadowMap.needsUpdate){
      sun.target.position.set(Math.round(p.x/8)*8,0,Math.round(p.z/8)*8)
      sun.position.copy(sun.target.position).add(dir)
      renderer.shadowMap.needsUpdate=true
    }
  }
  return {apply,follow,reflections,sun,dome}
}
