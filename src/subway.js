import * as THREE from 'three';
import { paint } from './world.js';

const entrances = [
  // Side of Chuo-dori, distance along the avenue, exit and station
  [1, -204, 'A4', '三越前', 'Mitsukoshimae'],
  [1, -280, 'A6', '三越前', 'Mitsukoshimae'],
  [-1, 253, 'B3', '日本橋', 'Nihombashi'],
  [1, 128, 'B6', '日本橋', 'Nihombashi'],
];
const ink='#15212c', cyan='#009cc5', yellow='#ffd72e', paper='#f6f6ee';
const font='"Yu Gothic UI","Noto Sans JP",sans-serif';
const metro = north => north
  ? [['G','12','#ff9700','銀座線'],['Z','09','#9472c0','半蔵門線']]
  : [['G','11','#ff9700','銀座線'],['T','10','#00a8cb','東西線'],['A','13','#ed6484','都営浅草線']];

function text(c,s,x,y,size,color,maxWidth=1000){
  c.font='bold '+size+'px '+font;
  c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=color;c.fillText(s,x,y,maxWidth);
}

function badge(c,x,y,r,[line,no,color]) {
  c.beginPath(); c.arc(x,y,r*.87,0,2*Math.PI);
  c.fillStyle='white'; c.fill();
  c.strokeStyle=color;c.lineWidth=r*.26;c.stroke();
  text(c,line,x,y-r*.31,r*.66,ink);
  text(c,no,x,y+r*.35,r*.72,ink);
}

function lightbox(map) {
  return new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.81,roughness:.41});
}

function sign(exit,jp,en,north){
  return lightbox(paint(1024,256,(c,w,h)=>{
    c.fillStyle=paper;c.fillRect(0,0,w,h);
    c.fillStyle=cyan;c.fillRect(0,0,192,256);
    text(c,'地下鉄',96,60,40,paper);
    text(c,'東京メトロ',96,132,31,paper);
    text(c,'Tokyo Metro',96,178,24,paper);
    text(c,jp+'駅',377,98,76,ink,335);
    text(c,en,377,176,39,ink,335);
    const lines=metro(north);
    lines.forEach((line,i)=>badge(c,683+100*(i-(lines.length-1)/2),119,north?62:49,line));
    c.fillStyle=yellow;c.fillRect(846,0,178,h);
    text(c,'出入口',935,57,37,ink);text(c,exit,935,154,99,ink);
    c.fillStyle=cyan;c.fillRect(192,232,654,24);
  }));
}

function districtMap(north) {
  return lightbox(paint(768,512,(c,w,h)=>{
    c.fillStyle='#e9e8dd';c.fillRect(0,0,w,h);
    c.fillStyle=ink;c.fillRect(0,0,w,64);
    text(c,'周辺案内図',112,32,30,paper);
    text(c,'Area Guide',286,34,22,paper);
    text(c,'日本橋   NIHONBASHI',615,32,20,paper);
    c.fillStyle='#fafaf7';
    for(const x of [42,113,245,342,560,638,720])c.fillRect(x,64,x===342?46:9,h);
    for(const y of [90,146,221,298,366,411])c.fillRect(0,y,w,y===146?19:8);
    c.fillStyle='#93c8e2'; c.fillRect(0,253,w,29);
    c.fillStyle='white';c.fillRect(342,253,46,29);
    c.fillStyle='#fda428';c.fillRect(359,64,9,363);
    c.fillStyle=north?'#926abd':'#009bbf'; c.fillRect(0,north?153:365,w,6);
    text(c,'日本橋川',177,268,16,ink);
    text(c,'三井本館',295,120,15,ink);
    text(c,'三越本店',295,191,15,ink);
    text(c,'コレド室町',471,183,16,ink);
    text(c,'コレド日本橋',470,338,16,ink);
    text(c,'日本橋髙島屋',470,391,16,ink);
    for(const [s,y] of [['三越前駅',153],['日本橋駅',365]]){
      c.fillStyle=ink;c.fillRect(318,y-10,92,21);
      text(c,s,364,y,15,'white');
    }
    const v=north?130:343;
    c.fillStyle='#cb3833';c.fillRect(398,v-11,99,21);
    text(c,'現在地',447,v,14,'white');
    c.fillStyle='#ffffff'; c.fillRect(0,430,768,82);
    metro(north).forEach((line,i)=>{
      badge(c,57+233*i,470,32,line);
      text(c,line[3],153+233*i,470,24,ink);
    });
  }));
}

// The sidewalk covers the whole block. A flush portal raycasts only the
// stairwell: each eye ray hits the first visible tread or its tiled side wall.
// The base texture also serves as a static fallback in exported models.
function stairPortal() {
  const map=paint(256,512,(c,w,h)=>{
    c.fillStyle='#20282a';c.fillRect(0,0,w,h);
    for(let i=0;i<16;i++){
      const shade=148-i*7;
      c.fillStyle='rgb('+shade+','+shade+','+shade+')';
      c.fillRect(0,h-i*32-28,w,26);
      c.fillStyle='#ffffff80';c.fillRect(0,h-i*32-4,w,2);
    }
  });
  const m=new THREE.MeshBasicMaterial({map});
  m.onBeforeCompile = shader=>{
    shader.vertexShader='varying vec3 vStairWorld;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n vStairWorld=(modelMatrix*vec4(transformed,1.)).xyz;'
    );
    shader.fragmentShader='varying vec3 vStairWorld;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      float orientation=vStairWorld.z<0.?1.:-1.;
      vec3 ray=(vStairWorld-cameraPosition)*vec3(orientation,1.,-orientation);
      vec2 entry=vMapUv*vec2(2.18,4.8);
      vec2 endWall=mix(vec2(0.),vec2(2.18,4.8),step(vec2(0.),ray.xz));
      vec2 wallDist=abs(endWall-entry)/max(abs(ray.xz),vec2(.00001));
      float tWall=min(wallDist.x,wallDist.y);
      float distanceDown=max(-ray.y,.00001);
      float t=10000.;
      float offset=0.;
      for(int k=0;k<16;k++) {
        float level=float(k+1);
        float hit=.159*level/distanceDown;
        float dz=.30*level-entry.y-ray.z*hit;
        if(dz>0.){ t=hit; offset=dz; break; }
      }
      vec3 col;
      if(t<tWall) {
        float xStep=entry.x+ray.x*t;
        float zStep=entry.y+ray.z*t;
        col=mix(vec3(.224,.223,.198),vec3(.065,.068,.07),step(.30,offset));
        if(offset>.232&&offset<.27)col=vec3(.065);
        if(offset>.272&&offset<.295)col=vec3(.62,.6,.51);
        col*=.49+.51*smoothstep(.0,.145,min(xStep,2.18-xStep));
        col*=exp(-.36*zStep);
      } else {
        vec2 onWall=entry+ray.xz*tWall;
        float depth=tWall*distanceDown;
        vec2 tile=fract(vec2((wallDist.x<wallDist.y?onWall.y:onWall.x)/.32,depth/.16));
        col=vec3(.46,.46,.4)*(.60+.4*step(.024,min(tile.x,tile.y)));
        if(abs(.53*onWall.y-depth-.86)<.046)col=vec3(.078,.104,.12);
        if(onWall.y>4.795)col=vec3(.041,.049,.056);
        col*=exp(-.34*onWall.y-.29*depth);
      }
      diffuseColor.rgb*=col;
    `);
  };
  return m;
}

export function buildSubway(w) {
  const portal=stairPortal();
  const maps=[districtMap(false),districtMap(true)];
  const steel=w.mat(0x6c7679,.39,.59), silver=w.mat(0xc4cac9,.31,.58), frame=0x293337;
  const lamp=new THREE.MeshStandardMaterial({color:0xfff7df,emissive:0xfff3d6,emissiveIntensity:1.4});
  const glass=new THREE.MeshStandardMaterial({color:0x96bcc1,metalness:.16,roughness:.25,opacity:.29,transparent:true,depthWrite:false});
  const tactile=paint(512,128,(c,b,h)=>{
    c.fillStyle='#ecad24';c.fillRect(0,0,b,h);
    c.fillStyle='#a16f24';
    for(let x=0;x<b;x+=64)c.fillRect(x,0,2,h);
    c.fillRect(0,63,b,2);
    for(let x=8;x<b;x+=16)for(let y=8;y<h;y+=16){
      c.beginPath();c.arc(x,y,4.2,0,Math.PI*2);c.fillStyle='#8b642c';c.fill();
      c.beginPath();c.arc(x-1,y-1,3.6,0,Math.PI*2);c.fillStyle='#ffd34e';c.fill();
    }
  });
  const warning=new THREE.MeshStandardMaterial({map:tactile});
  for(const [side,z,exit,jp,en] of entrances) {
    const x=14.32*side, north=z<0, s=north?1:-1, yaw=north?0:Math.PI;
    const board=sign(exit,jp,en,north);
    const box=(u,v,d,b,h,l,m,rx=0)=>w.box(x+s*u,.15+v,z+s*d,b,h,l,m,yaw,rx);
    const rail=(u,v,d,r,h,rx)=>w.cyl(x+s*u,.15+v,z+s*d,r,r,h,silver,10,yaw,rx);
    const face=(u,v,d,b,h,m,ry=0,rx=0)=>w.plane(x+s*u,.15+v,z+s*d,b,h,m,yaw+ry,rx);
    w.block(x,z-.27*s,2.55,5.14);
    face(0,.025,-.296,2.18,4.8,portal,0,-Math.PI/2);
    face(0,.03,2.53,2.18,.585,warning,0,-Math.PI/2);
    box(0,.025,2.172,2.18,.05,.129,steel);
    for(let i=-12;i<=12;i++)box(i*.086,.057,2.172,.047,.013,.1,frame);
    // Anodised frames, sloping handrails and safety glazing.
    for(const a of [-1,1]){
      box(a*1.174,.46,-.321,.19,.92,5.054,0x848882);
      box(a*1.174,.936,-.321,.208,.071,5.059,steel);
      box(a*1.174,.157,-.318,.198,.09,5.066,frame);
      for(let i=0;i<4;i++){
        const dz=2.14-i*1.629;
        box(a*1.17,1.676,dz,.123,2.756,.134,steel);
        box(a*1.228,1.674,dz,.059,2.776,.081,silver);
        if(i<3)box(a*1.17,1.755,dz-.815,.023,1.532,1.536,glass);
      }
      rail(a*.969,.553,1.17,.039,2.018,1.098);
      rail(a*.969,.224,.535,.04,.372,0);
      rail(a*.969,.708,1.868,.038,.351,0);
      rail(a*.969,1.019,2.264,.039,.447,Math.PI/2);
      box(a*1.218,2.806,.986,.089,.552,2.223,frame);
      face(a*1.268,2.806,.986,2.094,.513,board,a*Math.PI/2);
      box(a*1.202,1.689,-1.676,.091,1.38,2.042,steel);
      face(a*1.254,1.689,-1.676,1.976,1.306,maps[Number(north)],a*Math.PI/2);
      box(a*1.19,3.144,-.196,.135,.159,5.364,steel);
      for(let j=0;j<3;j++)box(a*.872,3.053,1.255-1.544*j,.074,.061,1.38,lamp);
    }
    box(0,1.502,-2.761,2.498,3.004,.161,0x656e6e);
    box(0,1.644,-2.861,2.06,1.419,.083,frame);
    face(0,1.644,-2.91,1.977,1.326,maps[Number(north)],Math.PI);
    box(0,.942,-2.749,2.543,.073,.231,steel);
    box(0,1.804,-2.67,2.22,1.647,.052,0xc6c3b8);
    face(0,1.775,-2.63,1.943,.49,board);
    box(0,2.826,2.196,2.532,.613,.251,frame);
    face(0,2.826,2.334,2.389,.565,board);
    box(0,2.49,2.18,2.41,.061,.218,silver);
    box(0,3.135,-.194,2.527,.084,5.38,glass);
    for(let j=0;j<7;j++)box(0,3.115,2.451-j*.88,2.548,.15,.073,steel);
  }
}
