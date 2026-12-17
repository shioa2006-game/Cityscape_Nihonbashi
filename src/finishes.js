import * as T from 'three'
import {paint,random,panel} from './world.js'
import surface from '../assets/scuffed_cement-Diffuse.jpg'
import normal from '../assets/scuffed_cement-nor_gl.jpg'
import roughness from '../assets/scuffed_cement-Rough.jpg'
import concrete from '../assets/concrete_wall_009-Diffuse.jpg'
import concreteNormal from '../assets/concrete_wall_009-nor_gl.jpg'
import concreteRough from '../assets/concrete_wall_009-Rough.jpg'
import displays from '../assets/showcases.png'

// Materials with planar coordinates expressed in metres. The second UV
// component stays vertical on facades, even on the sides of the pilasters.
function architectural(name,size,options){
  const m=new T.MeshStandardMaterial(options)
  m.name=name
  m.userData.metres=size
  return m
}
export async function finishes(w){
  const loader=new T.TextureLoader()
  const [raw,norm,rough,wall,wallNorm,wallRough,show]=await Promise.all(
    [surface,normal,roughness,concrete,concreteNormal,concreteRough,displays].map(url=>loader.loadAsync(url)))
  for(const tex of [raw,norm,rough,wall,wallNorm,wallRough,show]){
    tex.anisotropy=8
    if(tex!==show)tex.wrapS=tex.wrapT=T.RepeatWrapping
  }
  raw.colorSpace=wall.colorSpace=show.colorSpace=T.SRGBColorSpace
  const rand=random(249)
  const dressed=paint(1024,1024,c=>{
    // Balance the mineral scan as pale stone so the different tints of the
    // historic buildings can be applied independently.
    c.drawImage(raw.image,0,0)
    const image=c.getImageData(0,0,1024,1024),a=image.data
    for(let i=0;i<a.length;i+=4){
      const lum=(a[i]*.35+a[i+1]*.5+a[i+2]*.15-108)*.79
      const value=229+lum+(rand()+rand()-1)*20
      a[i]=value+3;a[i+1]=value;a[i+2]=value-3
    }
    c.putImageData(image,0,0)
  },true)
  const blocks=paint(2048,2048,c=>{
    for(let y=0;y<2;y++)for(let x=0;x<2;x++)c.drawImage(dressed.image,x*1024,y*1024)
    for(let j=0;j<16;j++){
      for(let i=-1;i<8;i++){
        const x=256*i+128*(j%2),y=128*j
        c.fillStyle=rand()>.48?'rgba(38,31,19,'+(.015+rand()*.079)+')':'rgba(255,250,236,'+rand()*.27+')'
        c.fillRect(x,y,256,128)
        c.fillStyle='#41392e91';c.fillRect(x,y,256,2);c.fillRect(x,y,2,128)
        c.fillStyle='#f9f9f0bd';c.fillRect(x+3,y+2,253,2);c.fillRect(x+2,y+2,1,126)
        const patina=c.createLinearGradient(x,y,x,y+41)
        patina.addColorStop(0,'#55432916');patina.addColorStop(1,'#75614300')
        c.fillStyle=patina;c.fillRect(x+2,y+3,254,38)
      }
    }
  },true)
  const stoneProps={roughnessMap:rough,roughness:1,normalMap:norm,normalScale:new T.Vector2(.34,.34)}
  const mineral=architectural('切石の外壁',7.2,{...stoneProps,map:blocks,color:0xf2e8d8})
  const cast=architectural('首都高の橋脚',4.7,{map:wall,roughnessMap:wallRough,normalMap:wallNorm,
    color:0xf1f6ff,normalScale:new T.Vector2(.73,.73),roughness:.96})
  const colors=new Map()
  const ashlar=(color,scale=2.9)=>{
    const key=color+'@'+scale
    if(!colors.has(key)){
      const m=architectural('磨いた石材',scale,{...stoneProps,map:dressed,color})
      m.color.multiplyScalar(1.125)
      colors.set(key,m)
    }
    return colors.get(key)
  }
  const aged=paint(512,512,(c,b,h)=>{
    c.drawImage(raw.image,0,0,b,h)
    const a=c.getImageData(0,0,b,h)
    for(let k=0;k<a.data.length;k+=4){
      const v=a.data[k]
      a.data[k]=v+65;a.data[k+1]=v+72;a.data[k+2]=v+74
    }
    c.putImageData(a,0,0)
    for(let j=0;j<900;j++){
      c.fillStyle='rgba(50,38,25,'+rand()*.13+')'
      c.fillRect(rand()*512,0,rand()*2.8,18+rand()**3*414)
    }
  },true)
  const oldMetal=architectural('緑青と鋼材',2.2,{map:aged,roughnessMap:rough,normalMap:norm,normalScale:new T.Vector2(.3,.3),color:0x98b5ae,roughness:.82,metalness:.29})
  const granite=ashlar(0xc2bcb2,1.72)
  granite.normalScale.set(.75,.75)
  const showcase=new T.MeshStandardMaterial({map:show,roughness:.56,color:0xb2aeac,emissiveMap:show,emissive:0xfffcf8,emissiveIntensity:.67})
  w.lights.push([showcase,.67,1.58])
  showcase.name='百貨店のディスプレイ'
  const photos=Array.from({length:9},(_,i)=>{
    const row=Math.floor(i/3),col=i%3
    return panel((col+.008)/3,1-(row+.992)/3,(col+.992)/3,1-(row+.008)/3)
  })
  const metal=new Map()
  const finish=(color,roughness=.35,metalness=.66)=>{
    const key=color+':'+roughness+':'+metalness
    if(!metal.has(key)){
      const m=architectural('装飾金物',1.25,{map:dressed,color,roughnessMap:rough,roughness,metalness,normalMap:norm,normalScale:new T.Vector2(.08,.08)})
      metal.set(key,m)
    }
    return metal.get(key)
  }
  w.finish={ashlar,finish,mineral,cast,oldMetal,granite,showcase,photos}
}
