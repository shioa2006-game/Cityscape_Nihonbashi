import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {paint,random,PI} from './world.js'
import {footHeight} from './streets.js'
import {personMaterial,personMesh} from './personMesh.js'

const {sin,cos,acos}=Math
const smooth=T.MathUtils.smoothstep
const clamp=v=>Math.max(-1,Math.min(1,v))
const TAU=PI*2

function walk(person){
  const {bones,limbs,phase,bag,stride,offset}=person
  const t=phase*TAU
  const y=.871-.021*cos(2*t-.58)
  bones[0].position.set(-.021*sin(t),y,0)
  bones[0].rotation.y=-.057*cos(t+.22)
  bones[person.spine].rotation.set(.045,-.031*cos(t),-.028*sin(t))
  bones[person.neck].rotation.set(-.04+.037*sin(t*.47),.071*cos(t)+.13*sin(t*.09+offset),.019*sin(t))
  for(const {s,thigh,shin,foot,arm,elbow,palm} of limbs){
    const p=(phase+(s===1?0:.5))%1
    // Analytic two-bone inverse kinematics. The planted foot travels backward
    // exactly at the speed of the walker; the free leg swings heel to toe.
    const contact=.583
    const u=Math.max(0,(p-contact)/(1-contact))
    const reach=stride*contact/2
    const z=(p<contact?reach-stride*p:-reach*cos(u*PI))-.0048*cos(p*TAU)
    const pitch=-.168*(1-smooth(p,0,.106))+.435*(smooth(p,.449,.617)-smooth(p,.629,.86))-.168*smooth(p,.86,1)
    const lift=.075+Math.max(-.071*sin(pitch),.181*sin(pitch))+.055*sin(u*PI)
    const d=y-lift
    const len=Math.min(.83399,Math.hypot(z,d))
    const knee=acos(clamp((len*len-.411**2-.423**2)/(2*.411*.423)))
    const hip=Math.atan2(-z,d)-acos(clamp((len*len+.411**2-.423**2)/(2*len*.411)))
    bones[thigh].rotation.set(hip,0,-s*(.046+.009*sin(t)))
    bones[shin].rotation.x=knee
    bones[foot].rotation.set(pitch-hip-knee,.065*s,.032*s)
    const loaded=bag===s
    const swing=cos(TAU*p-.16)
    const upper=.113+(loaded?.117:.274)*swing
    const lower=loaded?-.164:-.285+.099*swing
    bones[arm].rotation.set(upper,-s*.06,s*(loaded?.096:.037))
    bones[elbow].rotation.x=lower
    bones[palm].rotation.set(loaded?-.84*(upper+lower):.035,loaded?.03*s:-.073*s,-s*(loaded?.088:.023))
  }
}

const mainCount=72,walkerCount=108
const styles=28
function route(i){
  // Occasionally walk abreast. Keep the second stream away from the
  // tree grates and let the pair fall into single file at the bridge.
  const companion=i>=mainCount
  const j=companion?(i-mainCount)*2+(Math.floor(i/2)%2):i
  const k=j%4
  const side=k%2===0?-1:1,dir=k<2?-1:1
  const lead=companion?(.38+6.36*Math.abs(cos(i*2.18))**3):0
  const z=-400+800*j/mainCount+4.76*sin(j*4.882)-dir*lead
  return {side,dir,z,companion,speed:[1.206,1.316,1.372,1.168][k]+.057*sin(j*2.14)}
}

function lane(p){
  const bridge=1-smooth(Math.abs(p.z),25,35)
  const pair=p.companion?p.dir*(.84-.197*bridge):0
  return p.side*(12.022+p.dir*.432-bridge*.55+pair+.051*sin(p.z*.257))
}

export async function buildWalkers(w){
  const material=await personMaterial()
  const shade=paint(64,64,c=>{
    const g=c.createRadialGradient(32,32,1,32,32,32)
    g.addColorStop(0,'#000000dc')
    g.addColorStop(.36,'#00000088')
    g.addColorStop(1,'#00000000')
    c.fillStyle=g
    c.fillRect(0,0,64,64)
  })
  const plane=new T.PlaneGeometry(.78,1.212).rotateX(-PI/2)
  const drop=new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.54,depthWrite:false})
  const crowd=new T.Group()
  crowd.name='中央通りの歩行者'
  const walkers=[]
  const variants=[]
  const rnd=random(97012)
  // Share tailoring and skin buffers among distant instances. Every walker's
  // skeleton, gait amplitude, head movement and phase are independent.
  for(let i=0;i<styles;i++)variants.push(personMesh(8124+i*9271,material))
  for(let i=0;i<walkerCount;i++){
    const path=route(i)
    const source=variants[(i+Math.floor(i/styles)*7)%styles]
    const body=clone(source.body)
    const scale=source.scale*(.978+.046*rnd())
    body.scale.setScalar(scale)
    const shadow=new T.Mesh(plane,drop)
    shadow.position.y=.024
    const group=new T.Group()
    group.add(body,shadow)
    group.rotation.y=path.dir>0?0:PI
    crowd.add(group)
    walkers.push({...source,...path,group,body,bones:body.skeleton.bones,shadow,scale,phase:rnd(),offset:rnd()*TAU})
  }
  w.scene.add(crowd)
  function update(dt,player){
    crowd.visible=update.visible
    if(!crowd.visible)return
    for(const p of walkers){
      const distance=p.speed*dt
      p.z=((p.z+distance*p.dir+1200)%800)-400
      p.phase=(p.phase+distance/(p.stride*p.scale))%1
      const x=lane(p)
      const dz=Math.abs(p.z-player.z)
      const range=Math.hypot(x-player.x,dz)
      p.group.visible=range<95
      if(!p.group.visible)continue
      // Move around the observer, rather than fading human faces at 8 metres.
      const clear=(1-smooth(dz,.7,3.2))*(1-smooth(Math.abs(x-player.x),.27,.75))
      const sideStep=(p.dir>0?-1:1)*p.side*.71*clear
      const px=x+sideStep+.033*sin(.74*p.z+p.offset)
      p.group.position.set(px,footHeight(px,p.z),p.z)
      p.group.rotation.y=(p.dir>0?0:PI)+.014*cos(p.z*.74+p.offset)+sideStep*clamp((player.z-p.z)*p.dir)*.21
      walk(p)
    }
  }
  update.visible=true
  update(0,new T.Vector3())
  return update
}

// Bake a representative set of poses into ordinary glTF meshes. Bake positions
// and normals in the bind coordinate frame, retaining a shared clothing atlas.
export async function bakeWalkers(){
  const group=new T.Group()
  group.name='通行人'
  const material=await personMaterial()
  const v=new T.Vector3()
  const n=new T.Vector3()
  for(let i=0;i<20;i++){
    const p=personMesh(8124+i*9271,material,true)
    Object.assign(p,route(Math.round(i*mainCount/20)))
    walk(p)
    const body=p.body
    body.updateMatrixWorld(true)
    body.skeleton.update()
    const geometry=body.geometry.clone()
    const {position,normal}=geometry.attributes
    for(let j=0;j<position.count;j++){
      v.fromBufferAttribute(position,j)
      n.fromBufferAttribute(normal,j).add(v)
      body.applyBoneTransform(j,v)
      body.applyBoneTransform(j,n)
      n.sub(v).normalize()
      position.setXYZ(j,v.x,v.y,v.z)
      normal.setXYZ(j,n.x,n.y,n.z)
    }
    geometry.deleteAttribute('skinIndex')
    geometry.deleteAttribute('skinWeight')
    const placed=new T.Mesh(geometry,material)
    placed.name=body.name+' '+(i+1)
    placed.scale.copy(body.scale)
    const x=lane(p)
    placed.position.set(x,footHeight(x,p.z),p.z)
    placed.rotation.y=p.dir>0?0:PI
    group.add(placed)
  }
  return group
}
