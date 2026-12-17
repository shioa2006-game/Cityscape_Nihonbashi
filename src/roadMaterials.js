import * as T from 'three'
import {PI,paint,random} from './world.js'
import asphalt from '../assets/asphalt.jpg'
import roadNormal from '../assets/roadNormal.jpg'
import roadRough from '../assets/roadRough.jpg'
import pavers from '../assets/paving.jpg'
import pavingNormal from '../assets/pavingNormal.jpg'
import pavingRough from '../assets/pavingRough.jpg'

// Keep the printed detail and the relief independent. The normals are computed
// from the physical profile, not gradients in the colour of the markings.
function normalTexture(size,profile,scale){
  const result=paint(size,size,c=>{
    const h=new Float32Array(size*size)
    for(let i=0;i<h.length;i++)h[i]=profile(i%size,Math.floor(i/size))
    const pixel=c.createImageData(size,size)
    for(let y=0;y<size;y++){
      const top=(y+size-1)%size*size,bot=(y+1)%size*size
      for(let x=0;x<size;x++){
        const i=y*size+x
        const dx=(h[y*size+(x+size-1)%size]-h[y*size+(x+1)%size])*scale
        const dy=(h[bot+x]-h[top+x])*scale
        const q=127/Math.sqrt(1+dx*dx+dy*dy)
        pixel.data.set([127.5+q*dx,127.5+q*dy,127.5+q,255],i*4)
      }
    }
    c.putImageData(pixel,0,0)
  },true)
  result.colorSpace=T.NoColorSpace
  return result
}

function tactile(studs){
  const n=256,rnd=random(studs?1066:214)
  // Four flat-topped parallel ribs on a nominal 30 cm bar tile. The junction
  // and crossing tiles use 25 truncated domes on a square grid.
  const height=(x,y)=>{
    const edge=Math.min(x,y,255-x,255-y)
    if(edge<4)return Math.max(0,edge*.25)
    const u=studs?(x+2)%52-26.5:(x+2)%65-33
    const v=studs?(y+2)%52-26.5:Math.max(0,Math.abs(y-127.5)-106)
    return 1+Math.min(1,Math.max(0,((studs?10.9:11.9)-Math.hypot(u,v))/3.8))
  }
  const map=paint(n,n,c=>{
    const image=c.createImageData(n,n)
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const h=height(x,y),v=height(x-2,y-3)
      const dirty=Math.sin(x*.17+y*.21)*.011+Math.cos(.073*y)*.019+(rnd()+rnd()-1)*.11
      const brightness=(h>.99?.89+.061*(h-1):.4+h*.48)-(v-h)*.072+dirty
      image.data.set([235*brightness,182*brightness,(57+10*h)*brightness,255],(y*n+x)*4)
    }
    c.putImageData(image,0,0)
  },true)
  return new T.MeshStandardMaterial({
    name:studs?'警告ブロック':'誘導ブロック',map,
    normalMap:normalTexture(n,(x,y)=>height(x,y)+rnd()*.027,1.8),
    roughness:.66,vertexColors:true
  })
}

function casting(){
  const n=512,rnd=random(416)
  let emboss
  const map=paint(n,n,c=>{
    const tau=2*PI
    c.translate(256,256)
    c.fillStyle='#242622';c.fillRect(-256,-256,512,512)
    function ring(r,w,value='#83827d'){
      c.strokeStyle=value;c.lineWidth=w
      c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
    }
    for(let j=0;j<5;j++){
      c.rotate(tau/5)
      c.fillStyle='#464542';c.strokeStyle='#75756e';c.lineWidth=6
      c.beginPath();c.moveTo(0,-34);c.bezierCurveTo(51,-69,117,-149,42,-193)
      c.lineTo(0,-179);c.lineTo(-42,-193);c.bezierCurveTo(-117,-149,-51,-69,0,-34)
      c.closePath();c.fill();c.stroke()
      for(let k=-2;k<=2;k++){
        c.save();c.translate(0,-54);c.rotate(.18*k)
        c.fillStyle='#95928a';c.fillRect(-3,-105,6,71)
        c.beginPath();c.arc(0,-110,6,0,tau);c.fill();c.restore()
      }
      c.save();c.rotate(PI/5);c.fillStyle='#6b6862'
      for(let k=0;k<6;k++)c.fillRect(-7-k*4.5,-113-16*k,14+k*9,9)
      c.restore()
    }
    for(const radius of [36,46,201,224,242,251])ring(radius,radius===242?12:5)
    for(let i=0;i<64;i++){c.rotate(tau/64);c.fillRect(-4,-223,8,17)}
    for(let i=0;i<4;i++){
      c.rotate(PI/2);c.fillStyle='#151616';c.fillRect(-21,-235,42,28)
      c.fillStyle='#777a79';c.fillRect(-19,-230,38,4)
    }
    c.fillStyle='#a19d91';c.font='bold 37px "Yu Gothic",sans-serif';c.textAlign='center';c.fillText('東',0,12)
    const px=c.getImageData(0,0,n,n)
    emboss=new Float32Array(n*n)
    for(let i=0;i<emboss.length;i++){
      emboss[i]=px.data[4*i]/123
      const grain=31*(rnd()+rnd()-1)
      for(let k=0;k<3;k++)px.data[4*i+k]+=grain
    }
    c.putImageData(px,0,0)
  })
  return new T.MeshStandardMaterial({
    name:'鋳鉄・桜模様',map,roughness:.49,metalness:.57,
    normalMap:normalTexture(n,(x,y)=>emboss[y*n+x],.63)
  })
}

// Paint aggregates and thin failure lines in a tile. Alpha-test chips reveal
// the underlying asphalt, and the remaining paint inherits its grain.
function thermoplastic(norm,rough,arrow){
  const n=512,rnd=random(292),map=paint(n,n,c=>{
    if(arrow){
      c.beginPath();c.moveTo(256,2);c.lineTo(504,178);c.lineTo(311,135)
      c.lineTo(311,510);c.lineTo(201,510);c.lineTo(201,135);c.lineTo(8,178)
      c.closePath();c.clip()
    }
    c.fillStyle='#e8e7dd';c.fillRect(0,0,n,n)
    for(let j=0;j<68;j++){
      const x=rnd()*n,y=rnd()*n
      const g=c.createRadialGradient(x,y,0,x,y,9+rnd()*60)
      g.addColorStop(0,'#685f562d');g.addColorStop(1,'#685f5600')
      c.fillStyle=g;c.fillRect(x-68,y-68,136,136)
    }
    for(let i=0;i<2600;i++){
      const x=rnd()*n,y=rnd()*n,s=rnd()**5*2.66+.25
      c.fillStyle=i%4?'#53555665':'#423f3ce2'
      c.beginPath();c.ellipse(x,y,s,s*(.25+rnd()),rnd()*PI,0,2*PI);c.fill()
      if(i%5===1)c.clearRect(x,y,s+.6,s*(arrow?.39:1.2))
    }
    for(let j=0;j<35;j++){
      c.strokeStyle='#37373397';c.lineWidth=.66+rnd()*.87
      let x=rnd()*n,y=rnd()*n
      c.beginPath();c.moveTo(x,y)
      for(let i=0;i<13;i++){x+=rnd()*7;y+=(rnd()-.53)*8;c.lineTo(x,y)}
      c.stroke()
    }
  },!arrow)
  return new T.MeshStandardMaterial({
    name:arrow?'進行方向矢印':'区画線・溶着塗料',map,roughnessMap:rough,roughness:.91,
    normalMap:norm,normalScale:new T.Vector2(.17,.17),alphaTest:.45,vertexColors:!arrow,
    polygonOffset:true,polygonOffsetFactor:-.29,polygonOffsetUnits:-1
  })
}

function hatch(){
  const n=384,rnd=random(78391)
  let emboss
  const map=paint(n,n,c=>{
    c.fillStyle='#3b3d38';c.fillRect(0,0,n,n)
    c.fillStyle='#837d71'
    for(let j=0;j<25;j++)for(let i=0;i<19;i++){
      c.save()
      c.translate(12+20*i,12+15*j)
      c.rotate((i+j)%2?.74:-.74)
      c.beginPath();c.roundRect(-10,-2,20,4,2);c.fill()
      c.restore()
    }
    c.strokeStyle='#837c72'
    c.lineWidth=7
    c.strokeRect(6,6,372,372)
    c.beginPath();c.arc(192,192,54,0,2*PI)
    c.fillStyle='#292c29';c.fill();c.stroke()
    c.textAlign='center';c.fillStyle='#988d80'
    c.font='bold 27px sans-serif';c.fillText('水道',192,202)
    for(const x of [25,359])for(const y of [21,363]){
      c.strokeStyle='#353532';c.lineWidth=4
      c.beginPath();c.arc(x,y,8,0,2*PI);c.fill();c.stroke()
    }
    const pixels=c.getImageData(0,0,n,n)
    emboss=new Float32Array(n*n)
    for(let i=0;i<emboss.length;i++){
      emboss[i]=pixels.data[4*i]/120
      const noise=(rnd()+rnd()-1)*42
      for(let k=0;k<3;k++)pixels.data[4*i+k]+=noise
    }
    c.putImageData(pixels,0,0)
  })
  return new T.MeshStandardMaterial({name:'止水栓蓋',map,roughness:.59,
    metalness:.51,normalMap:normalTexture(n,(x,y)=>emboss[y*n+x],.93)})
}

export async function roadMaterials(){
  const load=new T.TextureLoader()
  const [map,norm,rough,stone,grain,sheen]=await Promise.all(
    [asphalt,roadNormal,roadRough,pavers,pavingNormal,pavingRough].map(url=>load.loadAsync(url)))
  for(const tex of [map,norm,rough,stone,grain,sheen]){
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8
  }
  map.colorSpace=stone.colorSpace=T.SRGBColorSpace
  const road=new T.MeshStandardMaterial({
    name:'中央通り・密粒アスファルト',map,roughness:.94,roughnessMap:rough,
    normalMap:norm,normalScale:new T.Vector2(.41,.41),vertexColors:true
  })
  // Balance the warm scan towards grey granite. Bake the exposure change
  // into the albedo to keep the glTF base-color factors in the unit interval.
  const paverMap=paint(stone.image.width,stone.image.height,c=>{
    c.filter='brightness(124%)'
    c.drawImage(stone.image,0,0)
  },true)
  paverMap.userData.mimeType='image/jpeg'
  const paving=new T.MeshStandardMaterial({
    name:'歩道・洗い出し平板',map:paverMap,normalMap:grain,roughnessMap:sheen,
    normalScale:new T.Vector2(.36,.36),roughness:.93,vertexColors:true
  })
  paving.color.setRGB(.72,.845,1)
  return {road,paving,iron:casting(),hatch:hatch(),guide:tactile(false),warning:tactile(true),
    paint:thermoplastic(norm,rough,false),arrow:thermoplastic(norm,rough,true)}
}
