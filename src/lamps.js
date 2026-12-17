import * as THREE from 'three';
import {paint, sides, PI} from './world.js';

// Original woven festival banners. The front and reverse share a cloth profile
// but have independent print orientation so the calligraphy reads either way.
function pennant(indigo) {
  const map = paint(512,1024,c=>{
    const gold='#ecd298', pearl='#fff6df';
    const ink=indigo?'#112f49':'#9f2627';
    const gradient=c.createLinearGradient(0,0,0,1024);
    gradient.addColorStop(0,indigo?'#204969':'#cb4735');
    gradient.addColorStop(1,ink);
    c.fillStyle=gradient;
    c.fillRect(0,0,512,1024);
    // Seigaiha waves.
    for (let row=0;row<11;row++) {
      for (let i=-1;i<7;i++) {
        const x=i*104+(row%2)*52, y=778+row*28;
        c.fillStyle=ink;
        c.strokeStyle=gold;
        c.lineWidth=3;
        c.globalAlpha=.88;
        c.beginPath(); c.arc(x,y,52,PI,2*PI); c.fill();
        for (let r=12;r<=52;r+=10) {
          c.beginPath(); c.arc(x,y,r,PI,2*PI); c.stroke();
        }
      }
    }
    c.globalAlpha=1;
    c.fillStyle=ink; c.fillRect(0,934,512,90);
    c.fillStyle=pearl; c.textBaseline='middle'; c.textAlign='center';
    c.font='bold 34px Georgia,serif'; c.fillText('N I H O N B A S H I',256,980);
    c.strokeStyle=gold; c.lineWidth=4;
    c.beginPath(); c.arc(256,118,62,0,PI*2); c.stroke();
    // A small seal with two arches, parapet and lamp.
    for (const s of sides) {
      c.beginPath(); c.arc(256+s*23,139,23,PI,PI*2); c.stroke();
    }
    c.fillStyle=gold; c.fillRect(210,104,92,5); c.fillRect(253,83,6,22);
    c.beginPath(); c.arc(256,82,7,0,2*PI); c.fill();
    c.fillRect(24,4,2,1016); c.fillRect(486,4,2,1016);
    c.fillStyle=pearl; c.font='bold 143px "Yu Mincho", "Hiragino Mincho ProN", serif';
    [...'日本橋'].forEach((letter,i)=>c.fillText(letter,256,289+i*167));
    for (let i=0;i<512;i+=4) {
      c.fillStyle='rgba(250,230,206,.045)';
      c.fillRect(i,0,1,1024);
      c.fillStyle='rgba(15,9,3,.075)';
      c.fillRect(0,i*2,512,1);
    }
  });
  return new THREE.MeshStandardMaterial({
    map,roughness:.95,emissiveMap:map,emissive:0xffe6c2,emissiveIntensity:.015,
  });
}

function cloth(reverse) {
  const geo = new THREE.PlaneGeometry(.85,1.73,7,4);
  const p=geo.attributes.position, uv=geo.attributes.uv;
  for (let i=0;i<p.count;i++) {
    const u=uv.getX(i), v=uv.getY(i);
    const sag=Math.sin(v*PI);
    p.setZ(i,sag*(.046 + .038*Math.sin(2.6*PI*u+v*2.3) + .054*u));
    p.setX(i,p.getX(i)+sag*.019*u);
    if (reverse) uv.setX(i,1-u);
  }
  if (reverse) {
    const idx = geo.index.array;
    for (let i=0;i<idx.length;i+=3) [idx[i],idx[i+1]]=[idx[i+1],idx[i]];
  }
  geo.computeVertexNormals();
  return geo;
}

function light(w,kit,s,z,colour) {
  const {iron,trim,metal,lens,banner,fabric} = kit;
  const x=s*9.17;
  const box=(offset,y,b,h,d,mat)=>w.box(x+s*offset,y,z,b,h,d,mat);
  // Chuo-dori's contemporary rectilinear pole, with a vertical light strip,
  // a projecting street fixture and a shorter pedestrian lamp.
  box(0,.2,.397,.105,.395,iron);
  box(0,.746,.297,1.038,.318,iron);
  box(0,1.267,.31,.065,.332,trim);
  box(0,4.836,.186,7.174,.207,iron);
  box(0,8.457,.205,.079,.234,trim);
  box(.151,.793,.015,.786,.251,metal);
  box(.166,.806,.014,.743,.229,iron);
  for (const k of sides) {
    w.box(x,4.812,z+.105*k,.051,7.012,.008,metal);
    w.box(x,6.343,z+.11*k,.027,3.968,.006,lens);
    for (const j of sides)
      w.cyl(x+.153*j,.258,z+.149*k,.022,.022,.029,trim,6);
  }
  box(-.943,8.294,2.031,.185,.196,iron);
  box(-1.938,8.327,1.091,.177,.39,iron);
  box(-1.938,8.221,1.051,.041,.367,trim);
  box(-1.959,8.194,.913,.034,.306,lens);
  box(.419,5.298,.921,.14,.18,iron);
  box(.877,5.304,.621,.135,.279,metal);
  box(.891,5.219,.548,.039,.217,lens);
  for (let j=-2;j<=2;j++) w.box(x-s*(1.931+j*.177),8.178,z,.011,.013,.309,metal);
  for (const y of [3.173,4.908]) {
    box(0,y,.244,.086,.256,metal);
    w.cyl(x+s*.606,y,z,.019,.019,1.134,trim,7,0,0,PI/2);
    w.cyl(x+s*1.17,y,z,.032,.032,.049,metal,7,0,0,PI/2);
  }
  for (const side of fabric) w.add(side,banner[colour],x+s*.664,4.041,z,s>0?0:PI);
  w.block(x,z,.356,.352);
}

function guardrail(w,kit,x,a,b) {
  const length=b-a;
  if (length<2.45) return;
  const n=Math.max(1,Math.round(length/3.258)),span=length/n;
  const {iron,metal,trim,railArch,reflector,tube}=kit;
  const pipe=(y,z,r,h,mat,rot=0)=>w.add(tube,mat,x,y,z,0,rot,0,r,h,r);
  // Two unbroken tubes; shallow arches hang beneath the top tube.
  pipe(.931,(a+b)/2,.032,length,iron,PI/2);
  pipe(.462,(a+b)/2,.022,length,metal,PI/2);
  for (let i=0;i<=n;i++) {
    const z=a+span*i;
    pipe(.564,z,.046,.827,iron);
    w.cyl(x,.196,z,.073,.083,.089,metal,6);
    w.cyl(x,.99,z,.029,.049,.042,metal,6);
    if (i===0 || i===n) {
      pipe(.861,z,.047,.046,reflector);
      pipe(.762,z,.047,.019,trim);
    }
    if (i===n) continue;
    w.add(railArch,iron,x,0,z,0,0,0,1,1,span);
    for (const s of [.278,.722]) w.box(x,.617,z+s*span,.034,.321,.032,iron);
  }
  w.block(x,(a+b)/2,.111,length+.099);
}

export function buildLamps(w,segments) {
  const arc=new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0,.485,0), new THREE.Vector3(0,1.224,.5), new THREE.Vector3(0,.485,1));
  const kit = {
    iron:w.mat(0x303536,.52,.37), metal:w.mat(0x565750,.54,.36),
    trim:w.mat(0x97896b,.52,.31),reflector:w.mat(0xe1bf73,.54,.35),
    lens:new THREE.MeshStandardMaterial({color:0xfff2dc,roughness:.42,emissive:0xffdcaa,emissiveIntensity:1.05}),
    railArch:new THREE.TubeGeometry(arc,6,.0115,4,false),
    tube:new THREE.CylinderGeometry(1,1,1,7,1,true),
    banner:[pennant(true),pennant(false)],fabric:[cloth(false),cloth(true)],
  };
  w.lights.push([kit.lens,.42,2.3]);
  for(const fabric of kit.banner) w.lights.push([fabric,.015,.192]);
  let colour=0;
  for (const [start,end] of segments) {
    const offset=end-start>=14 ? 12 : (end-start)/2;
    for (const s of sides) {
      if (end-start>=8) {
        let n=colour;
        for (let z=start+offset;z<end-1.35;z+=28) light(w,kit,s,z,n++%2);
      }
      // Gaps at each junction and between panels let walkers come and go.
      for (let a=start+.927;a<end-2.504;a+=14)
        guardrail(w,kit,s*9.17,a,Math.min(a+9.435,end-.957));
    }
    colour=1-colour;
  }
}
