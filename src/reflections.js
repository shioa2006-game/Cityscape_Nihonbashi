import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'

// One reflected view for each building line. Reproject its last capture
// in world space between refreshes so the glass stays fixed while turning.
export function avenueMirrors(renderer,camera){
 const u={
   west:{value:null},east:{value:null},
   westVP:{value:new T.Matrix4()},eastVP:{value:new T.Matrix4()},
   amount:{value:new T.Vector2()},daylight:{value:1},avenue:{value:null},
   ambientGain:{value:new T.Vector3(1,1,1)}
 }
 const sides=[-1,1].map((sign,i)=>{
   const pane=new Reflector(new T.PlaneGeometry(),{textureWidth:768,textureHeight:480,multisample:0})
   pane.position.x=sign*15.76
   pane.rotation.y=-sign*Math.PI/2
   pane.updateMatrixWorld()
   return {sign,pane,i,stamp:-1,previous:new T.Vector3(1000,0,0),forward:new T.Vector3(),
     vp:i?u.eastVP:u.westVP,map:i?u.east:u.west}
 })
 const attached=new Set()
 function install(m){
   const {glazing,apron}=m.userData
   if(m.envMap?.isCubeTexture)u.avenue.value=m.envMap
   const reflection=glazing==='display'?
     `outgoingLight=mix(outgoingLight,street,valid);
      diffuseColor.a=mix(diffuseColor.a,(.138+.59*fresnel)*daylight,valid);`:
     `float weight=${glazing==='window'?'(.42+.41*fresnel)':glazing==='office'?'(.39+.46*fresnel)':'(.112+.48*fresnel)'};
      outgoingLight=mix(outgoingLight,street,valid*weight*daylight);`
   m.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,u)
     shader.vertexShader='varying vec3 panelPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\n panelPos=(modelMatrix*vec4(transformed,1.)).xyz;')
     shader.fragmentShader=`
        varying vec3 panelPos;
        uniform sampler2D west,east;
        uniform samplerCube avenue;
        uniform vec3 ambientGain;
        uniform mat4 westVP,eastVP;
        uniform vec2 amount;
        uniform float daylight;
     `+shader.fragmentShader.replace('#include <opaque_fragment>',`
       float valid=(panelPos.x<0.?amount.x:amount.y);
       valid*=1.-smoothstep(.48,1.37,abs(abs(panelPos.x)-15.8));
       valid*=step(.94,abs(inverseTransformDirection(normal,viewMatrix).x));
       ${glazing==='office'?`
       // Recessed office towers are set behind the plane of the street.
       // Raise the probe horizon progressively towards the roof.
       vec2 bay=fract(vMapUv*vec2(8.,6.));
       float paneMask=step(${apron},bay.y)*step(.063,bay.x)*step(bay.y,.977);
       vec3 facingNormal=inverseTransformDirection(normal,viewMatrix);
       vec3 sight=normalize(panelPos-cameraPosition);
       vec3 deflection=reflect(sight,facingNormal);
       deflection.y+=smoothstep(8.,79.,panelPos.y)*.75+.023*sin(floor(panelPos.y*.25)+floor((panelPos.x+panelPos.z)*.54));
       vec3 environment=textureCube(avenue,deflection).rgb*ambientGain;
       float surface=.215+.16*pow(1.-abs(dot(facingNormal,sight)),3.);
       outgoingLight=mix(outgoingLight,environment,paneMask*(1.-valid)*surface);
       valid*=paneMask;
       `:''}
       if(valid>.001){
         vec4 p=(panelPos.x<0.?westVP:eastVP)*vec4(panelPos,1.);
         vec2 uvGlass=.5+.5*p.xy/p.w;
         float facing=abs(normalize(cameraPosition-panelPos).x);
         float fresnel=pow(1.-facing,3.);
         vec2 cell=floor(panelPos.zy*vec2(.85,.46));
         float slope=sin(dot(cell,vec2(8.5,1.785)));
         uvGlass+=.0014*sin(panelPos.zy*3.5+panelPos.yz*.258)+vec2(.0004,.0018)*slope;
         vec2 border=abs(uvGlass-.5);
         valid*=step(0.,p.w)*(1.-smoothstep(.46,.5,max(border.x,border.y)));
         vec3 street=(panelPos.x<0.?textureLod(west,uvGlass,0.):textureLod(east,uvGlass,0.)).rgb;
         street*=vec3(.85,.95,1.)*(.96+.045*slope);
         ${reflection}
       }
       #include <opaque_fragment>
     `)
   }
   m.customProgramCacheKey=()=>glazing+'-'+apron
   m.needsUpdate=true
 }
 const heading=new T.Vector3()
 let frame=0
 return function render(scene,low,time){
   if(!attached.size)scene.traverse(o=>{
     const m=o.material
     if(!m?.userData.glazing||attached.has(m)||m.roughness>.4)return
     attached.add(m);install(m)
   })
   u.amount.value.set(0,0)
   u.ambientGain.value.set(...[[.76,.89,.96],[.88,.47,.32],[.05,.071,.107]][time])
   const p=camera.position
   if(low||Math.abs(p.x)>15.74||p.y>90)return
   camera.getWorldDirection(heading)
   const tan=Math.tan(camera.fov*Math.PI/360)
   const hLimit=Math.sin(Math.atan(tan*camera.aspect))
   const visible=[]
   u.west.value=u.east.value=null
   ++frame
   for(const side of sides){
     const {pane,sign,previous,forward}=side
     const viewing=heading.x*sign+hLimit
     if(viewing<.015)continue
     visible.push(side)
     const interval=sign*heading.x>.25?3:5
     const d=previous.distanceToSquared(p)
     if(side.time!==time||frame-side.stamp>=interval||d>.085||forward.dot(heading)<.998||side.zoom!==camera.projectionMatrix.elements[0]){
       pane.onBeforeRender(renderer,scene,camera)
       side.vp.value.multiplyMatrices(pane.camera.projectionMatrix,pane.camera.matrixWorldInverse)
       previous.copy(p);forward.copy(heading)
       side.stamp=frame;side.time=time;side.zoom=camera.projectionMatrix.elements[0]
     }
   }
   for(const {i,pane,map} of visible){
     map.value=pane.getRenderTarget().texture
     u.amount.value.setComponent(i,1)
   }
   u.daylight.value=[1,.84,.49][time]
 }
}
