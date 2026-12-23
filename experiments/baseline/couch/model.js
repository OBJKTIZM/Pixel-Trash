import * as THREE from "three";

// Baseline of the worn three-seat couch: the same shape, print and wear on as few triangles as hold it.
// Metres. Y up, origin on the ground under the middle, front faces +Z.
// make() is the baseline, make("under") one step too far.

const T = 2048;

// ---------- small helpers ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
function hash3(x, y, z) {
  const s = Math.sin(Math.round(x * 4000) * 12.9898 + Math.round(y * 4000) * 78.233 + Math.round(z * 4000) * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// ---------- the atlas: where each surface lives in the one texture ----------
// pixel zones (x, y, w, h). 600 px per metre on the fabric.
const Z = {
  front: [0, 0, 1320, 600],
  sideR: [1320, 0, 600, 600],
  top: [0, 600, 1320, 600],
  sideL: [1320, 600, 600, 600],
  roll: [0, 1200, 600, 600],
  back: [600, 1200, 1320, 600],
  wood: [0, 1800, 700, 248],
  brick: [700, 1800, 400, 248],
  foam: [1100, 1800, 400, 248],
  dark: [1500, 1800, 548, 248],
};
const P = {
  front: (x, y) => [((x + 1.1) / 2.2) * 1320, (1 - y) * 600],
  sideR: (z, y) => [1320 + (0.5 - z) * 600, (1 - y) * 600],
  top: (x, z) => [((x + 1.1) / 2.2) * 1320, 600 + (z + 0.5) * 600],
  sideL: (z, y) => [1320 + (z + 0.5) * 600, 600 + (1 - y) * 600],
  back: (x, y) => [600 + ((1.1 - x) / 2.2) * 1320, 1200 + (1 - y) * 600],
};
function inZone(zone, px, py) {
  const [x0, y0, w, h] = zone;
  return [clamp(px, x0 + 3, x0 + w - 3), clamp(py, y0 + 3, y0 + h - 3)];
}
function toUV(px, py) {
  return [px / T, 1 - py / T];
}
// face: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z ; p = world-ish position
function fabricPix(face, p) {
  switch (face) {
    case 0: return inZone(Z.sideR, ...P.sideR(p.z, p.y));
    case 1: return inZone(Z.sideL, ...P.sideL(p.z, p.y));
    case 2:
    case 3: return inZone(Z.top, ...P.top(p.x, p.z));
    case 4: return inZone(Z.front, ...P.front(p.x, p.y));
    default: return inZone(Z.back, ...P.back(p.x, p.y));
  }
}
// ---------- shading that left the corners for the texture ----------
// The detailed model darkens things near the ground, and the foot of each frame part. Big faces can't hold that
// in their corners, so it is painted into the four upright projections, which are all measured by height.
const nearGround = (y) => 0.62 + 0.38 * smooth(0.12, 0.42, y);
const foot = (y, cy, h) => 0.74 + 0.26 * smooth(0, 0.35, (y - cy) / h + 0.5);
function paintShade(ctx) {
  const shade = (zone, project, x0, x1, f) => {
    // a strip of the zone between two positions along it, darkened by f(height), 4 mm at a time
    for (let y = 0.1; y < 0.6; y += 0.004) {
      const a = 1 - Math.pow(f(y + 0.002), 1 / 2.2);
      if (a < 0.004) continue;
      const [ax, ay] = project(x0, y + 0.004), [bx, by] = project(x1, y);
      const l = clamp(Math.min(ax, bx), zone[0], zone[0] + zone[2]), r = clamp(Math.max(ax, bx), zone[0], zone[0] + zone[2]);
      ctx.fillStyle = `rgba(0,0,0,${a})`;
      ctx.fillRect(l, ay, r - l, by - ay);
    }
  };
  const arm = (y) => nearGround(y) * foot(y, 0.35, 0.44);
  // the dark slot where the base's rounded end meets each arm
  for (const s of [-1, 1]) {
    const [px, top] = P.front(s * 0.848, 0.297), [, low] = P.front(0, 0.13);
    const gr = ctx.createLinearGradient(px - 7, 0, px + 7, 0);
    gr.addColorStop(0, "rgba(10,10,8,0)");
    gr.addColorStop(0.5, "rgba(10,10,8,0.5)");
    gr.addColorStop(1, "rgba(10,10,8,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(px - 7, top, 14, low - top);
  }
  shade(Z.sideR, P.sideR, -0.5, 0.5, arm);
  shade(Z.sideL, P.sideL, -0.5, 0.5, arm);
  shade(Z.front, P.front, -0.85, 0.85, (y) => nearGround(y) * (y < 0.29 ? foot(y, 0.215, 0.17) : 1));
  shade(Z.back, P.back, -0.85, 0.85, (y) => nearGround(y) * foot(y, 0.465, 0.67));
  for (const s of [-1, 1]) {
    shade(Z.front, P.front, s * 0.85, s * 1.1, arm);
    shade(Z.back, P.back, s * 0.85, s * 1.1, arm);
  }
}

// ---------- the back cushions, shared by their mesh and their painted buttons ----------
const BACKS = [
  { x: -0.553, y: 0.69, z: -0.2, rot: [-0.15, 0.0, 0.0], h: 0.46 },
  { x: 0.0, y: 0.665, z: -0.2, rot: [-0.2, 0.0, 0.0], h: 0.44 },
  { x: 0.55, y: 0.615, z: -0.15, rot: [-0.5, 0.14, -0.08], h: 0.46 },
];
const BUTTONS = [[0, 0.09], [-0.1125, -0.09], [0.1125, -0.09]];
function paintButtons(ctx) {
  for (const b of BACKS) for (const [bx, by] of BUTTONS) {
    const [px, py] = P.front(b.x + bx, b.y + by);
    // the dimple round each button
    const gr = ctx.createRadialGradient(px, py - 4, 6, px, py - 4, 46);
    gr.addColorStop(0, "rgba(16,26,26,0.2)");
    gr.addColorStop(1, "rgba(16,26,26,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(px - 50, py - 54, 100, 100);
    // the button: a six-sided stud, lit from above
    const hex = (r, dy, style) => {
      ctx.fillStyle = style;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) ctx.lineTo(px + Math.cos((i * Math.PI) / 3 + 0.5) * r, py + dy + Math.sin((i * Math.PI) / 3 + 0.5) * r);
      ctx.closePath();
      ctx.fill();
    };
    hex(8, 0, "rgb(16,18,17)");
    hex(4, -2, "rgb(44,50,48)");
  }
}

function remapUV(g, zone) {
  const [x0, y0, w, h] = zone;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...toUV(x0 + 4 + uv.getX(i) * (w - 8), y0 + 4 + (1 - uv.getY(i)) * (h - 8)));
}

// ---------- meshes are built as loose triangles ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const AXES = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)];
function bag() {
  const pos = [], nor = [], uv = [], col = [];
  return {
    // three corners as {p, n, uv, c}; turned to face the way their normals point
    tri(a, b, c, out) {
      const g = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
      const want = out || a.n.clone().add(b.n).add(c.n);
      const list = g.dot(want) < 0 ? [a, c, b] : [a, b, c];
      for (const v of list) {
        pos.push(v.p.x, v.p.y, v.p.z);
        nor.push(v.n.x, v.n.y, v.n.z);
        uv.push(v.uv[0], v.uv[1]);
        col.push(v.c, v.c, v.c);
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      return g;
    },
  };
}

// A chamfered block, built from the faces that can be seen. Corners live on a face (0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z)
// and take that face's normal, so a single chamfer shades as a round edge. polys = [zone, corner, corner, ...]: a fan
// from the first corner, printed from the projection `zone`.
function block(out, { center, rot = [0, 0, 0], polys, tweak, shade }) {
  const tris = [], verts = new Map();
  const corner = ([face, x, y, z]) => {
    const key = [face, x, y, z].join();
    let v = verts.get(key);
    if (!v) {
      const p = V(x, y, z);
      if (tweak) tweak(p, face);
      verts.set(key, (v = { face, p, sum: V(0, 0, 0) }));
    }
    return v;
  };
  for (const [zone, ...list] of polys) {
    const c = list.map(corner);
    for (let i = 1; i + 1 < c.length; i++) tris.push({ zone, v: [c[0], c[i], c[i + 1]] });
  }
  // normals: each face's own triangles only, so chamfers don't flatten the faces
  for (const { v } of tris) {
    if (v[0].face !== v[1].face || v[0].face !== v[2].face) continue;
    const n = v[1].p.clone().sub(v[0].p).cross(v[2].p.clone().sub(v[0].p));
    if (n.dot(AXES[v[0].face]) < 0) n.negate();
    for (const x of v) x.sum.add(n);
  }
  for (const v of verts.values()) v.n = v.sum.lengthSq() > 0 ? v.sum.normalize() : AXES[v.face].clone();
  const m = new THREE.Matrix4().compose(V(...center), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], "YXZ")), V(1, 1, 1));
  const turn = new THREE.Matrix3().setFromMatrix4(m);
  for (const { zone, v } of tris) {
    const done = v.map((x) => {
      const wp = x.p.clone().add(V(...center));
      return { p: x.p.clone().applyMatrix4(m), n: x.n.clone().applyMatrix3(turn), uv: toUV(...fabricPix(zone, wp)), c: shade(x, wp, zone) };
    });
    const mean = v[0].n.clone().add(v[1].n).add(v[2].n).applyMatrix3(turn);
    out.tri(...done, mean);
  }
}
const sideShade = (n) => 1 - 0.14 * smooth(0.45, 0.9, Math.abs(n.x));
const onTop = (zone) => zone === 2 || zone === 3;
// ---------- the texture ----------
function drawTexture() {
  const cv = makeCanvas(T, T);
  const ctx = cv.getContext("2d");
  const R = rng(1234);

  // fabric: faded teal and rust plaid, woven
  const FW = 2048, FH = 1800;
  const img = ctx.createImageData(FW, FH);
  const d = img.data;
  const S = 120;
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      const gx = x % S, gy = y % S;
      let r = 92, g = 116, b = 108;
      const wideX = gx < 30, wideY = gy < 30;
      if (wideX && wideY) { r = 58; g = 82; b = 80; }
      else if (wideX || wideY) { r = 72; g = 98; b = 94; }
      const lineX = gx > 70 && gx < 75, lineY = gy > 70 && gy < 75;
      if (lineX || lineY) { r = 176; g = 112; b = 74; }
      const thread = ((x >> 1) + (y >> 1)) & 1 ? 1.05 : 0.94;
      const n = 0.93 + R() * 0.12;
      const f = thread * n;
      const i = (y * FW + x) * 4;
      d[i] = clamp(r * f, 0, 255);
      d[i + 1] = clamp(g * f, 0, 255);
      d[i + 2] = clamp(b * f, 0, 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const blot = (px, py, rx, ry, rgb, a, rot = 0) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.scale(1, ry / rx);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.6, `rgba(${rgb},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  };
  const inside = (zone) => [zone[0] + 10 + R() * (zone[2] - 20), zone[1] + 10 + R() * (zone[3] - 20)];

  // general grime and sun-faded patches in each fabric zone
  for (const key of ["front", "sideR", "top", "sideL", "roll", "back"]) {
    const zone = Z[key];
    ctx.save();
    ctx.beginPath();
    ctx.rect(...zone);
    ctx.clip();
    const count = zone[2] > 1000 ? 34 : 12;
    for (let i = 0; i < count; i++) {
      const [px, py] = inside(zone);
      blot(px, py, 40 + R() * 110, 30 + R() * 90, "58,44,28", 0.18 + R() * 0.22, R() * 3);
    }
    for (let i = 0; i < count / 2; i++) {
      const [px, py] = inside(zone);
      blot(px, py, 60 + R() * 130, 50 + R() * 80, "200,196,170", 0.1 + R() * 0.12, R() * 3);
    }
    ctx.restore();
  }
  // the lower edge of everything is dirtier, and speckled with mould
  const lowGrime = (zone, fromY) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(...zone);
    ctx.clip();
    const y0 = zone[1] + (1 - fromY) * 600;
    const y1 = zone[1] + 600;
    const gr = ctx.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, "rgba(40,30,20,0)");
    gr.addColorStop(1, "rgba(40,30,20,0.62)");
    ctx.fillStyle = gr;
    ctx.fillRect(zone[0], y0, zone[2], y1 - y0);
    for (let i = 0; i < 90; i++) {
      const px = zone[0] + R() * zone[2];
      const py = y0 + (0.3 + R() * 0.7) * (y1 - y0);
      blot(px, py, 5 + R() * 16, 4 + R() * 12, R() < 0.5 ? "30,44,26" : "22,22,18", 0.5 + R() * 0.3, R() * 3);
    }
    ctx.restore();
  };
  lowGrime(Z.front, 0.3);
  lowGrime(Z.sideR, 0.3);
  lowGrime(Z.sideL, 0.3);
  lowGrime(Z.back, 0.35);

  // front of the seat cushions and the base edge are rubbed pale
  for (let i = 0; i < 12; i++) {
    const [px, py] = P.front(-0.8 + R() * 1.6, 0.34 + R() * 0.12);
    blot(px, py, 40 + R() * 40, 12 + R() * 8, "190,180,150", 0.2, 0);
  }

  const water = (px, py, r, a = 0.35) => {
    ctx.save();
    blot(px, py, r * 1.2, r * 0.9, "86,62,34", a * 0.9, 0.4);
    blot(px + r * 0.3, py - r * 0.2, r * 0.7, r * 0.5, "70,50,28", a * 0.7, 1.0);
    ctx.strokeStyle = `rgba(70,48,24,${a * 0.7})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(px, py, r * 1.0, r * 0.78, 0.4, 0.3, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
  };
  const burn = (px, py, r) => {
    blot(px, py, r * 2.2, r * 2.2, "40,26,14", 0.55);
    ctx.fillStyle = "rgb(14,10,8)";
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.85, 0.3, 0, Math.PI * 2);
    ctx.fill();
  };
  const hole = (px, py, rx, ry, rot, wood) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    // frayed lip
    ctx.fillStyle = "rgb(150,138,104)";
    ctx.beginPath();
    for (let a = 0; a < 20; a++) {
      const t = (a / 20) * Math.PI * 2;
      const j = 1.18 + R() * 0.22;
      ctx.lineTo(Math.cos(t) * rx * j, Math.sin(t) * ry * j);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgb(20,14,10)";
    ctx.beginPath();
    for (let a = 0; a < 16; a++) {
      const t = (a / 16) * Math.PI * 2;
      const j = 0.92 + R() * 0.16;
      ctx.lineTo(Math.cos(t) * rx * j, Math.sin(t) * ry * j);
    }
    ctx.closePath();
    ctx.fill();
    if (wood) {
      ctx.fillStyle = "rgb(112,80,48)";
      ctx.fillRect(-rx * 0.8, -ry * 0.18, rx * 1.6, ry * 0.36);
      ctx.fillStyle = "rgb(74,52,30)";
      ctx.fillRect(-rx * 0.8, ry * 0.08, rx * 1.6, ry * 0.1);
    }
    ctx.restore();
  };

  // ---- the damage, placed in world coordinates ----
  // a water ring in the dip of the middle seat, a burn on the left one
  water(...P.top(0.02, 0.12), 80, 0.3);
  water(...P.top(-0.6, -0.05), 40, 0.22);
  burn(...P.top(-0.45, 0.25), 7);
  burn(...P.top(-0.33, 0.18), 4);
  // the right seat cushion split along the front, stuffing out
  hole(...P.top(0.62, 0.3), 46, 13, -0.35);
  blot(...P.top(0.62, 0.3), 120, 60, "30,22,14", 0.3);
  // big dark stain on the back cushions' faces and a pale sun patch
  water(...P.front(-0.5, 0.7), 70, 0.3);
  blot(...P.front(0.55, 0.66), 120, 90, "212,206,176", 0.3);
  burn(...P.front(0.0, 0.82), 6);
  // arm: burn on the left roll, split in the right arm with the frame showing
  hole(...P.sideR(0.12, 0.22), 62, 34, 0.1, true);
  blot(...P.sideR(0.12, 0.22), 130, 80, "30,22,14", 0.3);
  water(...P.sideL(0.1, 0.22), 60, 0.28);
  // front of the base, a long scrape and a split seam
  ctx.strokeStyle = "rgba(190,180,150,0.7)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const [px, py] = P.front(0.2 + i * 0.012, 0.16 + i * 0.015);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 110 + R() * 60, py + 14 + R() * 8);
    ctx.stroke();
  }
  // a hole in the back panel
  hole(...P.back(-0.35, 0.4), 40, 30, 0.2);
  water(...P.back(0.4, 0.5), 80, 0.3);

  // roll zone: wear on the top, and the spiral on the end caps
  blot(300, 1330, 70, 150, "200,196,170", 0.3);
  ctx.strokeStyle = "rgba(34,30,24,0.8)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let a = 0; a < 18; a += 0.15) {
    const rr = 4 + a * 3.6;
    const x = 300 + Math.cos(a) * rr;
    const y = 1725 + Math.sin(a) * rr;
    if (a === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // wood
  {
    const [x0, y0, w, h] = Z.wood;
    ctx.fillStyle = "rgb(104,72,42)";
    ctx.fillRect(x0, y0, w, h);
    for (let i = 0; i < 160; i++) {
      const y = y0 + R() * h;
      ctx.strokeStyle = `rgba(${R() < 0.5 ? "58,38,20" : "150,110,70"},${0.15 + R() * 0.3})`;
      ctx.lineWidth = 1 + R() * 2;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.bezierCurveTo(x0 + w * 0.3, y + R() * 8 - 4, x0 + w * 0.6, y + R() * 8 - 4, x0 + w, y + R() * 6 - 3);
      ctx.stroke();
    }
    blot(x0 + 200, y0 + 100, 40, 28, "40,26,14", 0.6);
    blot(x0 + 480, y0 + 160, 30, 22, "40,26,14", 0.5);
    blot(x0 + w / 2, y0 + h / 2, 260, 80, "30,20,10", 0.2);
  }
  // brick
  {
    const [x0, y0, w, h] = Z.brick;
    ctx.fillStyle = "rgb(138,70,50)";
    ctx.fillRect(x0, y0, w, h);
    for (let i = 0; i < 260; i++) {
      const lum = R();
      ctx.fillStyle = lum < 0.5 ? `rgba(90,44,32,${0.2 + R() * 0.3})` : `rgba(190,130,100,${0.1 + R() * 0.25})`;
      ctx.fillRect(x0 + R() * w, y0 + R() * h, 2 + R() * 10, 2 + R() * 8);
    }
    for (let i = 0; i < 8; i++) blot(x0 + R() * w, y0 + R() * h, 28 + R() * 30, 20 + R() * 20, "170,166,150", 0.25);
  }
  // foam
  {
    const [x0, y0, w, h] = Z.foam;
    ctx.fillStyle = "rgb(176,150,84)";
    ctx.fillRect(x0, y0, w, h);
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = R() < 0.5 ? `rgba(120,96,48,${0.3 + R() * 0.3})` : `rgba(220,198,130,${0.3 + R() * 0.3})`;
      ctx.beginPath();
      ctx.arc(x0 + R() * w, y0 + R() * h, 2 + R() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    blot(x0 + w / 2, y0 + h / 2, 160, 90, "70,52,28", 0.3);
  }
  // dark lining, buttons
  {
    const [x0, y0, w, h] = Z.dark;
    ctx.fillStyle = "rgb(36,40,38)";
    ctx.fillRect(x0, y0, w, h);
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = `rgba(90,100,96,${0.1 + R() * 0.2})`;
      ctx.fillRect(x0 + R() * w, y0 + R() * h, 3, 2);
    }
  }

  paintShade(ctx);
  paintButtons(ctx);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// ---------- the couch ----------
export default function make(step) {
  const under = step === "under";
  const body = bag(), loose = bag();
  const BASE_TOP = 0.3, LEG_H = 0.13;
  // the frame's shading is in the texture; corners keep only the darker sides
  const frameShade = (v, wp, zone) => sideShade(v.n) * (onTop(zone) ? nearGround(wp.y) : 1);

  // base box: only its front, top (the floor of the cushion gaps) and bottom. Its ends are inside the arms.
  {
    const x = 0.856, y = 0.085, z = 0.475, c = 0.02;   // as wide as the arm's front face reaches, so no slit opens
    const F = (sx, sy) => [4, sx * x, sy * (y - c), z];
    const Tp = (sx, sz) => [2, sx * x, y, sz > 0 ? z - c : -0.42];
    const Bt = (sx, sz) => [3, sx * x, -y, sz > 0 ? z - c : -0.445];
    block(body, { center: [0, LEG_H + y, 0], shade: frameShade, polys: [
      [4, F(-1, -1), F(1, -1), F(1, 1), F(-1, 1)],
      [4, F(-1, 1), F(1, 1), Tp(1, 1), Tp(-1, 1)],
      [4, F(1, -1), F(-1, -1), Bt(-1, 1), Bt(1, 1)],
      [2, Tp(-1, 1), Tp(1, 1), Tp(1, -1), Tp(-1, -1)],
      [3, Bt(-1, 1), Bt(-1, -1), Bt(1, -1), Bt(1, 1)],
    ] });
  }
  // back panel: a chamfered block, less the front foot, which is inside the base
  {
    const x = 0.85, y = 0.335, z = 0.075, c = 0.029;
    const X = (sx, sy, sz) => [sx > 0 ? 0 : 1, sx * x, sy > 0 ? y - 0.028 : -(y - c), sz * (z - c)];
    const Yv = (sx, sy, sz) => [sy > 0 ? 2 : 3, sx * (x - c), sy > 0 ? y - 0.001 : -y, sz * (sy > 0 ? 0.048 : z - c)];
    const Zv = (sx, sy, sz) => [sz > 0 ? 4 : 5, sx * (x - c), sy > 0 ? y - 0.028 : -(y - c), sz * z];
    const polys = [];
    for (const s of [1, -1]) {
      const zone = s > 0 ? 4 : 5;
      polys.push([zone, Zv(-1, -1, s), Zv(1, -1, s), Zv(1, 1, s), Zv(-1, 1, s)]);
      polys.push([zone, Zv(-1, 1, s), Zv(1, 1, s), Yv(1, 1, s), Yv(-1, 1, s)]);   // top edge
      polys.push([s > 0 ? 0 : 1, X(s, -1, -1), X(s, -1, 1), X(s, 1, 1), X(s, 1, -1)]);   // end
      polys.push([s > 0 ? 0 : 1, X(s, 1, -1), X(s, 1, 1), Yv(s, 1, 1), Yv(s, 1, -1)]);   // end's top edge
      for (const t of [1, -1]) polys.push([t > 0 ? 4 : 5, Zv(s, -1, t), Zv(s, 1, t), X(s, 1, t), X(s, -1, t)]);   // upright edges
      for (const t of [1, -1]) polys.push([t > 0 ? 4 : 5, Zv(s, 1, t), X(s, 1, t), Yv(s, 1, t)]);   // top corners
      polys.push([5, Zv(s, -1, -1), X(s, -1, -1), Yv(s, -1, -1)]);   // back foot corners
      polys.push([s > 0 ? 0 : 1, X(s, -1, -1), Yv(s, -1, 1), Yv(s, -1, -1)]);   // end's foot edge, the half that isn't buried
    }
    polys.push([2, Yv(-1, 1, 1), Yv(1, 1, 1), Yv(1, 1, -1), Yv(-1, 1, -1)]);
    polys.push([5, Zv(1, -1, -1), Zv(-1, -1, -1), Yv(-1, -1, -1), Yv(1, -1, -1)]);
    polys.push([3, Yv(-1, -1, -1), Yv(1, -1, -1), Yv(1, -1, 1), Yv(-1, -1, 1)]);
    block(body, { center: [0, 0.465, -0.4], shade: frameShade, polys });
  }
  // arms: upright faces with chamfered corners, open at the top inside the roll. s turns "out" to each side.
  for (const s of [-1, 1]) {
    const x = 0.11, z = 0.475, c = 0.026, bot = -0.22, top = 0.21;
    const out = s > 0 ? 0 : 1, inn = s > 0 ? 1 : 0;
    // round the plan: [face, across (+ is outward), along]
    const A = [out, x, z - c], B = [4, x - c, z], C = [4, -x + c, z], D = [inn, -x, z - c], G = [5, x - c, -z], H = [out, x, -z + c];
    const at = ([face, a, b], y) => [face, s * a, y, b];
    // the open top is drawn in 1 mm, inside the roll's flat side, so no crack shows from above
    const up = ([face, a, b]) => at([face, Math.abs(a) === x ? a - Math.sign(a) * 0.001 : a, b], top), lo = (p) => at(p, bot + c);
    // the inner back corner is left sharp, inside the panel
    const Ei = [inn, -x, -z + c];
    const foot = (p, q) => [3, s * p, bot, q];
    const bA = foot(x - c, z - c), bD = foot(-x, z - c), bE = foot(-x, -z + c), bH = foot(x - c, -z + c);
    block(body, { center: [s * 0.94, 0.35, 0], shade: frameShade, polys: [
      [4, lo(C), lo(B), up(B), up(C)],
      [4, lo(B), lo(A), up(A), up(B)],
      [out, lo(A), lo(H), up(H), up(A)],
      [5, lo(H), lo(G), up(G), up(H)],
      [5, lo(G), bE_back(), up(Ei), up(G)],
      [inn, at(Ei, bot), bD_in(), up(D), up(Ei)],
      [4, bD_front(), lo(C), up(C), up(D)],
      // the rounded foot
      [4, lo(C), lo(B), bA, bD],
      [4, lo(B), lo(A), bA],
      [out, lo(A), lo(H), bH, bA],
      [5, lo(H), lo(G), bH],
      [5, lo(G), bE, bH],
      [3, bA, bH, bE, bD],
    ] });
    function bD_in() { return [inn, -s * x, bot, z - c]; }
    function bD_front() { return [4, -s * x, bot, z - c]; }
    function bE_back() { return [5, -s * x, bot, -z + c]; }
  }
  // the rolls
  for (const s of [-1, 1]) {
    const R = 0.115, n = under ? 8 : 10, r = under ? R * 1.012 : R;   // one step too far: eight sides, and the ends read as octagons
    const ring = (i, z) => {
      const t = (i / n) * Math.PI * 2;                     // from the underside, up the +x side
      const x = Math.sin(t) * r, y = -Math.cos(t) * r;
      return { x, y, z, t };
    };
    const corner = (q, n3, px, py) => ({ p: V(s * 0.94 + q.x, 0.575 + q.y, q.z), n: n3, uv: toUV(...inZone(Z.roll, px, py)), c: 0.8 + 0.2 * smooth(-0.8, 0.6, q.y / R) });
    // the print runs round with one clean seam where the roll sinks into the arm, not smeared across a side as on the detailed roll
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2 + Math.PI / 2;      // th + PI at this side's first edge
      const py = (k) => 1200 + ((th % (Math.PI * 2)) + (k * Math.PI * 2) / n) * R * 600 + 8;
      const at = (k, z) => { const q = ring(i + k, z); return corner(q, V(q.x / r, q.y / r, 0), (z + 0.5) * 600, py(k)); };
      body.tri(at(0, 0.5), at(0, -0.5), at(1, -0.5));
      body.tri(at(0, 0.5), at(1, -0.5), at(1, 0.5));
    }
    for (const z of [-0.5, 0.5]) {
      const cap = (i) => { const q = ring(i, z); return corner(q, V(0, 0, Math.sign(z)), 300 + q.x * 600, 1725 - q.y * 600); };
      for (let i = 1; i + 1 < n; i++) body.tri(cap(0), cap(i), cap(i + 1));
    }
  }

  // seat cushions: top, front, and the sides that show. No back or bottom: they're buried.
  const seats = [
    { x: -0.553, h: 0.17, dy: 0, rot: [0, 0, 0], kind: "left" },
    { x: 0.0, h: 0.125, dy: -0.01, rot: [0, 0, 0], kind: "mid" },
    { x: 0.553, h: 0.17, dy: 0, rot: [0, 0.05, -0.02], kind: "right" },
  ];
  for (const s of seats) {
    const w = 0.55, d = 0.78, x = w / 2, y = s.h / 2, z = d / 2, c = 0.033, zm = 0.11;
    const tweak = (p, face) => {
      const nx = p.x / x, nz = p.z / z;
      const prof = Math.max(0, (1 - nx * nx) * (1 - nz * nz));
      if (p.y > 0) {
        p.y += (p.y / y) * 0.022 * prof;
        if (s.kind === "mid") p.y -= 0.045 * Math.exp(-((p.x * p.x) / 0.03 + ((p.z - 0.12) * (p.z - 0.12)) / 0.05));
        if (s.kind === "right") p.y -= 0.03 * smooth(0.05, 0.4, p.z) * smooth(-0.1, 0.25, p.x) * (p.y / y);
        if (s.kind === "left") p.y -= 0.02 * smooth(0.1, 0.4, p.z) * smooth(-0.1, -0.28, p.x);
      }
      if (face === 2 && p.z < -0.3) p.y += 0.012;          // carries the puff back under the back cushion
    };
    const Tp = (i, k) => [2, i * (x - c), y, [-z, zm, z - c][k]];
    const F = (i, j) => [4, i * (x - c), j * (y - c), z];
    const S = (i, j, k) => [i > 0 ? 0 : 1, i * x, j * (y - c), [-z, zm, z - c][k]];
    const Sf = (i) => [i > 0 ? 0 : 1, i * x, -y, -z];
    const Bt = (i) => [3, i * (x - c), -y, z - c];
    const Ct = [2, 0, y, zm];
    const sunk = s.kind === "mid";                        // only the sunk cushion needs a corner in the middle of its top edge
    const polys = [];
    // the top: a fan round one corner in the middle, which holds the puff or the sink
    const rim = [Tp(-1, 0), Tp(1, 0), Tp(1, 2), ...(sunk ? [Tp(0, 2)] : []), Tp(-1, 2)];
    rim.forEach((p, i) => polys.push([2, Ct, p, rim[(i + 1) % rim.length]]));
    polys.push([4, F(-1, -1), F(1, -1), F(1, 1), F(-1, 1)]);
    polys.push([4, F(-1, 1), F(1, 1), Tp(1, 2), ...(sunk ? [Tp(0, 2)] : []), Tp(-1, 2)]);
    polys.push([4, F(1, -1), F(-1, -1), Bt(-1), Bt(1)]);
    for (const i of [-1, 1]) {
      const zone = i > 0 ? 0 : 1;
      polys.push([2, Tp(i, 0), Tp(i, 2), S(i, 1, 2), S(i, 1, 0)]);
      polys.push([4, F(i, -1), F(i, 1), S(i, 1, 2), S(i, -1, 2)]);
      polys.push([4, F(i, 1), Tp(i, 2), S(i, 1, 2)]);
      polys.push([4, F(i, -1), Bt(i), S(i, -1, 2)]);
      // the outer sides of the end cushions lie against the arms
      const outer = (s.kind === "left" && i < 0) || (s.kind === "right" && i > 0);
      if (!outer) polys.push([zone, S(i, 1, 2), S(i, 1, 0), Sf(i), S(i, -1, 2)]);
    }
    block(body, {
      center: [s.x + (s.kind === "right" ? 0.004 : 0), BASE_TOP + y - 0.012 + s.dy, 0.09 + (s.kind === "right" ? 0.012 : 0)],
      rot: s.rot, tweak, polys,
      shade: (v, wp, zone) => (0.74 + 0.26 * smooth(0, 0.35, (v.p.y + y) / s.h)) * sideShade(v.n) * (onTop(zone) ? nearGround(wp.y) : 1),
    });
  }

  // back cushions: a puffed front, the top, the sides and the back. Buttons and dimples are painted.
  for (const b of BACKS) {
    const w = 0.55, d = 0.2, x = w / 2, y = b.h / 2, z = d / 2, c = 0.033, ym = -0.045;
    const bulge = (px, py) => 0.028 * Math.max(0, 1 - ((2 * px) / w) ** 2) * Math.max(0, 1 - ((2 * py) / b.h) ** 2);
    const tweak = (p, face) => {
      if (face === 4) {
        p.z += bulge(p.x, p.y);
        for (const [bx, by] of BUTTONS) p.z -= 0.034 * Math.max(0, 1 - Math.hypot(p.x - bx, p.y - by) / 0.14);
      }
      if (p.y > 0) p.y -= 0.03 * smooth(-0.1, 0.3, Math.abs(p.x)) * (p.y / y);
    };
    const F = (i, j) => [4, i * (x - c), [-y, ym, y - 0.038][j + 1], z];
    const Bk = (i, j) => [5, i * (x - c), j > 0 ? y - 0.038 : -(y - c), -z];
    const Tp = (i, k) => [2, i * (x - c), y - 0.004, k * 0.052];
    const S = (i, j, k) => [i > 0 ? 0 : 1, i * x, j > 0 ? y - 0.038 : -(y - c), k * (z - c)];
    const Ct = [4, 0, ym, z];
    const polys = [];
    // the front: a fan round the middle corner, which holds the puff; only the top edge needs a middle corner too
    const rim = [F(-1, -1), F(1, -1), F(1, 1), F(0, 1), F(-1, 1)];
    rim.forEach((p, i) => polys.push([4, Ct, p, rim[(i + 1) % rim.length]]));
    for (const i of [-1, 0]) {
      polys.push([2, F(i, 1), F(i + 1, 1), Tp(i + 1, 1), Tp(i, 1)]);
      polys.push([2, Tp(i, 1), Tp(i + 1, 1), Tp(i + 1, -1), Tp(i, -1)]);
    }
    polys.push([5, Tp(0, -1), Tp(1, -1), Bk(1, 1), Bk(-1, 1), Tp(-1, -1)]);
    polys.push([5, Bk(-1, 1), Bk(1, 1), Bk(1, -1), Bk(-1, -1)]);
    for (const i of [-1, 1]) {
      const zone = i > 0 ? 0 : 1;
      polys.push([4, F(i, -1), F(i, 1), S(i, 1, 1), S(i, -1, 1)]);
      polys.push([4, F(i, 1), Tp(i, 1), S(i, 1, 1)]);
      polys.push([2, Tp(i, 1), Tp(i, -1), S(i, 1, -1), S(i, 1, 1)]);
      polys.push([zone, S(i, -1, -1), S(i, -1, 1), S(i, 1, 1), S(i, 1, -1)]);
      polys.push([5, Bk(i, -1), Bk(i, 1), S(i, 1, -1), S(i, -1, -1)]);
      polys.push([5, Bk(i, 1), Tp(i, -1), S(i, 1, -1)]);
    }
    block(body, {
      center: [b.x, b.y, b.z], rot: b.rot, tweak, polys,
      shade: (v, wp, zone) => (0.74 + 0.26 * smooth(0, 0.35, (v.p.y + y) / b.h)) * sideShade(v.n) * (onTop(zone) ? nearGround(wp.y) : 1),
    });
  }

  // legs. The front left one is gone: bricks hold the corner, the leg lies in front.
  const stick = (out, sides, rt, rb, len, place, caps, ragged) => {
    const grow = 1.06;                                     // four sides, a little fatter to look as wide as the detailed six
    const q = (i, top) => {
      const t = ((i + 0.25) / sides) * Math.PI * 2, r = (top ? rt : rb) * grow;
      const p = V(Math.sin(t) * r, top ? len / 2 : -len / 2, Math.cos(t) * r);
      if (ragged && top) p.y -= 0.018 * hash3(p.x, p.y, p.z) + 0.005 * (p.x > 0 ? 1 : 0);
      return p;
    };
    const slope = (rb - rt) / len;
    const corner = (p, n, u, v) => ({ p: p.clone().applyMatrix4(place), n: n.clone().transformDirection(place), uv: toUV(Z.wood[0] + 4 + u * (Z.wood[2] - 8), Z.wood[1] + 4 + v * (Z.wood[3] - 8)), c: 1 });
    for (let i = 0; i < sides; i++) {
      const at = (k, top) => {
        const t = ((i + k + 0.25) / sides) * Math.PI * 2;
        return corner(q(i + k, top), V(Math.sin(t), slope, Math.cos(t)).normalize(), (i + k) / sides, top ? 0 : 1);
      };
      out.tri(at(0, true), at(0, false), at(1, false));
      out.tri(at(0, true), at(1, false), at(1, true));
    }
    for (const top of caps) {
      const at = (i) => { const p = q(i, top); return corner(p, V(0, top ? 1 : -1, 0), 0.5 + p.x * 8, 0.5 + p.z * 8); };
      for (let i = 1; i + 1 < sides; i++) out.tri(at(0), at(i), at(i + 1));
    }
  };
  for (const [x, z] of [[0.93, 0.38], [-0.93, -0.38], [0.93, -0.38]])
    stick(body, 4, 0.04, 0.026, LEG_H + 0.01, new THREE.Matrix4().makeTranslation(x, (LEG_H + 0.01) / 2 - 0.005, z), [false], false);
  stick(loose, 4, 0.04, 0.026, 0.14,
    new THREE.Matrix4().makeTranslation(-0.55, 0.036, 0.78).multiply(new THREE.Matrix4().makeRotationY(0.6)).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)),
    [true, false], true);

  // bricks
  const plain = (g, zone) => {
    remapUV(g, zone);
    const q = g.toNonIndexed(), P3 = q.attributes.position, N = q.attributes.normal, U = q.attributes.uv;
    const at = (i) => ({ p: V(0, 0, 0).fromBufferAttribute(P3, i), n: V(0, 0, 0).fromBufferAttribute(N, i), uv: [U.getX(i), U.getY(i)], c: 1 });
    for (let i = 0; i < P3.count; i += 3) body.tri(at(i), at(i + 1), at(i + 2));
  };
  [[-0.87, 0.0, 0.4, 0.2, 0], [-0.865, 0.065, 0.4, 0.2, Math.PI / 2 + 0.05]].forEach(([x, yb, z, ry]) => {
    const g = new THREE.BoxGeometry(0.22, 0.064, 0.105);
    g.rotateY(yb > 0 ? 0.12 : -0.04);
    g.translate(x, yb + 0.032, z);
    plain(g, Z.brick);
  });

  // stuffing: the detailed lumps' outermost corners, wrapped, less the faces that point into the couch
  const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position;
  const lump = (x, y, z, sx, sy, sz, seed, N, T1, T2, skin) => {   // skin: the arm's face, where there is one
    const all = new Map();
    for (let i = 0; i < ico.count; i++) {
      const a = V(0, 0, 0).fromBufferAttribute(ico, i), j = 0.75 + 0.5 * hash3(a.x + seed, a.y, a.z);
      all.set(a.toArray().map((v) => v.toFixed(3)).join(), V(a.x * sx * j, a.y * sy * j, a.z * sz * j));
    }
    const list = [...all.values()];
    const far = (d) => list.reduce((best, p) => (p.dot(d) > best.dot(d) ? p : best));
    const mix = (a, b, c) => N.clone().multiplyScalar(a).addScaledVector(T1, b).addScaledVector(T2, c).normalize();
    const dirs = [mix(1, 0, 0), mix(1, 0.3, 0), mix(1, -0.6, 0.3), mix(0, 1, 0), mix(0, -1, 0), mix(0, 0, 1), mix(0, 0, -1), mix(0.6, 0.6, 0.6), mix(0.6, -0.6, -0.6), mix(0.3, 0.6, 0.8), mix(0.3, -0.3, 0.9)];
    const pts = [...new Set(dirs.map(far))];
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
      const n = pts[j].clone().sub(pts[i]).cross(pts[k].clone().sub(pts[i])).normalize();
      const d = pts.map((p) => n.dot(p.clone().sub(pts[i])));
      if (d.some((v) => v > 1e-6) && d.some((v) => v < -1e-6)) continue;   // not on the hull
      if (d.some((v) => v > 1e-6)) n.negate();
      if (n.dot(N) < -0.35) continue;                                      // faces the cushion or arm
      if (skin && [i, j, k].every((q) => x + pts[q].x < skin + 0.0001)) continue;   // inside the arm
      // the speckle is laid flat on each face, so it can't streak
      const u = pts[j].clone().sub(pts[i]).normalize(), w = n.clone().cross(u);
      const at = (p) => ({ p: p.clone().add(V(x, y, z)), n, c: 1, uv: toUV(...inZone(Z.foam, 1300 + p.clone().sub(pts[i]).dot(u) * 1100 + seed * 13 - 60, 1924 + p.clone().sub(pts[i]).dot(w) * 1100)) });
      body.tri(at(pts[i]), at(pts[j]), at(pts[k]));
    }
  };
  const UP = [V(0, 1, 0), V(1, 0, 0), V(0, 0, 1)], OUT = [V(1, 0, 0), V(0, 0, 1), V(0, 1, 0)];
  // top of the right seat: the tear
  lump(0.64, 0.455, 0.31, 0.07, 0.035, 0.04, 1, ...UP);
  lump(0.55, 0.452, 0.3, 0.05, 0.03, 0.035, 2, ...UP);
  lump(0.6, 0.47, 0.27, 0.035, 0.03, 0.03, 3, ...UP);
  // right arm
  lump(1.045, 0.22, 0.2, 0.035, 0.06, 0.08, 4, ...OUT, 1.05);
  lump(1.04, 0.26, 0.06, 0.03, 0.04, 0.06, 5, ...OUT, 1.05);
  lump(1.05, 0.16, 0.15, 0.04, 0.03, 0.07, 6, ...OUT, 1.05);

  const mat = new THREE.MeshStandardMaterial({ map: drawTexture(), vertexColors: true, roughness: 0.92, metalness: 0 });
  const group = new THREE.Group();
  group.name = "couch";
  for (const [name, b] of [["couch", body], ["broken leg", loose]]) {
    const mesh = new THREE.Mesh(b.geometry(), mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
