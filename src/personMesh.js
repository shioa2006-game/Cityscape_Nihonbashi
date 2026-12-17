import * as T from 'three'
import {paint,random,PI,sides} from './world.js'
import portraits from '../assets/personFace.png'

const {sin,cos,exp,sqrt,pow}=Math, TAU=2*PI
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const shade=(color,scale)=>new T.Color(color).multiplyScalar(scale)
const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))
const gauss=(x,width)=>exp(-x*x/(width*width))
const smooth=T.MathUtils.smoothstep

// A single walker's UVs reference the four individual faces to the left and
// material swatches to the right. R, G, B of ORM are occlusion, roughness, metal.
export async function personMaterial(){
  const face=new Image()
  face.src=portraits
  await face.decode()
  const rnd=random(7019)
  const map=paint(2048,1024,c=>{
    c.fillStyle='#fff'
    c.fillRect(0,0,2048,1024)
    c.drawImage(face,0,0,1024,1024)
    // 512px patches, top left woven cotton, top right hair, bottom left wool,
    // bottom right leather. Use a small blank part for vertex-colored accents.
    for(let i=0;i<4;i++){
      const ox=1024+512*(i%2),oy=512*(i>>1)
      const d=c.createImageData(512,512)
      let k=0
      for(let y=0;y<512;y++)for(let x=0;x<512;x++){
        const twill=sin((x+y)*1.54)*sin((x-y)*.82)*12
        const weave=((x%3===0)?-11:4)+(y%2?-4:4)
        const u=x+.87*sin(y*.05+x*.04)+2.8*sin(y*.018+x*.002)
        const hair=188+31*sin(u*.61)+22*cos(u*.743)+18*sin(u*2.728)+12*sin(y*.029+u*.016)+9*cos(u*.241)
        const leather=218+6*sin(1.837*x+sin(.22*y))+4*cos(.91*y+sin(x))
        const body=i===1?hair:i===2?220+twill+weave*.6:i===3?leather:232+weave
        const v=(i===3&&x>470&&y>470)?255:body+(rnd()-.5)*(i===3?48:28)
        d.data[k++]=v;d.data[k++]=v;d.data[k++]=v;d.data[k++]=255
      }
      c.putImageData(d,ox,oy)
      if(i===0||i===2){
        // Bias-cut creases, concentrated along articulated cuffs, knees and hem.
        c.save()
        c.beginPath();c.rect(ox,oy,512,512);c.clip()
        for(let j=0;j<42;j++){
          const x=ox+rnd()*512,y=oy+(j<12?399+rnd()*100:80+rnd()*393)
          const r=18+112*rnd()
          c.save();c.translate(x,y);c.rotate((rnd()-.5)*1.06);c.scale(r,r*(.014+.048*rnd()))
          const gradient=c.createRadialGradient(0,0,.03,0,0,1)
          gradient.addColorStop(0,'#38282024');gradient.addColorStop(1,'#3f3f3f00')
          c.fillStyle=gradient;c.fillRect(-1,-1,2,2);c.restore()
        }
        c.restore()
      }
    }
  })
  const orm=paint(128,64,c=>{
    for(const [x,y,b,h,r,m] of [[0,0,64,64,151,0],[64,0,32,32,190,0],[96,0,32,32,169,0],
      [64,32,32,32,217,0],[96,32,32,124,0],[124,60,4,4,190,0],[126,62,2,2,76,202]]){
      c.fillStyle='rgb(255,'+r+','+m+')'
      c.fillRect(x,y,b,h)
    }
  })
  orm.colorSpace=T.NoColorSpace
  const material=new T.MeshStandardMaterial({vertexColors:true,map,roughness:1,metalness:1,roughnessMap:orm,metalnessMap:orm,side:T.DoubleSide})
  material.name='通行人・織物と革'
  return material
}

function uv(style,u,v){
  if(style==='skin')return [u*.5,1-v]
  if(style==='metal')return [.994,.0117]
  if(style===undefined)return [.977,.033]
  const i=style==='hair'?1:style==='suit'?2:style==='leather'?3:0
  const span=i===3?.86:.95
  return [.505+(i%2+u*span)*.25,1-(.01+(i>>1)+v*span)*.5]
}

// Construct a single skinned surface including garment layers. All dimensions
// are metres. The character faces +Z in the bind pose. Independent bone weights
// at cuffs and knees keep detail attached to the moving clothes.
export function personMesh(seed,material,detail=true){
  const rnd=random(seed),pick=a=>a[Math.floor(a.length*rnd())]
  const lady=rnd()<.485,fit=(lady?.84:.978)+.034*cos(seed)
  const suit=rnd()<(lady?.5:.81)
  const bag=rnd()<.63?pick(sides):0
  const scale=(lady?.905:.96)+rnd()*.071
  const faceId=(lady?0:2)+Math.floor(rnd()*2)
  const skin=[0xf1bb9b,0xe2b299,0xd4a383,0xd39b79][faceId]
  const hair=pick([0x332b28,0x2d2826,0x373237,0x433229,0x282325,0x3e2b25])
  const cloth=pick(suit?(lady?[0x3c4050,0xc9b395,0xa6a4a1,0xece8d7,0x313141,0x836967]:
    [0x383e48,0x2a3243,0x404345,0x303444,0x263448,0x4f5057,0x4c4443]):
    [0x78655b,0xc3af96,0x957156,0x5d6259,0xc3a58b,0x606374,0xbfa19e,0xdad2c1,0xc8d1dd])
  const shirt=pick([0xfffaf2,0xdce8f4,0xfffffb,0xedefee,0xeee8d7])
  const pant=suit&&!lady&&rnd()<.82?cloth:pick([0x3a3941,0x25262f,0x4c4c53,0x454a56,0x51433e,0x3c4856])
  const shoe=pick([0x36271f,0x241f23,0x232226,0x573f2f])
  const bagTone=pick([0x392820,0x332e2c,0x292c31,0x232428,0x835439,0xb89565])
  const tie=pick([0x5f2941,0x313e68,0x2d4257,0x394951,0x683b38])
  const accent=pick([0xaaa598,0xaa8667,0x999ea0])
  const wavy=pick([0,1,2,3])
  const backpack=bag===0&&seed%3!==1
  const glasses=rnd()<(lady?.1:.32)
  const skirt=lady&&rnd()<.38
  const umbrella=(!suit&&lady&&bag!==0&&rnd()<.18)
  const trainers=!suit&&rnd()<.65
  const tt=rnd()*4, stride=1.214+rnd()*.108, phase=rnd()
  const bones=[],bind=[]
  function bone(parent,x,y,z){
    const joint=new T.Bone(),loc=vec(x,y,z)
    joint.name='joint_'+bones.length
    joint.position.copy(loc)
    if(parent!==null){joint.position.sub(bind[parent]);bones[parent].add(joint)}
    bind.push(loc);bones.push(joint)
    return bones.length-1
  }
  const pelvis=bone(null,0,.91,0)
  const spine=bone(pelvis,0,1.103,0)
  const neck=bone(spine,0,1.473,.019)
  const limbs=[]
  const positions=[],colors=[],uvs=[],indices=[],joints=[],weights=[]
  function add(x,y,z,col,a,b=a,f=0,style,u,v){
    const i=positions.length/3
    if(a===neck)y+=lady?.024:.013
    positions.push(x,y,z);colors.push(col.r,col.g,col.b)
    const coord=uv(style,u,v)
    uvs.push(coord[0],coord[1])
    joints.push(a,b,0,0);weights.push(1-f,f,0,0)
    return i
  }
  function rect(a,b,c,d){
    indices.push(a,b,c,c,b,d)
  }
  // Shape from elliptical horizontal sections. Row values are height, width,
  // depth, centre Z, weight on the second bone, X offset and optional shade.
  function form(x,rows,colour,a,b=a,n=14,style,wrinkles=0){
    n=detail?n:Math.max(5,Math.floor(n*.58))
    const col=new T.Color(colour),start=positions.length/3
    const lo=rows[0][0],hi=rows[rows.length-1][0]
    for(let i=0;i<rows.length;i++){
      const [y,w,d,z=0,f=0,dx=0,shade=1]=rows[i]
      const v=(y-lo)/(hi-lo)
      for(let j=0;j<=n;j++){
        const t=j*TAU/n-PI
        const crease=.048*sin(77*y+3*sin(t*2+tt))*(gauss(y-.49,.063)+gauss(y-1.069,.077)+gauss(y-.178,.076))
        const fold=wrinkles*(.014*sin(t*5.0+tt+y*4)+.022*sin(7*t+tt-y*4)+.022*sin(t*3+6*y+tt)+.014*sin(30*y+6*sin(t))+crease)
        const ao=clamp(.948+fold*1.73+.038*cos(2*t),.58,1.075)
        const p=add(x+dx+w*(1+fold)*sin(t),y,z+d*(1+fold)*cos(t),
          col.clone().multiplyScalar(ao*shade),a,b,f,style,j/n,1-v)
        if(i&&j)rect(p-n-2,p-n-1,p-1,p)
      }
    }
    const end=start+(n+1)*(rows.length-1)
    for(let j=1;j<n-1;j++)indices.push(start,start+j+1,start+j,end,end+j,end+j+1)
  }
  function oval(x,y,z,w,h,d,col,id,n=10,style){
    const steps=detail?6:4
    const rows=[]
    for(let i=0;i<=steps;i++){
      const t=PI*(i/steps-.5)
      rows.push([y+sin(t)*h,.00003+cos(t)*w,.00003+cos(t)*d,z])
    }
    form(x,rows,col,id,id,n,style)
  }
  function sheet(p,col,id,style){
    const c=new T.Color(col)
    const ids=p.map(([x,y,z],i)=>add(x,y,z,c,id,id,0,style,(i===1||i===2)?1:0,(i<2)?0:1))
    for(let i=1;i<ids.length-1;i++){
      indices.push(ids[0],ids[i],ids[i+1])
    }
  }
  // Tubular seam, shoelace, piping or accessory following a polyline.
  function cord(path,r,col,id,style,n=5){
    const points=path.map(v=>vec(...v))
    const c=new T.Color(col)
    let normal=vec(1,0,0)
    for(let i=0;i<path.length;i++){
      const p=points[i]
      const axis=(points[i+1]||p).clone().sub(points[i-1]||p).normalize()
      if(Math.abs(normal.dot(axis))>.99)normal=vec(0,1,0)
      normal.addScaledVector(axis,-normal.dot(axis)).normalize()
      const other=axis.clone().cross(normal)
      const radius=Array.isArray(r)?r[i]:r
      for(let j=0;j<=n;j++){
        const t=j*TAU/n
        const q=p.clone().addScaledVector(normal,cos(t)*radius).addScaledVector(other,sin(t)*radius)
        const a=add(q.x,q.y,q.z,c,id,id,0,style,j/n,i/(path.length-1))
        if(i&&j)rect(a-n-2,a-n-1,a-1,a)
      }
    }
  }
  function torso(){
    const a=fit, waist=(lady?.148:.156)*a
    form(0,[[.817,.079,.056,-.009],[.846,.131,.083,-.009],[.882,.147,.101,-.009],[.931,.15,.108,-.012],[1.014,.129,.095]],pant,pelvis,pelvis,16,'suit')
    const hem=suit?(lady?.878:.867):.902
    const hip=Math.max(.188,.201*a)
    form(0,[[hem,hip,.157,-.002,0,0,.74],[hem+.009,hip,.155,-.002],
      [.945,hip-.006,.147,-.003,.08],[.982,.186*a,.136,0,.13],
      [1.004,.173*a,.126,-.001,.19],[1.035,.172*a,.124,-.003,.23],
      [1.058,.175*a,.125,-.001,.26],[1.098,waist,.115,.003,.47],
      [1.153,waist+.006,.119,.008,.75],[1.208,.179*a,.123,.009,.89],
      [1.245,.189*a,.127,.012,.95],[1.29,.196*a,.128,.013,1],
      [1.343,.207*a,.117,.006,1],[1.39,.212*a,.095,.0,1],
      [1.411,.177*a,.086,0,1],[1.435,.102,.079,.001,1],
      [1.444,.063,.067,.008,1]],cloth,pelvis,spine,28,suit?'suit':'cotton',.75)
    form(0,[[1.383,.074,.069,.006],[1.445,.061,.051,.005,0,0,.81],
      [1.493,.049,.049,.018,.24,0,.62],[1.559,.053,.06,.019,1]],skin,spine,neck,17)
    if(suit){
      // Shirt, collar, lapels, tie knot and breast pocket.
      const lapel=shade(cloth,1.2)
      const middle=lady?1.233:1.154
      form(0,[[1.402,.074,.088,.007],[1.432,.08,.083,.008],[1.458,.069,.065,.012]],shirt,spine,spine,18,'cotton')
      sheet([[-.071,1.434,.091],[-.046,1.321,.145],[.046,1.321,.145],[.071,1.434,.091]],shirt,spine,'cotton')
      sheet([[-.046,1.321,.145],[-.03,1.266,.149],[.03,1.266,.149],[.046,1.321,.145]],shirt,spine,'cotton')
      sheet([[-.03,1.266,.149],[0,middle,.138],[.03,1.266,.149]],shirt,spine,'cotton')
      for(const s of sides){
        sheet([[s*.059,1.456,.066],[s*.074,1.413,.107],[s*.044,1.361,.14],[s*.006,1.428,.102]],shade(shirt,.85),spine,'cotton')
        sheet([[s*.065,1.449,.066],[s*.132,1.397,.091],[s*.103,1.367,.125],[s*.052,1.369,.144]],lapel,spine,'suit')
        sheet([[s*.052,1.375,.144],[s*.126,1.355,.122],[s*.084,1.281,.148],[s*.031,1.281,.153]],lapel,spine,'suit')
        sheet([[s*.031,1.281,.153],[s*.084,1.281,.148],[0,middle-.054,.135],[0,middle,.143]],lapel,spine,'suit')
        if(detail){
          cord([[s*.065,1.449,.066],[s*.052,1.375,.144],[s*.031,1.281,.154],[0,middle,.144]],.0016,shade(cloth,.61),spine)
          sheet([[s*.056,1.012,.131],[s*.144,1.023,.089],[s*.145,.994,.089],[s*.057,.984,.135]],lapel,pelvis)
          cord([[s*.056,.984,.135],[s*.108,.993,.113],[s*.144,.994,.089]],.0018,shade(cloth,.45),pelvis)
        }
      }
      if(!lady){
        sheet([[-.022,1.429,.108],[-.011,1.389,.132],[.011,1.389,.132],[.022,1.429,.108]],tie,spine)
        sheet([[-.011,1.389,.132],[-.016,1.32,.149],[.016,1.32,.149],[.011,1.389,.132]],tie,spine)
        sheet([[-.016,1.32,.149],[-.023,1.262,.155],[.023,1.262,.155],[.016,1.32,.149]],tie,spine)
        sheet([[-.023,1.262,.155],[0,1.154,.144],[.023,1.262,.155]],tie,spine)
      }
      for(let j=0;j<2;j++)oval(-.008,1.115-.074*j,.132,.0068,.0068,.0045,0x1b1b20,spine,8)
      if(detail)cord([[.013,.878,.138],[.007,.992,.126],[.008,1.127,.126]],.0023,shade(cloth,.47),pelvis)
    }else{
      form(0,[[1.409,.084,.082,.008],[1.43,.092,.077,.013],[1.444,.078,.073,.014],
        [1.471,.077,.069,.009]],shade(cloth,.91),spine,spine,19,'cotton',1.2)
      if(detail)form(0,[[hem-.016,.183*a,.142,-.007],[hem-.009,.195*a,.154,-.007],[hem+.014,.198*a,.156,-.007]],shade(cloth,.82),pelvis,pelvis,28,'suit',.67)
    }
    if(backpack){
      const strap=shade(bagTone,.63)
      // Soft, gusseted daypack. Straps lie on the sloping shoulders.
      form(0,[[.984,.111,.052,-.148],[1.01,.148,.078,-.158],
        [1.084,.152,.084,-.167],[1.274,.146,.079,-.153],[1.35,.138,.07,-.142],
        [1.394,.112,.052,-.12],[1.41,.086,.036,-.096]],bagTone,spine,spine,19,'suit',.9)
      form(0,[[1.031,.098,.044,-.216],[1.058,.124,.049,-.223],[1.153,.122,.047,-.218],[1.18,.096,.038,-.208]],strap,spine,spine,15,'leather')
      for(const s of sides){
        form(s*.141*a,[[1.176,.015,.019,.074,0,-s*.011],[1.31,.023,.019,.117,0,-s*.015],
          [1.389,.023,.019,.09],[1.426,.021,.028,.053,0,-s*.009],[1.436,.022,.074,-.003,0,-s*.011]],strap,spine,spine,9,'suit')
        if(detail){
          cord([[s*.12,1.084,-.221],[s*.113,1.316,-.191],[s*.093,1.37,-.169],[0,1.391,-.164]],.004,accent,spine,'metal')
          cord([[s*.13*a,1.204,.075],[s*.169*a,1.164,.048],[s*.175*a,1.121,-.026],[s*.139*a,1.058,-.146]],.012,strap,spine)
        }
      }
    }
  }

  function head(){
    // Horizontal sections measured from the chin up. Sculpt a complete cranium
    // with cheekbones, brow, nose bridge, eyelid recess and a forward chin.
    const faceWidth=lady?.937:1
    const profile=[
      [1.490,.017,.081,.062],[1.495,.029,.1,.039],[1.505,.045,.104,.009],
      [1.517,.055,.104,-.012],[1.526,.061,.106,-.027],[1.533,.065,.106,-.036],
      [1.54,.067,.105,-.043],[1.546,.069,.106,-.048],[1.549,.069,.107,-.052],
      [1.553,.07,.107,-.055],[1.558,.071,.106,-.06],[1.565,.073,.106,-.065],
      [1.574,.074,.104,-.071],[1.584,.075,.103,-.075],[1.59,.075,.101,-.078],
      [1.599,.074,.101,-.082],[1.61,.074,.102,-.083],[1.621,.075,.105,-.082],
      [1.633,.076,.103,-.081],[1.65,.075,.098,-.078],[1.668,.073,.092,-.075],
      [1.693,.066,.08,-.061],[1.706,.056,.065,-.051],[1.718,.035,.045,-.029],
      [1.723,.01,.019,-.011]]
    const n=detail?52:25
    const col=faceId%2,row=faceId>>1
    for(let i=0;i<profile.length;i++){
      const [y,r,front,back]=profile[i]
      for(let j=0;j<=n;j++){
        let t=(2*j/n-1)*PI
        // More loops over the eyelids and tip of the nose than behind the ears.
        t*=.57+.43*Math.abs(t)/PI
        const s=sin(t),c=cos(t),x=s*r*faceWidth,dx=Math.abs(x)
        const mid=.51*(front+back)
        const shape=c>0?pow(c,.69):c
        let z=mid+shape*(c>0?front-mid:mid-back)
        if(c>0){
          const wing=.009*gauss(dx-.013,.006)*gauss(y-1.555,.006)
          const tip=.018*gauss(x,.011)*gauss(y-1.56,.011)
          const bridge=.009*gauss(x,.009)*gauss(y-1.578,.024)
          const lips=.005*gauss(x,.022)*(gauss(y-1.529,.003)+.87*gauss(y-1.536,.003))
          const cheeks=.0055*gauss(dx-.041,.016)*gauss(y-1.576,.019)
          const orbital=-.007*gauss(dx-.032,.019)*gauss(y-1.602,.012)
          z+=(wing+tip+bridge+lips+cheeks+orbital)*smooth(c,.25,.7)
        }
        const v=clamp((1.652-y)/.162,.034,.973)
        const edge=.365-.144*smooth(v,.705,1)
        let u=.504+clamp(x/(.17*faceWidth),-edge,edge)
        const fade=Math.max(smooth(Math.abs(t),1.08,1.68),1-smooth(y,1.489,1.506))
        const f=1-.11*fade-.135*smooth(y,1.628,1.671)
        const sampleT=T.MathUtils.lerp(v,.526,fade)
        u=T.MathUtils.lerp(u,x<0?.185:.817,fade)
        const p=add(x,y,z,new T.Color(f,f,f),neck,neck,0,'skin',(col+u)/2,(row+sampleT)/2)
        if(i&&j)rect(p-n-2,p-n-1,p-1,p)
      }
    }
    for(const s of sides){
      const ear=s*.074*faceWidth
      oval(ear,1.574,.012,.012,.03,.018,skin,neck,12)
      if(detail){
        oval(ear+s*.01,1.575,.016,.003,.019,.011,shade(skin,.64),neck,9)
        cord([[ear+s*.01,1.555,.009],[ear+s*.012,1.571,-.001],[ear+s*.012,1.595,.007],
          [ear+s*.009,1.596,.023],[ear+s*.01,1.584,.026]],.0028,skin,neck)
        if(lady&&wavy%2===0)oval(ear+s*.011,1.552,.015,.003,.003,.003,accent,neck,8,'metal')
      }
    }
    if(glasses){
      const col=0x443a36
      for(const s of sides){
        const rim=[]
        for(let i=0;i<=20;i++){
          const q=i*TAU/20
          rim.push([s*(.032+.027*pow(Math.abs(cos(q)),.76)*Math.sign(cos(q))),
            1.6+.016*pow(Math.abs(sin(q)),.76)*Math.sign(sin(q)),.111-.008*cos(q)])
        }
        cord(rim,.00155,col,neck,'metal')
        cord([[s*.057,1.608,.104],[s*.07,1.608,.094],[s*.079,1.602,.025],[s*.077,1.589,.002]],.00158,col,neck,'metal')
      }
      cord([[-.007,1.605,.117],[0,1.607,.12],[.007,1.605,.117]],.0015,col,neck,'metal')
    }
    // Sculpted scalp with a variable part, tapered sideburns and a textured
    // surface that follows the roots. The fringe is swept along the hairline.
    const long=lady&&wavy!==2
    const short=!lady&&wavy===2
    const h=short?.122:.129,center=1.618
    const steps=detail?84:29
    const waves=detail?17:9
    for(let i=0;i<=waves;i++)for(let j=0;j<=steps;j++){
      const v=i/waves,t=(j/steps-.5)*TAU
      const s=sin(t),c=cos(t),ft=Math.abs(t)
      const length=smooth(ft,1.19,2.04)
      const part=wavy===0?-.34:wavy===2?.27:.45
      const phi=t+.39*sin(t-part)*v-.18*cos(t*2)*v
      const hairline=1.651+.0021*sin(47*t+tt)+.003*sin(16*t+tt)+.004*sin(5*t+tt)-.025*smooth(ft,.35,.97)-.026*smooth(ft,.89,1.35)
        -.029*gauss(ft-1.18,.139)-.087*length+.008*gauss(t-part,.128)
        -(wavy===1?.028:short?.002:.012)*gauss(t+part,.5)
      const bot=Math.asin(clamp((hairline-center)/h,-.95,.98))
      const angle=bot+v*(PI/2-bot)
      const swell=1+.013*cos(24*phi)+.018*sin(phi*12+v)-.03*gauss(phi-part,.08)
      const r=cos(angle)*swell*(short?.985:1)
      const x=s*.087*faceWidth*r
      const y=center+h*sin(angle)-.008*gauss(phi-part,.086)*(1-v)
      const z=.007+(.110*(c>0?pow(c,.74):c))*r+.003*gauss(v-.5,.3)
      const streaks=(.81+.42*v+.17*cos(36*phi))*(lady?1.32:1)
      const p=add(x,y,z,shade(hair,streaks),neck,neck,0,'hair',clamp(phi/TAU+.5),1-v)
      if(i&&j)rect(p-steps-2,p-steps-1,p-1,p)
    }
    if(long){
      const h=wavy===1?1.35:1.43
      form(0,[[h,.066,.035,-.078],[h+.038,.097,.043,-.078],[1.519,.1,.068,-.05],
        [1.602,.092,.089,-.029],[1.668,.084,.084,-.019],[1.709,.068,.065,-.007]],hair,neck,neck,25,'hair',.9)
      for(const s of sides)for(let k=0;k<(detail?12:4);k++){
        const u=k/(detail?11:3)
        const points=[[s*.035,1.7,.03-.052*u],[s*.072,1.651,.051-.102*u],[s*.077,1.553,.042-.104*u],
          [s*(.085+.007*sin(tt+u*6)),1.491,.045-.112*u],[s*(.094+.008*cos(tt+u*5)),h+.026,.058-.119*u],
          [s*.084,h-.036+.039*u+.014*cos(tt+25*u),.054-.132*u]]
        const curve=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
        const count=detail?12:6
        const path=curve.getPoints(count).map(p=>p.toArray())
        cord(path,path.map((_,i)=>.001+.012*Math.min(1,i/count*3,(1-i/count)*4)),
          shade(hair,1.34+.26*cos(u*9)),neck,'hair',5)
      }
    }else if(lady){
      oval(.001,1.573,-.104,.054,.048,.046,hair,neck,18,'hair')
      cord([[0,1.591,-.083],[0,1.572,-.115],[.014,1.507,-.12],[.02,1.423,-.126],
        [.006,1.368,-.113]],[.03,.037,.042,.029,.007],hair,neck,'hair',11)
    }
  }


  function lowerBody(s,thigh,shin,foot){
    const x=.085*s
    const cuff=lady?.05:.055
    const legTone=skirt?0x514945:pant
    const ankle=skirt?.037:cuff
    form(x,[
      [.089,ankle*.98,ankle*1.26,.002,1,0,.71],[.111,ankle+.004,ankle*1.36,.004,1],
      [.136,ankle-.003,ankle*1.22,0,1],[.152,ankle+.003,ankle*1.26,.002,1],
      [.185,ankle,ankle*1.23,.002,1],[.228,ankle+.005,.067,-.002,1],
      [.319,cuff+.012,.078,-.012,1],[.401,cuff+.013,.074,-.009,1],
      [.445,cuff+.005,.069,-.006,.93],[.46,cuff+.008,.069,.002,.87],
      [.478,cuff+.005,.073,.006,.7],[.493,cuff+.011,.075,.012,.59],
      [.501,cuff+.009,.073,.014,.5],[.52,cuff+.01,.077,.012,.38],
      [.541,cuff+.007,.074,.008,.235],[.555,cuff+.012,.078,.007,.16],
      [.593,cuff+.011,.082,.007,.048],[.681,.076,.091,.006],
      [.746,.077,.092,.001],[.816,.078,.093,-.005,0,-s*.009],
      [.854,.074,.086,-.007,0,-s*.013],[.888,.068,.074,-.007,0,-s*.012],
      [.927,.062,.076,.002,0,-s*.015]],legTone,thigh,shin,16,'suit',skirt?.37:1.04)
    const leather=trainers?0xe6e1d5:shoe
    const sole=shade(leather,.52)
    // Two-part outsole, raised heel, curved toe cap, tongue, lace rows.
    form(x,[[.003,.043,.117,.047],[.009,.049,.133,.053],[.025,.054,.136,.054],
      [.03,.054,.136,.054]],sole,foot,foot,23,'leather')
    form(x,[[.023,.052,.136,.055],[.038,.055,.136,.055],[.058,.054,.122,.055],
      [.064,.053,.103,.049],[.075,.051,.081,.031],[.105,.046,.066,.008],
      [.115,.047,.061,.001]],leather,foot,foot,23,'leather',.18)
    if(detail){
      form(x,[[.002,.042,.042,-.032],[.025,.046,.046,-.032]],sole,foot,foot,13,'leather')
      cord([[x-.044,.056,.102],[x-.031,.063,.123],[x,.065,.128],[x+.031,.063,.123],[x+.044,.056,.102]],.0018,sole,foot)
      if(trainers||!lady)for(let k=0;k<4;k++){
        const y=.077+k*.007,z=.111-k*.009
        cord([[x-.022,y-.003,z],[x,y+.003,z+.002],[x+.022,y-.003,z]],.0023,shade(leather,1.63),foot)
      }
    }
  }
  function armAndHand(s,arm,elbow,palm){
    const ax=s*.232*fit
    const cuff=suit?.814:.791
    const start=positions.length
    form(ax,[[cuff,.04,.046,.013,1,0,.69],[cuff+.009,.046,.052,.013,1],
      [cuff+.029,.045,.048,.011,1],[.862,.045,.05,.009,1],
      [.903,.049,.053,.005,1],[.965,.056,.061,.003,.97],
      [1.016,.059,.063,.001,.93],[1.042,.056,.059,.0,.78],
      [1.057,.058,.061,-.003,.64],[1.067,.056,.058,.0,.5],
      [1.08,.057,.062,.0,.31],[1.095,.056,.059,.002,.18],
      [1.115,.061,.062,.005,.08],[1.226,.062,.069,.003,0,-s*.012],
      [1.313,.065,.074,.005,0,-s*.024],[1.369,.061,.069,.004,0,-s*.038],
      [1.395,.044,.057,.005,0,-s*.042],[1.414,.019,.031,.002,0,-s*.05]],
      cloth,arm,elbow,16,suit?'suit':'cotton',1.13)
    for(let i=start;i<positions.length;i+=3){
      const y=positions[i+1]
      const center=ax-s*.042*smooth(y,1.115,1.414)
      const taper=1-(lady?.145:.043)*smooth(y,.815,.94)
      positions[i]=center+(positions[i]-center)*taper
      positions[i+2]*=taper
      positions[i+1]-=(lady?.017:.009)*smooth(y,1.322,1.415)
    }
    if(suit)form(ax,[[.793,.037,.041,.015],[.821,.039,.045,.013]],shirt,elbow,elbow,11,'cotton')
    if(detail&&suit)for(let i=0;i<3;i++)oval(ax+s*.044,.845+i*.015,-.011,.003,.005,.005,shade(cloth,.48),elbow,6)
    form(ax,[[.738,.022,.039,.019],[.759,.024,.042,.018],[.791,.025,.031,.017],
      [.821,.026,.03,.015]],skin,palm,palm,12)
    for(let f=0;f<4;f++){
      const z=.047-.018*f
      const tip=f===3?.682:f===1?.663:.67
      const bend=bag===s?.035:.019
      cord([[ax,.751,z],[ax+s*.006,.721,z],[ax-s*bend*.32,tip+.024,z],
        [ax-s*bend,tip+.009,z+.001],[ax-s*(bend+.003),tip+.013,z+.001]],
        [.011,.0103,.0092,.0079,.002],skin,palm,undefined,detail?7:5)
    }
    cord([[ax-s*.014,.771,.046],[ax-s*.017,.754,.059],[ax-s*.023,.736,.063],
      [ax-s*.028,.718,.062],[ax-s*.028,.717,.061]],[.014,.014,.012,.01,.001],skin,palm)
    if(bag===s)accessory(s,ax,palm)
  }
  function accessory(s,ax,id){
    const tote=lady||!suit
    const x=ax-s*.012
    if(umbrella){
      cord([[x,.717,.032],[x,.643,.023],[x,.161,.026],[x,.099,.026]],[.012,.012,.012,.005],0x412e26,id)
      form(x,[[.155,.014,.014,.026],[.545,.036,.036,.024],[.585,.041,.041,.024],[.612,.03,.03,.024]],0x414456,id,id,18,'suit',1.2)
      form(x,[[.443,.037,.037,.024],[.469,.037,.037,.024]],0x31323e,id)
      return
    }
    const b=tote?.073:.047,d=tote?.147:.197,base=tote?.258:.329
    const edge=shade(bagTone,.53)
    // A lightly rounded cuboid with two chains and recessed gusset.
    const shape=[[-.75,-1],[.75,-1],[1,-.9],[1,.9],[.75,1],[-.75,1],[-1,.9],[-1,-.9]]
    function pt(i,y,k=1){return [x+shape[i%8][0]*k*b,y,.02+shape[i%8][1]*d]}
    for(let j=0;j<8;j++){
      sheet([pt(j,base),pt(j,.581),pt(j+1,.581),pt(j+1,base)],bagTone,id,'leather')
      sheet([pt(j,.581),pt(j,.595,.86),pt(j+1,.595,.86),pt(j+1,.581)],edge,id,'leather')
      sheet([[x,.594,.02],pt(j+1,.595,.86),pt(j,.595,.86)],edge,id)
      sheet([[x,base,.02],pt(j,base),pt(j+1,base)],edge,id)
    }
    for(const q of sides){
      const X=x+q*b
      if(detail){
        cord([[X,base,.02-d*.91],[X,.583,.02-d*.91],[X,.583,.02+d*.91],[X,base,.02+d*.91],[X,base,.02-d*.91]],.0036,edge,id)
        cord([[X,base+.053,.02-d*.91],[X,.499,.02-d*.91],[X,.499,.02+d*.91],[X,base+.053,.02+d*.91]],.0029,shade(bagTone,1.24),id)
        cord([[X,.492,.02-d*.73],[X,.492,.02+d*.76]],.0024,accent,id,'metal')
        oval(X,.509,.02,.003,.009,.022,accent,id,7,'metal')
      }
      const h=x+q*.01
      cord([[X,.562,-.059],[X,.602,-.06],[h,.685,-.025],[h,.699,-.005],[h,.699,.05],[h,.685,.071],
        [X,.602,.098],[X,.562,.098]],.008,bagTone,id,'leather',7)
      for(const z of [-.059,.098])oval(X,.576,z,.009,.009,.009,accent,id,7,'metal')
    }
  }

  torso()
  head()
  for(const s of sides){
    const x=.085*s
    const thigh=bone(pelvis,x,.91,0),shin=bone(thigh,x,.499,0),foot=bone(shin,x,.076,0)
    const arm=bone(spine,s*.184*fit,1.363,.003),elbow=bone(arm,s*.232*fit,1.067,.001)
    const palm=bone(elbow,s*.232*fit,.792,.013)
    limbs.push({s,thigh,shin,foot,arm,elbow,palm})
    lowerBody(s,thigh,shin,foot)
    armAndHand(s,arm,elbow,palm)
  }
  if(skirt){
    const n=32
    for(let i=0;i<=11;i++)for(let j=0;j<=n;j++){
      const v=i/11,t=(j/n-.5)*TAU
      const d=1-v,frill=1+.021*sin(16*t)
      const x=frill*(.154+.066*d)*sin(t),y=.548+.435*v,z=frill*(.117+.054*d)*cos(t)
      const mix=smooth(sin(t),-.57,.57)
      const bend=d*.85
      const p=add(x,y,z,shade(pant,clamp(.86+.144*cos(16*t)+.08*v)),pelvis,pelvis,0,'suit',j/n,d)
      const k=p*4
      joints[k+1]=limbs[0].thigh;joints[k+2]=limbs[1].thigh
      weights[k]=1-bend;weights[k+1]=bend*(1-mix);weights[k+2]=bend*mix
      if(i&&j)rect(p-n-2,p-n-1,p-1,p)
    }
  }
  const g=new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.computeVertexNormals()
  const body=new T.SkinnedMesh(g,material)
  body.name=lady?'通行人・女性':'通行人・男性'
  body.add(bones[0]);body.bind(new T.Skeleton(bones))
  body.scale.setScalar(scale)
  body.boundingSphere=new T.Sphere(vec(0,.92,0),1.29)
  body.castShadow=true;body.receiveShadow=true
  return {body,bones,limbs,bag,scale,stride,phase,neck,spine,offset:tt,lady}
}
