import * as T from 'three'

export const PI=Math.PI, sides=[-1,1]
export function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function paint(width,height,draw,repeat=false){
  const c=document.createElement('canvas')
  c.width=width; c.height=height
  draw(c.getContext('2d'),width,height)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  if(repeat) map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
export function panel(u0=0,v0=0,u1=1,v1=1){
  const g=new T.PlaneGeometry()
  g.attributes.uv.array.set([u0,v1,u1,v1,u0,v0,u1,v0])
  return g
}
const point=new T.Vector3(),norm=new T.Vector3(),rotation=new T.Euler(0,0,0,'YXZ')
const transform=new T.Matrix4(),normalMatrix=new T.Matrix3()
const white=new T.Color(0xffffff)
const cube=new T.BoxGeometry(),square=panel()

// A batch stores the transform, not clones of the source geometry. Allocate
// packed buffers just once when the layout for a block is complete.
class Batch{
  constructor(mat,detail){
    this.mat=mat;this.detail=detail;this.v=0;this.i=0;this.parts=[]
  }
  push(g,t,c){
    this.parts.push({g,t:t.clone(),c})
    this.v+=g.attributes.position.count
    this.i+=g.index?.count??g.attributes.position.count
  }
  build(){
    const pos=new Float32Array(this.v*3),nrm=new Int16Array(this.v*3),uv=new Float32Array(this.v*2)
    const col=this.mat.vertexColors ? new Uint8Array(this.v*3):null
    const idx=this.v<65535 ? new Uint16Array(this.i):new Uint32Array(this.i)
    let v=0,i=0
    for(const {g,t,c} of this.parts){
      normalMatrix.getNormalMatrix(t)
      const a=g.attributes,count=a.position.count,flip=t.determinant()<0
      const metres=this.mat.userData.metres
      for(let j=0;j<count;j++){
        const k=v+j
        point.fromBufferAttribute(a.position,j).applyMatrix4(t).toArray(pos,k*3)
        norm.fromBufferAttribute(a.normal,j).applyMatrix3(normalMatrix).normalize().multiplyScalar(32767).toArray(nrm,k*3)
        if(metres){
          const horizontal=Math.abs(norm.y)>23300
          uv[k*2]=(!horizontal&&Math.abs(norm.x)>Math.abs(norm.z)?point.z:point.x)/metres
          uv[k*2+1]=(horizontal?point.z:point.y)/metres
        }else if(a.uv){uv[k*2]=a.uv.getX(j);uv[k*2+1]=a.uv.getY(j)}
        if(col){
          col[k*3]=Math.round(255*c.r*(a.color?.getX(j)??1))
          col[k*3+1]=Math.round(255*c.g*(a.color?.getY(j)??1))
          col[k*3+2]=Math.round(255*c.b*(a.color?.getZ(j)??1))
        }
      }
      for(let j=0;j<(g.index?.count??count);j++){
        const k=flip ? j+(1-j%3):j
        idx[i++]=v+(g.index?g.index.array[k]:k)
      }
      v+=count
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    g.setAttribute('normal',new T.BufferAttribute(nrm,3,true))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    if(col)g.setAttribute('color',new T.BufferAttribute(col,3,true))
    g.setIndex(new T.BufferAttribute(idx,1))
    g.computeBoundingSphere()
    const mesh=new T.Mesh(g,this.mat)
    mesh.castShadow=!this.mat.transparent && !this.mat.isMeshBasicMaterial
    mesh.receiveShadow=true
    mesh.matrixAutoUpdate=false
    mesh.userData.range=this.detail
    mesh.name=this.mat.name || '街区'
    return mesh
  }
}

export class World{
  constructor(scene){
    this.scene=scene
    this.cache=new Map()
    this.geos=new Map()
    this.batches=new Map()
    this.blockers=[]
    this.meshes=[]
    this.land=[]
    this.lights=[]
    this.halos=[]
  }
  mat(color,roughness=.8,metalness=0){
    const key=color+'-'+roughness+'-'+metalness
    if(!this.cache.has(key))this.cache.set(key,new T.MeshStandardMaterial({color,roughness,metalness}))
    return this.cache.get(key)
  }
  block(x,z,w,d){this.blockers.push([x-w/2,z-d/2,x+w/2,z+d/2])}
  building(x,z,w,d){this.land.push([x,z,w,d]);this.block(x,z,w,d)}
  add(g,mat,x=0,y=0,z=0,ry=0,rx=0,rz=0,sx=1,sy=1,sz=1){
    if(!g.attributes.normal)g.computeVertexNormals()
    const m=mat?.isMaterial?mat:this.mat(mat)
    const plain=m.isMeshStandardMaterial && !m.map && !m.transparent && !m.emissive.getHex() && !m.normalMap && !m.alphaTest && !m.onBeforeCompileCustom && !m.flatShading && m.side===T.FrontSide
    const r=m.roughness>.65?.86:m.roughness>.42?.52:.23
    const metal=m.metalness<.05?0:m.metalness<.48?.32:.68
    const id=plain?'s'+r+'-'+metal:m.id
    const detail=(g===cube && Math.max(Math.abs(sx),Math.abs(sy),Math.abs(sz))<1.35) ? 95:0
    const key=id+'|'+Math.round(z/(detail?64:112))+'|'+detail
    let b=this.batches.get(key)
    if(!b){
      const use=plain?new T.MeshStandardMaterial({vertexColors:true,roughness:r,metalness:metal}):m
      this.batches.set(key,b=new Batch(use,detail))
    }
    transform.makeRotationFromEuler(rotation.set(rx,ry,rz,'YXZ')).scale(point.set(sx,sy,sz)).setPosition(x,y,z)
    b.push(g,transform,plain?m.color:white)
  }
  box(x,y,z,w,h,d,m,ry=0,rx=0,rz=0){this.add(cube,m,x,y,z,ry,rx,rz,w,h,d)}
  plane(x,y,z,w,h,m,ry=0,rx=0,rz=0){this.add(square,m,x,y,z,ry,rx,rz,w,h,1)}
  cyl(x,y,z,rt,rb,h,m,n=12,ry=0,rx=0,rz=0){
    const r=Math.max(rt,rb),k='c'+n+'-'+(rt/r)+'-'+(rb/r)
    if(!this.geos.has(k))this.geos.set(k,new T.CylinderGeometry(rt/r,rb/r,1,n))
    this.add(this.geos.get(k),m,x,y,z,ry,rx,rz,r,h,r)
  }
  ball(x,y,z,rx,ry,rz,m,n=12,yaw=0,pitch=0,roll=0){
    const k='b'+n
    if(!this.geos.has(k))this.geos.set(k,new T.SphereGeometry(1,n,Math.max(4,Math.ceil(n*.6))))
    this.add(this.geos.get(k),m,x,y,z,yaw,pitch,roll,rx,ry,rz)
  }
  flush(){
    for(const b of this.batches.values()){
      const mesh=b.build()
      this.meshes.push(mesh)
      this.scene.add(mesh)
    }
    this.batches.clear()
  }
  cull(p,low){
    for(const m of this.meshes){
      const s=m.geometry.boundingSphere
      m.visible=s.center.distanceTo(p)-s.radius<(m.userData.range|| (low?225:430))*(low&&m.userData.range?.62:1)
    }
  }
}
