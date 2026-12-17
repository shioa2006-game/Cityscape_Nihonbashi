import * as T from 'three'
import {PI,random,sides} from './world.js'

// All wear is encoded in the geometry or materials so it also survives GLB
// export. Several separately resurfaced strips cover each main street lane.
const {abs,sin,cos,max,min,round}=Math
const fraction=x=>Math.max(0,Math.min(x,1))
const ramp=d=>.012+.138*fraction(d/1.24)
const dip=(x,d)=>.13*fraction((10.53-abs(x))/1.64)*fraction(d/1.26)*fraction((5.22-d)/1.11)

export function sidewalkHeight(x,d,crossing){
  return ramp(d)-(crossing?dip(x,d):0)
}

// A strip has arbitrary cross sections and varying elevation. Numbers per
// vertex are world position, texture coordinates and linear RGB tint.
function surface(w,material,cols,rows,sample,x=0,z=0){
  const pos=[],uv=[],rgb=[],ix=[]
  for(let j=0;j<rows.length;j++)for(let i=0;i<cols.length;i++){
    const [a,b,c,u,v,r,g=r,h=r]=sample(cols[i],rows[j],i,j)
    const k=j*cols.length+i
    pos.push(a-x,b,c-z);uv.push(u,v);rgb.push(r,g,h)
    if(j&&i)ix.push(k-cols.length-1,k-1,k-cols.length,k-cols.length,k-1,k)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(ix);geo.computeVertexNormals()
  w.add(geo,material,x,0,z)
}

function bands(a,b,h){
  const n=Math.max(1,round((b-a)/h))
  return Array.from({length:n+1},(_,j)=>a+(b-a)*j/n)
}

export function asphaltBed(w,mats){
  const {road}=mats
  const rnd=random(82001)
  // Continuous tyre polish meanders between the wheel tracks. Paving
  // contracts are staggered between lanes to break the repeating scan.
  for(const side of sides)for(let lane=0;lane<2;lane++){
    const cx=side*(2.02+4.04*lane)
    for(let start=-555;start<555;){
      const end=min(555,start+33+rnd()*48)
      const dark=.79+rnd()*.17,vStart=rnd()
      const left=lane===0?-2.02:side===1?-2.02:-2.78
      const right=lane===0?2.02:side===1?2.78:2.02
      const cols=[left,left+.044,-1.64,-1.22,-.91,-.705,-.42,0,.42,.705,.91,1.22,1.64,right-.044,right]
      const rows=bands(start+.083,end-.083,1.75)
      rows.unshift(start);rows.push(end)
      surface(w,road,cols,rows,(offset,z,i,j)=>{
        const edge=i===0||i===cols.length-1||j===0||j===rows.length-1
        const drift=.139*sin(z*.194+cx)+.049*cos(z*.13+cx)
        const x=cx+offset+drift*fraction((1.67-abs(offset))*2.25)
        const track=abs(abs(offset)-.78)
        const smooth=.17+.07*cos(.165*z+cx*3.7)+rnd()*.105
        const wear=1-smooth*fraction(1.28-track*2.56)
        const val=dark*wear*(edge?.65:.905+rnd()*.095)
        return [x,0,z,(x-cx)/4.04+.625+(lane===1?.004:0),vStart-(z-start)/(side===1?3.2:3.55),val*.872,val*.924,val]
      },cx,(start+end)/2)
      start=end
    }
  }
  const plain=road.clone();plain.vertexColors=false;plain.color.set(0xe4e9f0)
  return plain
}

export function roadMarkings(w,mats,junctions){
  const rng=random(918)
  const gap=(z,p=0)=>junctions.some(([c,d])=>abs(z-c)<d/2+p)
  const stripe=(x,z,b,d,tint=0xffffff,heavy=false)=>{
    // A few extra vertices along the long markings also keep tyre tracks
    // continuous over the pedestrian crossings.
    const cols=bands(x-b/2,x+b/2,heavy?.24:2.52)
    const rows=bands(z-d/2,z+d/2,heavy?.39:1.39)
    const c=new T.Color(tint)
    const u=rng(),v=rng(),age=.805+.181*rng()
    surface(w,mats.paint,cols,rows,(px,pz)=>{
      const wheel=abs(abs((abs(px)%4.04)-2.02)-.78)
      const scuff=heavy?.31*fraction(1-wheel*2.55):0
      const light=age*(.93+rng()*.07-scuff)
      return [px,.004,pz,u+(px-x)/1.74,v-(pz-z)/1.87,c.r*light,c.g*light,c.b*light]
    },x,z)
  }
  for(const [z,d,jp] of junctions)if(jp)for(const s of sides){
    const at=z+s*(d/2+2.41)
    for(let j=-10;j<=10;j++)stripe(j*.82,at,.42,3.73,0xffffff,true)
    stripe(-s*4.43,at+2.94*s,8.16,.38,0xffffff,true)
    for(let j=-d/2+.41;j<d/2;j+=.82)stripe(s*11.57,z+j,3.74,.42)
    stripe(s*16,z-s*d/4,.38,d/2)
    for(let i=21;i<94;i+=4.8)stripe(i*s,z,2.41,.13)
    for(const x of [2.04,5.95]){
      if(!gap(z+s*(d/2+13),5))w.plane(-s*x,.006,z+s*(d/2+13),.977,4.69,mats.arrow,s===1?0:PI,-PI/2)
    }
  }
  for(const s of sides){
    for(let j=-528;j<529;j+=6)if(!gap(j,5.8))stripe(s*4.04,j,.146,2.88)
    for(let j=-550;j<550;j+=2)if(!gap(j,5)&&abs(j)>0)stripe(s*.136,j,.103,2,0xfeb443)
  }
  return (s,z,length)=>stripe(s*8.26,z,.153,length)
}

// Lay out the entire corner, including the dropped kerb by the zebra crossing.
// Each stone has a sloping chamfer on the exposed face and a recessed joint.
export function footway(w,mats,s,a,b,firstCross,lastCross,bridge=false){
  const d=b-a,z=(a+b)/2
  const rng=random(round(a*12)+95127*s)
  const first=abs(a)!==24.55,last=abs(b)!==24.55
  const H=(x,z)=>{
    if(first&&z<a+5.22)return sidewalkHeight(x,z-a,firstCross)
    if(last&&z>b-5.22)return sidewalkHeight(x,b-z,lastCross)
    return .15
  }
  const split=[.43,1.24,2.76,4.11,5.22]
  const rows=[a,...(first?split.map(k=>a+k):[]),...bands(a+5.86,b-5.86,3.6),
    ...(last?split.map(k=>b-k).reverse():[]),b]
  const mirrored=cols=>s>0?cols:cols.reverse()
  const cols=mirrored([9.03,9.08,9.26,9.63,10.53,11.17,11.49,12.9,...(bridge?[13.566]:[14.75,15.42,16.23,93.87,95,99])])
  surface(w,mats.paving,cols,rows,(u,v)=>{
    const x=u*s
    const gray=u<9.1?.57:u<9.65?.79:u>=15.42&&u<94?.69:u>=14.75?.84:.97
    const edge=u>=99||u<=9.03?.51:1
    return [x,H(x,v),v,(x-s*9.03)/2.04,-(v-a)/2.04,gray*edge*(.91+.09*rng())]
  },11*s,z)

  const limit=round(d/1.09)
  const curb=[[8.409,-.013,0,.21],[8.431,.002,0,.48],[8.745,.004,0,.38],[8.798,.004,0,.16],
    [8.8,.004,0,.12],[8.8,.004,.77,.48],[8.819,.004,.93,.77],[8.835,.004,1,.94],
    [9.015,.004,1,.98],[9.033,.002,.985,.5]]
  // Horizontal grouted joints are drawn in the vertex colours. Samples on
  // both sides of the joint keep the stone colour away from the seam.
  const cuts=[]
  for(let i=0;i<=limit;i++){
    const at=a+d*i/limit
    if(i)cuts.push(at-.016)
    cuts.push(at)
    if(i<limit)cuts.push(at+.016)
  }
  surface(w,mats.paving,mirrored(curb),cuts,([u,base,k,brightness],v,i,j)=>{
    const x=u*s,h=H(x,v)
    const seam=j%3===0
    const shade=.94+.06*sin(Math.floor((j+1)/3)*8.81)
    const l=brightness*shade*(seam?.39:1)
    return [x,base+h*k-(seam?.002:0),v,(x+(.15*k)*s)/2.34,-(v-a)/2.24,l,l*.98,l*.97]
  },8.8*s,z)

  // Wrap the sidewalk lip into each alley, closed on all visible sides.
  if(!bridge){
    for(const v of [a,b]){
      const high=H(s*11,v)
      if(abs(v)!==24.55)w.box(s*54,-.026,v,90,high*2+.05,.018,0x676869)
    }
  }
  // Parallel ribs run along the centre of the clear strip. A field of
  // studs marks the near edge of each crossing, including the lateral turn.
  function pad(x0,x1,z0,z1,kind,axis=false){
    if(z1<=z0)return
    const mid=(x0+x1)*.5
    const nx=Math.max(1,round((x1-x0)/.32)),nz=Math.max(1,round((z1-z0)/.32))
    const axisX=mirrored(bands(x0,x1,.52))
    surface(w,mats[kind],axisX,[z0,...rows.filter(r=>r>z0+.001&&r<z1-.001),z1],(u,v)=>{
      const tx=(u-x0)/(x1-x0)*nx,ty=(z1-v)/(z1-z0)*nz
      const l=.81+rng()*.19
      return [s*u,H(s*u,v)+.0053,v,axis?ty:tx,axis?tx:ty,l]
    },s*mid,(z0+z1)/2)
  }
  let lo=a,hi=b
  for(const end of [false,true]){
    if(!(end?last:first))continue
    const p=end?b:a,t=end?-1:1,cross=end?lastCross:firstCross
    const place=(u,v,x,y,type,turn)=>pad(x,y,p+t*(end?v:u),p+t*(end?u:v),type,turn)
    place(.24,.88,9.57,13.41,'warning')
    if(cross){
      place(.88,2.16,11.17,11.49,'guide')
      place(2.16,2.80,11.01,11.65,'warning')
      place(2.32,2.64,9.73,11.01,'guide',true)
      place(1.26,3.82,9.09,9.73,'warning')
    }
    if(end)hi=b-(cross?2.8:.88)
    else lo=a+(cross?2.8:.88)
  }
  pad(11.17,11.49,lo,hi,'guide')
}

export function roadDetails(w,mats,junctions){
  const gap=(z,p=0)=>junctions.some(([c,d])=>abs(z-c)<d/2+p)
  const rnd=random(40815),iron=w.mat(0x5b5958,.49,.44)
  const edge=w.mat(0x302f2c,.71,.34)
  const cast=(x,z,y,r)=>{
    w.cyl(x,y+.002,z,r+.027,r+.027,.009,edge,36)
    w.cyl(x,y+.008,z,r+.006,r+.01,.009,iron,36)
    w.cyl(x,y+.014,z,r,r,.007,mats.iron,40,PI*rnd())
  }
  for(const s of sides){
    for(let z=-452;z<=452;z+=9){
      if(gap(z,5.6)||abs(z)<26)continue
      const x=s*8.585
      w.box(x,.007,z,.321,.011,.626,iron)
      w.box(x,.014,z,.279,.009,.573,0x202326)
      for(let j=-6;j<=6;j++)w.box(x,.019,z+j*.043,.285,.015,.014,iron)
      for(const e of sides)w.box(x+e*.055,.018,z,.009,.012,.58,iron)
    }
    for(let z=-455+11*s;z<=455;z+=37){
      if(gap(z,8)||abs(z)<27)continue
      cast(s*(7.49+rnd()*.32),z,0,.315)
      cast(s*12.38,z+1.75,.15,.245)
      for(const dz of [-.41,.41])w.box(s*12.77,.152,z+3+dz,.68,.009,.035,0x3e3b35)
      for(const dx of [-.321,.321])w.box(s*12.77+dx,.152,z+3,.035,.009,.795,0x3e3b35)
      w.plane(s*12.77,.159,z+3,.606,.78,mats.hatch,s===1?PI:0,-PI/2)
      for(const n of [-.21,.21]){
        w.box(s*12.77+n,.163,z+3,.052,.008,.123,0x232522)
        w.box(s*12.77+n,.167,z+3,.016,.006,.127,iron)
      }
    }
    // Bitumen repair joints around occasional utility trenches. Use thin,
    // irregular ribbons to keep the silhouette at pedestrian height.
    for(let center=-428;center<430;center+=27+rnd()*39){
      if(gap(center,10)||abs(center)<30)continue
      const x0=1.7+rnd()*4.2,width=.45+rnd()*.43
      for(const z of [center,center+width]){
        surface(w,mats.road,bands(s>0?x0:-8.42,s>0?8.42:-x0,.136),[0,.5,1],(x,t)=>{
          const offset=.008*sin(x*7.9+z)+.009*sin(x*13.7)
          return [x,.0024,z+offset+t*.021,x,t*.05,.21+rnd()*.19]
        },s*6,z)
      }
      surface(w,mats.road,[0,.019],bands(center,center+width,.1),(dx,z)=>
        [s*x0+dx+.008*sin(7.8*z),.0024,z,dx,z,.23],s*x0,center)
    }
  }
}

// A small amount of wind-blown litter accumulates in the drains and close to
// each street tree. The folded midrib has actual geometry to catch the light.
export function windfall(w,trees){
  const rng=random(287109),material=new T.MeshStandardMaterial({
    name:'ケヤキの落葉',side:T.DoubleSide,vertexColors:true,roughness:.86
  })
  const palette=[0x64452d,0x83603a,0x97824e,0x9a7534,0x8c863a,0x747529,0x87733f]
  for(const [tx,tz] of trees){
    if(rng()<.23||abs(tx)>11||abs(tz)>426)continue
    const s=Math.sign(tx),pos=[],rgb=[],ix=[]
    const count=10+rng()*14
    for(let i=0;i<count;i++){
      const gutter=rng()<.62,x=gutter?s*(8.49+rng()*.242):tx+s*(rng()-.41)*2
      const z=tz+(rng()+rng()-1)*4.5
      const y=gutter?.007:.155
      const color=new T.Color(palette[Math.floor(rng()*palette.length)])
      const a=rng()*PI*2,size=.049+.066*rng(),k=pos.length/3
      for(const [u,v,h,l] of [[0,-.56,.013,.68],[-.22,-.07,0,.84],[0,0,.008,.97],
          [.17,-.16,.004,.59],[.136,.23,.003,.78],[0,.51,.013,.93],[-.153,.19,.002,.58]]){
        pos.push((x-tx)+size*(u*cos(a)-v*sin(a)),y+h,(z-tz)+size*(v*cos(a)+u*sin(a)))
        rgb.push(color.r*l,color.g*l,color.b*l)
      }
      ix.push(k,k+1,k+2,k,k+2,k+3,k+1,k+6,k+2,k+3,k+2,k+4,k+2,k+6,k+5,k+2,k+5,k+4)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setIndex(ix);geo.computeVertexNormals()
    w.add(geo,material,tx,0,tz)
  }
}
