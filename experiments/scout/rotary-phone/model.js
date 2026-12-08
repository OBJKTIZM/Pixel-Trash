import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Rotary phone, found junk. Metres, Y up, front +Z, origin on the ground under the middle.
// One 512 px atlas: S body sides (0,0), T body top (256,0), D dial face (0,256), swatches (256,256).

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function specks(g, r, x, y, w, h, n, a) {
  for (let i = 0; i < n; i++) {
    const s = 1 + r() * 2.5;
    g.fillStyle = r() < 0.55 ? `rgba(30,18,12,${a * r()})` : `rgba(240,220,200,${a * r() * 0.8})`;
    g.fillRect(x + r() * w, y + r() * h, s, s);
  }
}
function blotches(g, r, x, y, w, h, n, rgb, amax, rmax) {
  for (let i = 0; i < n; i++) {
    const bx = x + r() * w, by = y + r() * h, br = 8 + r() * rmax;
    const gr = g.createRadialGradient(bx, by, 0, bx, by, br);
    gr.addColorStop(0, `rgba(${rgb},${amax * r()})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(bx - br, by - br, 2 * br, 2 * br);
  }
}
function scratches(g, r, x, y, w, h, n, col, len) {
  g.lineWidth = 0.8;
  g.strokeStyle = col;
  for (let i = 0; i < n; i++) {
    const sx = x + r() * w, sy = y + r() * h, a = r() * Math.PI, l = 6 + r() * len;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l);
    g.stroke();
  }
}
function disc(g, x, y, rad, col) {
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, y, rad, 0, Math.PI * 2);
  g.fill();
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const r = rng(11);
  g.fillStyle = "#444";
  g.fillRect(0, 0, 512, 512);

  // S: body sides. Top of the square = high up, bottom = the dirty floor line.
  g.save();
  g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
  let gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#9c4431");
  gr.addColorStop(0.45, "#8c3629");
  gr.addColorStop(0.75, "#712f24");
  gr.addColorStop(1, "#3d2a21");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  blotches(g, r, 0, 0, 256, 120, 14, "225,190,170", 0.12, 40); // sun fade
  blotches(g, r, 0, 120, 256, 136, 26, "50,34,24", 0.45, 36);   // grime
  blotches(g, r, 0, 140, 256, 100, 8, "140,70,30", 0.35, 18);   // rust bloom
  for (let i = 0; i < 40; i++) { // rain streaks
    const sx = r() * 256, sy = r() * 150, l = 20 + r() * 80;
    g.strokeStyle = `rgba(40,25,15,${0.08 + r() * 0.12})`;
    g.lineWidth = 1 + r() * 2;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (r() - 0.5) * 6, sy + l); g.stroke();
  }
  specks(g, r, 0, 0, 256, 256, 700, 0.1);
  scratches(g, r, 0, 0, 256, 256, 40, "rgba(235,215,190,0.28)", 30);
  for (let i = 0; i < 12; i++) { // chips down to bare dark plastic
    g.fillStyle = "rgba(24,18,15,0.8)";
    g.beginPath();
    const px = r() * 256, py = 100 + r() * 150;
    g.moveTo(px, py); g.lineTo(px + 3 + r() * 6, py + r() * 3); g.lineTo(px + r() * 4, py + 3 + r() * 5);
    g.fill();
  }
  g.restore();

  // T: body top, more bleached and dusty.
  g.save();
  g.beginPath(); g.rect(256, 0, 256, 256); g.clip();
  g.fillStyle = "#a3503c"; g.fillRect(256, 0, 256, 256);
  blotches(g, r, 256, 0, 256, 256, 22, "225,195,175", 0.14, 50);
  blotches(g, r, 256, 0, 256, 256, 24, "55,38,28", 0.4, 40);
  blotches(g, r, 256, 0, 256, 256, 6, "140,72,32", 0.35, 22);
  specks(g, r, 256, 0, 256, 256, 800, 0.1);
  scratches(g, r, 256, 0, 256, 256, 60, "rgba(240,220,200,0.3)", 36);
  g.restore();

  // D: dial face, seen from above; top of the square is the back of the phone.
  g.save();
  g.beginPath(); g.rect(0, 256, 256, 256); g.clip();
  const cx = 128, cy = 384;
  g.fillStyle = "#1c1a18"; g.fillRect(0, 256, 256, 256);
  disc(g, cx, cy, 127, "#58595a");
  let lg = g.createLinearGradient(cx - 120, cy - 120, cx + 120, cy + 120);
  lg.addColorStop(0, "#cfd0c6"); lg.addColorStop(0.5, "#72736d"); lg.addColorStop(1, "#b7b8ae");
  disc(g, cx, cy, 120, "#2f302d");
  g.fillStyle = lg; g.beginPath(); g.arc(cx, cy, 116, 0, Math.PI * 2); g.fill();
  // finger plate (yellowed, dull)
  disc(g, cx, cy, 109, "#84857d");
  disc(g, cx, cy, 104, "#9fa095");
  // centre card
  disc(g, cx, cy, 58, "#34332f");
  disc(g, cx, cy, 53, "#d9d0b4");
  disc(g, cx, cy, 46, "#c9bf9f");
  g.strokeStyle = "#7a2a22"; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, 40, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#3a2a24";
  g.font = "bold 13px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("5-0189", cx, cy - 6);
  g.font = "9px sans-serif";
  g.fillText("EMERGENCY", cx, cy + 10);
  // holes: 1 is nearest the stop (stop at about 4:30), going anticlockwise
  for (let k = 1; k <= 10; k++) {
    const a = ((k - 1) * 30 * Math.PI) / 180;
    const hx = cx + 82 * Math.cos(a), hy = cy - 82 * Math.sin(a);
    disc(g, hx, hy, 19, "#26241f");
    disc(g, hx + 1, hy + 1, 16, "#d3cab0");
    g.fillStyle = "#1e1c18";
    g.font = "bold 18px sans-serif";
    g.fillText(k === 10 ? "0" : String(k), hx + 1, hy + 2);
  }
  blotches(g, r, 0, 256, 256, 256, 18, "55,40,26", 0.35, 34);
  specks(g, r, 0, 256, 256, 256, 900, 0.22);
  scratches(g, r, 0, 256, 256, 256, 36, "rgba(255,245,225,0.35)", 30);
  g.strokeStyle = "rgba(25,20,16,0.85)"; g.lineWidth = 1.4; // crack across the card
  g.beginPath(); g.moveTo(cx - 40, cy + 20); g.lineTo(cx - 12, cy + 4); g.lineTo(cx + 6, cy + 14); g.lineTo(cx + 34, cy - 10); g.stroke();
  g.restore();

  // swatches (32 px each): cord, metal, copper, spare
  const sw = ["#2b2622", "#8d8c85", "#b4683a", "#1b1b1b"];
  sw.forEach((col, i) => { g.fillStyle = col; g.fillRect(256 + i * 32, 256, 32, 32); });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---- geometry helpers ----------------------------------------------------

function soup() {
  const p = [];
  return {
    tri(a, b, c, ins) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const mx = (a[0] + b[0] + c[0]) / 3 - ins[0];
      const my = (a[1] + b[1] + c[1]) / 3 - ins[1];
      const mz = (a[2] + b[2] + c[2]) / 3 - ins[2];
      if (nx * mx + ny * my + nz * mz < 0) p.push(...a, ...c, ...b);
      else p.push(...a, ...b, ...c);
    },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      g.computeVertexNormals(); // non-indexed, so flat
      return g;
    },
  };
}

function uvConst(geo, u, v) {
  const n = geo.attributes.position.count;
  const a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { a[i * 2] = u; a[i * 2 + 1] = v; }
  geo.setAttribute("uv", new THREE.BufferAttribute(a, 2));
  return geo;
}
const sw = (i) => [(256 + i * 32 + 16) / 512, 1 - (256 + 16) / 512];

// box-project into S (sides) or T (top) region of the atlas
function uvBox(geo) {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    A.fromBufferAttribute(pos, i); B.fromBufferAttribute(pos, i + 1); C.fromBufferAttribute(pos, i + 2);
    n.crossVectors(B.clone().sub(A), C.clone().sub(A)).normalize();
    const top = Math.abs(n.y) > 0.55;
    const side = Math.abs(n.x) > Math.abs(n.z);
    for (let k = 0; k < 3; k++) {
      const P = [A, B, C][k];
      let u, v;
      if (top) {
        u = 0.5 + 0.5 * (0.02 + (0.96 * (P.x + 0.14)) / 0.28);
        v = 0.5 + 0.5 * (0.02 + (0.96 * (P.z + 0.14)) / 0.28);
      } else {
        const c = side ? P.z : P.x;
        u = 0.5 * (0.02 + (0.96 * (c + 0.14)) / 0.28);
        v = 0.5 + 0.5 * (0.02 + 0.96 * Math.min(1, Math.max(0, P.y / 0.19)));
      }
      uv[(i + k) * 2] = u; uv[(i + k) * 2 + 1] = v;
    }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

// A tube along points; flat shaded. Returns { side, cap } geometries (cap = far end).
function tube(points, radii, sides, capStart) {
  const rings = [];
  const P = points.map((q) => new THREE.Vector3(...q));
  for (let i = 0; i < P.length; i++) {
    const t = (P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)])).normalize();
    let up = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const s = new THREE.Vector3().crossVectors(t, up).normalize();
    const u = new THREE.Vector3().crossVectors(s, t).normalize();
    const ring = [];
    for (let j = 0; j < sides; j++) {
      const a = ((j + 0.5) / sides) * Math.PI * 2;
      const q = P[i].clone().addScaledVector(s, Math.cos(a) * radii[i]).addScaledVector(u, Math.sin(a) * radii[i]);
      ring.push([q.x, q.y, q.z]);
    }
    rings.push(ring);
  }
  const S = soup(), K = soup();
  for (let i = 0; i < P.length - 1; i++) {
    const ins = P[i].clone().add(P[i + 1]).multiplyScalar(0.5).toArray();
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      S.tri(rings[i][j], rings[i][k], rings[i + 1][k], ins);
      S.tri(rings[i][j], rings[i + 1][k], rings[i + 1][j], ins);
    }
  }
  const last = P.length - 1;
  const endIns = P[last - 1].toArray();
  for (let j = 0; j < sides; j++) K.tri(rings[last][j], rings[last][(j + 1) % sides], P[last].toArray(), endIns);
  if (capStart) {
    for (let j = 0; j < sides; j++) S.tri(rings[0][j], rings[0][(j + 1) % sides], P[0].toArray(), P[1].toArray());
  }
  return { side: S.geo(), cap: K.geo() };
}

function slab(S, cx, y0, y1, cz, bx, bz, tx, tz) {
  // tapered block, no bottom: base half-size (bx,bz), top half-size (tx,tz)
  const ins = [cx, (y0 + y1) / 2, cz];
  const b = [[-bx, -bz], [bx, -bz], [bx, bz], [-bx, bz]].map(([x, z]) => [cx + x, y0, cz + z]);
  const t = [[-tx, -tz], [tx, -tz], [tx, tz], [-tx, tz]].map(([x, z]) => [cx + x, y1, cz + z]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    S.tri(b[i], b[j], t[j], ins);
    S.tri(b[i], t[j], t[i], ins);
  }
  S.tri(t[0], t[1], t[2], ins);
  S.tri(t[0], t[2], t[3], ins);
}

// ---- the model -----------------------------------------------------------

export default function make() {
  const parts = [];

  // Body: swelling lofted shell with a flat back shelf and a sloped dial face.
  const ring = [
    [-0.08, 0.12], [0.08, 0.12], [0.11, 0.09], [0.11, -0.02], [0.11, -0.09],
    [0.08, -0.12], [-0.08, -0.12], [-0.11, -0.09], [-0.11, -0.02], [-0.11, 0.09],
  ];
  const HI = 0.1, K = 0.3, ZB = -0.02 * 0.9;
  const topY = (z) => (z <= ZB + 1e-6 ? HI : HI - (z - ZB) * K);
  const r0 = ring.map(([x, z]) => [x * 0.98, 0, z * 0.98]);
  const r1 = ring.map(([x, z]) => [x, 0.04, z]);
  const r2 = ring.map(([x, z]) => [x * 0.9, topY(z * 0.9), z * 0.9]);
  const B = soup();
  const BI = [0, 0.04, 0];
  for (const [A, C] of [[r0, r1], [r1, r2]]) {
    for (let i = 0; i < 10; i++) {
      const j = (i + 1) % 10;
      B.tri(A[i], A[j], C[j], BI);
      B.tri(A[i], C[j], C[i], BI);
    }
  }
  for (const k of [9, 0, 1, 2]) { /* front plane fan from 8 */ }
  const front = [8, 9, 0, 1, 2, 3], back = [3, 4, 5, 6, 7, 8];
  for (let i = 1; i < 5; i++) B.tri(r2[front[0]], r2[front[i]], r2[front[i + 1]], BI);
  for (let i = 1; i < 5; i++) B.tri(r2[back[0]], r2[back[i]], r2[back[i + 1]], BI);
  parts.push(uvBox(B.geo()));

  // Cradle blocks (the left one has snapped lower).
  const Cb = soup();
  slab(Cb, 0.074, 0.095, 0.112, -0.04, 0.026, 0.03, 0.022, 0.026);
  slab(Cb, -0.074, 0.095, 0.107, -0.04, 0.026, 0.03, 0.021, 0.025);
  parts.push(uvBox(Cb.geo()));

  // Handset: two cups and an arched handle, left end cocked off its cradle.
  const P0 = new THREE.Vector3(0.074, 0.112, -0.04);
  const Mh = new THREE.Matrix4()
    .makeTranslation(P0.x, P0.y, P0.z)
    .multiply(new THREE.Matrix4().makeRotationY(0.06))
    .multiply(new THREE.Matrix4().makeRotationZ(-0.075))
    .multiply(new THREE.Matrix4().makeTranslation(-P0.x, -P0.y, -P0.z));
  const handset = [];
  for (const [x, rt, rb] of [[-0.074, 0.026, 0.024], [0.074, 0.029, 0.026]]) {
    const h = 0.034, cy = 0.112 + h / 2;
    const side = new THREE.CylinderGeometry(rt, rb, h, 8, 1, true).toNonIndexed();
    const top = new THREE.CircleGeometry(rt, 8).rotateX(-Math.PI / 2).translate(0, h / 2, 0).toNonIndexed();
    const m = mergeGeometries([side, top], false);
    m.translate(x, cy, -0.04);
    handset.push(uvBox(m));
  }
  const handle = tube(
    [[-0.074, 0.14, -0.04], [-0.036, 0.153, -0.04], [0.036, 0.153, -0.04], [0.074, 0.14, -0.04]],
    [0.016, 0.0125, 0.0125, 0.016], 6, false,
  );
  handset.push(uvBox(handle.side));
  const hsGeo = mergeGeometries(handset.map((g) => g.index ? g.toNonIndexed() : g), false);
  hsGeo.applyMatrix4(Mh);
  parts.push(hsGeo);

  // Dial: a tilted 12-sided disc on the sloped face, with a finger stop.
  const tilt = Math.atan(K);
  const sy = topY(0.055) , nrm = [0, Math.cos(tilt), Math.sin(tilt)];
  const Md = new THREE.Matrix4()
    .makeTranslation(0, sy + 0.002 * nrm[1], 0.055 + 0.002 * nrm[2])
    .multiply(new THREE.Matrix4().makeRotationX(tilt));
  const dSide = uvConst(new THREE.CylinderGeometry(0.046, 0.046, 0.008, 12, 1, true).toNonIndexed(), ...sw(1));
  const dTop = new THREE.CircleGeometry(0.046, 12).rotateX(-Math.PI / 2).translate(0, 0.004, 0).toNonIndexed();
  const duv = dTop.attributes.uv;
  for (let i = 0; i < duv.count; i++) duv.setXY(i, duv.getX(i) * 0.5, duv.getY(i) * 0.5);
  const St = soup();
  slab(St, 0, 0.002, 0.012, 0, 0.005, 0.009, 0.004, 0.008);
  const stop = uvConst(St.geo(), ...sw(1));
  stop.applyMatrix4(new THREE.Matrix4().makeTranslation(0.0305, 0, 0.0305).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 4)));
  const dial = mergeGeometries([dSide, dTop, stop], false);
  dial.applyMatrix4(Md);
  parts.push(dial);

  // Cord from the handset's left cup, hanging down and lying cut on the floor.
  const start = new THREE.Vector3(-0.098, 0.127, -0.04).applyMatrix4(Mh);
  const path = [
    [start.x, start.y, start.z], [-0.128, 0.1, -0.03], [-0.145, 0.055, -0.015],
    [-0.136, 0.0045, 0.035], [-0.1, 0.0045, 0.105], [-0.04, 0.0045, 0.14], [0.01, 0.0045, 0.115],
  ];
  const cord = tube(path, [0.005, 0.005, 0.005, 0.005, 0.005, 0.005, 0.005], 4, false);
  parts.push(uvConst(cord.side, ...sw(0)), uvConst(cord.cap, ...sw(2)));

  // Torn line cord stub at the back.
  const stub = tube([[0.045, 0.02, -0.114], [0.055, 0.0045, -0.15], [0.02, 0.0045, -0.19]], [0.0045, 0.0045, 0.0045], 3, false);
  parts.push(uvConst(stub.side, ...sw(0)), uvConst(stub.cap, ...sw(2)));

  const geo = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false);
  geo.computeBoundingBox();
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.62, metalness: 0.05 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "rotary-phone";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
