import * as T from 'three'

// Hand-built coachwork. Each body is lofted between sections in metres.
// The geometry shared between moving instances and still exports is identical.
const {sin,cos,PI,abs,sqrt,max,min,pow}=Math
const {lerp,clamp,smoothstep}=T.MathUtils
const sides=[-1,1], white=0xffffff, ink=0x12161a, black=0x070b0e, bright=0xe2e5e6, pewter=0x9da3a5
const aft=[0,0,1], nose=[0,0,-1], up=[0,1,0], down=[0,-1,0]
const seq=(n,a=0,b=1)=>Array.from({length:n+1},(_,i)=>lerp(a,b,i/n))
const line=(b,p,r,c=ink,m='rubber')=>{for(let k=1;k<p.length;k++)b.line(p[k-1],p[k],r,c,m)}
const grid=(b,u,v,fn,face,tint,material)=>b.panel(v.map(y=>u.map(x=>fn(x,y))),face,tint,material)
const oval=(b,p,scale,c,m='body',n=12)=>b.append(new T.SphereGeometry(1,n,8).scale(...scale),p,c,m)
const hi=(x)=>clamp(x,0,1)
function sample(points,z){
  const i=points.findIndex(q=>q[0]>=z)
  if(i<0)return points.at(-1)[1]
  if(!i)return points[0][1]
  const [a,u]=points[i-1],[b,v]=points[i]
  return lerp(u,v,(z-a)/(b-a))
}

export function coach(builder,plate,tiles,car,detail) {
  const b=builder(tiles,detail),glazing=detail?builder(tiles,true):b
  const {taxi,van,wagon,paint,number,width:w,length:l,axle,radius,height:h}=car
  const estate=taxi||van||wagon
  const profile=van?[1.077,1.121,-2.154,-1.585,2.117,2.198,.757]:
    taxi?[.983,1.032,-1.252,-.473,1.684,1.925,.681]:
    wagon?[.905,.996,-1.273,-.458,1.339,1.998,.661]:
    [.866,.982,-1.204,-.346,.785,1.856,.649]
  const [sill,deck,A,B,C,D,roofWidth]=profile
  const yLip=van?.916:taxi?.833:.719
  const end=van?.997:estate?.975:.908
  const belt=z=>lerp(sill,deck,hi((z-A)/(D-A)))
  const crown=z=>z<A?lerp(yLip,sill,pow(hi((z+l)/(A+l)),.53)):z>D?lerp(deck,end,pow(hi((z-D)/(l-D)),3)):belt(z)
  const floor=.148,r=radius+.04
  // Nose and tail are rounded along two axes, down to the return of the bumper.
  const q=van?.18:taxi?.229:.312,edge=w-q
  const depth=t=>t<0?(van?.255:taxi?.367:.465):estate?.24:.315
  const curve=(x,t)=>depth(t)*(1-sqrt(max(0,1-pow(max(0,(abs(x)-edge)/q),2))))
  const bulge=y=>sample([[.15,-.097],[.2,-.036],[.269,-.012],[.318,-.035],[.421,-.014],[.48,.008],[.529,.002],[.563,-.021],[.706,-.072],[.84,-.123],[1,-.149]],y)
  const face=(x,y,t=-1,offset=0)=>{
    const z=t*(l-depth(t)),u=clamp(x/(w+rebate(y,z)),-.994,.994)
    return [x,y,t*(l-curve(u*w,t)+bulge(y)*(1-smoothstep(abs(u),.66,1))+offset)]
  }
  const roofLedge=w-(van?.048:.089)
  const rebate=(y,z)=>{
    const x=hi((y-floor)/(crown(z)-floor))
    return sample([[0,-.056],[.056,-.015],[.092,-.012],[.14,-.035],[.24,-.024],[.58,-.006],[.728,.001],[.765,-.008],[.818,.003],[.897,-.005],[.95,-.021],[1,roofLedge-w]],x)
  }
  const fender=(z,y)=>{
    const a=abs(abs(z)-axle),dist=Math.hypot(a,max(y-radius,0))
    return (.012*(1-smoothstep(dist,r+.012,r+.03))+.024*(1-smoothstep(dist,r+.021,r+.142)))*(1-smoothstep(y,crown(z)-.14,crown(z)))
  }
  const sideSkin=(s,z,y,off=0)=>[s*(w+rebate(y,z)+fender(z,y)+off),y,z]
  const cut=z=>{
    const d=abs(abs(z)-axle)
    return d<=r+1e-6?radius+sqrt(max(0,r*r-d*d)):floor
  }
  const cy=(x,z)=>crown(z)+(.043+.014*cos(z*2))*(1-x*x)-.018*Math.exp(-170*(abs(x)-.85)**2)
  const zSamples=seq(detail?34:12,-l+depth(-1),l-depth(1)).concat([A,D,B,C])
  for(const s of sides) {
    const center=s*axle
    for(const d of sides)zSamples.push(center+d*(r+.008),center+d*(r+.06),center+d*(r+.142))
    for(const theta of seq(detail?26:10,0,PI))zSamples.push(center+r*cos(theta))
  }
  const Z=[...new Set(zSamples.sort((a,b)=>a-b))]
  const Y=detail?[0,.056,.092,.14,.24,.55,.728,.765,.818,.897,.95,1]:[0,.14,.72,.855,1]
  const X=detail?[-1,-.925,-.85,-.787,-.61,-.24,0,.24,.61,.787,.85,.925,1]:[-1,-.781,0,.781,1]
  for(const s of sides){
    const rows=Z.map(z=>Y.map(t=>{
      const y=max(cut(z)+(crown(z)-cut(z))*t*.02,lerp(floor,crown(z),t))
      return sideSkin(s,z,y)
    }))
    // The fenders need much closer samples than the doors. Compute the
    // tangents directly so the spacing cannot imprint ripples in reflections.
    const surface=(z,y)=>rebate(y,z)+fender(z,y)
    const slope=([x,y,z])=>{
      const dy=.021,dz=.033
      return [s,(surface(z,y-dy)-surface(z,y+dy))/(2*dy),(surface(z-dz,y)-surface(z+dz,y))/(2*dz)]
    }
    b.panel(rows,[s,0,0],paint,'body',slope)
    b.panel(rows.map(row=>[row[0],[row[0][0]-s*.216,row[0][1],row[0][2]]]),down,0x101215,'rubber')
    if(detail)for(const t of sides){
      const arc=seq(32,0,PI).map(a=>sideSkin(s,t*axle+(r+.005)*cos(a),radius+(r+.005)*sin(a),.003))
      arc.unshift(sideSkin(s,t*axle+r+.006,floor))
      arc.push(sideSkin(s,t*axle-r-.006,floor))
      line(b,arc,.012,paint,'body')
    }
    // Position the first station at the end of the deck for a continuous join.
    const noseXs=detail?[-1,-.996,-.981,-.952,-.902,-.84,-.78,-.74,-.65,-.47,0,.47,.65,.74,.78,.84,.902,.952,.981,.996,1]:[-1,-.965,-.881,-.78,-.6,0,.6,.78,.881,.965,1]
    const rim=noseXs.map(u=>{
      const x=u*w
      const z=s*(l-curve(x,s))
      const y=cy(u,z)
      return {u,x,y,z}
    })
    const arcs=Y.map(t=>rim.map(({u,x,y,z})=>{
      const py=lerp(floor,y,t)
      const px=x+u*rebate(lerp(floor,crown(z),t),z)
      return [px,py,z+s*bulge(py)*(1-smoothstep(abs(u),.66,1))]
    }))
    b.panel(arcs,[0,0,s],paint)
    // Bonnet and trunk with sculpted crease lines running from lamps to glass.
    const zs=Z.filter(z=>s<0?z<=A:z>=D).sort((a,b)=>s*(a-b))
    const deckRows=zs.map(z=>rim.map(({u})=>[u*roofLedge,cy(u,z),z]))
    const joint=deckRows.at(-1)
    for(const t of [.39,.73])deckRows.push(joint.map(([x,y,z],k)=>{
      const [u,v,q]=arcs.at(-1)[k]
      return [lerp(x,u,t),lerp(y,v,t)+.022*sin(t*PI)*abs(z-q)/depth(s),lerp(z,q,t)]
    }))
    b.panel([...deckRows,arcs.at(-1)],up,paint)
    b.box([0,.26,s*axle],[w*2-.474,.216,2*r+.116],0x101214,'rubber')
  }
  b.box([0,.382,0],[2*w-.48,.43,2*l-.47],0x17191a,'rubber')
  b.box([0,sill-.125,0],[w*1.795,.247,2*axle-.68],ink,'rubber')

  // Separate curved glazing panels and a physical cabin. A-pillar, rail and
  // window stops use matching coordinates to prevent gaps at the corner seals.
  const H=h-.077
  const heightAt=(x,z)=>H+.038*sin(PI*hi((z-B)/(C-B)))+.056*(1-x*x)
  const roofAt=(u,z)=>[u*(roofWidth+.032*sin(PI*hi((z-B)/(C-B)))),heightAt(u,z),z]
  const canopyEdge=(s,f,t)=>{
    const lo=lerp(A,D,f),hi=lerp(B,C,f)
    return [s*(lerp(roofLedge,roofAt(1,hi)[0],t)+.044*sin(PI*t)),lerp(belt(lo),heightAt(1,hi),t),lerp(lo,hi,t)]
  }
  const wind=(s,u,t)=>{
    const z=s<0?A:D,a=s<0?B:C,Q=canopyEdge(1,s<0?0:1,t)
    return [Q[0]*u,lerp(cy(u,z),heightAt(u,a),t),Q[2]+s*(.035+.033*(1-u*u))*sin(PI*t)]
  }
  const R=seq(detail?10:4,B,C),G=seq(detail?7:3)
  grid(b,X,R,roofAt,up,paint)
  if(detail)grid(b,X,R,(u,z)=>{let [x,y]=roofAt(u,z);return [x,y-.035,z]},down,0x2d3031,'rubber')
  for(const t of sides){
    const pp=t<0?nose:aft
    grid(glazing,t===1?X:X.slice().reverse(),G,(u,a)=>wind(t,u,a),pp,white,t===1?'backlight':'windscreen')
    for(const j of [0,1]){
      line(b,X.map(u=>wind(t,u,j)),j?.026:.034,ink)
      grid(b,X,j?[.935,1]:[0,.061],(u,a)=>{const [x,y,z]=wind(t,u,a);return [x,y+.004,z+t*.002]},pp,ink,'rubber')
    }
    if(detail&&t<0){
      for(const k of sides){
        const base=k<0?-.89:-.02
        line(b,seq(9,base,base+.846).map(u=>{
          const [x,y,z]=wind(t,u,.091+(u-base)*.036)
          return [x,y+.009,z+t*.009]
        }),.014)
        if(t<0)b.line(wind(t,base+.17,.015),wind(t,base+.51,.109),.016)
      }
    }
  }
  for(const s of sides) {
    const normal=[s,0,0], edgeAt=(f,t)=>canopyEdge(s,f,t)
    const center=van?.397:taxi?.39:estate?.405:.44
    const posts=van?[0,.032,center-.03,center+.023,.73,.764,.951,1]:
      taxi?[0,.046,center-.031,center+.02,.739,.772,.94,1]:
      wagon?[0,.054,center-.028,center+.027,.76,.785,.928,1]:
      [0,.051,center-.023,center+.029,.854,.94,.955,1]
    for(let i=0;i<7;i++){
      const a=posts[i],d=posts[i+1],outer=i===0||i===6||(!estate&&i>3)
      const post=i%2===0||outer
      const opaque=post||(van&&i===5)
      const mat=opaque?(outer||van&&i>3?paint:black):white
      const channel=opaque?(mat===black?'rubber':'body'):(i===1?s===1?'offside':'nearside':'rearSide')
      const mesh=opaque?b:glazing
      const F=seq(detail?4:1,s>0?d:a,s>0?a:d)
      grid(mesh,F,G,edgeAt,normal,mat,channel)
      if(opaque&&detail)grid(b,F,G,edgeAt,[-s,0,0],ink,'rubber')
      if(detail&&!opaque) for(const f of [a,d])line(b,G.map(v=>edgeAt(f,v)),.025)
    }
    for(const f of [0,1])line(b,G.map(t=>edgeAt(f,t)),.045,paint,'body')
    const F=seq(detail?24:6)
    for(const t of [0,1]){
      line(b,F.map(f=>edgeAt(f,t)),t?.067:.023,t?paint:ink,t?'body':'rubber')
      if(detail||t===0){
        line(b,F.map(f=>edgeAt(f,t?.918:.024)),t?.025:.016,ink)
        line(b,F.map(f=>edgeAt(f,t?.942:.004)),t?.013:.015,bright,'metal')
      }
    }
    if(detail){
      // Sculpted character lines, flush handles and a recessed rocker panel.
      const z1=lerp(A,D,posts[1]),z2=lerp(A,D,center),z3=lerp(A,D,estate?.76:.826)
      for(const [z,delta] of [[z1,.041],[z2,-.068],[z3,-.382]]){
        const seam=seq(18,0,1).map(u=>{
          const q=z+delta*(1-smoothstep(u,.16,.87))
          const y=max(cut(q)+.012,lerp(.216,belt(q),u))
          return sideSkin(s,q,y,.002)
        })
        line(b,seam,.0065,black)
      }
      for(const z of [z2-.177,van?z2+.155:z3-.21]){
        const point=sideSkin(s,z,belt(z)-.104)
        oval(b,point,[.019,.036,.111],ink,'rubber')
        oval(b,[point[0]+s*.019,point[1]+.006,z],[.019,.019,.096],van?ink:bright,'metal')
      }
      const bottom=seq(16,-axle+r+.044,axle-r-.044)
      line(b,bottom.map(z=>sideSkin(s,z,.215,.012)),.043,paint,'body')
      line(b,bottom.map(z=>sideSkin(s,z,.195,.012)),.014,bright,'metal')
      line(b,seq(20,-l+depth(-1),A).map(z=>[s*roofLedge*.85,cy(.85,z)+.001,z]),.006,ink)
      line(b,seq(24,A,D).map(z=>sideSkin(s,z,belt(z)-.196,.004)),.009,paint,'body')
      if(van)line(b,[sideSkin(s,z3,.827,.011),sideSkin(s,D,.827,.011)],.025)
    }
    const mirrorZ=A+(van?.356:.411)
    b.line([s*(roofLedge-.006),sill+.046,mirrorZ],[s*(w+.053),sill+.092,mirrorZ],.052,ink)
    if(detail)oval(b,[s*(w+.093),sill+.137,mirrorZ],[.128,.069,.098],paint)
    else b.box([s*(w+.093),sill+.137,mirrorZ],[.217,.119,.173],paint)
    if(detail){
      oval(b,[s*(w+.095),sill+.137,mirrorZ+.041],[.122,.066,.062],ink,'rubber')
      oval(b,[s*(w+.096),sill+.138,mirrorZ+.074],[.106,.054,.038],0xabbcc5,'glass')
      b.line([s*(w+.213),sill+.13,mirrorZ-.032],[s*(w+.178),sill+.126,mirrorZ-.077],.012,white,'amber')
    }
    if(taxi){
      const gold=0xdec095
      const z=lerp(A,D,.195)
      const badge=sideSkin(s,z,.588,.014)
      b.sign(badge,normal,.428,.177,'door')
      const points=seq(21,-axle+r+.036,axle-r-.036)
      for(const y of [.312,.332])line(b,points.map(z=>sideSkin(s,z,y,.006)),y===.312?.006:.015,gold,'metal')
      b.sign(sideSkin(s,.473,.581,.011),normal,.512,.155,'taxiSide')
    }
  }
  if(detail) interior(b,car,A,B,C,D,sill,deck)
  if(taxi){
    const z=.032
    b.box([0,h+.061,z],[.375,.139,.136],0xfff7dc,'body',.052)
    b.box([0,h+.005,z],[.431,.059,.187],ink,'rubber',.024)
    for(const s of sides)b.sign([0,h+.08,z+s*.069],[0,0,s],.296,.097,'taxi')
    grid(b,[-.44,-.793],[.078,.221],(u,t)=>{const [x,y,z]=wind(-1,u,t);return [x,y+.008,z-.007]},nose,white,'empty')
  }
  if(estate){
    b.box([0,H+.011,C+.035],[roofWidth*2+.041,.089,.135],paint,'body',.034)
    b.box([0,H-.017,C+.104],[.464,.028,.023],white,'red')
    if(van||taxi)for(const side of sides){
      const pos=(x,y)=>{const [px,py,pz]=wind(1,side*x,y);return [px+.013*side,py,pz+.019]}
      const rearV=seq(detail?12:4,.055,.782)
      grid(b,[.862,1],rearV,pos,aft,0x760917,'body')
      for(const x of [.889,.981])line(b,rearV.map(t=>pos(x,t)),.024,white,'red')
    }
  }else if(detail){
    oval(b,[0,h+.029,C-.258],[.035,.047,.101],paint)
  }
  fascia(b,plate,car,detail,face,yLip,end)
  return [b.data(),detail?glazing.data():null]
}


// Driver, upholstery and trim are real objects behind the glass at close range.
// A closed interior lets the windscreen and the door glass reflect independently.
function interior(b,car,A,B,C,D,sill,deck) {
  const {width:w,height:h,van,taxi}=car
  const seat=van?0x363b43:taxi?0x31373a:0x454241
  const z=B+.516,y=h-.287
  const dash=0x21262a
  b.box([0,sill-.084,A+.239],[w*1.637,.175,.459],dash,'rubber',.057)
  b.box([0,deck-.11,D-.112],[w*1.56,.212,.527],dash,'rubber',.025)
  b.box([0,h-.183,B-.022],[.22,.074,.039],ink,'rubber',.02)
  b.line([0,h-.188,B],[0,h-.032,B+.058],.023)
  const driver=.397
  for(const s of sides){
    const px=s*driver
    b.box([px,sill-.044,z],[.544,.486,.173],seat,'rubber',.078)
    b.box([px,y-.048,z+.042],[.26,.197,.165],seat,'rubber',.058)
    for(const d of sides)b.line([px+d*.073,sill+.078,z+.042],[px+d*.073,y-.075,z+.042],.016,pewter,'metal')
    if(!van)b.box([px,deck+.085,C-.086],[.277,.181,.146],seat,'rubber',.069)
  }
  const arm=0x283039,skin=0x805d4e
  const head=[driver,y,z-.151]
  oval(b,head,[.09,.122,.098],skin,'rubber',14)
  oval(b,[driver,y+.058,z-.134],[.098,.088,.104],0x262322,'rubber',14)
  oval(b,[driver,y+.008,z-.09],[.09,.102,.072],0x262322,'rubber')
  oval(b,[driver,y-.017,z-.245],[.017,.025,.022],skin,'rubber')
  oval(b,[driver,y-.055,z-.236],[.022,.003,.009],0x56342b,'rubber')
  oval(b,[driver,y-.121,z-.143],[.06,.089,.062],skin,'rubber')
  oval(b,[driver,y-.329,z-.152],[.211,.239,.122],arm,'rubber')
  const wheel=z-.608
  const g=new T.TorusGeometry(.166,.017,6,24).rotateX(-.438)
  b.append(g,[driver,sill+.032,wheel],ink,'rubber')
  oval(b,[driver,sill+.032,wheel],[.081,.059,.052],ink,'rubber')
  b.line([driver-.166,sill+.05,wheel],[driver+.166,sill+.05,wheel],.028,ink)
  for(const k of sides){
    oval(b,[driver+.038*k,y+.013,z-.236],[.012,.006,.009],ink,'rubber',7)
    oval(b,[driver+.036*k,y+.03,z-.237],[.02,.005,.008],0x302420,'rubber',6)
    oval(b,[driver+.091*k,y,z-.135],[.013,.026,.021],skin,'rubber',7)
    b.line([driver+.075*k,y-.146,z-.221],[driver,y-.252,z-.275],.026,0x929594)
    const a=[driver+.174*k,y-.251,z-.165],joint=[driver+.199*k,sill-.122,z-.359],hand=[driver+.157*k,sill+.079,wheel-.01]
    b.line(a,joint,.084,arm);b.line(joint,hand,.074,arm)
    oval(b,hand,[.039,.052,.045],skin,'rubber',8)
  }
}

function fascia(b,plate,car,detail,face,yLip,end){
  const {taxi,van,width:w,length:l,number}=car
  const upright=van||taxi
  const top=yLip-.055
  if(!detail){
    const grille=(u,v)=>face(u*(upright?.461:.392),lerp(.268,top,v),-1,.041)
    grid(b,seq(4,-1,1),seq(4),grille,nose,ink,'metal')
    line(b,seq(4,-1,1).map(x=>grille(x,.99)),.028,bright,'metal')
    for(const s of sides){
      const x=seq(6,.389,w-.07)
      grid(b,x,[0,1],(u,v)=>face(s*u,top-.103+v*.076+.085*u,-1,.056),nose,white,'lamp')
      grid(b,x,[0,1],(u,v)=>face(s*u,end-.291+v*.091+.147*u,1,.057),aft,white,'red')
    }
    plate(b,-l-.051,.434,number)
    plate(b,l+.022,end-.338,number)
    return
  }
  const radiator=(t,coords,x,y,offset=0)=>face(lerp(-coords[1],coords[1],x)*lerp(coords[2],1,y),lerp(coords[0],coords[3],y),t,offset)
  function frame(c,offset,colour,thick){
    const point=(x,y)=>radiator(-1,c,x,y,offset+.009)
    const rows=seq(10)
    grid(b,seq(10),rows,(x,y)=>radiator(-1,c,x,y,offset),nose,black,'rubber')
    for(const k of [0,1]){
      line(b,rows.map(y=>point(k,y)),thick,colour,'metal')
      line(b,rows.map(x=>point(x,k)),thick,colour,'metal')
    }
    if(detail){
      const n=upright?10:6
      for(let i=1;i<n;i++)line(b,seq(6).map(x=>point(x,i/n)),.011,upright?pewter:0x525b62,'metal')
      for(const x of [.1,.25,.41,.59,.75,.9])line(b,rows.map(y=>point(x,y)),.006,0x242a32,'body')
    }
  }
  frame([upright?.483:.538,upright?.423:.397,upright?.968:.74,top],.026,bright,.021)
  frame([.213,upright?.50:.469,1.145,.421],.031,0x292d2e,.016)
  line(b,seq(22,-w*.849,w*.849).map(x=>face(x,.192,-1,.048)),.035,ink)
  const badgeY=top-(upright?.101:.058),badge=face(0,badgeY,-1,.064)
  oval(b,badge,[.072,.047,.018],bright,'metal',16)
  oval(b,[0,badgeY,badge[2]-.011],[.06,.039,.011],0x293943,'glass')
  b.line([-.045,badgeY,badge[2]-.022],[.045,badgeY,badge[2]-.022],.009,bright,'metal')
  for(const s of sides){
    // Wrap the lamps around the front quarter panels. Each has a separate
    // projector, dark reflector well, marker, DRL and chrome eyebrow.
    const lamp=(u,v,off=0)=>{
      const x=lerp(upright?.433:.389,w-.062,u)
      const y=lerp(top-.128,top+.019,v)+pow(u,1.7)*.063+v*.043*sin(u*PI)
      return face(s*x,y,-1,.035+off)
    }
    const steps=seq(19)
    grid(b,steps,seq(5),lamp,nose,0x28313b,'metal')
    for(const v of [0,1]){
      grid(b,steps,[-.066,0],(u,d)=>lamp(u,v,d),v?up:down,ink,'rubber')
      line(b,steps.map(u=>lamp(u,v,.011)),v?.011:.008,bright,'metal')
    }
    line(b,steps.map(u=>lamp(u,.165+.424*pow(u,5),.015)),.014,white,'lamp')
    line(b,seq(7,.838,.967).map(u=>lamp(u,.748,.013)),.024,white,'amber')
    for(const u of [.236,.564]){
      const [x,y,z]=lamp(u,.581,.011)
      oval(b,[x,y,z],[.067,.053,.023],pewter,'metal')
      oval(b,[x,y,z-.006],[.053,.045,.021],0x324454,'glass')
      oval(b,[x,y,z-.013],[.034,.029,.017],white,'lamp')
      if(detail)for(const n of [-1,1])b.line([x+.049*n,y-.019,z-.037],[x+.049*n,y+.031,z-.037],.006,bright,'metal')
    }
    const opening=(u,v)=>face(s*lerp(.538+.068*(1-v),w-.114,u),lerp(.251+.044*u,.426-.015*u,v),-1,.039)
    grid(b,seq(8),seq(4),opening,nose,ink,'rubber')
    line(b,steps.map(u=>opening(u,.067)),.017,pewter,'metal')
    if(upright)oval(b,opening(.51,.521),[.047,.047,.039],white,'lamp')
    else line(b,seq(6,.18,.84).map(u=>opening(u,.426)),.021,white,'lamp')

    const taillight=(u,v,off=0)=>face(s*lerp(.365,w-.034,u),end-.268+v*(.094+u*.047)+.103*u,1,.032+off)
    grid(b,steps,seq(4),taillight,aft,0x851024,'body')
    for(const v of [0,1])grid(b,steps,[-.069,0],(u,d)=>taillight(u,v,d),v?up:down,0x671122,'body')
    for(const v of [.176,.776])line(b,steps.map(u=>taillight(u,v,.009)),.021,white,'red')
    line(b,seq(9,.096,.61).map(u=>taillight(u,.465,.008)),.014,bright,'metal')
    line(b,seq(7,.69,.852).map(u=>taillight(u,.477,.008)),.015,white,'amber')
    if(detail){
      line(b,seq(9,.498,.71).map(x=>face(s*x,.372,1,.024)),.027,white,'red')
      line(b,seq(12,.264,end-.235).map(y=>face(s*.358,y,1,.011)),.006,ink)
      const spot=face(s*.602,.226,1,.031)
      oval(b,spot,[.091,.039,.064],bright,'metal')
      oval(b,[spot[0],spot[1],spot[2]+.047],[.081,.031,.022],ink,'rubber')
    }
  }
  line(b,seq(20,-.397,.397).map(x=>face(x,end-.209,1,.051)),.022,bright,'metal')
  const [x,y,z]=face(0,end-.118,1,.04)
  oval(b,[x,y,z],[.065,.041,.012],bright,'metal')
  oval(b,[x,y,z+.009],[.051,.029,.013],ink,'glass')
  line(b,seq(20,-.722,.722).map(x=>face(x,.165,1,.017)),.059,ink)
  plate(b,-l-.051,.434,number)
  plate(b,l+.022,end-.338,number)
}

export function rollingStock(builder,tiles,detailed,bus) {
  const b=builder(tiles,detailed),n=detailed?36:14
  const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-PI/2)
  const disc=(x,r,d,col,m='metal')=>b.append(new T.CylinderGeometry(r,r,d,n),[x,0,0],col,m,rot)
  const band=(profile,col,m)=>b.append(new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),n),[0,0,0],col,m,rot)
  const dark=0x28292a
  if(!detailed){
    disc(0,1,.612,dark,'rubber')
    disc(.31,.62,.04,pewter)
    disc(.338,.543,.02,0x4a4c4d)
    for(let j=0;j<5;j++){
      const a=j*PI/5
      b.line([.352,.53*cos(a),.53*sin(a)],[.352,-.53*cos(a),-.53*sin(a)],.097,bright,'metal')
    }
    return b.data()
  }
  // True tyre section including four tread grooves, raised beads, rolled
  // aluminium rim, recessed rotor, lug nuts and split swept spokes.
  band([[-.31,.58],[-.315,.842],[-.288,.932],[-.221,.991],[-.151,1],[-.133,.981],[-.124,1],[-.055,1],[-.049,.979],[-.03,1],[.027,1],[.038,.979],[.051,1],[.121,1],[.134,.981],[.149,1],[.225,.991],[.277,.939],[.307,.844],[.316,.726],[.307,.619]],dark,'rubber')
  band([[.298,.605],[.313,.647],[.336,.639],[.334,.608],[.307,.589],[.195,.582]],bright,'metal')
  band([[.309,.771],[.319,.784],[.319,.79],[.309,.8]],0x323335,'rubber')
  disc(.159,.573,.033,0x131819,'rubber')
  disc(.186,.47,.025,0x666867)
  disc(.237,.168,.102,pewter)
  disc(.325,.135,.044,0x677079)
  disc(.351,.095,.014,bright)
  for(let j=0;j<(bus?8:5);j++){
    const a=j*2*PI/(bus?8:5)
    const point=(r,off,x)=>[x,r*sin(a+off),r*cos(a+off)]
    for(const s of sides){
      b.line(point(.138,s*.031,.31),point(.313,s*.125,.337),.092,pewter,'metal')
      b.line(point(.313,s*.125,.337),point(.611,s*.318,.312),.071,bright,'metal')
    }
    b.append(new T.CylinderGeometry(.042,.043,.045,6),point(.201,.461,.332),ink,'metal',rot)
    b.append(new T.CylinderGeometry(.028,.027,.049,6),point(.201,.461,.341),bright,'metal',rot)
  }
  return b.data()
}
