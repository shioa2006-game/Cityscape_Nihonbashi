import { coach, rollingStock } from './vehicle.js'
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Car coordinates in metres. The windscreen faces -Z, the driver's seat is on +X.
const ink = 0x12191e, chrome = 0xd2d7d8;
const axial = new THREE.Vector3(0, 1, 0);
const vec = p => new THREE.Vector3(...p);

// A cabin seen through tinted glass. The static, dark interior is combined
// with the changing sky reflection on each curved panel by the PBR material.
function cabin(ctx, type) {
  const bus = type.startsWith('bus'), windshield = type === 'windscreen' || type === 'busFront';
  const side = type === 'offside' || type === 'nearside';
  const rear = type === 'backlight';
  const pane = (x, y, w, h, color, r = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const background = ctx.createLinearGradient(0, 0, 0, 128);
  background.addColorStop(0, '#2c4048');
  background.addColorStop(.48, '#677b83');
  background.addColorStop(1, '#172229');
  pane(0, 0, 256, 128, background);
  for (let i = 0; i < 6; i++) {
    pane(i * 50, 48, 34, 28, '#354c5599');
    pane(i * 50 + 5, 51, 2, 22, '#8093978c');
  }
  pane(0, 0, 256, bus ? 24 : 28, '#151e27');
  for (const x of (bus ? [7, 112, 236] : [16, 224])) pane(x, 10, 15, 90, '#1a242c');
  if (bus) {
    for (const x of [56, 159]) {
      pane(x, 7, 4, 116, '#998264');
      pane(x + 1, 7, 1, 116, '#d1bda4');
      pane(x + 31, 14, 3, 19, '#737d80');
      ctx.strokeStyle = '#919e9e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x + 33, 40, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    pane(14, 19, 212, 3, '#c6ccb3');
    for (const x of [2, 65, 128, 191]) pane(x, 82, 51, 60, '#1c3141', 16);
  }
  if (!bus || windshield) {
    const seats = windshield || rear ? [69, 186] : side ? [70, 106] : [65, 182];
    for (const x of seats) {
      pane(x - 16, 50, 32, 48, '#202932', 5);
      pane(x - 31, 40, 62, 35, '#1d2933', 10);
      pane(x - 28, 43, 56, 28, '#151e28', 9);
      pane(x - 52, 81, 104, 61, '#172029', 20);
    }
  }
  if (type === 'offside' || windshield) {
    const x = windshield ? 68 : 120;
    pane(x - 36, 78, 72, 55, '#2e3a44', 18);
    pane(x - 12, 57, 24, 36, '#483e3c', 9);
    pane(x - 19, 30, 40, 44, '#554845', 17);
    pane(x - 22, 27, 42, 26, '#171e24', 12);
    pane(x - 21, 36, 19, 25, '#171e24', 9);
    ctx.strokeStyle = '#11191e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(windshield ? 68 : 221, 111, 32, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (windshield) {
    pane(124, 12, 7, 21, '#16202a');
    pane(102, 25, 51, 14, '#151f28', 4);
  }
  pane(0, bus ? 116 : 103, 256, 40, '#101821');
  if (rear) for (let y = 25; y < 121; y += 10) pane(0, y, 256, 1, '#9f886754');
  // Muted reflections of the street-facing cornices and sky.
  const reflection = ctx.createLinearGradient(0, 0, 0, 128);
  reflection.addColorStop(0, '#b6d4ed7d');
  reflection.addColorStop(.54, '#568ab835');
  reflection.addColorStop(1, '#16253098');
  pane(0, 0, 256, 128, reflection);
  ctx.save();
  ctx.transform(1, -.21, -.18, 1, -13, 51);
  for (let i = 0; i < 10; i++) {
    pane(i * 34, 3, 4, 73, '#cadaeb1a');
    pane(i * 34 + 7, 9, 20, 24, '#081d291f');
  }
  pane(-5, 0, 355, 5, '#c9dbea29');
  pane(-5, 37, 355, 3, '#bdd0da22');
  ctx.restore();
}

// One atlas shared by all models. RGB data for paint, the two PBR channels and
// the illuminated signs are separate, so reflections also work on the lettering.
function vehicleMaterial() {
  function layer(width, height) {
    const el = document.createElement('canvas');
    el.width = width;
    el.height = height;
    return el.getContext('2d');
  }
  const ctx = layer(1024, 1024), light = layer(1024, 1024), surface = layer(4, 8);
  light.fillStyle = '#000';
  light.fillRect(0, 0, 1024, 1024);
  const tiles = {};
  let index = 0;
  function label(text, x, y, size, color, width = 238) {
    ctx.fillStyle = color;
    ctx.font = 'bold ' + size + 'px "Yu Gothic", "Meiryo", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y, width);
  }
  function tile(name, rough, metal, bg = 'white', paint, emission = 0) {
    const i = index % 4, j = Math.floor(index++ / 4);
    tiles[name] = [i, j];
    surface.fillStyle = 'rgb(' + (name === 'body' ? 220 : 0) + ',' + rough + ',' + metal + ')';
    surface.fillRect(i, j, 1, 1);
    ctx.save();
    ctx.translate(i * 256, j * 128);
    ctx.beginPath();
    ctx.rect(0, 0, 256, 128);
    ctx.clip();
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 128);
    if (paint) paint();
    ctx.restore();
    if (emission) {
      light.globalAlpha = emission;
      light.drawImage(ctx.canvas, i * 256, j * 128, 256, 128, i * 256, j * 128, 256, 128);
    }
  }
  tile('body', 46, 115);
  tile('metal', 42, 166);
  tile('rubber', 202, 0);
  tile('glass', 27, 94);
  tile('lamp', 37, 45, '#fffcf1', null, .88);
  tile('red', 52, 58, '#de1427', () => {
    ctx.fillStyle = '#ff6d63';
    for (let i = 4; i < 128; i += 10) ctx.fillRect(0, i, 256, 2);
  }, .63);
  tile('amber', 60, 61, '#ffaa23', null, .38);
  tile('vent', 118, 16, '#0e1417', () => {
    for (let j = 4; j < 128; j += 12) {
      ctx.fillStyle = '#676d70';
      ctx.fillRect(0, j, 256, 3);
      ctx.fillStyle = '#3a4448';
      ctx.fillRect(0, j + 3, 256, 5);
    }
  });
  for (const [id, type, reg] of [
    ['cabPlate', '品川 500', 'あ 52-18'], ['workPlate', '足立 400', 'さ 20-25'],
    ['carPlate', '品川 331', 'す 64-31'], ['busPlate', '足立 200', 'か 18-62'],
    ['autoPlate', '練馬 330', 'も 91-07']
  ]) {
    const hire = id === 'cabPlate' || id === 'busPlate';
    const fg = hire ? '#fffef8' : '#15533c', bg = hire ? '#08513c' : '#fffff5';
    tile(id, 116, 30, bg, () => {
      label(type, 128, 32, 28, fg);
      label(reg.slice(2), 146, 85, 76, fg, 178);
      label(reg[0], 34, 83, 34, fg);
      for (const x of [34, 222]) {
        ctx.fillStyle = '#98a29c';
        ctx.beginPath();
        ctx.arc(x, 29, 5, 0, 2 * Math.PI);
        ctx.fill();
      }
    });
  }
  tile('door', 60, 76, '#111922', () => {
    label('日本橋交通', 128, 39, 41, '#eed7a7');
    label('TOKYO   TAXI', 128, 93, 32, '#ead8b1');
  });
  tile('taxi', 72, 24, '#fff5d1', () => label('TAXI', 128, 68, 101, '#0c342e'), .65);
  tile('empty', 83, 36, '#111820', () => label('空 車', 128, 69, 93, '#ff5a3e'), 1);
  tile('transit', 84, 48, '#eeeee3', () => {
    label('都 営 バ ス', 128, 40, 57, '#146047');
    label('TOEI   BUS', 128, 95, 35, '#146047');
  });
  for (const [id, sign, english] of [
    ['busNorth', '南千住車庫', 'Minami-senju Depot'],
    ['busSouth', '東京駅丸の内北口', 'Tokyo Sta. Marunouchi N.']
  ]) {
    tile(id, 72, 62, '#141817', () => {
      label('東42', 36, 65, 56, '#ffbe44', 58);
      label(sign, 158, 46, 56, '#ffb441', 163);
      label(english, 158, 94, 28, '#ffb441', 163);
      ctx.fillStyle = '#0004';
      for (let y = 3; y < 128; y += 5) ctx.fillRect(0, y, 256, 1);
    }, .95);
  }
  for (const id of ['windscreen', 'offside', 'nearside', 'rearSide', 'backlight', 'busWindow', 'busFront']) {
    tile(id, 36, 44, '#172430', () => cabin(ctx, id), id.startsWith('bus') ? .16 : .044);
  }
  tile('taxiSide', 52, 93, '#142332', () => {
    ctx.fillStyle = '#f3d7a6';
    ctx.fillRect(0, 116, 256, 4);
    label('T A X I', 127, 47, 67, '#fff4d9');
    label('NIHONBASHI  TOKYO', 128, 98, 21, '#f3d7a6');
  });
  const map = new THREE.CanvasTexture(ctx.canvas), emissiveMap = new THREE.CanvasTexture(light.canvas);
  map.colorSpace = emissiveMap.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const orm = new THREE.CanvasTexture(surface.canvas);
  orm.magFilter = orm.minFilter = THREE.NearestFilter;
  orm.generateMipmaps = false;
  return {
    tiles,
    material: new THREE.MeshPhysicalMaterial({
      clearcoat:.71, clearcoatMap:orm, clearcoatRoughness:.137, vertexColors: true, map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1,
      emissive: 0xffffff, emissiveMap, envMapIntensity: 1.1
    })
  };
}

// Append indexed sections to a single mesh. Each panel has its own UV rectangle,
// hard creases at the edges but continuous normals over the curved inner surface.
function builder(tiles, detailed) {
  const position = [], normal = [], color = [], uv = [], index = [];
  const rot = new THREE.Quaternion(), v = new THREE.Vector3(), n = new THREE.Vector3();
  function append(geo, p, tint, finish = 'body', rotation) {
    const base = position.length / 3;
    const { position: pts, normal: norms, uv: tex } = geo.attributes;
    const [u, t] = tiles[finish], c = new THREE.Color(tint);
    for (let i = 0; i < pts.count; i++) {
      v.fromBufferAttribute(pts, i);
      n.fromBufferAttribute(norms, i).normalize();
      if (!n.lengthSq()) n.set(0, 1, 0);
      if (rotation) {
        v.applyQuaternion(rotation);
        n.applyQuaternion(rotation);
      }
      position.push(v.x + p[0], v.y + p[1], v.z + p[2]);
      normal.push(n.x, n.y, n.z);
      const k = .92 + .08 * n.y;
      color.push(c.r * k, c.g * k, c.b * k);
      // The solid swatches must sample just the centre texel, even on distant
      // trim strips where anisotropic filtering would pull in adjacent colours.
      if (t === 0 || (t === 1 && u < 3)) uv.push((u + .5) / 4, 1 - (t + .5) / 8);
      else uv.push((u + .03 + .94 * tex.getX(i)) / 4, 1 - (t + .96 - .92 * tex.getY(i)) / 8);
    }
    if (geo.index) for (const i of geo.index.array) index.push(base + i);
    else for (let i = 0; i < pts.count; i++) index.push(base + i);
  }
  function box(p, size, tint, finish, radius = 0) {
    const geo = radius && detailed
      ? new RoundedBoxGeometry(...size, 1, radius)
      : new THREE.BoxGeometry(...size);
    append(geo, p, tint, finish);
  }
  function line(start, end, width, tint = ink, finish = 'rubber') {
    const a = vec(start), d = vec(end).sub(a);
    const len = d.length();
    if (len < 1e-4) return;
    const mid = a.addScaledVector(d, .5);
    const geo = new THREE.BoxGeometry(width, len + width * .15, width);
    append(geo, mid.toArray(), tint, finish, rot.setFromUnitVectors(axial, d.normalize()));
  }
  function panel(rows, face, tint, finish, normalAt) {
    const pos = [], tex = [], triangles = [], normals = [], w = rows[0].length;
    const ab = vec(rows[0][1]).sub(vec(rows[0][0]));
    const ac = vec(rows[1][0]).sub(vec(rows[0][0]));
    const positive = ab.cross(ac).dot(vec(face)) >= 0;
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < w; x++) {
        pos.push(...rows[y][x]);
        if (normalAt) normals.push(...normalAt(rows[y][x]));
        tex.push(x / (w - 1), y / (rows.length - 1));
        if (x && y) {
          const i = x + y * w;
          if (positive) triangles.push(i - w - 1, i - w, i, i, i - 1, i - w - 1);
          else triangles.push(i - w - 1, i - 1, i, i, i - w, i - w - 1);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
    geo.setIndex(triangles);
    if (normalAt) geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    else geo.computeVertexNormals();
    append(geo, [0, 0, 0], tint, finish);
  }
  function sign([x, y, z], face, width, height, finish, tint = 0xffffff) {
    const dx = face[2] * width * .5, dz = -face[0] * width * .5;
    panel([y - height / 2, y + height / 2].map(h =>
      [[x - dx, h, z - dz], [x + dx, h, z + dz]]), face, tint, finish);
  }
  function data() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    geo.computeBoundingSphere();
    return geo;
  }
  return { box, line, panel, sign, data, append };
}

const front = [0, 0, -1], rear = [0, 0, 1], top = [0, 1, 0], white = 0xffffff;
const sides = [-1, 1];
function plate(b, z, y, id, large = false) {
  const s = Math.sign(z), width = large ? .44 : .33;
  b.box([0, y, z], [width + .026, width * .5 + .021, .028], 0x95999b, 'metal');
  b.sign([0, y, z + s * .015], [0, 0, s], width, width * .5, id);
}

// Sample the wheel wells explicitly so the metal forms a continuous arch
// above the tyre, with a recessed black inner edge.
function lowerBody(b, car, sections, detailed) {
  const { axle, radius, paint, width: w, bus } = car;
  const floor = bus ? .29 : .185;
  const cut = radius + .058;
  const stations = sections.map(p => p[0]);
  for (const s of sides) {
    const steps = detailed ? 20 : 8;
    stations.push(s * axle - cut - .035, s * axle + cut + .035);
    for (let i = 0; i <= steps; i++) stations.push(s * axle + cut * Math.cos(i * Math.PI / steps));
  }
  stations.sort((a, b) => a - b);
  const profile = stations.map(z => {
    const i = Math.max(1, sections.findIndex(p => p[0] >= z));
    const a = sections[i - 1], b = sections[i], t = (z - a[0]) / (b[0] - a[0]);
    const d = Math.abs(Math.abs(z) - axle);
    const y = d <= cut + 1e-6 ? radius + Math.sqrt(Math.max(0, cut * cut - d * d)) : floor;
    return [z, a[1] * (1 - t) + b[1] * t, a[2] * (1 - t) + b[2] * t, y];
  });
  const wall = (s, z, x, y, low) => [
    [s * (x - .018), low, z], [s * x, low + .031, z],
    [s * (x + .004), Math.max(low + .041, y - .155), z],
    [s * (x + .009), y - .094, z], [s * x, y - .048, z], [s * (x - .035), y, z]
  ];
  for (const s of sides) {
    const rows = profile.map(p => wall(s, ...p));
    b.panel(rows, [s, 0, 0], paint);
    b.panel(rows.map(r => [r[0], [r[0][0] - s * .15, r[0][1], r[0][2]]]), [0, -1, 0], ink, 'rubber');
  }
  const cap = ([z, x, y]) => [-1, -.83, 0, .83, 1].map(i =>
    [i * (x - .035), y + (1 - i * i) * .024, z]);
  for (const p of [profile[0], profile.at(-1)]) {
    const [z, x] = p;
    const ends = sides.map(s => wall(s, ...p));
    const rim = cap(p);
    b.panel(ends[0].map((pt, j) => j === ends[0].length - 1 ? rim : rim.map(q => [pt[0] * q[0] / rim[0][0], pt[1], z])),
      [0, 0, z], paint);
    b.box([0, floor + .066, z], [x * 2, .127, .048], paint, 'body', .018);
  }
  b.panel(profile.map(cap), top, paint);
  b.box([0, floor + .132, 0], [2 * w - .5, .253, car.length * 2 - .24], ink, 'rubber');
  for (const s of sides) {
    const high = radius * 2 + .075;
    b.box([0, (floor + high) * .5, s * axle], [2 * w - .5, high - floor, 2 * cut + .12], ink, 'rubber');
  }
}

function cityBus(tiles, car, detailed) {
  const b = builder(tiles, detailed);
  const { width: w, length: l, paint, number } = car;
  const ivory = 0xeeeee3, orange = 0xe38135, dark = 0x123b36;
  lowerBody(b, car, [
    [-l, w - .115, 1.15], [-l + .145, w, 1.15], [l - .145, w, 1.15], [l, w - .115, 1.15]
  ], detailed);
  b.box([0, 1.965, 0], [2 * w, 1.886, 2 * l], ivory, 'body', .122);
  b.box([0, 2.945, .248], [1.825, .34, 5.28], ivory, 'body', .123);
  for (const s of sides) {
    const side = [s, 0, 0], face = [0, 0, s];
    b.box([s * w, 1.247, 0], [.016, .146, 2 * l - .304], orange);
    b.box([s * w, 1.128, 0], [.017, .054, 2 * l - .304], paint);
    b.box([s * w, 2.017, 0], [.02, 1.221, 2 * l - .272], ink, 'rubber');
    const windows = [-5.057, -3.85, -2.52, -1.233, .123, 1.49, 2.858, 4.112, 5.057];
    for (let i = 1; i < windows.length; i++) {
      const a = windows[i - 1], d = windows[i], z = (a + d) / 2;
      if (s < 0 && (i === 1 || i === 4)) {
        b.box([-w - .026, 1.461, z], [.049, 2.314, d - a], ink, 'rubber');
        for (const j of sides) {
          const dz = z + j * (d - a) / 4;
          b.box([-w - .054, 1.601, dz], [.037, 1.948, (d - a) / 2 - .083], 0xc8d3d7, 'busWindow', .014);
          b.box([-w - .069, 1.337, dz], [.016, .072, (d - a) / 2 - .08], dark);
          if (detailed) b.line([-w - .076, .75, dz], [-w - .076, 1.88, dz], .023, orange, 'body');
        }
      } else {
        b.box([s * (w + .016), 2.019, z], [.023, 1.119, d - a - .069], white, 'busWindow', .011);
        if (detailed) {
          b.box([s * (w + .028), 2.227, z], [.014, .033, d - a - .052], ink, 'rubber');
          b.line([s * (w + .004), 1.029, z], [s * (w + .004), .351, z], .009, dark);
        }
      }
    }
    b.sign([s * (w + .012), .765, s < 0 ? .911 : -.342], side, 1.16, .37, 'transit');
    b.sign([s * (w + .015), .802, 4.183], side, 1.246, .389, 'vent');
    b.box([s * (w + .026), 2.681, 0], [.034, .045, 2 * l - .304], chrome, 'metal');
    b.box([s * (w + .004), 2.792, 0], [.023, .041, 2 * l - .304], paint);
    b.sign([s * .914, 2.956, .122], side, 2.93, .146, 'vent');
    for (const z of [-3.545, 1.453, 3.512, 4.815]) {
      b.box([s * (w + .019), .433, z], [.038, .065, .108], white, 'amber');
    }
    b.box([0, .422, s * l], [2 * w - .097, .29, .19], dark, 'body', .086);
    b.box([0, .512, s * (l + .094)], [2 * w - .225, .023, .017], chrome, 'metal');
    b.box([0, s < 0 ? 1.895 : 2.118, s * (l - .005)], [2 * w - .158, s < 0 ? 1.867 : 1.362, .092], ink, 'rubber', .044);
    b.box([0, s < 0 ? 1.638 : 1.915, s * (l + .039)], [2 * w - .247, s < 0 ? 1.223 : .859, .045], white, s < 0 ? 'busFront' : 'busWindow');
    b.sign([0, 2.542, s * (l + .046)], face, 1.943, .379, car.route);
    b.box([0, s < 0 ? .792 : 1.216, s * (l + .006)], [2 * w - .231, .133, .029], orange);
    b.box([0, s < 0 ? .882 : 1.31, s * (l + .006)], [2 * w - .231, .043, .029], ivory);
    plate(b, s * (l + .11), .422, number, true);
    for (const k of sides) {
      b.box([k * .938, .716, s * (l + .027)], [.32, .273, .129], ink, 'rubber', .057);
      b.box([k * .938, .674, s * (l + .092)], [.251, .117, .031], white, s < 0 ? 'lamp' : 'red', .015);
      b.box([k * .938, .779, s * (l + .093)], [.248, .053, .018], white, 'amber');
      b.box([k * 1.014, 2.743, s * (l + .039)], [.112, .054, .028], white, s < 0 ? 'amber' : 'red');
    }
    b.line([s * 1.042, 2.661, -l], [s * 1.416, 2.661, -l - .205], .038);
    b.line([s * 1.416, 2.661, -l - .205], [s * 1.416, 2.303, -l - .205], .036);
    b.box([s * 1.416, 2.139, -l - .205], [.192, .432, .165], ink, 'rubber', .042);
    if (!detailed) continue;
    b.box([s * 1.416, 2.131, -l - .126], [.146, .332, .025], 0x81939e, 'glass');
    b.line([s * .338, 1.009, -l - .076], [s * .66, 1.526, -l - .076], .024);
    b.line([s * .236, 1.277, -l - .081], [s * 1.048, 1.784, -l - .081], .028);
  }
  b.line([0, 1.015, -l - .071], [0, 2.276, -l - .071], .039);
  b.sign([0, .853, l + .026], rear, 1.385, .405, 'vent');
  b.box([0, .733, -l - .03], [.977, .209, .031], ivory);
  b.sign([0, .733, -l - .051], front, .732, .196, 'transit');
  b.sign([-w - .035, 2.369, -3.176], [-1, 0, 0], 1.078, .254, car.route);
  return b.data();
}

function contactShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,.051)';
  for (let i = 0; i < 23; i++) {
    ctx.beginPath();
    ctx.roundRect(i, i, 128 - i * 2, 256 - i * 2, 25 - i);
    ctx.fill();
  }
  return new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas), color: 0x000000, transparent: true, depthWrite: false
  });
}

function headlightWash() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(255,245,221,.025)';
  for (const side of sides) for (let j = 1; j < 40; j++) {
    const u = j / 40, p = 64 + side * 17;
    ctx.beginPath();
    ctx.moveTo(p + 4 * u, 256);
    ctx.bezierCurveTo(p + 59 * u, 256 - 205 * u, p + 34 * u, 256 - 244 * u, p, 256 - 248 * u);
    ctx.bezierCurveTo(p - 34 * u, 256 - 244 * u, p - 59 * u, 256 - 205 * u, p - 4 * u, 256);
    ctx.fill();
  }
  return new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas), transparent: true, blending: THREE.AdditiveBlending,
    depthWrite: false, fog: false, toneMapped: false
  });
}

// Dimensions are half-width, half-length and half wheelbase, all in metres.
const sedan = { width: .907, length: 2.366, axle: 1.394, radius: .331, height: 1.454, number: 'carPlate' };
const bus = { bus: true, width: 1.237, length: 5.22, axle: 2.689, radius: .485, number: 'busPlate', paint: 0x288764 };
const fleet = {
  taxi: { ...sedan, width: .856, length: 2.24, axle: 1.352, height: 1.73, taxi: true, paint: 0x142332, number: 'cabPlate' },
  van: { van: true, width: .919, length: 2.455, axle: 1.421, radius: .351, height: 2.045, paint: 0xe6e9e7, number: 'workPlate' },
  pearl: { ...sedan, paint: 0xe9e8e3 },
  silver: { ...sedan, paint: 0xabb2b6, number: 'autoPlate' },
  blue: { ...sedan, wagon:true, height:1.593, paint: 0x243956 },
  wine: { ...sedan, paint: 0x6e2933, number: 'autoPlate' },
  south: { ...bus, route: 'busSouth' }
};

export function buildTraffic(w) {
  const { tiles, material } = vehicleMaterial();
  material.name = '車両・塗装と金属';
  const glass = new THREE.MeshStandardMaterial({
    color: 0x243b49, transparent:true, roughness:.09, metalness:.24,
    opacity:.614, depthWrite:false, side:THREE.DoubleSide
  });
  glass.name='車両・ガラス';
  glass.userData.automotiveGlass=true;
  glass.forceSinglePass=true;
  w.lights?.push([material, .86, 2.26]);
  const shadow = contactShadow(), wash = headlightWash(), patch = new THREE.PlaneGeometry().rotateX(-Math.PI / 2);
  const memo = new Map(), lanes = [], dummy = new THREE.Object3D();
  function geometry(key, create) {
    if (!memo.has(key)) memo.set(key, [create(false), create(true)]);
    return memo.get(key);
  }
  function lane(x, speed, offset, kinds) {
    const dir = Math.sign(x);
    const cars = kinds.map((name, i) => {
      const car = fleet[name], { width: w0, length: l } = car;
      const meshes = geometry(name, d => car.bus ? [cityBus(tiles, car, d), null] : coach(builder, plate, tiles, car, d));
      const rims = geometry(car.bus ? 'bigTyres' : 'tyres', d => rollingStock(builder, tiles, d, car.bus));
      const group = new THREE.Group(), body = new THREE.Mesh(meshes[0][0], material);
      const glazing = meshes[1][1] ? new THREE.Mesh(meshes[1][1],glass) : null;
      body.castShadow = true;
      const wheels = new THREE.InstancedMesh(rims[0], material, 4);
      const shadowMesh = new THREE.Mesh(patch, shadow);
      shadowMesh.position.y = .036;
      shadowMesh.scale.set(2 * w0 + .87, 1, 2 * l + .95);
      const beams = new THREE.Mesh(patch, wash);
      beams.position.set(0, .024, -l - 4.5);
      beams.scale.set(car.bus ? 5.52 : 4.58, 1, 9);
      wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      wheels.boundingSphere = new THREE.Sphere(new THREE.Vector3(), l + .4);
      body.receiveShadow = wheels.receiveShadow = true;
      group.add(body, wheels, shadowMesh, beams);
      wheels.castShadow = true;
      if(glazing) group.add(glazing);
      group.name = 'Traffic / ' + name;
      group.rotation.y = dir < 0 ? 0 : Math.PI;
      const position = offset + [-483, -332, -192, -107, 0, 159, 261, 404][i];
      group.position.set(x, 0, dir * position);
      w.scene.add(group);
      return { group, body, wheels, glazing, beams, meshes, rims, car, position, angle: 0, speed, distance: 0 };
    });
    lanes.push({ x, dir, speed, cars });
  }
  lane(-2.05, 10.2, -11, ['silver', 'pearl', 'taxi', 'blue', 'taxi', 'pearl', 'silver', 'taxi']);
  lane(-5.95, 7.85, 42, ['taxi', 'van', 'blue', 'pearl', 'van', 'wine', 'taxi', 'silver']);
  lane(2.05, 9.55, 16, ['blue', 'silver', 'pearl', 'wine', 'blue', 'taxi', 'pearl', 'wine']);
  lane(5.95, 8.1, -46, ['south', 'pearl', 'silver', 'taxi', 'taxi', 'silver', 'van', 'blue']);

  const loop = 1100;
  function update(dt, player) {
    wash.opacity = Math.max(0, material.emissiveIntensity - 1) * .48;
    for (const { x, dir, speed, cars } of lanes) {
      const lateral = Math.abs(player.x - x);
      // Compute all clearances before moving anything to avoid order dependence.
      for (let i = 0; i < cars.length; i++) {
        const v = cars[i], ahead = cars[(i + 1) % cars.length];
        let gap = (ahead.position - v.position + loop) % loop - v.car.length - ahead.car.length - 2.6;
        const dz = dir * player.z - v.position;
        if (lateral < v.car.width + .77 && dz >= -v.car.length - .28) {
          gap = Math.min(gap, dz - v.car.length - 1.42);
        }
        const desired = Math.min(speed, Math.sqrt(7.2 * Math.max(0, gap)));
        v.speed = Math.min(desired, v.speed + dt * 2.32);
        v.distance = Math.min(Math.max(gap, 0), v.speed * dt);
      }
      for (const v of cars) {
        v.position += v.distance;
        if (v.position > 550) v.position -= loop;
        v.group.position.z = dir * v.position;
        const dist2 = v.group.position.distanceToSquared(player);
        v.group.visible = dist2 < 350 ** 2;

        const level = Number(dist2 < 34 ** 2);
        v.body.geometry = v.meshes[level][0];
        if(v.glazing) v.glazing.visible=!!level;
        v.beams.visible = wash.opacity > .01 && dist2 < 128 ** 2;
        v.wheels.geometry = v.rims[level];
        const { width, radius, axle } = v.car;
        v.angle = (v.angle - v.distance / radius) % (Math.PI * 2);
        let i = 0;
        for (const s of sides) for (const t of sides) {
          dummy.position.set(s * (width - radius * .324), radius, t * axle);
          dummy.scale.setScalar(radius);
          dummy.rotation.set(v.angle, s < 0 ? Math.PI : 0, 0);
          dummy.updateMatrix();
          v.wheels.setMatrixAt(i++, dummy.matrix);
        }
        v.wheels.instanceMatrix.needsUpdate = true;
      }
    }
  }
  update.collides = (x, z, radius = .3) => lanes.some(lane =>
    Math.abs(lane.x - x) < 1.48 + radius && lane.cars.some(v =>
      Math.abs(lane.x - x) < v.car.width + radius &&
      Math.abs(v.group.position.z - z) < v.car.length + .104 + radius));
  // Static GLB readers need ordinary wheel nodes, not GPU instancing.
  update.frozen = () => {
    const fleet = new THREE.Group(), transforms = new THREE.Matrix4();
    fleet.name='中央通り・車両';
    for(const lane of lanes)for(const car of lane.cars){
      const model = new THREE.Group();
      model.name = car.group.name;
      model.position.copy(car.group.position);
      model.quaternion.copy(car.group.quaternion);
      model.add(new THREE.Mesh(car.meshes[1][0],material));
      if(car.glazing)model.add(new THREE.Mesh(car.meshes[1][1],glass));
      for(let i=0;i<4;i++){
        const wheel=new THREE.Mesh(car.rims[1],material);
        car.wheels.getMatrixAt(i,transforms);
        transforms.decompose(wheel.position,wheel.quaternion,wheel.scale);
        model.add(wheel);
      }
      fleet.add(model);
    }
    return fleet;
  };
  update(0, new THREE.Vector3());
  return update;
}
