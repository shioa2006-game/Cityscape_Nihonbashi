import * as T from 'three'
import {avenueMirrors} from './reflections.js'

// Linear HDR lighting -> highlights -> contact shadows -> display transform.
// Depth and lighting share the same multisampled pass. No normals pass is needed.
export function finish(renderer,camera,moving){
 const ext=renderer.extensions.has('EXT_color_buffer_float')
 const reflect=ext?avenueMirrors(renderer,camera):null
 const hdr={type:ext?T.HalfFloatType:T.UnsignedByteType}
 const target=new T.WebGLRenderTarget(4,4,{
    ...hdr,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType),samples:Math.min(4,renderer.capabilities.maxSamples)
 })
 const bright=new T.WebGLRenderTarget(4,4,{...hdr,depthBuffer:false})
 const haze=new T.WebGLRenderTarget(4,4,{...hdr,depthBuffer:false})
 const pixel={value:new T.Vector2()},ray={value:new T.Vector2()},intensity={value:.095}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2))
 quad.frustumCulled=false
 const view=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const fragment=(code,image=target.texture)=>new T.ShaderMaterial({
    uniforms:{...moving.uniforms,image:{value:image},pixel,ray,intensity,clip:{value:new T.Vector2(camera.near,camera.far)},depthImage:{value:target.depthTexture},glow:{value:haze.texture}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 v;uniform sampler2D image;uniform vec2 pixel;\n'+code,
    depthTest:false,depthWrite:false
 })
 const extract=fragment(`
 vec3 high(vec2 u){
    vec3 rgb=texture2D(image,u).rgb;
    return min(vec3(4.),max(vec3(0.),rgb-.62));
 }
 void main(){
    vec2 d=pixel*1.12;
    gl_FragColor=vec4(.25*(high(v+d)+high(v-d)+high(v+vec2(d.x,-d.y))+high(v+vec2(-d.x,d.y))),1.);
 }`)
 const blur=fragment(`
 void main(){
    vec3 c=texture2D(image,v).rgb*.18;
    for(int i=0;i<12;i++){
      float fi=float(i)+.5;
      vec2 off=vec2(cos(fi*2.4),sin(fi*2.4))*pixel*fi*1.96;
      c+=.0683*texture2D(image,v+off).rgb;
    }
    gl_FragColor=vec4(c,1.);
 }`,bright.texture)
 const combine=fragment(`
 uniform vec2 ray,clip;
 uniform sampler2D depthImage,glow;
 uniform float intensity;
 ${moving.shader}
 vec3 pos(vec2 u){
    float d=textureLod(depthImage,u,0.).r;
    float dist=clip.x*clip.y/(clip.y-(clip.y-clip.x)*d);
    return vec3((u*2.-1.)*ray,-1.)*dist;
 }
 float ao(){
    vec3 p=pos(v);
    vec3 l=p-pos(v-vec2(pixel.x,0.)),r=pos(v+vec2(pixel.x,0.))-p;
    vec3 b=p-pos(v-vec2(0.,pixel.y)),t=pos(v+vec2(0.,pixel.y))-p;
    vec3 norm=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
    if(p.z< -142.)return 1.;
    float a=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 off=vec2(cos(a),sin(a));
    float radius=clamp(-p.z*.055,.48,2.3);
    vec2 scale=min(vec2(76.)*pixel,radius*.54/(-p.z*ray));
    float sum=0.;
    for(int j=0;j<20;j++){
      float d=(float(j)+1.)*.05;
      vec2 q=v+off*scale*(.02+.98*d*d);
      vec3 vdir=pos((floor(q/pixel)+.5)*pixel)-p;
      float dist=length(vdir);
      sum+=max(0.,dot(norm,vdir)/max(.0001,dist)-.105)*(1.-smoothstep(.0,radius,dist));
      off=mat2(-.737369,.67549,-.67549,-.737369)*off;
    }
    return max(.26,1.-sum*.147*(1.-smoothstep(70.,142.,-p.z)))*contact(p,norm);
 }
 void main(){
    vec3 c=texture2D(image,v).rgb;
    c*=ao();
    c+=texture2D(glow,v).rgb*intensity;
    float lum=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(lum),c,.93);
    c*=mix(vec3(.976,1.,1.035),vec3(1.021,1.,.988),smoothstep(.015,.48,lum));
    c+=vec3(.0021,.0028,.00365);
    c*=1.045-.43*dot(v-.5,v-.5);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    gl_FragColor.rgb+=(grain-.5)*.0062;
 }`)
 function pass(out,material){
   renderer.setRenderTarget(out);quad.material=material
   renderer.render(quad,view)
 }
 return {
   resize(){
     const {width,height}=renderer.domElement
     target.setSize(width,height);pixel.value.set(1/width,1/height)
     for(const t of [bright,haze])t.setSize(Math.ceil(width/4),Math.ceil(height/4))
   },
   draw(scene,low,time){
     moving.render(low||!ext,time)
     reflect?.(scene,low,time)
     if(low||!ext){renderer.render(scene,camera);return}
     const tan=Math.tan(camera.fov*Math.PI/360)
     ray.value.set(tan*camera.aspect,tan)
     intensity.value=[.092,.21,.32][time]
     renderer.setRenderTarget(target);renderer.render(scene,camera)
     pass(bright,extract);pass(haze,blur);pass(null,combine)
   }
 }
}
