import * as T from 'three'
import {PI,paint,panel,sides} from './world.js'
import {roadMaterials} from './roadMaterials.js'
import {asphaltBed,footway,roadDetails,roadMarkings,sidewalkHeight,windfall} from './roadWorks.js'
import {buildLamps} from './lamps.js'
import {buildTrees} from './trees.js'

export const junctions=[
 [-402,13,'室町三丁目','Muromachi 3'],[-232,17,'室町二丁目','Muromachi 2'],
 [-127,5],[-53,15,'日本橋北詰','Nihonbashi-kitazume'],[46,14,'日本橋南詰','Nihonbashi-minamizume'],
 [109,5],[168.5,27,'日本橋','Nihonbashi'],[281,9,'日本橋二丁目','Nihonbashi 2'],[394,13,'日本橋三丁目','Nihonbashi 3']
]
export function footHeight(x,z){
  const ax=Math.abs(x)
  if(ax<8.8||ax>99&&ax<104)return 0
  for(const [cz,w,jp] of junctions){
    const d=Math.abs(z-cz)-w/2
    if(d<0)return 0
    if(d<5.22)return sidewalkHeight(ax,d,!!jp)
  }
  return .15
}

function print(w,map){
 const m=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xfffaf3,emissiveIntensity:.14})
 w.lights.push([m,.14,.72])
 return m
}
function text(c,value,x,y,size,max,color='white'){
 c.font='600 '+size+'px "Yu Gothic",sans-serif'
 c.textBaseline='middle';c.textAlign='center';c.fillStyle=color
 c.fillText(value,x,y,max)
}
function direction(w,x,z,dir,north){
 const steel=0x5b6466
 const sign=print(w,paint(1024,512,c=>{
   c.fillStyle='#134d9f';c.fillRect(0,0,1024,512)
   c.strokeStyle='#eaf2f4';c.lineWidth=6;c.strokeRect(10,10,1004,492)
   text(c,north?'上野　神田':'品川　銀座',512,69,74,510)
   text(c,north?'Ueno      Kanda':'Shinagawa    Ginza',512,127,33,450)
   text(c,north?'大手町':'茅場町',192,247,67,280);text(c,north?'Otemachi':'Kayabacho',192,312,34,270)
   text(c,north?'人形町':'東京駅',827,247,67,280);text(c,north?'Ningyocho':'Tokyo Sta.',827,312,34,270)
   c.lineWidth=24
   c.beginPath();c.moveTo(512,484);c.lineTo(512,183);c.moveTo(104,390);c.lineTo(920,390);c.stroke()
   for(const [px,py,r] of [[512,166,0],[76,390,-PI/2],[949,390,PI/2]]){
     c.save();c.translate(px,py);c.rotate(r)
     c.beginPath();c.moveTo(0,0);c.lineTo(37,61);c.lineTo(-37,61);c.fill();c.restore()
   }
   c.fillStyle='#134d9f';c.lineWidth=4
   c.beginPath();c.roundRect(553,242,82,69,28);c.fill();c.stroke()
   text(c,north?'4':'15',594,278,43,70)
 }))
 const px=x/2
 w.cyl(x,4,z,.115,.17,8,steel)
 w.block(x,z,.35,.35)
 for(const y of [6.27,7.55])w.box(x*.635,y,z,6.92,.108,.14,steel)
 w.box(px,6.9,z+dir*.16,5.44,2.74,.19,0xa5a5a1)
 w.plane(px,6.9,z+dir*.26,5.32,2.65,sign,dir<0?PI:0)
 for(let j=-2;j<=2;j++)w.box(px+j*1.2,6.9,z, .09,2.63,.29,steel)
}
function signals(w,cz,depth,jp,en,lights){
 const name=print(w,paint(512,124,c=>{
    c.fillStyle='#f1efdf';c.fillRect(0,0,512,124)
    text(c,jp,256,43,62,470,'#194577')
    text(c,en,256,96,31,464,'#194577')
 }))
 const pole=0x545958,caseColor=0x3f4846
 for(const s of sides){
   const x=-s*9.39,z=cz-s*(depth/2+5.25),rx=s===1?0:PI
   w.cyl(x,3.53,z,.086,.151,6.96,pole,12)
   w.block(x,z,.33,.33)
   for(let j=0;j<3;j++)w.cyl(x,.26+j*.158,z,.18,.18,.129,j%2?0xf2d458:caseColor)
   w.box(-s*7.14,5.51,z,4.73,.123,.129,pole)
   w.box(-s*6.1,5.59,z+s*.21,1.67,.61,.26,caseColor)
   w.box(-s*6.1,4.91,z+s*.2,2.1,.56,.13,caseColor)
   w.plane(-s*6.1,4.91,z+s*.27,2.04,.5,name,rx)
   for(let j=-1;j<=1;j++){
     const X=-s*6.1+j*s*.514
     w.cyl(X,5.59,z+s*.355,.21,.21,.09,0x202528,20,rx,PI/2)
     w.cyl(X,5.59,z+s*.414,.156,.16,.055,j===-1?lights.green:0x171d21,24,rx,PI/2)
     w.box(X,5.798,z+s*.51,.41,.046,.35,caseColor)
   }
   w.box(x,3.32,z+s*.19,.462,.98,.29,0xebebdf)
   w.box(x,3.32,z+s*.34,.416,.927,.025,caseColor)
   for(let k=0;k<2;k++)w.box(x,3.12+k*.42,z+s*.364,.35,.355,.036,k===0?0x202624:0x642823)
   w.ball(x,3.66,z+s*.4,.041,.045,.015,lights.red)
   w.box(x,3.501,z+s*.401,.102,.208,.023,lights.red)
 }
}

function waterfront(w,ground,planters){
  const steel=0x364a48
  for(const s of sides){
    w.box(0,-2.62,s*25.11,1280,5.16,1.12,0x756c60)
    for(let i=-130;i<=130;i+=3){
      w.box(i,-2.36,s*24.54,2.98,4.64,.265,0x736c63)
      w.box(i,-3.85,s*24.31,2.98,1.49,.16,0x434b45)
    }
    for(const t of sides){
      const x=t*77,z=s*24.98
      w.box(x,.203,z,127,.436,.51,0xa09a89)
      w.block(x,z,127,.56)
      for(const y of [.54,.91,1.23])w.box(x,y,z,127,.07,.09,steel)
      for(let j=14;j<141;j+=1.82)w.box(j*t,.822,z,.12,.988,.134,steel)
      for(let j=14;j<87;j+=.26)w.box(j*t,.82,z,.032,.709,.044,steel)
      for(let j=18;j<91;j+=14){
        planters.push([t*j,s*29.75])
        w.box(t*(j+3.8),.58,s*28.8,3.61,.155,.54,0x79482d)
        for(const p of [-1.43,1.43])w.box(t*(j+3.8)+p,.34,s*28.8,.13,.45,.49,steel)
        w.block(t*(j+3.8),s*28.8,3.61,.54)
      }
      if(t===s){
        for(let i=0;i<3;i++)w.box(t*18,.249+i*.21,s*35,2.8-i*.3,.211,2.8-i*.3,0x827a6c)
        w.box(18*t,1.87,s*35,1.85,2.28,.78,0x3e4040)
        w.block(18*t,35*s,2.8,2.8)
        const plaque=print(w,paint(512,660,c=>{
           c.fillStyle='#383839';c.fillRect(0,0,512,660)
           text(c,t>0?'日本橋由来記':'日本橋の歴史',256,133,60,450,'#dbc7a5')
           const lines=['江戸と各地を結ぶ五街道の起点','日本橋は慶長八年に初めて架けられた','明治四十四年に現在の石造橋となり','橋の中央には日本国道路元標がある']
           lines.forEach((l,i)=>text(c,l,256,260+i*55,24,449,'#c5b9a6'))
        }))
        w.plane(18*t,1.87,s*35+s*.4,1.78,2.19,plaque,s===1?0:PI)
      }
    }
  }
  // Reflective ripples made from two crossing sets of moving wave normals.
  const water=new T.MeshStandardMaterial({color:0x325b61,roughness:.13,metalness:.66,normalMap:ground.normalMap,normalScale:new T.Vector2(.31,.21)})
  const clock={value:0}
  water.onBeforeCompile=shader=>{
    shader.uniforms.tide=clock
    shader.vertexShader='uniform float tide;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvNormalMapUv.x+=tide*.027;vNormalMapUv.y+=.009*sin(tide+uv.x*2.0);')
  }
  w.add(panel(0,0,155,15),water,0,-4.49,0,0,-PI/2,0,1440,52)
  return clock
}

export async function streets(w){
  const mats=await roadMaterials()
  const road=asphaltBed(w,mats)
  const sidelines=roadMarkings(w,mats,junctions)
  roadDetails(w,mats,junctions)
  const lights={green:new T.MeshStandardMaterial({color:0x16dfaf,emissive:0x11ffb9,emissiveIntensity:3}),red:new T.MeshStandardMaterial({color:0xff391f,emissive:0xff2115,emissiveIntensity:2})}
  const trees=[],edges=[],gap=(z,p=0)=>junctions.find(([c,d])=>Math.abs(z-c)<d/2+p)
  const ground=(x,z,y,b,d,mat,size)=>w.add(panel(0,0,b/size,d/size),mat,x,y,z,0,-PI/2,0,b,d,1)
  for(const s of sides){
    w.box(0,-.58,s*412.27,1600,1,775.45,0x626364)
    ground(0,s*412.27,-.052,1600,775.45,road,8.8)
    w.box(s*11.1,-.011,0,4.6,.3,49.1,0x716c65)
    footway(w,mats,s,-24.55,24.55,false,false,true)
    w.block(13.24*s,0,.35,49.4)
  }
  for(const [z,d,jp,en] of junctions){
    if(jp)signals(w,z,d,jp,en,lights)
    for(const s of sides){
      const x=s*53.8
      ground(x,z,-.003,90,d,road,3.62)
    }
  }
  for(const s of sides){
    for(const [a,b] of [[-560,-408.5],[-395.5,-240.5],[-223.5,-129.5],[-124.5,-60.5],[-45.5,-24.55],[24.55,39],[53,106.5],[111.5,155],[182,276.5],[285.5,387.5],[400.5,560]]){
      const z=(a+b)/2,d=b-a
      const edge=Math.min(Math.abs(a),Math.abs(b))===24.55
      footway(w,mats,s,a,b,!!gap(a,1)?.[2],!!gap(b,1)?.[2])
      sidelines(s,z,d)
      if(!edge){
        const f=a+(gap(a,1)?.[2]?6:1.4),l=b-(gap(b,1)?.[2]?6:1.4)
        if(s===1&&l-f>4)edges.push([f,l])
        for(let i=f+5;i<l-1;i+=14)if(Math.abs(i)<452)trees.push([s*10.25,i])
      }
    }
    sidelines(s,0,49.1)
  }
  direction(w,-9.36,-183,1,true)
  direction(w,9.36,-82,-1,false)
  direction(w,-9.36,221,1,true)
  direction(w,9.36,80,-1,false)
  const clock=waterfront(w,road,trees)
  buildLamps(w,edges)
  buildTrees(w,trees)
  windfall(w,trees)
  w.lampRows=edges
  return clock
}

export function lamplight(w){
  const map=paint(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128)
    g.addColorStop(0,'#fff7d950')
    g.addColorStop(.21,'#ffdcaa3d')
    g.addColorStop(.52,'#ffc47d1a')
    g.addColorStop(1,'#ffb77000')
    c.fillStyle=g;c.fillRect(0,0,256,256)
  })
  const ground=new T.MeshBasicMaterial({map,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false})
  w.halos.push(ground)
  const beam=(x,z,y,b,d)=>w.plane(x,y,z,b,d,ground,0,-PI/2)
  for(const s of sides){
    for(const [start,end] of w.lampRows){
      if(end-start<8)continue
      for(let z=start+(end-start>=14?12:(end-start)/2);z<end-1.35;z+=28){
        beam(s*11.2,z,.174,5.9,11.5)
        beam(s*7.1,z,.029,10,16)
      }
    }
    for(const z of [-23.15,0,23.15]){
      beam(s*12.35,z,.174,5.4,9.5)
      beam(s*8.65,z,.029,8.2,11.1)
    }
  }
}
