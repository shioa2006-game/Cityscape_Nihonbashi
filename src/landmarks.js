// Chuo-dori's four historic facades. Work in building coordinates, in metres,
// with the front wall on z = 0, street to +z, pavement at y = 0.
import * as THREE from 'three';

const PI = Math.PI;
const stone = 0xd4c8b5, light = 0xe5dbc7, shade = 0xa49888, sill = 0xb7afa2;
const bronze = 0x3f352c, copper = 0x455a54, brass = 0xb4985d, dark = 0x292d2c;
const serif = '"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif';
const opal = new THREE.MeshStandardMaterial({color:0xffefd5,emissive:0xffdf9e,emissiveIntensity:1.3});
// A hard, thin outer glass plane catches moving reflections independently
// of the recessed display, jambs, and lighting.
const glazing = new THREE.MeshStandardMaterial({
  color:0x3b4444,metalness:.66,roughness:.078,transparent:true,depthWrite:false,opacity:.175,
});
glazing.userData.glazing='display'
glazing.name='ショーウィンドウガラス'

function surfaces(w) {
  let seed = 591;
  const rnd = () => (seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext('2d');
  const tiles = {};
  function tile(name,x,y,w,h,draw) {
    const u0 = (x+2)/2048, u1 = (x+w-2)/2048, v1 = 1-(y+2)/2048, v0 = 1-(y+h-2)/2048;
    const g = new THREE.PlaneGeometry();
    g.attributes.uv.array.set([u0,v1,u1,v1,u0,v0,u1,v0]);
    tiles[name] = g;
    c.save();
    c.translate(x,y);
    c.beginPath(); c.rect(0,0,w,h); c.clip();
    draw(w,h);
    c.restore();
  }
  function rect(x,y,w,h,fill) {
    c.fillStyle = fill;
    c.fillRect(x,y,w,h);
  }
  function gradient(x,y,w,h,...colors) {
    const g = c.createLinearGradient(x,y,x,y+h);
    colors.forEach((col,i) => g.addColorStop(i/(colors.length-1),col));
    rect(x,y,w,h,g);
  }
  function text(s,x,y,size,color,width=2000) {
    c.font = 'bold ' + size + 'px ' + serif;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(s,x,y,width);
  }
  function circle(x,y,r,color,weight=0) {
    c.beginPath(); c.arc(x,y,r,0,PI*2);
    if (weight) { c.strokeStyle = color; c.lineWidth = weight; c.stroke(); }
    else { c.fillStyle = color; c.fill(); }
  }
  // Interior blinds, recesses, and brass muntins seen behind the glints.
  Array.from({length:8},(_,k)=>{
    const x=(k%4)*256,y=(k>>2)*512
    tile('sash'+k,x,y,256,512,()=>{
      const lit=k===2||k===6
      const tint=lit?'#f0dbb1':'#7b8183'
      rect(0,0,256,512,'#262927')
      gradient(7,6,242,498,...(lit?['#494134','#e2caa7','#9f805c','#433326']:['#10171d','#414848','#212829','#131b22']))
      for(let j=0;j<3;j++){
        const a=7+82*j
        const bottom=[122,68,171,412,264,317,244,443][k]+rnd()*38
        for(let y=10;y<bottom;y+=5){
          rect(a,y,80,4,lit?'#ebdec780':'#888e8d50')
          rect(a,y,80,1,lit?'#fcf3d394':'#c2d7db34')
        }
        if(k%2===0){
          rect(a+5,bottom+31,74,6,lit?'#ffffd7':'#839493')
          rect(a+12,bottom+54,59,3,lit?'#fbe9be':'#677479')
        }
        for(let t=0;t<5;t++){
          const dy=294+rnd()*112
          rect(a+t*16,dy,12,467-dy,'#1014175a')
          rect(a+t*16,dy+5,10,3,'#ffffd21a')
        }
        rect(a,bottom,80,3,tint)
      }
      for(const p of [5,86,169,250]){
        rect(p-3,0,7,512,'#201d1b');rect(p,0,2,512,'#98866d')
      }
      for(const p of [3,110,315,505]){
        rect(0,p,256,8,'#1c2021');rect(0,p,256,2,'#988570')
      }
      gradient(0,0,256,80,'#020805ca','#07060500')
      gradient(0,459,256,53,'#09080300','#191b1d9e')
    })
  })
  const banners = ['日本橋三越本店','三越新館','江戸の粋','日本橋髙島屋','大美術展','工芸の美','東京 日本橋','三井記念美術館'];
  banners.forEach((s,n) => tile('banner'+n,1024+n*128,0,128,512,(w,h) => {
    const ink = n===4 || n===5 ? '#543629' : '#fff7e2';
    rect(0,0,w,h,['#a12028','#a31f24','#183954','#ad1b30','#f3ebd6','#edd4b0','#143150','#353634'][n]);
    rect(8,7,2,498,ink); rect(118,7,2,498,ink);
    circle(64,53,30,ink,3);
    text(n===3||n===4?'髙':n===7?'井':n===5?'匠':'越',64,54,44,ink);
    [...s].forEach((a,i) => text(a,64,285+(i-(s.length-1)/2)*48,45,ink));
    text('NIHOMBASHI',64,476,13,ink);
    const g=c.createLinearGradient(0,0,w,0);
    for(let i=0;i<=8;i++) g.addColorStop(i/8,i%2?'#00000026':'#ffffff14');
    rect(0,0,w,h,g);
  }));
  // The other half of this atlas is reserved for architectural ornaments.
  tile('grille',1024,1024,512,512,(w,h)=>{
    gradient(0,0,w,h,'#101d23','#34404a','#465256','#1e2828');
    for(let y=10;y<h;y+=49)for(let x=10;x<w;x+=49) {
      c.save(); c.translate(x,y); c.rotate(PI/4);
      c.strokeStyle='#867256'; c.lineWidth=4; c.strokeRect(-17,-17,34,34); c.restore();
      circle(x,y,5,'#b19a66');
    }
    for(let x=11;x<w;x+=98) {
      rect(x-7,0,14,h,'#242625'); rect(x-6,0,3,h,'#947955');
    }
    for(let y=7;y<h;y+=246)rect(0,y,w,13,'#272724');
  });
  tile('door',1536,1024,512,512,(w,h)=>{
    rect(0,0,w,h,'#46372d');
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const x=12+124*i, y=10+j*166;
      gradient(x,y,115,157,'#9e7842','#30271f','#c3a06c');
      rect(x+7,y+7,101,143,'#362d27'); rect(x+14,y+14,87,129,'#544235');
      circle(x+58,y+78,29,'#927044',6);
      for(let k=0;k<8;k++)circle(x+58+18*Math.sin(k*PI/4),y+78+18*Math.cos(k*PI/4),7,'#b49462');
    }
  });
  ['M I T S U K O S H I','日本橋三越本店','MITSUKOSHI    新 館','三  井  本  館','Takashimaya','日本橋髙島屋'].forEach((s,n)=>{
    tile('sign'+n,0,1536+84*n,1024,84,(w,h)=>{
      rect(0,0,w,h,n===4?'#8d132a':'#292621');
      rect(0,5,w,2,'#c3a874');rect(0,76,w,2,'#c3a874');
      text(s,512,45,56,'#ffebbf',950);
    });
  });
  tile('clock',1024,1536,256,256,(w,h)=>{
    rect(0,0,w,h,'#544738');circle(128,128,122,'#b68e55');circle(128,128,115,'#f2ead3');
    for(let i=1;i<=12;i++)text(i,128+92*Math.sin(i*PI/6),128-92*Math.cos(i*PI/6),25,'#231e1b');
    c.translate(128,128); c.rotate(-PI/3); rect(-4,-62,8,71,'#302a25');
    c.rotate(PI*2/3);rect(-3,-82,6,94,'#302a25');circle(0,0,8,'#a17742');
  });
  ['越','髙','井'].forEach((s,i)=>tile('seal'+i,1280+i*256,1536,256,256,(w,h)=>{
    const ink=i===2?'#dbc193':'#ac202b';
    rect(0,0,w,h,i===2?'#44423b':'#faf4e7');circle(128,128,108,ink,12);
    text(s,128,137,166,ink);
  }));
  tile('relief',1024,1792,1024,256,(w,h)=>{
    gradient(0,0,w,h,'#5a5447','#c4ae85','#786852','#454139');
    for(let i=0;i<4;i++) {
      const x=i*256+128;circle(x,128,111,'#60543c',5); circle(x,126,111,'#dcc497',4);
      for(let j=0;j<12;j++){
        const a=j*PI/6,b=x+72*Math.sin(a),d=128+72*Math.cos(a);
        circle(b,d,23,'#453b30',6); circle(b,d-3,23,'#dfcdab',4);
      }
      circle(x,128,45,'#675b48');circle(x,123,42,'#d6c19b');
    }
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=8;
  const surface = emissiveIntensity => new THREE.MeshStandardMaterial({
    map: tex, roughness:.49, emissiveMap:tex, emissive:0xffffff, emissiveIntensity,
    polygonOffset:true, polygonOffsetUnits:-1,
  });
  const day=surface(.035)
  const glass=surface(.052)
  glass.name='百貨店の上層窓'
  glass.color.set(0x9da9b4)
  glass.roughness=.156
  glass.metalness=.31
  glass.userData.glazing='window'
  const occupied=glass.clone()
  occupied.color.set(0xaaa69d)
  w.lights.push([occupied,.19,.9],[glass,.052,.127])
  return { tiles, day, lit:surface(.46), glass,occupied, ashlar:w.finish.mineral }
}

function facade(w,atlas,ox,oz,angle) {
  const sin = Math.round(Math.sin(angle)), cos = Math.round(Math.cos(angle));
  const X = (x,z)=>ox + x*cos + z*sin, Z = (x,z)=>oz + z*cos - x*sin;
  const finish=m=>[light,stone,sill,shade].includes(m)?w.finish.ashlar(m):m===brass?w.finish.finish(m,.39,.73):m===bronze?w.finish.finish(m,.58,.52):m
  const box = (x,y,z,b,h,d,m,rx=0,rz=0) => w.box(X(x,z),y+.15,Z(x,z),b,h,d,finish(m),angle,rx,rz);
  const cyl = (x,y,z,a,b,h,m,n=12,rx=0,rz=0) => w.cyl(X(x,z),y+.15,Z(x,z),a,b,h,finish(m),n,angle,rx,rz);
  const ball = (x,y,z,a,b,d,m,rz=0,rx=0) => w.ball(X(x,z),y+.15,Z(x,z),a,b,d,m,8,angle,rx,rz);
  const block = (x,z,b,d)=>w.block(X(x,z),Z(x,z),sin?d:b,sin?b:d);
  function art(name,x,y,z,b,h,lit=false,ry=0) {
    let g=atlas.tiles[name],mat=lit?atlas.lit:atlas.day
    if(name.startsWith('sash')){
      const variant=Number(name.slice(-1))%4
      const flip=Math.sin(x*46+y*5+oz*9)>.03
      g=atlas.tiles['sash'+(variant+(flip?4:0))]
      mat=variant===2?atlas.occupied:atlas.glass
    }else if(name==='lobby'||name.startsWith('case')){
      const idx=name==='lobby'?6:[0,3,2,5,8,1,7,4][Number(name.slice(4))%8]
      g=w.finish.photos[idx]
      mat=w.finish.showcase
    }
    w.add(g,mat,X(x,z),y+.15,Z(x,z),angle+ry,0,0,b,h,1);
  }
  function blocks(x,y,z,b,h) {
    const g = new THREE.PlaneGeometry(b,h);
    const uv = g.attributes.uv.array;
    for(let i=0;i<8;i++) uv[i]*=(i%2?h:b)/4.5;
    w.add(g,atlas.ashlar,X(x,z),y+.15,Z(x,z),angle);
  }
  const mesh=(geo,x,y,z,m)=>w.add(geo,m,X(x,z),y+.15,Z(x,z),angle);
  return { box, cyl, ball, block, art, blocks, mesh };
}

function band(f,width,y,layers) {
  for(const [dy,h,d,mat] of layers)f.box(0,y+dy,d/2-.03,width,h,d,mat);
}

function hanging(f,x,y,i,b=1.8,h=7.2) {
  const {box,art} = f;
  for(const sign of [-1,1]){
    box(x,y+sign*h/2,.91,b+.32,.07,.07,brass);
    for(const j of [-1,1])box(x+j*b*.45,y+sign*h/2,.46,.07,.07,.91,bronze);
  }
  box(x,y,.88,b,h,.04,bronze);
  art('banner'+i,x,y,.91,b,h,true);
}

function lantern({box,cyl},x,y,z) {
  box(x,y,z,.22,.63,.12,bronze);
  for(const dy of [-.38,.38])box(x,y+dy,z+.25,.095,.08,.55,bronze);
  cyl(x,y,z+.43,.175,.14,.62,opal,8);
  cyl(x,y+.382,z+.43,.075,.23,.15,bronze,8);
  cyl(x,y-.363,z+.43,.17,.09,.12,bronze,8);
  for(const dx of [-.118,.118])box(x+dx,y,z+.53,.029,.65,.029,bronze);
}

function windows(f,x,y,b,h,k,front) {
  const {box,art} = f;
  box(x,y,.028,b+.23,h+.2,.046,0x5c574f);
  for(const s of [-1,1]){
    box(x+s*(b/2+.029),y,.103,.064,h+.08,.132,bronze)
    box(x,y+s*(h/2+.02),.108,b,.05,.128,bronze)
  }
  art('sash'+k,x,y,.06,b,h,k===2);
  box(x,y-h*.5-.05,.13,b+.36,.15,.32,sill);
  if (!front)return;
  box(x,y+h*.5+.075,.104,b+.29,.14,.25,stone);
  for(const s of [-1,1])box(x+s*(b/2+.086),y,.075,.13,h,.145,light);
  for(const s of [-1,1])box(x+s*b*.162,y,.087,.053,h,.074,bronze);
  box(x,y+h*.272,.087,b,.061,.07,bronze)
  box(x,y-h*.122,.09,b,.038,.061,bronze)
  box(x,y-h*.5-.01,.27,b+.3,.052,.107,0x80776a)
  for(const s of [-1,1])box(x+s*(b/2+.153),y,.158,.052,h+.185,.13,sill)
}

function showroom(f,x,b,k,store,awning) {
  const {box,art,mesh} = f;
  const red = store===2?0x87132b:0x812027;
  box(x,2.335,.12,b,4.43,.2,dark);
  art('case'+k,x,2.34,.24,b-.27,3.68,true);
  mesh(new THREE.PlaneGeometry(b-.27,3.598),x,2.35,.397,glazing);
  box(x,.552,.354,b-.23,.041,.244,bronze)
  box(x,.519,.439,b+.025,.053,.21,brass)
  for(const s of [-1,1]){
    box(x+s*(b/2-.167),2.36,.333,.037,3.635,.214,brass)
    box(x+s*(b/2-.24),2.36,.265,.038,3.635,.056,bronze)
  }
  for(let j=-1;j<=1;j++){
    const fx=x+b*j*.303
    f.cyl(fx,4.073,.356,.079,.069,.11,bronze,10,-.32)
    f.cyl(fx,4.019,.369,.056,.056,.013,opal,10,-.32)
  }
  const px=x+(k%2?.295:-.295)*b
  box(px,.716,.364,.274,.153,.026,0xe3d9c5)
  for(const j of [-1,0,1])box(px,.715+j*.022,.378,j?.138:.19,.009,.004,0x4b453c)
  box(x,.32,.31,b,.42,.53,0x47443e);
  for(const s of [-1,1]) {
    box(x+s*(b/2-.078),2.36,.31,.135,4.03,.28,bronze);
    box(x+s*(b/2-.078),2.36,.456,.038,4.03,.028,brass);
  }
  for(const y of [.54,4.17])box(x,y,.31,b,.052,.3,brass);
  for(const s of [-1,1]){
    box(x+s*b*.314,2.35,.403,.016,3.578,.034,0xa49e8d);
    box(x+s*b*.314,.636,.434,.055,.107,.024,brass);
  }
  if(!awning) {
    box(x,4.42,.47,b+.2,.38,1.14,bronze);
    art('sign'+(store===2?4:0),x,4.43,1.05,b,.32,true);
    return;
  }
  box(x,4.83,.85,b+.23,.105,1.91,red,.44);
  for(let j=-3;j<=3;j++)box(x+j*b*.1425,4.876,.874,.011,.016,1.89,0x9b323a,.44)
  for(const s of [-1,1])box(x+s*b*.458,4.756,.836,.041,.043,1.92,bronze,.44)
  box(x,4.275,1.69,b+.23,.36,.09,red);
  art('sign'+(store===2?4:0),x,4.275,1.748,b*.78,.31,true);
  box(x,4.09,1.69,b+.25,.03,.1,brass);
  for(const s of [-1,1])box(x+s*b*.465,4.19,.88,.036,.048,1.61,bronze,-.15);
}

function entrance(f,b,store) {
  const {box,art,cyl}=f;
  const main=store===0;
  const awning=store===2?0x801229:bronze;
  box(0,2.35,.124,b,4.7,.214,dark);
  box(0,.012,1.6,b*.92,.024,2.9,0x84232b);
  for(let i=-1;i<=1;i++){
    const x=i*b/3, span=b/3;
    art('lobby',x,2.15,.26,span-.13,4.16,true);
    f.mesh(new THREE.PlaneGeometry(span-.12,4.12),x,2.15,.297,glazing);
    for(const dy of [.15,3.25,4.14])box(x,dy,.31,span,.09,.14,brass);
    for(let j=-2;j<=2;j++){
      box(x+j*span*.246,1.68,.33,.066,3.15,.097,bronze);
      if(j!==0)box(x+j*span*.2,1.22,.47,.043,.68,.055,brass);
    }
    box(x-span*.5,2.09,.41,.19,4.22,.21,bronze);
    box(x,4.52,.42,span,.59,.22,0x1c2d44);
    art('seal'+(store===2?1:0),x,4.52,.54,.42,.42,true);
  }
  box(0,5,1.44,b+1.64,.32,3.32,awning);
  box(0,4.84,1.44,b+1.3,.05,3.1,brass);
  box(0,5.35,2.91,b+1.67,.66,.31,awning);
  box(0,5.75,1.44,b+1.83,.143,3.39,brass);
  art('sign'+(store===2?4:0),0,5.338,3.078,7.5,.66,true);
  for(const s of [-1,1]){
    const x=s*(b/2+.275);
    box(x,2.45,.403,.89,4.9,.87,shade);
    box(x,2.4,.82,.56,4.1,.11,stone);
    for(const y of [.35,4.52])box(x,y,.47,1.15,.58,.95,sill);
    lantern(f,x,2.97,.97);
    art('relief',s*(b+9.3)/4,5.36,3.084,(b-6.4)/2,.6,true);
    if(main)lion(f,x-s*.48);
  }
  for(let i=-8;i<=8;i++) {
    const x=i*b/16;
    box(x,4.81,1.5,.06,.08,3.02,bronze);
    for(const z of [1.08,2.4])cyl(x,4.753,z,.12,.12,.049,opal,6);
    if(main)box(x,5.98,2.98,.22,.39,.24,brass,0,PI/4);
  }
}

function lion({box,ball,block},x) {
  const metal=0x3e4438, mane=0x343933;
  block(x,1.58,1.08,2.23);
  box(x,.337,1.6,.95,.674,2.15,0x786b5b);
  for(const y of [.112,.694])box(x,y,1.6,1.07,.163,2.24,sill);
  box(x,.375,2.682,.52,.19,.02,brass);
  ball(x,1.078,1.45,.39,.345,.875,metal);
  ball(x,1.36,1.889,.385,.62,.42,metal);
  ball(x,1.911,2.054,.374,.376,.39,mane);
  ball(x,1.933,2.27,.287,.262,.237,metal);
  ball(x,1.799,2.45,.212,.144,.154,metal);
  ball(x,1.847,2.58,.089,.058,.036,mane);
  for(const s of [-1,1]) {
    const dx=x+s*.213;
    ball(dx,1.061,1.03,.245,.285,.385,metal);
    ball(dx,.929,2.244,.141,.142,.415,metal);
    ball(dx,.899,2.54,.152,.123,.158,metal);
    ball(dx,2.169,2.098,.104,.139,.076,metal,s*-.45);
    ball(x+s*.115,1.989,2.481,.049,.02,.034,brass,s*.21);
    for(let j=0;j<4;j++)ball(x+s*(.29+.027*j),1.79-j*.098,2.106-j*.109,.097,.257,.141,mane,s*.19,.49);
  }
}

const storefronts = [
  // centre, frontage, bays, height, number of upper storeys
  [-175,88,17,31.7,6],
  [-94.5,57,11,40.4,8],
  [336,94,19,32.2,7]
];

function flag(f,atlas,x) {
  const {box,ball,cyl,mesh}=f;
  box(x,7.34,.39,.42,.69,.43,bronze);
  cyl(x,8.51,2.096,.042,.055,3.9,brass,8,.923);
  ball(x,9.687,3.653,.105,.105,.105,brass);
  const corners=atlas.tiles.seal0.attributes.uv;
  for(const side of [-1,1]){
    const g=new THREE.PlaneGeometry(1,1,18,10);
    const {uv,position}=g.attributes;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i),t=side===1?1-u:u;
      const fold=Math.sin(t*12+(1-v)*3)*.088*(1-v);
      position.setXYZ(i,fold+(1-v)*.187,-1.43*(1-v)+1.37*t,1.817*t);
      uv.setXY(i,THREE.MathUtils.lerp(corners.getX(0),corners.getX(1),THREE.MathUtils.clamp(1.6*u-.3,0,1)),
        THREE.MathUtils.lerp(corners.getY(2),corners.getY(0),v));
    }
    g.computeVertexNormals();
    mesh(g,x,8.25,1.76,atlas.day);
  }
}

function serviceFacade(f,width,height,floors) {
  const {box,blocks,art}=f;
  blocks(0,height/2,.012,width,height);
  band(f,width,0,[[.36,.72,.22,shade],[4.76,.32,.53,sill],[height-.3,.56,.52,light]]);
  const count=Math.floor(width/6.2);
  for(let j=0;j<count;j++) {
    const x=width*((j+.5)/count-.5);
    for(let k=0;k<floors;k++) {
      const y=5.11+(height-6.27)*(k+.5)/floors;
      art('sash'+((j+k)%3===0?3:1),x,y,.066,3.45,2.14);
      box(x,y-1.136,.156,3.7,.156,.354,sill);
    }
    box(x,2.27,.105,4.88,4.54,.21,0x676762);
    if(j%3) {
      art('grille',x,2.473,.229,4.53,3.54);
    } else {
      for(let i=0;i<14;i++)box(x,.14+i*.31,.224,4.59,.291,.094,0x979490);
    }
    box(x,4.338,.633,5.34,.15,1.3,bronze);
    if(j%2===0)lantern(f,x+2.74,3.05,.18);
  }
}

function clockBay({box,cyl,art}){
  box(0,9.672,.354,4.694,5.135,.363,bronze);
  art('grille',0,9.633,.555,4.52,4.748);
  for(const s of [-1,1]){
    const x=2.332*s;
    box(x,10.14,.413,.468,6.41,.581,sill);
    cyl(x,10.113,.7,.19,.243,5.36,light,10);
    for(const y of [7.441,12.785]){
      box(x,y,.622,.733,.412,.761,stone);
      box(x,y+.213,.659,.854,.12,.806,sill);
    }
  }
  for(let i=0;i<19;i++){
    const angle=(i+.5)*PI/19;
    const x=Math.cos(angle),y=Math.sin(angle);
    box(x*2.333,y*2.333+12.724,.543,.47,.382,.645,stone,0,angle);
    box(x*2.102,y*2.102+12.724,.785,.097,.338,.135,brass,0,angle);
  }
  box(0,15.016,.646,.59,.874,.859,sill);
  box(0,15.046,1.05,.37,.372,.154,brass,0,PI/4);
  cyl(0,11.94,.699,1.969,1.969,.547,bronze,36,PI/2);
  cyl(0,11.94,.964,1.819,1.819,.14,brass,36,PI/2);
  box(0,11.94,.881,3.527,3.527,.299,bronze);
  art('clock',0,11.94,1.047,3.424,3.424,true);
  art('relief',0,8.522,.607,4.03,1.0);
}

function departmentStore(w,atlas,store) {
  const [z,width,bays,height,floors]=storefronts[store];
  const sign=store===2?-1:1;
  const x=-16*sign, theta=sign*PI/2;
  w.land.push([x-39*sign,z,78,width]);
  const front=facade(w,atlas,x,z,theta);
  const {box,block,cyl,art}=front;
  box(0,height/2,-39,width,height,78,stone);
  block(0,-38.69,width+.68,78.62);
  box(0,height,-39,width-.75,.29,77,shade);
  // A raised centre and stepped setback roofline above the department store.
  box(0,height+1.9,-36,width*.63,4,48,stone);
  box(0,height+3.96,-36,width*.63+.7,.26,48.7,shade);
  box(0,height+5.22,-42,width*.43,2.6,29,sill);
  for(let i=0;i<5;i++) {
    box((i-2)*5.8,height+5,-23,4.7,1.9,2.6,0xb9b7af);
    box((i-2)*5.8,height+5,-21.68,4.3,1.55,.05,0x706f6a);
  }
  function elevation(f,B,N,main,reverse) {
    const {box,art,blocks}=f;
    const pitch=(B-1.2)/N, floor=(height-7.4)/floors;
    blocks(0,height/2,.012,B,height);
    band(f,B,0,[
      [.26,.52,.31,0x5c5851],[.58,.14,.37,sill],[5.36,.29,.52,shade],
      [5.6,.23,.64,light],[5.87,.27,.45,sill],[6.12,.19,.54,stone]
    ]);
    band(f,B,height,[
      [-1.55,.17,.44,shade],[-1.32,.28,.54,light],[-.85,.7,.44,store===1?sill:stone],
      [-.45,.16,.6,sill],[-.22,.31,.83,light],[.05,.26,.92,shade],[.26,.16,.78,sill]
    ]);
    if (store===0) band(f,B,height-5.67,[[0,.27,.43,sill],[.19,.161,.52,light]]);
    if (store===2) band(f,B,height-5.32,[[0,.34,.56,0x868378],[.19,.108,.7,brass]]);
    if (store===1) band(f,B,height-9.8,[[0,.27,.7,sill],[.22,.12,.79,light]]);
    for(let i=0;i<N;i++){
      const j=i-(N-1)/2, x=j*pitch;
      const show = main || (reverse?i>=N-6:i<6);
      const lobby=main&&Math.abs(j)<=1;
      const windowWidth=pitch*(store===1?.765:store===2?.584:.65);
      if(!lobby) {
        if(show) showroom(f,x,pitch-.97,(i+(j>0?1:0)+store*3)%8,store,store!==1);
        else windows(f,x,2.83,pitch*.67,3.41,3,false);
      }
      const span=store===1?1.32:1;
      if(store===1)box(x,(height+4.72)*.5,.027,pitch*.803,height-7.53,.02,dark);
      for(let k=0;k<floors;k++){
        const y=6.07+floor*(k+.5);
        const sash=(i*17+k*9)%13===0?2:(i*11+k*5)%7===1?3:(i+k*3)%5===1?1:0;
        windows(f,x,y,windowWidth,floor*.666*span,sash,main);
        if(main&&store===2&&k<floors-1) {
          box(x,y+floor*.5,.109,windowWidth,.74,.1,0x6b6659);
          art('relief',x,y+floor*.5,.17,windowWidth-.085,.62);
        }
        if(main&&store===0&&k===0){
          box(x,y+floor*.5,.19,windowWidth+.64,.23,.42,light);
          for(const s of [-1,1])box(x+s*windowWidth*.45,y+floor*.42,.115,.31,.52,.22,sill);
        }
      }
      if (main&&store!==1) {
        for(let t=-2;t<=2;t++)box(x+t*.85,height-.83,.485,.33,.45,.3,light);
      }
      if(main && store===2) {
        const radius=windowWidth*.56;
        for(let m=0;m<11;m++){
          const angle=(m+.5)*PI/11;
          box(x+radius*Math.cos(angle),height-2.4+radius*Math.sin(angle),.342,.315,.454,.31,sill,0,angle);
        }
      }
    }
    for(let i=0;i<=N;i++){
      const x=(i-N/2)*pitch;
      const broad=(i===0 || i===N || Math.abs(i-N/2)===1.5);
      const b=broad?1.055:store===2?.95:.76;
      box(x,(height+4.5)/2,.166,b,height-7.5,.376,store===2?sill:stone);
      if (main) {
        for(const s of [-1,1]) {
          box(x+b*.353*s,(height+4.5)/2,.391,.102,height-8.1,.106,light);
          if(store===1)box(x+b*.255*s,(height+4.5)/2,.363,.04,height-8,.043,shade);
        }
        for(const y of [6.52,height-1.95]) {
          box(x,y,.257,b+.24,.51,.55,sill);
          box(x,y+.26,.302,b+.34,.134,.63,light);
        }
        if(store!==1)art('relief',x,height-1.974,.545,b,.32);
      }
      if(store===1&&!main){
        for(const s of [-1,1])box(x+s*b*.29,18.266,.356,.092,23.95,.174,0x9c8665);
        box(x,5.786,.457,b+.19,.627,.326,0xb6a689);
        if(i%2===0)lantern(f,x,3.02,.4);
      }
      if(!(main&&Math.abs(i-N/2)<1.5)){
        box(x,2.83,.169,.71,5.46,.384,sill);
        box(x,.54,.232,.86,1.08,.48,shade);
        if(main) {
          box(x,3.26,.367,.58,4.12,.096,light);
          if(i%2===0)lantern(f,x,3.05,.43);
        }
      }
    }
  }
  elevation(front,width,bays,true,false);
  for(const s of [-1,1]){
    const side=facade(w,atlas,x-39*sign,z-s*sign*width/2,theta+s*PI/2);
    elevation(side,78,15,false,s<0);
    const at=-s*30.72;
    side.box(at,6.85,.48,13.41,1.37,.33,bronze);
    side.art('sign'+[0,2,4][store],at,6.85,.659,13.2,1.26,true);
    if(store===1||store===2){
      side.box(at,height-5.67,.35,5.47,5.47,.49,sill);
      side.art('seal'+(store===1?0:1),at,height-5.67,.624,4.92,4.92,true);
      hanging(side,-s*35.84,14.6,store===1?1:3,2.46,9.84);
    }
  }
  serviceFacade(facade(w,atlas,x-78*sign,z,theta+PI),width,height,floors);
  const pitch=(width-1.2)/bays;
  entrance(front,3*pitch-.98,store);
  box(0,6.61,.523,11.17,1.15,.23,bronze);
  art('sign'+[1,2,5][store],0,6.61,.648,11,1.06,true);
  for(const s of [-1,1]) {
    const x=s*(width/2-pitch*1.13);
    hanging(front,s*pitch*2,14.43,[0,1,3][store],2.12,8.47);
    if(store!==1)hanging(front,s*pitch*5,17.56,store===2?(s>0?4:5):(s>0?2:6),2.26,9.04);
    box(x,height+1.27,-5.62,2.16*pitch,2.52,11.24,stone);
    box(x,height+2.56,-5.61,2.16*pitch+.37,.35,11.52,shade);
    if(store===0) {
      flag(front,atlas,s*6.35);
      box(x,height+3.75,-5.78,1.77*pitch,2.64,9.17,stone);
      box(x,height+5.23,-5.78,1.79*pitch+.31,.38,9.45,light);
      box(x,height+5.67,-5.78,1.64*pitch,.57,8.55,copper);
      for(let j=-1;j<=1;j++)art('sash1',x+j*2.49,height+3.77,-1.173,1.69,1.85);
      for(let j=-3;j<=3;j++)box(x+j*1.33,height+1.51,.139,.72,1.36,.316,sill);
    }
    if(store===1) {
      const offset=(width/2-.72)*s;
      box(offset,21.8,1.33,.22,8.54,2.43,bronze);
      for(const a of [-1,1])art('banner1',offset+a*.12,21.8,1.33,2.06,8.14,true,a*PI/2);
    }
  }
  if(store===0){
    clockBay(front);
    box(0,height+2.43,-3.11,13.8,5.1,5.92,stone);
    for(const y of [height+1.07,height+4.91,height+5.21])box(0,y,-3.11,14.52,.28,6.5,sill);
    for(const s of [-1,1])for(let j=3;j<=6;j++)box(s*j,height+3.02,.052,.44,3.65,.56,light);
    cyl(0,height+3.02,.14,2.496,2.496,.57,brass,32,PI/2);
    art('seal0',0,height+3.02,.46,3.94,3.94,true);
  } else {
    box(0,height-4,.45,4.84,4.84,.41,sill);
    art('seal'+(store===2?1:0),0,height-4,.673,4.43,4.43,true);
  }
}

// The broad horizontal cornice at Mitsui Honkan rests on fluted Corinthian
// columns. A shallow convex taper (entasis) catches the sunlight at eye level.
function columnShaft() {
  const positions=[], normals=[], faces=[],uv=[];
  const profile=[[1.22,.748],[3.82,.76],[7.8,.71],[11.12,.643]];
  const count=80;
  profile.forEach(([y,r],i)=>{
    for(let j=0;j<count;j++){
      const a=2*PI*j/count;
      const radius=r-[.01,.056,.01,0][j%4],normal=a+[.51,0,-.51,0][j%4];
      positions.push(Math.sin(a)*radius,y,Math.cos(a)*radius);
      normals.push(Math.sin(normal),.008,Math.cos(normal));
      uv.push(.5+.49*Math.cos(normal), (y-1.22)/9.9);
      const v=i*count+j,u=i*count+(j+1)%count;
      if(i)faces.push(v-count,u-count,v,v,u-count,u);
    }
  });
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  mesh.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  mesh.setIndex(faces);
  return mesh;
}

function colonnade(f,bays,width,front,shaft,wash) {
  const {box,blocks,art,mesh,cyl,block}=f;
  const pitch=(width-4.8)/bays;
  blocks(0,7,.012,width,14);
  band(f,width,0,[
    [.19,.38,.45,shade],[.54,.32,.58,sill],[.815,.23,.43,light],
    [12.91,.36,2.34,stone],[13.18,.18,2.58,light],
    [13.7,.84,2.33,sill],[14.19,.17,2.57,stone],[14.36,.19,2.67,light],
    [14.54,.22,2.82,shade]
  ]);
  for(let j=0;j<=bays;j++) {
    const x=(j-bays/2)*pitch;
    const square=j===0||j===bays;
    const z=1.35;
    block(x,z,2.29,2.18);
    box(x,.387,z,2.26,.774,2.17,shade);
    box(x,.796,z,2.12,.19,2.1,stone);
    if(square){
      box(x,6.34,z,1.78,11.51,1.63,sill);
      for(let k=0;k<14;k++)box(x,1.3+k*.761,z+.8,1.78,.026,.067,shade);
    } else {
      for(const [y,a,b,h,m] of [
        [.97,.975,.975,.2,sill],[1.123,.754,.902,.11,stone],[1.221,.805,.805,.135,light],
        [11.15,.73,.71,.121,sill],[11.33,.76,.675,.25,light],[11.84,.879,.695,.79,shade],
        [12.24,.987,.865,.179,stone]
      ])cyl(x,y,z,a,b,h,m,16);
      mesh(shaft,x,0,z,wash);
      for(let k=0;k<12;k++){
        const a=k*PI/6;
        const dx=Math.sin(a), dz=Math.cos(a);
        cyl(x+dx*.746,11.893,z+dz*.746,.182,.062,.729,stone,5);
        cyl(x+dx*.914,12.188,z+dz*.914,.105,.146,.238,light,5);
      }
    }
    box(x,12.433,z,2.13,.21,2.08,sill);
    box(x,12.639,z,2.24,.223,2.19,light);
    art('relief',x,12.429,z+1.048,2.09,.206);
    for(let k=-2;k<=2;k++)box(x+k*.392,14.072,2.362,.203,.23,.28,light);
    if(j===bays)continue;
    const win=x+pitch*.5;
    const size=pitch*.618;
    const entrance=j===(bays-1)/2;
    box(win,6.768,.096,size+.4,10.27,.173,bronze);
    art('grille',win,9.399,.203,size,4.67);
    art(entrance?'door':'grille',win,4.339,.203,size,4.61);
    for(const y of [1.89,6.78,11.88]){
      box(win,y,.279,size+.72,.319,.526,shade);
      box(win,y+.212,.324,size+.91,.179,.633,light);
    }
    for(const s of [-1,1])box(win+s*(size*.5+.148),6.811,.239,.294,10.414,.334,sill);
    if(entrance) {
      box(win,3.27,.38,size+.22,5.63,.448,bronze);
      art('door',win,3.215,.621,size,5.55,true);
      box(win,6.341,.448,size+.59,.71,.55,bronze);
      art('sign3',win,6.355,.734,size+.373,.604,true);
      box(win,.35,.986,size+1,.73,1.64,shade);
      block(win,1.15,size+1,2.21);
      for(const s of [-1,1]){
        lantern(f,win+s*(size/2+.317),3.8,.446);
        box(win+s*.237,2.117,.7,.066,1.227,.132,brass);
      }
      for(let k=0;k<4;k++)box(win,.52-.14*k,1.88+k*.155,size+1.17,.158,.472,stone);
    }
    if(front)art('seal2',win,13.702,2.319,.715,.715);
  }
}

function mitsui(w,atlas) {
  const shaft=columnShaft(), front=facade(w,atlas,-17.85,-279,PI/2);
  // Bake the grazing uplights into the column UVs to keep lighting inexpensive.
  const falloff=document.createElement('canvas');
  falloff.width=64;falloff.height=256;
  const ctx=falloff.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,256);
  gradient.addColorStop(0,'#9e8773');gradient.addColorStop(.39,'#8c7767');
  gradient.addColorStop(.86,'#f6e1d8');gradient.addColorStop(1,'#fff4d5');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,256);
  const fall=ctx.createLinearGradient(0,0,64,0);
  fall.addColorStop(0,'#100e0c');fall.addColorStop(1,'#100e0c00');
  ctx.fillStyle=fall;ctx.fillRect(0,0,64,256);
  const map=new THREE.CanvasTexture(falloff);
  map.colorSpace=THREE.SRGBColorSpace;
  const wash=new THREE.MeshStandardMaterial({color:stone,emissive:0xffbd81,emissiveMap:map,emissiveIntensity:0});
  w.lights.push([wash,0,.51]);
  w.land.push([-55,-279,78,66]);
  front.box(0,7.267,-37.15,62.3,14.534,74.3,sill);
  front.block(0,-36.84,63.11,74.97);
  front.box(0,22.53,-37.15,65.7,16.111,77.7,stone);
  front.box(0,31.99,-38.2,56.2,3.78,64.3,shade);
  front.box(0,33.94,-38.2,56.6,.44,64.7,stone);
  front.box(0,34.58,-42.2,37,.88,39.7,sill);
  serviceFacade(facade(w,atlas,-92.15,-279,-PI/2),62.3,14.51,2);
  const back=facade(w,atlas,-93.85,-279,-PI/2);
  back.blocks(0,22.53,.012,65.7,16.11);
  for(let i=-8;i<=8;i++)for(let j=0;j<5;j++)back.art('sash1',i*3.75,16.677+j*2.965,.068,2.08,1.99);
  for(const s of [-1,1]){
    front.box(s*31.765,6.38,.629,1.627,12.76,1.626,sill);
    front.box(s*31.945,13.608,.812,1.876,1.705,1.945,stone);
    front.block(s*31.615,.591,1.865,1.865);
  }
  for(let i=0;i<3;i++){
    const s=i===1?1:-1;
    const angle=i===0?PI/2:PI/2+s*PI/2;
    const base=i===0?front:facade(w,atlas,-55,-279-31.15*s,angle);
    colonnade(base,i===0?9:11,i===0?62.3:74.3,i===0,shaft,wash);
    const upper=i===0?facade(w,atlas,-16.15,-279,angle):facade(w,atlas,-55,-279-32.85*s,angle);
    const B=i===0?65.7:77.7;
    upper.blocks(0,22.53,.012,B,16.11);
    band(upper,B,0,[
      [14.91,.52,.73,stone],[15.22,.16,.9,sill],[24.26,.22,.53,sill],[24.46,.17,.64,light],
      [27.16,.27,.54,light],[27.43,.3,.41,shade],[30.31,.36,.59,light],[30.51,.18,.87,shade],
      [30.76,.34,1.12,sill],[31.09,.39,.82,stone]
    ]);
    const n=i===0?17:21;
    for(let j=0;j<n;j++){
      const x=(j-(n-1)/2)*(B-1.2)/n;
      for(let k=0;k<5;k++)windows(upper,x,16.677+k*2.965,2.08,1.99,(k*9+j)%14===0?2:0,i===0);
      upper.box(x,30.078,.422,.44,.44,.459,stone);
      if(i===0&&j%2===0)upper.box(x,24.016,.318,.623,.59,.629,light);
    }
  }
  hanging(front,20.7,6.948,7,1.61,6.44);
}

export function buildLandmarks(w) {
  const atlas=surfaces(w);
  w.lights.push([atlas.lit,.34,.94],[opal,.39,1.82]);
  for(let i=0;i<3;i++)departmentStore(w,atlas,i);
  mitsui(w,atlas);
  // Glazed multi-level passage between the main and annex buildings.
  const link=facade(w,atlas,-39,-127,PI/2);
  link.box(0,16.592,-4.6,8.1,21.18,9.2,dark);
  for(let i=0;i<5;i++) {
    const y=6.3+i*4.136;
    link.box(0,y,-4.6,8.31,.578,9.5,sill);
    for(let j=-1;j<=1;j++)link.art('sash1',j*2.686,y+2.1,.015,2.626,3.617);
  }
  link.box(0,27,-4.6,8.31,.74,9.5,stone);
}
