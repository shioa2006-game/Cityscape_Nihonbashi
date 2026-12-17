import * as THREE from 'three';
import { paint, random } from './world.js';

const tau = Math.PI * 2, v = (x, y, z) => new THREE.Vector3(x, y, z);
const radial = (a, r, y) => v(Math.cos(a) * r, y, Math.sin(a) * r);
const offset = (p, a, r, y) => radial(a, r, y).add(p);

// Four different sprays of small, tapered leaves. The last tile has a few
// ochre leaves for exposed branch tips. The other three are evergreen in hue.
function leafAtlas() {
  const rand = random(758);
  return paint(1024, 1024, ctx => {
    for (let tile = 0; tile < 4; tile++) {
      ctx.save();
      ctx.translate(512 * (tile % 2), 512 * (tile >> 1));
      const leaves = [];
      function stem(x, y, dx, dy, width) {
        ctx.strokeStyle = width > 3 ? '#65543a' : '#706a39';
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + dx * .57, y + dy * .38, x + dx, y + dy);
        ctx.stroke();
      }
      for (let j = 0; j < 7; j++) {
        const x = 249 + rand() * 14, y = 498 - rand() * 18;
        const dx = (j - 3) * 56 + (rand() - .5) * 23;
        const dy = -396 + dx * dx * .0055 + rand() * 30;
        stem(x, y, dx, dy, 4.5 - .43 * Math.abs(j - 3));
        for (let k = 0; k < 8; k++) {
          const t = .17 + .108 * k, sign = k % 2 ? -1 : 1;
          const sx = x + dx * (1.14 - .14 * t) * t, sy = y + dy * (.76 + .24 * t) * t;
          const ex = THREE.MathUtils.clamp(sx + sign * (42 + rand() * 61), 58, 454);
          const ey = Math.max(66, sy - 38 - 47 * rand());
          stem(sx, sy, ex - sx, ey - sy, 2.3);
          for (let m = 0; m < 8; m++) {
            const a = .16 + m * .12;
            const angle = Math.atan2(ey - sy, ex - sx) + ((m % 2 ? -1 : 1) * (.33 + .91 * rand()));
            leaves.push([sx + (ex - sx) * a, sy + (ey - sy) * a, angle, 25 + rand() * 28, t]);
          }
        }
      }
      // Layer the leaves separately from the twig drawing to keep the darkest
      // parts inside the spray. Two asymmetrical halves give each blade a rib.
      for (const [x, y, angle, len, amount] of leaves) {
        const w = len * (.10 + rand() * .175);
        const autumn = tile === 3 && amount > .47 && rand() < .55;
        const hue = autumn ? 43 + rand() * 16 : 72 + rand() * 27 + tile * 2;
        const sat = autumn ? 59 : 29 + rand() * 25;
        const luminosity = 19 + 17 * rand() + 11 * amount + (autumn ? 8 : 0);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        for (const s of [-1, 1]) {
          ctx.fillStyle = 'hsl(' + hue + ',' + sat + '%,' + (luminosity + s * 4.6) + '%)';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(len * .22, s * w * 1.68, len * .71, s * w * .79, len, 0);
          ctx.lineTo(0, -s * .55);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
  });
}

function barkMap() {
  const rand = random(7102);
  return paint(256, 512, ctx => {
    ctx.fillStyle = '#776f60';
    ctx.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 3700; i++) {
      const x = 256 * rand(), y = 512 * rand();
      const w = .36 + 7.6 * Math.pow(rand(), 5), h = 2 + 23 * rand();
      ctx.fillStyle = rand() < .52 ? 'rgba(45,40,35,.22)' : 'rgba(190,180,157,.18)';
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, (rand() - .5) * .36, 0, tau);
      ctx.fill();
    }
    for (let i = 0; i < 23000; i++) {
      ctx.fillStyle = rand() < .46 ? '#28231d55' : '#e9dcc038';
      ctx.fillRect(rand() * 256, rand() * 512, 1, rand() * 5);
    }
  }, true);
}

function ironwork() {
  return paint(512, 512, ctx => {
    ctx.fillStyle = '#33332c';
    ctx.fillRect(0, 0, 512, 512);
    ctx.translate(256, 256);
    ctx.strokeStyle = '#66675e';
    ctx.lineWidth = 7;
    ctx.strokeRect(-251, -251, 502, 502);
    for (let i = 0; i < 72; i++) {
      ctx.rotate(tau / 72);
      ctx.fillStyle = '#151a1b';
      ctx.fillRect(92, -6, 263, 12);
      ctx.fillStyle = '#707069';
      ctx.fillRect(92, -7, 263, 3);
    }
    for (let i = 92; i <= 342; i += 32) {
      ctx.beginPath();
      ctx.arc(0, 0, i, 0, tau);
      ctx.strokeStyle = '#454744';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = '#787970';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = '#494035';
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, tau);
    ctx.fill();
  });
}

function geometry() {
  const points = [], uv = [], colors = [], index = [];
  function add(p, u, t, light) {
    points.push(p.x, p.y, p.z);
    uv.push(u, t);
    colors.push(light, light, light);
    return points.length / 3 - 1;
  }
  function quad(a, b, c, d) {
    index.push(a, b, c, a, c, d);
  }
  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }
  return { add, quad, finish };
}

function branch(mesh, path, radii, divisions) {
  let d = 0, u = v(1, 0, 0);
  for (let k = 0; k < path.length; k++) {
    const p = path[k], axis = (path[k + 1] || p).clone().sub(path[k - 1] || p).normalize();
    if (k) d += p.distanceTo(path[k - 1]);
    u.addScaledVector(axis, -axis.dot(u)).normalize();
    const t = axis.clone().cross(u);
    for (let i = 0; i <= divisions; i++) {
      const a = i * tau / divisions;
      const r = radii[k] * (1 + .047 * Math.cos(a * 5 + k * .51));
      const point = p.clone().addScaledVector(u, r * Math.cos(a)).addScaledVector(t, r * Math.sin(a));
      const n = mesh.add(point, i / divisions, d * .68, THREE.MathUtils.clamp(.47 + .22 * point.y, .39, 1));
      if (k && i) mesh.quad(n - divisions - 2, n - divisions - 1, n, n - 1);
    }
  }
}

// Bend every spray about its midrib, distributing them around the tip of
// each physical twig. All polygons are stationary in the 3D world.
function spray(mesh, origin, up, span, len, angle, tile, light) {
  const across = v(0, 0, 1).cross(up).normalize().applyAxisAngle(up, angle);
  const out = across.clone().cross(up);
  const u = (tile % 2) / 2, v0 = .5 - .5 * (tile >> 1);
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 2; i++) {
      const p = origin.clone().addScaledVector(up, i * len)
        .addScaledVector(across, (j - 1) * span * .5)
        .addScaledVector(out, (j === 1 ? .055 : -.068) * len);
      const n = mesh.add(p, u + .004 + j * .246, v0 + .004 + i * .492, light * (i ? 1 : .59));
      if (i && j) mesh.quad(n - 3, n - 1, n, n - 2);
    }
  }
}

function tree(seed) {
  const trunk = geometry(), leaves = geometry(), rand = random(seed);
  const twist = rand() * tau, height = 2.37 + .4 * rand();
  const a = v(0, 0, 0), b = offset(a, twist, .073, 1.32), c = offset(b, twist + .54, .103, height - b.y);
  const leader = offset(c, twist - .44, .068, .65);
  branch(trunk, [a, v(0, .181, 0), b, c, leader], [.244, .16, .124, .119, .089], 12);
  for (let i = 0; i < 6; i++) {
    const t = i * tau / 6 + twist;
    branch(trunk, [v(0, .254, 0), radial(t, .199, .038), radial(t, .277, -.016)], [.091, .061, .013], 5);
  }
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4 + twist + rand() * .48;
    const start = c.clone().lerp(leader, i / 6);
    const span = i === 6 ? .36 : 1.35 + .63 * rand();
    const reach = i === 6 ? 3.27 : 1.44 + 1.53 * rand();
    const joint = offset(start, angle, span * .40, reach * .51);
    const end = offset(joint, angle + (rand() - .5) * .47, span * .6, reach * .49);
    branch(trunk, [start, joint, end], [.077, .048, .018], 7);
    for (let j = 0; j < 4; j++) {
      const base = joint.clone().lerp(end, .316 * j);
      const dir = angle + (j % 2 ? 1 : -1) * (.72 + .66 * rand());
      const bend = offset(base, dir, .24 + rand() * .304, .19 + rand() * .16);
      const tip = offset(bend, angle, .124 + rand() * .216, .163 + rand() * .18);
      branch(trunk, [base, bend, tip], [.039, .023, .009], 5);
      for (let k = 0; k < 4; k++) {
        const root = bend.clone().lerp(tip, k / 3);
        const heading = dir + k * 2.357 + rand() * .66;
        const pivot = offset(root, heading, .21 + .25 * rand(), rand() * .38 - .05);
        branch(trunk, [root, pivot], [.014, .004], 4);
        const light = Math.min(1, .42 + .119 * (pivot.y - 2.5) + .26 * rand());
        for (let p = 0; p < 3; p++) {
          const up = radial(heading + p * 2.1, .21 + .44 * rand(), -.18 + .81 * rand()).normalize();
          const tile = j > 1 && rand() < .22 ? 3 : Math.floor(rand() * 3);
          spray(leaves, pivot, up, .63 + .45 * rand(), .54 + .34 * rand(), tau * rand(), tile, light);
        }
      }
    }
  }
  return [trunk.finish(), leaves.finish()];
}

function shrubs() {
  const leaves = geometry(), rand = random(3058);
  for (let i = 0; i < 86; i++) {
    const angle = i * 2.4;
    const pos = v((rand() - .5) * .67, 0, (rand() - .5) * 1.73);
    const up = radial(angle, rand() * .55, .64).normalize();
    spray(leaves, pos, up, .431 + .107 * rand(), .31 + .168 * rand(), tau * rand(), i % 3, .56 + rand() * .26);
  }
  return leaves.finish();
}

export function buildTrees(w, locations) {
  const rand = random(4394);
  const bark = new THREE.MeshLambertMaterial({ map: barkMap(), vertexColors: true });
  const foliage = new THREE.MeshLambertMaterial({
    map: leafAtlas(), alphaTest: .29, vertexColors: true, side: THREE.DoubleSide, emissive: 0x111807
  });
  foliage.map.anisotropy = 4;
  foliage.emissiveMap = foliage.map;
  foliage.emissive.set(0x878f78);
  w.lights.push([foliage,.79,.048]);
  const grate = new THREE.MeshStandardMaterial({ map: ironwork(), roughness: .78, metalness: .36 });
  bark.name = '街路樹・幹';
  foliage.name = '街路樹・ケヤキ';
  grate.name = '街路樹・根囲い';
  const variants = [181, 287, 784, 929, 1706].map(tree);
  const shrub = shrubs();
  for (const [x, z] of locations) {
    const [wood, crown] = variants[Math.floor(rand() * variants.length)];
    const yaw = tau * rand(), height = .849 + .246 * rand(), span = height * (.81 + .14 * rand());
    w.add(wood, bark, x, .15, z, yaw, 0, 0, span, height, span);
    w.add(crown, foliage, x, .15, z, yaw, 0, 0, span, height, span);
    if (rand() < .59) {
      w.box(x, .155, z, 1.205, .018, 1.205, 0x343434);
      w.plane(x, .166, z, 1.175, 1.175, grate, 0, -Math.PI / 2);
      w.block(x, z, .38, .38);
    } else {
      w.box(x, .272, z, 1.147, .244, 2.283, 0x9e9b8e);
      w.box(x, .381, z, 1.19, .082, 2.33, 0xc1bcae);
      w.box(x, .425, z, 1.006, .009, 2.14, 0x43392f);
      w.add(shrub, foliage, x, .427, z, rand() > .5 ? Math.PI : 0);
      w.block(x, z, 1.19, 2.33);
    }
  }
}
