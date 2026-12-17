import * as T from 'three'
import {PI,paint,panel,sides,random} from './world.js'
import plateau from '../assets/plateau.json'
import storeURL from '../assets/stores.png'

const rnd=random(911),pick=a=>a[Math.floor(rnd()*a.length)]
const stone=[0xb9b2a6,0xb5babc,0x868580,0xc4bbb0,0x93816d,0x837369,0xc7bca8,0xa1a6a9]
const trim=[0x3c3e41,0x605d54,0x39424a,0x5a5550]
const shopNames=['日本橋 菓匠','ÉTOILE','日本橋カフェ','日本橋書店','割烹　花菱','日本橋 コンビニ']
const shopInks=['#463125','#262326','#254b40','#322b24','#20314a','#0b706d']

// Repeating office curtain wall with varying blinds, visible lights, structural
// bays and opaque spandrels. Each pattern is 8 bays wide by 6 floors high.
function curtain(style,w){
  const windowMap=paint(1024,1536,c=>{
    const rect=(x,y,b,h,col)=>{c.fillStyle=col;c.fillRect(x,y,b,h)}
    const tone=['#406077','#536b79','#3b494a','#526974','#404955'][style]
    for(let j=0;j<6;j++)for(let i=0;i<8;i++){
      c.save();c.translate(i*128,j*256)
      rect(0,0,128,256,tone)
      let lit=rnd()<.16
      const grd=c.createLinearGradient(0,0,0,256)
      grd.addColorStop(0,lit?'#8f754d':'#17232c')
      grd.addColorStop(.48,lit?'#ffd494':'#486678')
      grd.addColorStop(1,lit?'#8b7356':'#26333a')
      rect(0,0,128,256,grd)
      rect(0,0,128,256,'rgba(178,216,218,'+(rnd()*.18)+')')
      rect(0,0,128,256,'rgba(15,19,25,'+rnd()*.38+')')
      if(rnd()<.53) for(let y=0,end=20+rnd()*155;y<end;y+=4)rect(2,y,124,3,lit?'#f9e0bf6f':'#aab3b365')
      if(rnd()<.5)rect(8,47+rnd()*7,112,3,lit?'#fff4d2':'#ced9d345')
      const apron=[39,74,87,24,65][style]
      rect(0,256-apron,128,apron,['#2b3e48','#7b8687','#a99884','#2f3b40','#a7a5a0'][style])
      rect(0,256-apron,128,6,'#121d2699')
      rect(0,0,6,256,'#15212b')
      rect(6,0,2,256,'#e3e7db99')
      rect(0,0,128,5,'#142836')
      if(style!==0)rect(0,254,128,2,'#ffffff66')
      if(style===2||style===4)rect(0,0,12,256,style===2?'#ad9f8f':'#aca89c')
      c.restore()
    }
  },true)
  const m=new T.MeshStandardMaterial({color:0xeaf5ff,map:windowMap,roughness:style===0?.17:.28,metalness:.54,emissiveMap:windowMap,emissive:0xffcc82,emissiveIntensity:.1})
  m.name='ガラスカーテンウォール'
  m.userData.glazing='office'
  m.userData.apron=[39,74,87,24,65][style]/256
  w.lights.push([m,.1,.36])
  return m
}
function signs(w){
  const signs=new Map()
  return (text,base='#252e33',color='#fff3da',v=false)=>{
    const key=text+base+v
    if(signs.has(key))return signs.get(key)
    const map=paint(v?128:1024,v?1024:128,(c,b,h)=>{
      c.fillStyle=base;c.fillRect(0,0,b,h)
      c.strokeStyle=color+'77';c.lineWidth=2;c.strokeRect(6,6,b-12,h-12)
      c.textAlign='center';c.fillStyle=color;c.textBaseline='middle'
      c.font='bold '+(v?83:73)+'px "Yu Mincho", "Yu Gothic", serif'
      if(v) Array.from(text).forEach((s,i)=>c.fillText(s,b/2,h/2+(i-(text.length-1)/2)*110,105))
      else c.fillText(text,b/2,h*.54,b*.92)
    })
    const m=new T.MeshStandardMaterial({map,roughness:.45,emissive:0xffeac9,emissiveMap:map,emissiveIntensity:.18})
    w.lights.push([m,.18,1.1])
    signs.set(key,m)
    return m
  }
}

// Processed footprints in decimetres, extracted from PLATEAU Chuo & Chiyoda.
// Walls are UV unwrapped in metres to avoid stretching on irregular lots.
function skyline(w,mats){
  const batch=mats.map(()=>[[],[]])
  for(const [ht,path] of plateau){
    const h=ht*.1
    const [positions,uv]=pick(batch)
    const loop=[]
    for(let i=0;i<path.length;i+=2)loop.push(new T.Vector2(path[i]*.1,path[i+1]*.1))
    if(T.ShapeUtils.isClockWise(loop))loop.reverse()
    for(let i=0;i<loop.length;i++){
      const {x,y:z}=loop[i],q=loop[(i+1)%loop.length],a=q.x,b=q.y
      const u=Math.hypot(a-x,b-z)/14,v=h/22
      positions.push(x,-1,z,x,h,z,a,h,b, x,-1,z,a,h,b,a,-1,b)
      uv.push(0,0,0,v,u,v,0,0,u,v,u,0)
    }
    for(const tri of T.ShapeUtils.triangulateShape(loop,[])){
      for(const idx of tri.reverse()){
        positions.push(loop[idx].x,h,loop[idx].y)
        uv.push(.5,.5)
      }
    }
  }
  batch.forEach(([p,uv],i)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.computeVertexNormals()
    const m=mats[i].clone()
    m.roughness=.45;m.metalness=.25;m.color.set(0xbebec1)
    const far=new T.Mesh(g,m)
    far.name='PLATEAU 中央区・千代田区 LOD1'
    w.scene.add(far)
  })
}

function rooftops(w){
 const concrete=0x888b88,zinc=0xabafa9,metal=w.mat(0x637077,.57,.43)
 const grate=paint(256,256,c=>{
   c.translate(128,128)
   c.fillStyle='#9b9e98';c.fillRect(-128,-128,256,256)
   c.fillStyle='#353a3f';c.beginPath();c.arc(0,0,120,0,PI*2);c.fill()
   c.strokeStyle='#afb4b4';c.lineWidth=2
   for(let r=14;r<127;r+=6){
     c.beginPath();c.arc(0,0,r,0,PI*2);c.stroke()
   }
   for(let j=0;j<12;j++){
     c.rotate(PI/6);c.fillRect(-2,0,4,123)
   }
 })
 const lid=new T.MeshStandardMaterial({map:grate,metalness:.25})
 for(const [x,y,z,n] of [[-58,38.37,-175,5],[-58,47.07,-94.5,3],[-60,35.17,-279,5],[29.8,32.51,336,4]]){
   for(const s of sides){
     w.box(x+s*9,y+.16,z,.22,.33,6*n,concrete)
     w.box(x,y+.16,z+s*n*3,18.22,.33,.22,concrete)
     w.box(x+s*3.5,y+.39,z,.48,.61,4.2*n,metal)
     for(let j=0;j<n;j++){
       const a=x+s*5.72,b=z+4*(j-(n-1)/2)
       w.box(a,y+.14,b,3.4,.29,3.45,concrete)
       w.box(a,y+1.16,b,2.95,1.88,3.12,zinc)
       w.box(a,y+2.11,b,3.07,.14,3.22,metal)
       w.plane(a,y+2.19,b,2.85,2.85,lid,0,-PI/2)
       for(let i=0;i<8;i++)w.box(a+1.49*s,y+.53+i*.16,b,.045,.087,2.62,0x475258)
       w.cyl(x+s*3.85,y+.53,b,.102,.102,2.11,metal,8,0,0,PI/2)
     }
   }
   w.box(x,y+1.23,z-n*1.63,4.71,2.46,3.49,0x91928c)
   w.box(x,y+2.46,z-n*1.63,4.98,.23,3.77,concrete)
   w.box(x,y+1.16,z-n*1.63+1.753,1.16,2.27,.11,metal)
   for(const s of sides)w.cyl(x+s*8.6,y+2.3,z+n*2.88,.016,.061,4.6,zinc,8)
 }
}

export async function district(w){
 const glass=Array.from({length:5},(_,i)=>curtain(i,w)),sign=signs(w)
 const store=await new T.TextureLoader().loadAsync(storeURL)
 store.colorSpace=T.SRGBColorSpace;store.anisotropy=8
 const mStore=new T.MeshStandardMaterial({map:store,emissiveMap:store,emissive:0xffecd9,emissiveIntensity:.39,roughness:.36,metalness:.12})
 mStore.userData.glazing='shop'
 w.lights.push([mStore,.39,1.4])
 const display=Array.from({length:6},(_,i)=>panel(.001,1-(i+.99)/6,.999,1-(i+.01)/6))
 const bulb=new T.MeshStandardMaterial({color:0xffecd6,emissive:0xffd692,emissiveIntensity:1.8})
 const rail=w.finish.finish(0x73685a,.39,.73)
 function tower(x,z,b,d,y,h,style,close=false){
    const mat=glass[style],end=pick(trim),fins=w.finish.ashlar(pick(stone))
    w.box(x,y+h/2,z,b-.2,h-.05,d-.2,end)
    for(const s of sides){
      w.add(panel(0,0,Math.round(d/1.72)/8,Math.round(h/3.85)/6),mat,x+s*b/2,y+h/2,z,s*PI/2,0,0,d,h)
      w.add(panel(0,0,Math.round(b/1.72)/8,Math.round(h/3.85)/6),mat,x,y+h/2,z+s*d/2,s===1?0:PI,0,0,b,h)
      for(const q of sides)w.box(x+s*b/2,y+h/2,z+q*d/2,.26,h,.26,end)
      if(close){
        const cols=Math.max(2,Math.round(b/1.72))
        for(let j=2;j<cols;j+=2){
          const cx=x+b*(j/cols-.5)
          w.box(cx,y+h/2,z+s*(d/2+.062),.092,h,.191,end)
          if(j%6===0)w.box(cx,y+h/2,z+s*(d/2+.13),.15,h,.274,style===0?end:fins)
        }
        const n=Math.ceil(d/(style===0?3.6:5.15))
        for(let i=0;i<=n;i++){
          const zz=z+d*(i/n-.5)
          w.box(x+s*(b/2+.1),y+h/2,zz,.35,h,style===3?.18:.39,style===0?end:fins)
          w.box(x+s*(b/2+.28),y+h/2,zz,.055,h,.07,end)
        }
        const rows=Math.max(1,Math.round(h/3.85))
        for(let i=0;i<rows;i++){
          const yy=y+i*h/rows
          w.box(x+s*b/2,yy,z,.35,.16,d,end)
          w.box(x,yy,z+s*d/2,b,.19,.4,end)
          if(style===2 || style===4){
            w.box(x+s*b/2,yy+.53,z,.43,.87,d,fins)
            w.box(x,yy+.53,z+s*d/2,b,.87,.44,fins)
          }
        }
      }
    }
    w.box(x,y+h,z,b+.55,.56,d+.55,end)
    w.box(x,y+h+.47,z,b+.1,.43,d+.1,fins)
    w.box(x,y+h+2,z,b*.67,4,d*.53,0x777877)
    for(let i=0;i<4;i++){
      w.box(x+2*i-3,y+h+4.4,z,1.8,1.6,3.75,0xd8d9cd)
      w.cyl(x+2*i-3,y+h+5.27,z,.7,.75,.24,0x464944)
    }
    if(h>50){
      w.cyl(x,y+h+9,z,.045,.2,11,0xa3a5a8)
      w.ball(x,y+h+14.6,z,.16,.18,.16,bulb,6)
    }
 }
 function shop(s,z,b,k,title,depth=0){
   const x=s*(16+depth),ry=-s*PI/2,edge=w.finish.finish(k===1?0x9d865e:k===4?0x614938:0x504d4a,.49,.51)
   w.add(display[k],mStore,x-s*.025,1.99,z,ry,0,0,b-.3,3.56)
   for(const e of sides){
     w.box(x-s*.16,2.38,z+e*(b/2-.19),.52,4.4,.39,edge)
     w.box(x-s*.1,1.98,z+e*b*.095,.12,3.56,.065,rail)
     w.box(x-s*.145,1.33,z+e*.153,.11,.73,.038,rail)
     for(const h of [1.03,1.63])w.box(x-s*.105,h,z+e*.153,.16,.04,.049,rail)
     w.box(x-s*.14,1.96,z+e*(b/2-.414),.19,3.59,.057,rail)
     w.box(x-s*.157,.416,z+e*(b/2-.19),.547,.52,.42,w.finish.granite)
   }
   for(const y of [.32,3.23,3.76])w.box(x-s*.086,y,z,.105,.048,b-.58,rail)
   w.box(x-s*.12,.218,z,.34,.15,b,edge)
   w.box(x-s*.22,4.26,z,.67,1,b,edge)
   w.plane(x-s*.563,4.26,z,Math.min(9,b-.5),.94,sign(title||shopNames[k],shopInks[k]),ry)
   w.box(x-s*.96,4.89,z,2.06,.17,b,edge)
   w.box(x-s*1.91,4.97,z,.14,.21,b,rail)
   for(let j=-b/2+.92;j<b/2;j+=1.7)w.cyl(x-s*1.52,4.79,z+j,.1,.093,.03,bulb,8)
   if(k===4||k===0){
     for(const e of sides)for(let j=0;j<8;j++) w.box(x-s*.46,1.92,z+e*(b/2-.24-j*.105),.12,3.31,.05,0x5b3721)
   }
 }
 function block(s,a,b,h,style,high=0,title='',k=0,depth=77){
   const d=b-a-.35,z=(a+b)/2,x=s*(16+depth/2)
   w.building(x,z,depth,d)
   w.box(x,2.65,z,depth,5.3,d,0x3e4041)
   tower(x,z,depth,d,5.1,h-5.1,style,true)
   const bays=Math.max(1,Math.round(d/15))
   for(let i=0;i<bays;i++)shop(s,z+d*((i+.5)/bays-.5),d/bays,(i*5+k)%6,i===0?title:null)
   for(const dir of sides){
     for(let j=0;j<depth-8;j+=6){
       const px=s*(19+j)
       w.box(px,2.47,z+dir*d/2,5.85,4.88,.25,w.finish.ashlar(0x8c8b84))
       w.box(px,3.95,z+dir*(d/2+.37),5.97,.17,.96,rail)
       w.box(px,.266,z+dir*(d/2+.19),5.97,.26,.43,w.finish.granite)
       for(const a of [-2.74,-.5,.5,2.74])w.box(px+a,2.05,z+dir*(d/2+.18),.074,3.62,.136,rail)
       w.add(display[(k+Math.floor(j/12))%6],mStore,px,2.02,z+dir*(d/2+.14),dir===1?0:PI,0,0,5.28,3.49)
       w.box(px,4.46,z+dir*(d/2+.38),5.88,.29,.97,rail)
     }
   }
   const cap=w.finish.ashlar(pick(stone))
   if(high>0){
     tower(x+3*s,z,depth*.78,d*.84,h+.21,high-h,high>=127?0:3,true)
     for(const e of sides){
       w.box(s*15.68,h/2+2.5,z+e*(d*.5-.63),1.45,h-4.5,1.41,cap)
       for(let j=0;j<3;j++)w.box(s*15.76,5.2+j*.33,z,.9,.19,d+.33,rail)
     }
   }
   if(title){
     const wide=/[A-Z]/.test(title)
     if(wide||high>0){
       w.box(s*15.58,h-3,z,.68,3.42,Math.min(d-2,18.3),0x30373b)
       w.plane(s*15.23,h-3,z,Math.min(d-2.6,17.8),3.1,sign(title,'#30373b'),-s*PI/2)
     }else{
       const side=z+d/2-1.41
       w.box(s*15.17,12.12,side,1.56,11.5,.4,0x242932)
       for(const u of sides)w.plane(s*15.17,12.12,side+u*.21,1.52,11.39,sign(title,shopInks[k],'#ffefdb',true),u<0?PI:0)
     }
   }
 }
 // Inner street grid. Separate major podiums, towers and the narrower shopfront lots.
 block(1,-123,-96,29,4,0,'榛原',0)
 block(1,-96,-80,25,2,0,'室町書房',3)
 block(1,-80,-66,34,1,0,'日本橋仲通り',4)
 block(1,-153,-131,30,4,0,'日本橋案内所',2)
 block(1,-176,-153,28,2,0,'にんべん',0)
 block(1,-219,-176,31,3,74,'COREDO 室町 3',1)
 block(1,-314,-246,32,2,101,'COREDO 室町 1',4)
 block(-1,-391,-315,36,4,145,'日本橋三井タワー',1)
 block(1,-391,-320,31,1,113,'YUITO',2)
 block(-1,59,77,27,4,0,'榮太樓總本鋪',0)
 block(-1,77,105,29,2,0,'黒江屋',5)
 block(-1,113,150,37,1,0,'日本橋銀行',1)
 block(1,59,105,32,4,118,'日本橋一丁目',1)
 block(1,113,150,35,1,174,'東京日本橋タワー',2)
 block(1,187,273,31,3,126,'COREDO 日本橋',1)
 block(-1,187,214,33,1,0,'日本橋茶寮',4)
 block(-1,214,237,28,2,0,'日本橋画廊',0)
 block(-1,237,273,39,0,0,'日本橋駅',5)
 block(-1,289,334,37,4,93,'丸善　日本橋店',3)
 block(-1,334,383,43,2,0,'八重洲',4)
 tower(64,350,53,55,32.3,119.7,3)
 for(const s of sides){
   block(s,-484,-412,36,1,96,'',2)
   block(s,404,488,32,2,85,'',1)
   for(const [a,b] of [[-550,-493], [499,552]]) {
     tower(s*51,(a+b)/2,70,b-a,0,45,1)
   }
   for(const [a,b] of [[-558,-414],[-390,-246],[-219,-67],[60,150],[187,273],[289,383],[405,550]]){
     const n=Math.ceil((b-a)/36)
     for(let i=0;i<n;i++){
       const d=(b-a)/n-1.2,z=a+(d+1.2)*(i+.5)
       tower(s*126,z,39,d,0,18+rnd()*42,Math.floor(rnd()*5))
       w.building(s*126,z,39,d)
     }
   }
 }
 rooftops(w)
 skyline(w,glass)
}
