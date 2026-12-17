// One-off static edition of the same district used in the walking experience.
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { World } from '../src/world.js';
import { finishes } from '../src/finishes.js';
import { streets } from '../src/streets.js';
import { buildBridge } from '../src/bridge.js';
import { buildLandmarks } from '../src/landmarks.js';
import { buildSubway } from '../src/subway.js';
import { district } from '../src/district.js';
import { buildTraffic } from '../src/traffic.js';
import { bakeWalkers } from '../src/walkers.js';

const sections = [
  ['中央通り・日本橋川・街路樹', streets],
  ['日本橋・首都高速道路', buildBridge],
  ['日本橋三越・三井本館・日本橋髙島屋', buildLandmarks],
  ['地下鉄駅出入口', buildSubway],
  ['周辺街区・遠景', district],
];

function preserveRepeatedTrees(w) {
  // Keep the eleven source meshes for the avenue's repeated trees and shrubs.
  // Native glTF nodes share these meshes without an instancing extension.
  const add=w.add.bind(w);
  w.add=function(g,m,x=0,y=0,z=0,ry=0,rx=0,rz=0,sx=1,sy=1,sz=1) {
    if (!m?.isMeshLambertMaterial || !m.name.startsWith('街路樹')) {
      return add(g,m,x,y,z,ry,rx,rz,sx,sy,sz);
    }
    const mesh=new T.Mesh(g,m);
    mesh.position.set(x,y,z);
    mesh.rotation.set(rx,ry,rz,'YXZ');
    mesh.scale.set(sx,sy,sz);
    mesh.name=m.name;
    w.scene.add(mesh);
  };
}

async function construct() {
  const w=new World(new T.Scene());
  await finishes(w);
  const scene=new T.Scene();
  scene.name='東京・日本橋';
  scene.userData={
    units:'m', origin:'日本橋中央', axes:'Y up, -Z along Chuo-dori towards Mitsukoshimae',
    description:'日本橋周辺を再構成した景観モデル。建物や道路の寸法と配置は概略。',
    attribution:'国土交通省「3D都市モデル（Project PLATEAU）中央区・千代田区（2025年度）」の建物形状を加工。Poly Haven（CC0）の Asphalt 02, Concrete Pavement 02, Scuffed Cement, Concrete Wall 009 を使用。',
  };
  preserveRepeatedTrees(w);
  for(const [label,build] of sections) {
    await build(w);
    w.flush();
    const group=new T.Group();
    group.name=label;
    scene.add(group);
    for(const [i,mesh] of [...w.scene.children].entries()) {
      const kind=mesh.name==='街区' || !mesh.name ? label : mesh.name;
      mesh.name=kind+' '+String(i+1).padStart(3,'0');
      delete mesh.userData.range;
      group.add(mesh);
    }
  }
  scene.add(buildTraffic({scene:new T.Scene()}).frozen(),await bakeWalkers());
  for(const [m,day] of w.lights)m.emissiveIntensity=day;
  return scene;
}

function gltfMaterial(m) {
  if(m.isMeshLambertMaterial) {
    return new T.MeshStandardMaterial({
      name:m.name, map:m.map, side:m.side, color:m.color,
      emissive:m.emissive.clone().multiplyScalar(m.emissiveIntensity), emissiveMap:m.emissiveMap, alphaTest:m.alphaTest, vertexColors:m.vertexColors,
      metalness:0, roughness:.87,
    });
  }
  for(const map of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap]) {
    if (map?.image?.src?.startsWith('data:image/jpeg'))map.userData.mimeType='image/jpeg';
  }
  // Fold sub-unity emission into the core factor for readers without
  // KHR_materials_emissive_strength support.
  if (m.emissive && m.emissiveIntensity < 1) {
    m.emissive.multiplyScalar(m.emissiveIntensity);
    m.emissiveIntensity=1;
  }
  if(m.normalMap)m.normalScale.y=m.normalScale.x;
  return m;
}

function prepare(scene) {
  const converted=new Map(),done=new Set(),n=new T.Vector3();
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    if(!converted.has(m))converted.set(m,gltfMaterial(m));
    o.material=converted.get(m);
    const g=o.geometry;
    if(done.has(g))return;
    done.add(g);
    g.name=o.name;
    const a=g.attributes;
    if(!m.map && !m.emissiveMap && !m.normalMap && !m.bumpMap && !m.metalnessMap && !m.roughnessMap)g.deleteAttribute('uv');
    // The WebGL runtime uses normalized signed shorts for normals. Convert
    // them to core glTF NORMAL accessors and normalize after unpacking.
    const normals=new Float32Array(3*a.normal.count);
    for(let i=0;i<a.normal.count;i++){
      n.fromBufferAttribute(a.normal,i);
      if(n.lengthSq()===0)n.set(0,1,0);
      n.normalize().toArray(normals,3*i);
    }
    g.setAttribute('normal',new T.BufferAttribute(normals,3));
    if(a.color) {
      // Four aligned bytes per color keeps the vertex stride portable.
      const c=new Uint8Array(a.color.count*4);
      for(let i=0;i<a.color.count;i++){
        n.fromBufferAttribute(a.color,i).clampScalar(0,1);
        c[i*4]=Math.round(n.x*255); c[i*4+1]=Math.round(n.y*255);
        c[i*4+2]=Math.round(n.z*255); c[i*4+3]=255;
      }
      g.setAttribute('color',new T.BufferAttribute(c,4,true));
    }
  });
}

function inspect(scene) {
  const checked=new Set(),n=new T.Vector3();
  let triangles=0,meshes=0;
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry,a=g.attributes;
    meshes++;
    triangles+=(g.index?.count??a.position.count)/3;
    if(checked.has(g))return;
    checked.add(g);
    if(!(a.normal.array instanceof Float32Array) || a.normal.count!==a.position.count)
      throw Error('Invalid NORMAL in '+o.name);
    for(let i=0;i<a.normal.count;i++){
      const d=n.fromBufferAttribute(a.normal,i).lengthSq();
      if(!(Math.abs(1-d)<.0001))throw Error('Non-unit normal in '+o.name);
    }
    if(g.index)for(const index of g.index.array)if(index>=a.position.count)
      throw Error('Invalid vertex index in '+o.name);
    for(const attr of Object.values(a))if(!attr.array.every(Number.isFinite))
      throw Error('Nonfinite attribute in '+o.name);
  });
  const bounds=new T.Box3().setFromObject(scene);
  const box=[...bounds.min.toArray(),...bounds.max.toArray()];
  if(!box.every(Number.isFinite) || scene.children.length!==sections.length+2 || !Number.isInteger(triangles))
    throw Error('Invalid static scene');
  return {meshes,triangles,box};
}

window.makeModel=async()=>{
  const scene=await construct();
  prepare(scene);
  const source=inspect(scene);
  console.log('Static model',JSON.stringify(source));
  const data=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:false});
  console.log('Serialized',data.byteLength,'bytes');
  const loaded=await new GLTFLoader().parseAsync(data,'');
  const result=inspect(loaded.scene);
  if(result.meshes!==source.meshes || result.triangles!==source.triangles ||
    result.box.some((x,i)=>Math.abs(x-source.box[i])>.001))
    throw Error('Reimport changed geometry');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}));
  link.download='Nihonbashi.glb';
  link.click();
  return result;
};
