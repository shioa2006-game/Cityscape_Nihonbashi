import * as THREE from 'three';

// Nihonbashi, 1911. Dimensions and ornamental silhouettes after
// 道路行政セミナー 2011.10「日本橋架橋100年」, table 1 and fig. 2.
const PI = Math.PI, TAU = 2 * PI;
const {sin, cos, sqrt} = Math;
const sides = [-1, 1];

function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function materials(w) {
  let seed = 19110403;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  function surface(base, fleck, weathering, amount, streak, metalness = 0) {
    const map = paint(512,512, ctx => {
      ctx.fillStyle = base;
      ctx.fillRect(0,0,512,512);
      for (const scale of [86,24,5]) {
        for (let i = 0; i < 125000 / (scale * scale); i++) {
          const x = random() * 512, y = random() * 512;
          ctx.globalAlpha = random() * amount * .47;
          ctx.fillStyle = random() > .5 ? fleck : weathering;
          ctx.beginPath();
          ctx.ellipse(x,y,scale * .9,scale * (.1+random()),0,0,TAU);
          ctx.fill();
        }
      }
      for (let i = 0; i < streak; i++) {
        ctx.globalAlpha = random() * .11;
        ctx.fillStyle = weathering;
        ctx.fillRect(random()*512,0,random()*5,random()*480);
      }
      ctx.globalAlpha = 1;
      // A single pixel-buffer pass keeps the grain off the canvas command queue.
      const pixels = ctx.getImageData(0,0,512,512), data=pixels.data;
      for (let i=0;i<data.length;i+=4) {
        const tint=(random()+random()-1)*amount*86;
        data[i]+=tint; data[i+1]+=tint; data[i+2]+=tint;
      }
      ctx.putImageData(pixels,0,0);
    });
    return new THREE.MeshStandardMaterial({
      map, roughness: metalness ? .62 : .86, metalness,
      bumpMap: map, bumpScale: metalness ? .003 : .008,
    });
  }
  return {
    granite: w.finish.granite,
    stone: w.finish.ashlar(0xa39787,1.85),
    patina: surface('#42736a','#a4cbb0','#19332f',.53,53,.34),
    bronze: Object.assign(surface('#2b514b','#78aa92','#162022',.43,120,.37),{side:THREE.DoubleSide}),
    verdigris: w.mat(0x679787,.58,.27),
    ox: w.mat(0x203935,.63,.38),
    brass: w.mat(0xbb945b,.48,.42),
    glass: new THREE.MeshStandardMaterial({
      color:0xfff1d6, roughness:.29, emissive:0xffcb85, emissiveIntensity:1.5,
    }),
    concrete: w.finish.cast,
    steel: w.finish.oldMetal,
  };
}

// Rotational mouldings and the square-section balusters share the same profiles.
function lathe(w, x, y, z, profile, mat, segments = 12, sx = 1, sz = 1) {
  const points = profile.map(([h,r])=>new THREE.Vector2(r,h));
  let geo = new THREE.LatheGeometry(points,segments);
  if (segments === 4) {
    geo = geo.toNonIndexed();
    geo.computeVertexNormals();
    sx *= Math.SQRT2;
    sz *= Math.SQRT2;
  }
  w.add(geo,mat,x,y,z,segments === 4 ? PI/4 : 0,0,0,sx,1,sz);
}

// Tapered tubes with independent horizontal and sagittal radii. The profile is
// specified in the YZ plane and is swept through X for the sculptural details.
function sweep(w, points, mat, segments = 7) {
  const pos = [], idx = [], uv = [];
  let tangent = null;
  for (let i=0;i<points.length;i++) {
    const [x,y,z,r,s=r] = points[i];
    const a = points[Math.max(0,i-1)], b = points[Math.min(points.length-1,i+1)];
    const t = new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    if (!tangent) tangent = Math.abs(t.x) < .9 ? new THREE.Vector3(1,0,0) : new THREE.Vector3(0,0,1);
    const normal = new THREE.Vector3().crossVectors(t,tangent).normalize();
    tangent.crossVectors(normal,t).normalize();
    for (let j=0;j<segments;j++) {
      const c = r * cos(TAU*j/segments), d = s * sin(TAU*j/segments);
      pos.push(x+tangent.x*c+normal.x*d, y+tangent.y*c+normal.y*d, z+tangent.z*c+normal.z*d);
      uv.push(j / segments, i / (points.length-1));
      if (i) {
        const k = (i-1)*segments+j, q = (i-1)*segments+(j+1)%segments;
        idx.push(k,q,k+segments,q,q+segments,k+segments);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  w.add(geo,mat);
}

// Carve one creature in local space with +z running from rump to snout.
function sculpture(w, m, x,y,z, dir, lion) {
  const {bronze:b,patina:p,verdigris:v,ox} = m;
  const tube = (ps,mat=p,n=7) => {
    // Split the sculpted curves at their Catmull-Rom midpoints, including
    // the two radius channels so the legs taper smoothly into the paws.
    const raw=ps.map(([i,j,k,r,s=r])=>[x+i,y+j,z+dir*k,r,s]);
    const spline=[];
    for (let i=0;i<raw.length;i++) {
      spline.push(raw[i]);
      if (i===raw.length-1 || n<6) continue;
      const prev=raw[i-1]||raw[i],next=raw[i+2]||raw[i+1];
      spline.push(raw[i].map((q,j)=>(9*(q+raw[i+1][j])-prev[j]-next[j])/16));
    }
    sweep(w,spline,mat,n);
  };
  const oval = (i,j,k,a,h,d,mat=p,angle=0,n=8) => w.ball(x+i,y+j,z+dir*k,a,h,d,mat,n,0,dir*angle);
  const ringlet = (cx,cy,cz,r,size,side) => {
    const pts = [];
    for (let i=0;i<=11;i++) {
      const t = i / 11, a = side * (t*TAU*1.13+.85);
      pts.push([cx + cos(a)*r*(1-t),cy + sin(a)*r*(1-t),cz+t*.043,size*(1-t*.72)]);
    }
    tube(pts,p,5);
  };
  // Seated haunches, arched breast, curved neck, and tapering jaw.
  tube([[0,.16,.26,.02],[0,.25,.29,.17,.21],[0,.43,.29,.215,.25],
    [0,.63,.36,.186,.26],[0,.8,.46,.222,.25],[0,.95,.51,.195,.194],
    [0,1.11,.55,.148,.157],[0,1.3,.62,.11,.125],[0,1.33,.66,.01]],b,13);
  tube([[0,1.19,.45,.02],[0,1.23,.55,.149,.19],[0,1.26,.65,.18,.18],
    [0,1.29,.76,.163,.14],[0,1.32,.85,.105,.089],[0,1.37,.96,.089,.075],
    [0,1.38,1.01,.058,.051],[0,1.38,1.026,.008]],p,12);
  tube([[0,1.14,.68,.09],[0,1.19,.8,.106,.055],[0,1.25,.927,.081,.043],
    [0,1.29,.969,.066,.031],[0,1.3,.98,.012]],b);
  // Twisted tail and beard tendrils.
  tube([[0,.39,.23,.075],[0,.48,.08,.059],[0,.62,.01,.045],
    [0,.76,.08,.052],[0,.84,.19,.061],[0,.96,.21,.036],[0,1.04,.17,.001]]);
  for (let i=-1;i<2;i++) {
    const a = i*.054;
    tube([[a,1.19,.8,.043],[a,1.12,.83,.038],[a,1.04,.78,.033],
      [a,.96,.795,.026],[a,.89+Math.abs(a),.84,.002]],i?p:v,5);
  }
  for (const side of sides) {
    const s = side;
    oval(.154*s,.378,.362,.148,.28,.238,p,-.59,12);
    tube([[s*.152,.46,.424,.133],[s*.205,.284,.225,.093],
      [s*.214,.127,.26,.071],[s*.214,.071,.395,.078,.06],[s*.212,.042,.527,.069,.045],
      [s*.211,.031,.563,.015,.025]],b);
    oval(s*.179,.816,.49,.112,.19,.125,p,.29,11);
    const frontFoot = lion ? .71 : .012;
    tube([[s*.184,.85,.518,.115],[s*.193,.706,.54,.084],
      [s*.195,.47+frontFoot*.28,.69,.072],[s*.157,.21+frontFoot*.49,.697,.052],
      [s*.153,.073+frontFoot*.6,.769,.068],[s*.15,.049+frontFoot*.6,.846,.02]],p,9);
    for (let i=-1;i<=1;i++) {
      oval(s*.15+i*.043,.053+frontFoot*.6,.804,.028,.057,.076,b,.15,8);
      oval(s*.214+i*.045,.041,.538,.028,.04,.067,p,.08,7);
    }
    // Leaf-shaped ears, eyes, brow, cheek ridges and nostrils.
    tube([[s*.1,1.31,.629,.034],[s*.147,1.39,.587,.057,.032],
      [s*.19,1.485,.526,.028,.039],[s*.209,1.52,.46,.001]],b);
    oval(s*.138,1.324,.775,.036,.033,.039,ox);
    oval(s*.158,1.33,.79,.016,.018,.017,m.brass,0,6);
    tube([[s*.173,1.354,.675,.01],[s*.175,1.373,.75,.033],
      [s*.134,1.375,.811,.032],[s*.114,1.356,.829,.006]],v);
    tube([[s*.167,1.308,.683,.013],[s*.165,1.275,.746,.027],
      [s*.137,1.28,.829,.025],[s*.101,1.326,.896,.001]],p);
    oval(s*.062,1.396,.972,.031,.023,.046,b,-.18,6);
    if (!lion) {
      // Swept horn and wind-blown mane.
      tube([[s*.085,1.381,.674,.054],[s*.085,1.48,.612,.04],
        [s*.103,1.57,.46,.026],[s*.11,1.665,.371,.015],[s*.117,1.76,.373,.001]],v);
      tube([[s*.085,1.28,.878,.018],[s*.13,1.247,.953,.014],
        [s*.148,1.262,1.042,.011],[s*.162,1.292,1.068,.001]],v,5);
      for (let i=0;i<4;i++) {
        const j = 1.311-i*.069, k=.659-i*.039;
        tube([[s*.14,j,k,.041],[s*.19,j-.018,k-.13,.047],
          [s*.192,j+.044,k-.211,.034],[s*.205,j+.046,k-.297,.015],
          [s*.207,j+.011,k-.364,.002]],i%2?b:p,6);
      }
      // The kirin's raised dorsal fins resemble a fan. Scallops are folded
      // membranes between spines, each with its own tubular leading edge.
      const tips = [[.465,1.635,-.169],[.495,1.427,-.185],[.502,1.251,-.196],
        [.489,1.074,-.184],[.469,.903,-.114],[.445,.75,-.055],[.418,.621,.015]];
      const root=[s*.218,.836,.47];
      for (let i=0;i<tips.length;i++) {
        const [a,h,k]=tips[i];
        tube([[...root,.045],[s*.297,.964-i*.057,.35,.037],
          [s*(a-.042),h*.59+.339,k*.47+.084,.028],[s*a,h,k,.003]],i%2?v:p,6);
        if (!i) continue;
        const [ax,hy,kz]=tips[i-1];
        const wing = new THREE.BufferGeometry();
        wing.setAttribute('position',new THREE.Float32BufferAttribute([
          ...root,s*ax,hy,kz,s*(a+ax)/2,(h+hy)/2-.055,(k+kz)/2+.093,
          s*a,h,k,s*(a+.01),.87-i*.033,.16,
        ],3));
        wing.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,.5,1,1,.4,.4],2));
        wing.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);
        wing.computeVertexNormals();
        w.add(wing,b,x,y,z,0,0,0,1,1,dir);
      }
      for (let i=0;i<4;i++) {
        const h = .683-i*.095;
        tube([[s*.248,h,.212,.01],[s*.284,h-.05,.314,.021],[s*.274,h-.13,.352,.001]],p,5);
      }
      // Layered scales along the breast and a curled relief on the haunch.
      for (let i=0;i<6;i++) {
        const h=1.028-i*.068, k=.695-i*.007;
        tube([[s*.134,h,k-.045,.011],[s*.081,h-.032,k+.022,.018],
          [0,h-.066,k+.029,.009]],i%2?p:b,6);
      }
      const scroll=[];
      for (let i=0;i<=18;i++) {
        const u=i/18, a=u*8.57;
        scroll.push([s*(.268+u*.055),.39+cos(a)*.193*(1-u),.381+sin(a)*.161*(1-u),.034-u*.021]);
      }
      tube(scroll,b,5);
    } else {
      // Mane curls of the four guardian lions.
      for (let i=0;i<=6;i++) {
        const angle = .15 + i*.48;
        const a = s*.235*sin(angle), h = 1.188+.29*cos(angle);
        oval(a,h,.597,.098,.125,.107,b,0,9);
        ringlet(a,h,.695,.074,.031,s);
      }
    }
  }
  if (lion) {
    oval(0,1.28,.86,.155,.089,.113,p,.15);
    oval(0,1.344,.962,.109,.058,.058,b);
    // Tokyo's six-rayed emblem, braced between the front paws.
    w.cyl(x,y+.287,z+.798*dir,.262,.26,.083,b,24,0,PI/2);
    w.cyl(x,y+.287,z+.848*dir,.23,.23,.028,ox,24,0,PI/2);
    for (let i=0;i<3;i++) w.box(x,y+.287,z+.868*dir,.082,.476,.026,p,0,0,i*PI/3);
    w.cyl(x,y+.287,z+.89*dir,.132,.132,.026,p,20,0,PI/2);
    w.cyl(x,y+.287,z+.905*dir,.086,.086,.01,b,20,0,PI/2);
  }
}

function lantern(w,m,x,y,z,k=1) {
  // Crown finial, bell cap, six bowed ribs and a milky opaline globe.
  const shape = (profile,mat,n) => lathe(w,x,y,z,profile.map(([h,r])=>[h*k,r*k]),mat,n);
  shape([[0,.01],[0,.103],[.035,.117],[.075,.093],[.135,.168],[.173,.173],
    [.192,.129]],m.bronze,10);
  shape([[.16,.12],[.235,.174],[.382,.227],[.493,.222],[.574,.169]],m.glass,12);
  shape([[.55,.157],[.559,.228],[.581,.251],[.615,.245],[.62,.291],
    [.654,.281],[.678,.166],[.743,.088],[.77,.063],[.792,.076],[.828,.042],
    [.855,.061],[.908,.027],[.979,.001]],m.patina,12);
  for (let i=0;i<6;i++) {
    const a=i*TAU/6;
    sweep(w,[[.133,.159],[.184,.236],[.23,.383],[.229,.494],[.194,.567]].map(
      ([d,h])=>[x+d*k*cos(a),y+h*k,z+d*k*sin(a),.014*k]),m.bronze,4);
  }
}

function bouquet(w,m,x,y,z,k) {
  const base = [[0,.267],[.067,.285],[.124,.205],[.21,.189],[.328,.083],
    [.426,.144],[.487,.133],[.517,.166],[.594,.13],[.752,.077],[.783,.104]];
  lathe(w,x,y,z,base.map(([h,r])=>[h*k,r*k]),m.bronze,12);
  for (let i=0;i<4;i++) {
    const a=i*PI/2;
    sweep(w,[[0,.38,.096],[.157,.387,.082],[.276,.267,.057],
      [.39,.25,.058],[.466,.315,.087],[.466,.388,.071]].map(([d,h,r])=>
      [x+d*k*cos(a),y+h*k,z+d*k*sin(a),r*k]),m.patina,8);
    lantern(w,m,x+.466*k*cos(a),y+.347*k,z+.466*k*sin(a),k*.82);
  }
  lantern(w,m,x,y+k*.764,z,k);
}

function monument(w,m,x,z,d,plate) {
  // The taller central pedestal carries two back-to-back kirin, while each
  // entrance pedestal has one guardian lion facing away from the bridge.
  const centre = d===0;
  const dx = centre ? 1.52 : 1.28, dz = centre ? 3.58 : 2.22;
  const height = centre ? 1.602 : 1.447;
  const mid = z+.415*d;
  const courses = [
    [.14,.312,0,m.stone],[.312,.42,.053,m.granite],[.42,.49,.083,m.stone],
    [.49,height-.21,.117,m.granite],[height-.21,height-.153,.094,m.stone],
    [height-.153,height-.108,.051,m.granite],[height-.108,height,.022,m.granite],
  ];
  for (const [low,high,inset,mat] of courses)
    w.box(x,(low+high)/2,mid,dx-inset*2,high-low,dz-inset*2,mat);
  w.block(x,mid,dx,dz);
  if (!centre) {
    const direction = -Math.sign(x);
    w.box(x+direction*(dx/2-.105),.865,mid,.041,.853,.398,m.bronze);
    w.plane(x+direction*(dx/2-.079),.865,mid,.352,.808,plate,direction*PI/2);
  }
  const H = centre ? 4.98 : 3.17;
  const r = centre ? .36 : .273;
  const b = m.bronze;
  const moulding = (y,radius,thickness,mat) => w.box(x,y+height,z,radius*2,thickness,radius*2,mat);
  lathe(w,x,height,z,[[0,0],[0,r+.159],[.095,r+.159],[.13,r+.126],[.186,r+.118],
    [.232,r+.089],[.322,r+.064],[1.257,r+.036],[1.451,r-.002],
    [H-.441,r-.084],[H-.1,r-.076],[H-.091,0]],m.patina,4);
  for (const [y,p,t,mat] of [
    [.112,.162,.043,b],[.205,.133,.059,m.patina],[.285,.108,.049,b],
    [.41,.094,.071,m.patina],[1.165,.066,.082,b],[1.248,.089,.048,m.patina],
    [1.369,.04,.089,b],[H-.449,-.025,.081,m.patina],[H-.182,.032,.094,b],
    [H-.107,.109,.066,m.patina],[H-.034,.145,.079,b],
  ]) moulding(y,r+p,t,mat);
  for (let i=0;i<4;i++) {
    const angle = i*PI/2;
    const detail = (side,h,offset,radius) => [
      x+cos(angle)*offset-sin(angle)*side, height+h,
      z+sin(angle)*offset+cos(angle)*side, radius,
    ];
    for (const sign of sides) {
      // Top-edge acanthus festoons, drooping to the middle of each face.
      sweep(w,[[.194,.164,.043],[.203,.362,.041],[.178,.554,.038],
        [.092,.61,.033],[0,.652,.043]].map(([side,h,size])=>
        detail(sign*side,H-h,r-.064,size)),m.verdigris,6);
      // Raised edge ribs on the tapered column.
      sweep(w,[detail(sign*(r-.033),1.356,r-.001,.026),
        detail(sign*(r-.111),H-.315,r-.078,.02)],m.bronze,5);
      for (let j=0;j<3;j++) {
        const h = 1.497+j*.205;
        sweep(w,[detail(0,h,r-.006,.031),detail(.081*sign,h+.075,r+.027,.064),
          detail(.157*sign,h+.211,r-.027,.002)],m.bronze,6);
      }
    }
    const [a,h,c]=detail(0,H-.325,r-.041,0);
    w.ball(a,h,c,.124,.203,.124,b,8);
    w.ball(a,h-.248,c,.072,.125,.073,m.patina,7);
  }
  for (const sign of centre ? sides : [d]) {
    const offset = sign*(r+.052);
    w.box(x,height+.03,z+offset+sign*.504,.626,.066,1.078,m.bronze);
    sculpture(w,m,x,height+.063,z+offset,sign,!centre);
    const lampSign = centre ? sign : -sign;
    const reach = centre ? 1.049 : .64;
    const elbow = height+(centre ? 1.876 : 1.042);
    sweep(w,[[.12,-.255,.105],[.432,-.235,.086],[reach*.79,-.144,.069],
      [reach,-.062,.099],[reach,.017,.09]].map(([a,b,r])=>[x,elbow+b,z+a*lampSign,r]),b,8);
    lantern(w,m,x,elbow,z+reach*lampSign,centre ? .943 : .79);
  }
  if (centre) {
    lathe(w,x,height+H,z,[[0,.341],[.085,.352],[.282,.173],[.367,.143],[.43,.277],
      [.56,.28],[.71,.122],[.885,.161],[1,.266],[1.103,.281]],m.patina,12);
    bouquet(w,m,x,height+H+1.09,z,1.26);
  } else {
    lathe(w,x,height+H,z,[[0,.265],[.083,.281],[.23,.144],[.326,.166],
      [.382,.143],[.527,.113],[.618,.219]],m.patina,12);
    lantern(w,m,x,height+H+.579,z,1.375);
  }
}

function parapet(w,m,side,d) {
  const x = 13.434*side;
  // Two groups of balusters either side of a short five-light post.
  const profile = [[0,.103],[.066,.107],[.101,.082],[.129,.107],[.172,.119],
    [.247,.103],[.333,.06],[.388,.059],[.43,.091],[.481,.102]];
  for (const [a,b] of [[1.608,6.933],[7.36,11.629],[12.514,17.611],[18.091,22.983]]) {
    const centre = (a+b)*d/2;
    for (const [y,width,height,mat] of [
      [.261,.446,.24,m.stone],[.426,.372,.12,m.granite],[.482,.323,.045,m.stone],
      [.991,.32,.077,m.stone],[1.076,.36,.091,m.granite],[1.148,.422,.078,m.granite],
    ]) w.box(x,y,centre,width,height,b-a+.043,mat);
    const count = Math.round((b-a)/.401);
    for (let i=0;i<count;i++) {
      const z = (a+(i+.5)*(b-a)/count)*d;
      lathe(w,x,.481,z,profile,i%4===2?m.stone:m.granite,4,1.05,1);
    }
  }
  for (const z of [7.15*d,17.85*d,12.067*d]) {
    const lamp = Math.abs(z)===12.067;
    const k = lamp ? .417 : .226;
    lathe(w,x,.151,z,[[0,k+.066],[.17,k+.066],[.246,k],[.99,k],[1.021,k+.035],
      [1.11,k+.047],[1.153,k+.011],[1.165,0]],m.granite,4);
    if (lamp) {
      lathe(w,x,1.309,z,[[0,.36],[.116,.352],[.172,.276],[.808,.246],[.915,.289],[.964,.302],
        [1.001,.302],[1.047,0]],m.bronze,4);
      bouquet(w,m,x,2.291,z,1.047);
    } else {
      lathe(w,x,1.297,z,[[0,.112],[.049,.142],[.073,.117],[.133,.134],[.191,.115],
        [.262,.038],[.326,.002]],m.patina,10);
    }
    w.block(x,z,2*k,2*k);
  }
}

function bridgeBody(w,m) {
  // Two segmental stone vaults, each edged by a course of individual voussoirs.
  const half = 49.091/4, width = 27.273, span = 10.913;
  const soffit = t => -.965 - 3.046*t*t;
  const shape = new THREE.Shape();
  shape.moveTo(-half,-.082);
  shape.lineTo(-half,-5.302);
  shape.lineTo(-span,-5.302);
  for (let i=0;i<=48;i++) shape.lineTo((i/24-1)*span,soffit(i/24-1));
  shape.lineTo(span,-5.302);
  shape.lineTo(half,-5.302);
  shape.lineTo(half,-.082);
  shape.closePath();
  const vault = new THREE.ExtrudeGeometry(shape,{depth:width, bevelEnabled:false});
  const apron = (x,y,z,wid,h,d,mat)=>w.box(x,y,z,wid,h,d,mat);
  for (const side of sides) {
    const z = side*half;
    w.add(vault,m.stone,width/2,0,z,-PI/2);
    for (const d of sides) {
      const x = d*width/2;
      apron(x,-.143,z,.364,.203,half*2,m.granite);
      apron(x,-.301,z,.208,.098,half*2,m.stone);
      for (let i=-20;i<=20;i++) {
        const t = i/20.5, slope = Math.atan2(6.092*t,span);
        const arc = 2*span/41/cos(slope);
        w.box(x,soffit(t)+.264,z+span*t,.147,.61,arc-.014,i%3?m.granite:m.stone,0,slope);
      }
      for (let i=1;i<=8;i++) {
        const length = half - span * sqrt((.389*i+.071)/3.046);
        for (const v of sides) w.box(x,-.39*i-.024,z+v*(half-length*.5),.08,.015,length,0x706659);
      }
    }
    const x = side*width/2;
    const pier = side*12.981;
    for (let i=0;i<=8;i++) {
      const r = 1.41+.312*(i/8);
      w.cyl(pier,-.342-i*.422,0,r,r+.039,.412,m.granite,16);
    }
    w.cyl(pier,-4.435,0,1.769,1.953,.873,m.stone,16);
    w.cyl(pier,-3.983,0,1.798,1.798,.133,m.granite,16);
    for (const d of sides) {
      for (let i=0;i<9;i++) w.box(x,-.433-i*.452,d*23.902,.734,.438,1.25,m.granite);
    }
    w.box(x,-.017,0,1.581,.263,3.592,m.granite);
    w.box(x-.18*side,.023,0,.429,.247,49.091,m.stone);
  }
}

function expressway(w,m) {
  const iron = w.mat(0x536965,.77,.23), shadow = w.mat(0x344342,.74,.16);
  const trim = w.mat(0xb4c2b9,.58,.16);
  const inset = w.mat(0x73857e,.65,.17);
  const deck = new THREE.BoxGeometry(960,.62,11.86);
  const uv=deck.attributes.uv;
  for (let i=0;i<uv.count;i++) {
    const normal=deck.attributes.normal;
    uv.setX(i,uv.getX(i)*(normal.getX(i) ? 2 : 160));
    if (normal.getY(i)) uv.setY(i,uv.getY(i)*2);
  }
  const plate = new THREE.MeshStandardMaterial({
    map:paint(1024,256,c=>{
      c.fillStyle='#eff5ee'; c.fillRect(0,0,1024,256);
      c.strokeStyle='#154b76'; c.lineWidth=8; c.strokeRect(12,12,1000,232);
      c.fillStyle='#134874'; c.textAlign='center';
      c.font='bold 134px "Yu Gothic", sans-serif';
      c.fillText('日　本　橋',512,143);
      c.font='bold 56px Arial'; c.fillText('Nihonbashi',512,218);
    }),roughness:.69,
  });
  for (const d of sides) {
    const z = d*8.21;
    w.add(deck,m.concrete,0,9.382,z);
    w.box(0,9.726,z,960,.074,11.38,0x4b4a46);
    for (let x=-475;x<480;x+=10) w.box(x,9.767,z,4.97,.011,.157,0xd5d0bf);
    for (const s of sides) {
      const p = z+5.789*s;
      w.box(0,9.925,p,960,1.05,.337,m.concrete);
      w.box(0,10.625,p,960,.146,.142,trim);
      w.box(0,10.948,p,960,.101,.113,trim);
      w.box(0,11.199,p,960,.118,.141,trim);
      w.box(0,9.21,p+.16*s,960,.08,.082,iron);
      w.box(0,9.768,z+s*5.082,960,.012,.148,0xd5d0bf);
      for (let x=-228;x<=228;x+=3) w.box(x,10.839,p,.115,.823,.117,trim);
      for (let x=-480;x<480;x+=12)
        w.box(x+5.995,9.891,p+.164*s,11.98,1.041,.055,m.concrete);
    }
    for (let j=-2;j<=2;j++) {
      const p = z+j*2.372;
      w.box(0,9.002,p,960,.178,.591,iron);
      w.box(0,8.314,p,960,1.327,.238,iron);
      w.box(0,7.613,p,960,.146,.76,inset);
      w.box(0,7.513,p,960,.062,.823,shadow);
      if (Math.abs(j)===2) {
        // Short weathered panels preserve believable texture scale.
        for (let x=-480;x<480;x+=6)
          w.box(x+2.992,8.288,p,5.983,1.292,.251,m.steel);
        for (let x=-132;x<=132;x+=2.4) w.box(x,8.289,p,.091,1.243,.642,inset);
      }
      // Splice plates and bolt heads on the visible undersides of the girders.
      for (let x=-52.5;x<=52.5;x+=21) {
        w.box(x,7.45,p,1.322,.065,.719,iron);
        for (const s of sides) for (const k of [-.46,-.232,.232,.46]) {
          w.cyl(x+k,7.394,p+s*.254,.046,.045,.054,inset,6);
        }
        if (Math.abs(j)===2) {
          w.box(x,8.293,p,1.137,1.105,.319,inset);
          for (const side of sides) for (let i=-2;i<=2;i++) {
            w.cyl(x+side*.39,8.293+i*.197,p+.164*Math.sign(j),.045,.045,.046,iron,6,0,PI/2);
          }
        }
      }
    }
    for (let x=-476;x<=476;x+=7) {
      w.box(x,8.633,z,.185,.862,9.621,iron);
      w.box(x,8.197,z,.359,.1,9.562,inset);
      if (Math.abs(x)>82) continue;
      for (let i=-1.5;i<=1.5;i++) {
        for (const s of sides) w.box(x+3.5,8.556,z+i*2.372,7.281,.146,.174,shadow,s*.304);
      }
    }
    for (let x=-450;x<=450;x+=60) {
      w.box(x,-4.15,z,6.3,2.147,10.5,m.concrete);
      w.box(x,1.53,z,3.53,9.725,4.287,m.concrete);
      w.box(x,6.786,z,3.844,1.11,10.499,m.concrete);
      w.box(x,7.421,z,3.109,.213,10.428,shadow);
      for (const side of sides) {
        w.box(x,5.751,z+side*2.913,3.383,4.08,1.29,m.concrete,0,side*.934);
        w.cyl(x+1.97,1.424,z+side*1.433,.179,.179,10.992,iron,8);
      }
    }
    for (let x=-74;x<=74;x+=4) {
      const p = z+d*5.437;
      w.box(x,8.933,p,.075,.275,.177,iron);
      w.box(x,8.062,z-d*3.61,.073,.081,.797,inset);
      for (const s of sides) w.box(x,8.542,z-d*3.61+s*.359,.048,1.028,.051,iron);
      if (x%12===2 || x%12===-2) {
        w.box(x,7.979,z,.682,.242,1.387,shadow);
        w.box(x,7.85,z,.567,.027,1.35,m.glass);
      }
    }
    for (const s of sides) w.cyl(0,8.198,z-d*3.61+s*.136,.102,.102,150,iron,10,0,0,PI/2);
    w.box(0,8.909,z+d*5.431,960,.113,.127,shadow);
    for (const x of [-1.409,1.409]) w.box(x,8.534,d*13.273,.093,1.158,.642,iron);
    w.box(0,8.359,d*13.588,4.184,1.056,.147,shadow);
    w.plane(0,8.359,d*13.668,4.133,1.034,plate,d>0?0:PI);
  }
}

function namePlate(text) {
  const map = paint(256,576,c=>{
    c.fillStyle='#203531'; c.fillRect(0,0,256,576);
    c.strokeStyle='#93805e'; c.lineWidth=4; c.strokeRect(4,4,248,568);
    c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#edcc92';
    c.font='bold '+(text.length===3?134:95)+'px "Yu Mincho", serif';
    for (let i=0;i<text.length;i++) c.fillText(text[i],128,30+(i+.55)*506/text.length);
  });
  return new THREE.MeshStandardMaterial({map,metalness:.21,roughness:.61});
}

function origin(w,m) {
  const map = paint(768,768,c=>{
    c.fillStyle='#4a4737'; c.fillRect(0,0,768,768);
    c.translate(384,384); c.strokeStyle='#b0a27c'; c.fillStyle='#dcccac';
    for (const r of [267,286,355,365]) {
      c.beginPath(); c.arc(0,0,r,0,TAU); c.lineWidth=r===286?9:4; c.stroke();
    }
    for (let i=0;i<32;i++) {
      c.beginPath(); c.ellipse(0,320,12,27,.43,0,TAU); c.stroke(); c.rotate(TAU/32);
    }
    c.font='bold 68px "Yu Mincho", serif'; c.textAlign='center';
    c.fillText('日本国道路元標',0,16);
    c.font='bold 25px "Yu Mincho", serif'; c.fillText('日の本の道路ここに始まる',0,100);
  });
  w.box(0,.009,0,.922,.018,.922,m.bronze);
  w.plane(0,.021,0,.889,.889,new THREE.MeshStandardMaterial({map,metalness:.24}),0,-PI/2);
}

export function buildBridge(w) {
  const m = materials(w);
  w.lights.push([m.glass,.76,2.45]);
  const plates = [namePlate('日本橋'), namePlate('にほんはし')];
  bridgeBody(w,m);
  for (const side of sides) {
    const x=side*13.323;
    monument(w,m,x,0,0);
    for (const d of sides) {
      parapet(w,m,side,d);
      monument(w,m,x,23.157*d,d,plates[side===d ? 0 : 1]);
    }
  }
  origin(w,m);
  expressway(w,m);
}
