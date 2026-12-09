import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Rotary phone, found as junk. Metres, Y up, origin on the floor under the middle, front is +Z.
// One 512 px atlas: top-left = dial wheel, bottom-left = scuffed aluminium, right half = faded red paint.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(n) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    return c;
  }
  return new OffscreenCanvas(n, n);
}

function blot(g, x, y, r, rgb, a) {
  const rg = g.createRadialGradient(x, y, 0, x, y, r);
  rg.addColorStop(0, `rgba(${rgb},${a})`);
  rg.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = rg;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function paint() {
  const S = 512;
  const cv = makeCanvas(S);
  const g = cv.getContext("2d");
  const R = rng(1957);

  // ---- right half: faded red paint, dirt gathers low (v = height / 0.16)
  g.save();
  g.beginPath();
  g.rect(256, 0, 256, 512);
  g.clip();
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#9c3a2e");
  gr.addColorStop(0.45, "#8a2c22");
  gr.addColorStop(0.75, "#6a2a20");
  gr.addColorStop(0.9, "#43302a");
  gr.addColorStop(1, "#2f2924");
  g.fillStyle = gr;
  g.fillRect(256, 0, 256, 512);
  for (let i = 0; i < 45; i++) {
    const light = R() < 0.4;
    blot(g, 256 + R() * 256, R() * 512, 15 + R() * 50, light ? "205,115,95" : "30,18,14", light ? 0.14 : 0.2);
  }
  for (let i = 0; i < 60; i++) {
    const x = 256 + R() * 256, y = R() * 350, len = 40 + R() * 170;
    g.strokeStyle = `rgba(20,12,10,${0.06 + R() * 0.1})`;
    g.lineWidth = 1 + R() * 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 6, y + len); g.stroke();
  }
  for (let i = 0; i < 22; i++) blot(g, 256 + R() * 256, 370 + R() * 140, 8 + R() * 22, "120,60,25", 0.4);
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = R() < 0.5 ? `rgba(15,10,8,${0.1 + R() * 0.25})` : `rgba(210,170,150,${0.05 + R() * 0.15})`;
    const s = 1 + (R() < 0.15 ? 1 : 0);
    g.fillRect(256 + R() * 256, R() * 512, s, s);
  }
  for (let i = 0; i < 30; i++) {
    const x = 256 + R() * 256, y = R() * 480;
    g.strokeStyle = `rgba(215,170,150,${0.2 + R() * 0.25})`;
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 40, y + (R() - 0.5) * 20); g.stroke();
  }
  for (let i = 0; i < 10; i++) { // chips down to pale primer
    const x = 256 + R() * 256, y = 20 + R() * 400;
    g.fillStyle = "rgba(200,190,165,0.55)";
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + 5 + R() * 8, y + R() * 5); g.lineTo(x + R() * 8, y + 5 + R() * 7); g.closePath(); g.fill();
  }
  g.fillStyle = "rgba(18,14,10,0.45)";
  g.fillRect(256, 440, 256, 72);
  g.restore();

  // ---- bottom-left: scuffed aluminium (housing, finger stop, wheel edge)
  g.save();
  g.beginPath(); g.rect(0, 256, 256, 256); g.clip();
  g.fillStyle = "#8f908b"; g.fillRect(0, 256, 256, 256);
  for (let i = 0; i < 25; i++) blot(g, R() * 256, 256 + R() * 256, 10 + R() * 40, R() < 0.5 ? "40,36,30" : "190,190,180", 0.2);
  for (let i = 0; i < 12; i++) blot(g, R() * 256, 256 + R() * 256, 6 + R() * 14, "110,55,25", 0.35);
  for (let i = 0; i < 80; i++) {
    const x = R() * 256, y = 256 + R() * 256;
    g.strokeStyle = `rgba(${R() < 0.5 ? "230,230,225" : "30,28,25"},${0.15 + R() * 0.3})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 50, y + (R() - 0.5) * 6); g.stroke();
  }
  g.restore();

  // ---- top-left: dial wheel (circle of radius 128 centred at 128,128)
  g.save();
  g.beginPath(); g.arc(128, 128, 128, 0, Math.PI * 2); g.clip();
  const mg = g.createRadialGradient(100, 90, 10, 128, 128, 128);
  mg.addColorStop(0, "#c9c8c0"); mg.addColorStop(0.7, "#a3a29a"); mg.addColorStop(1, "#6e6d66");
  g.fillStyle = mg; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#4d4c47"; g.lineWidth = 6;
  g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.stroke();
  g.textAlign = "center"; g.textBaseline = "middle";
  for (let k = 1; k <= 10; k++) { // holes: 1 sits just before the finger stop, 0 is last
    const a = ((-15 - 30 * (k - 1)) * Math.PI) / 180;
    const cx = 128 + 92 * Math.cos(a), cy = 128 + 92 * Math.sin(a);
    g.fillStyle = "#3b362d"; g.beginPath(); g.arc(cx, cy, 21, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#d9cfae"; g.beginPath(); g.arc(cx, cy, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#1d1a16"; g.font = "bold 26px sans-serif";
    g.fillText(k === 10 ? "0" : String(k), cx, cy + 1);
  }
  g.fillStyle = "#d9cfae"; g.beginPath(); g.arc(128, 128, 50, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#5b5140"; g.lineWidth = 2;
  g.beginPath(); g.arc(128, 128, 45, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#2a2118"; g.font = "bold 17px sans-serif"; g.fillText("VELLO", 128, 114);
  g.font = "bold 14px sans-serif"; g.fillText("5-1138", 128, 134);
  g.fillStyle = "rgba(60,48,30,0.16)"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 14; i++) blot(g, R() * 256, R() * 256, 10 + R() * 30, R() < 0.5 ? "30,25,18" : "115,60,28", 0.22);
  blot(g, 128, 256, 90, "20,15,10", 0.35);
  for (let i = 0; i < 40; i++) {
    const x = R() * 256, y = R() * 256;
    g.strokeStyle = `rgba(240,240,230,${0.15 + R() * 0.3})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 30, y + (R() - 0.5) * 30); g.stroke();
  }
  g.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const clamp01 = (t) => Math.min(1, Math.max(0, t));

function setUV(geo, fn) {
  const p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const r = fn(p.getX(i), p.getY(i), p.getZ(i));
    uv[2 * i] = r[0];
    uv[2 * i + 1] = r[1];
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}
const paintUV = (x, y, z) => [0.53 + 0.45 * clamp01((x + 0.5 * z + 0.2) / 0.45), 0.02 + 0.96 * clamp01(y / 0.16)];
const metalUV = (x, y, z) => [0.03 + 0.44 * clamp01((x + 0.13) / 0.26), 0.03 + 0.44 * clamp01((z + 0.13) / 0.26)];

function flat(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "uv") g.deleteAttribute(k);
  g.clearGroups();
  return g;
}
function noBottom(geo) {
  const n = geo.groups[2].start;
  geo.setIndex(Array.from(geo.index.array.slice(0, n)));
  return geo;
}

// triangles from Vector3 triples, wound to face away from an inside point
function soup(tris) {
  const pos = [];
  const n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), c = new THREE.Vector3();
  for (const [a, b, d, inside] of tris) {
    e1.subVectors(b, a); e2.subVectors(d, a); n.crossVectors(e1, e2);
    c.copy(a).add(b).add(d).multiplyScalar(1 / 3).sub(inside);
    const o = n.dot(c) < 0 ? [a, d, b] : [a, b, d];
    for (const v of o) pos.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

export default function make() {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const tex = paint();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05 });
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x1c1b19, roughness: 0.8, metalness: 0 });
  const parts = [];
  const add = (geo, uvfn, m) => {
    if (m) geo.applyMatrix4(m);
    const g = flat(geo);
    if (uvfn) setUV(g, uvfn);
    g.computeVertexNormals();
    parts.push(g);
  };

  // ---- body: loft of six-point rings, with a sloped deck at the front for the dial
  const st = [[0.112, 0.022, 0.098], [0.025, 0.088, 0.106], [-0.04, 0.092, 0.11], [-0.088, 0.078, 0.113], [-0.112, 0.045, 0.108]];
  const rings = st.map(([z, h, w]) => [V(-w, 0, z), V(-w, h * 0.5, z), V(-w * 0.8, h, z), V(w * 0.8, h, z), V(w, h * 0.5, z), V(w, 0, z)]);
  const tris = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const ins = V(0, 0.03, (st[i][0] + st[i + 1][0]) / 2);
    for (let j = 0; j < 5; j++) {
      const a = rings[i][j], b = rings[i][j + 1], c = rings[i + 1][j + 1], d = rings[i + 1][j];
      tris.push([a, b, c, ins], [a, c, d, ins]);
    }
  }
  for (const r of [rings[0], rings[rings.length - 1]]) {
    const ins = V(0, 0.03, 0);
    for (let j = 1; j < 5; j++) tris.push([r[0], r[j], r[j + 1], ins]);
  }
  add(soup(tris), paintUV);

  // ---- dial, on the deck. Local +Z is the deck normal, local +Y runs up the slope.
  const alpha = Math.atan2(st[1][1] - st[0][1], st[0][0] - st[1][0]);
  const dialM = new THREE.Matrix4().compose(
    V(0, (st[0][1] + st[1][1]) / 2, (st[0][0] + st[1][0]) / 2),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(-(Math.PI / 2 - alpha), 0, 0)),
    V(1, 1, 1)
  );
  const housing = noBottom(new THREE.CylinderGeometry(0.046, 0.046, 0.02, 12)).rotateX(Math.PI / 2).translate(0, 0, 0.006);
  add(housing, metalUV, dialM);
  const wheelSide = new THREE.CylinderGeometry(0.038, 0.038, 0.008, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.014);
  add(wheelSide, metalUV, dialM);
  const face = new THREE.CircleGeometry(0.038, 12).translate(0, 0, 0.018);
  face.applyMatrix4(dialM);
  {
    const g = flat(face);
    const inv = dialM.clone().invert();
    const p = g.attributes.position, uv = new Float32Array(p.count * 2), t = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      t.fromBufferAttribute(p, i).applyMatrix4(inv);
      uv[2 * i] = 0.5 * (0.5 + 0.49 * (t.x / 0.038));
      uv[2 * i + 1] = 0.5 + 0.5 * (0.5 + 0.49 * (t.y / 0.038));
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.computeVertexNormals();
    parts.push(g);
  }
  const stop = new THREE.BoxGeometry(0.006, 0.014, 0.01)
    .rotateZ((-120 * Math.PI) / 180)
    .translate(0.04 * Math.cos(-Math.PI / 6), 0.04 * Math.sin(-Math.PI / 6), 0.019);
  add(stop, metalUV, dialM);

  // ---- cradle horns
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.05, 0.035, 0.04).translate(sx * 0.07, 0.0905, -0.03), paintUV);

  // ---- handset, knocked a little crooked off its cradle
  const pivot = V(0.07, 0.108, -0.03);
  const hM = new THREE.Matrix4()
    .makeTranslation(pivot.x, pivot.y, pivot.z)
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, 0.05, -0.09)))
    .multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));
  const gp = [V(-0.07, 0.126, -0.03), V(-0.045, 0.147, -0.03), V(0.045, 0.147, -0.03), V(0.07, 0.126, -0.03)];
  const sides = 6, ringsT = [];
  gp.forEach((p, i) => {
    const d = (gp[Math.min(i + 1, 3)].clone().sub(gp[Math.max(i - 1, 0)])).normalize();
    const n1 = V(0, 0, 1), n2 = new THREE.Vector3().crossVectors(d, n1);
    const r = [];
    for (let j = 0; j < sides; j++) {
      const t = (j / sides) * Math.PI * 2;
      r.push(p.clone().addScaledVector(n1, Math.cos(t) * 0.0125).addScaledVector(n2, Math.sin(t) * 0.0125));
    }
    ringsT.push(r);
  });
  const tt = [];
  for (let i = 0; i < 3; i++) {
    const ins = gp[i].clone().add(gp[i + 1]).multiplyScalar(0.5);
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      tt.push([ringsT[i][j], ringsT[i][k], ringsT[i + 1][k], ins], [ringsT[i][j], ringsT[i + 1][k], ringsT[i + 1][j], ins]);
    }
  }
  add(soup(tt), paintUV, hM);
  const earCup = new THREE.CylinderGeometry(0.027, 0.032, 0.032, 8).translate(-0.07, 0.124, -0.03);
  const mouthCup = noBottom(new THREE.CylinderGeometry(0.027, 0.032, 0.032, 8)).translate(0.07, 0.124, -0.03);
  add(earCup, paintUV, hM);
  add(mouthCup, paintUV, hM);

  const body = new THREE.Mesh(mergeGeometries(parts), mat);
  body.name = "phone";

  // ---- cord: leaves the mouthpiece, hangs past the base, lies on the floor, cut off
  const p0 = V(0.092, 0.122, -0.03).applyMatrix4(hM);
  const curve = new THREE.CatmullRomCurve3(
    [p0, V(0.122, 0.098, -0.024), V(0.128, 0.05, -0.01), V(0.135, 0.012, 0.02), V(0.15, 0.0045, 0.07), V(0.19, 0.0045, 0.1), V(0.215, 0.0045, 0.15)],
    false, "centripetal"
  );
  const cg = flat(new THREE.TubeGeometry(curve, 6, 0.0035, 3, false));
  const cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) if (cp.getY(i) < 0) cp.setY(i, 0);
  cg.computeVertexNormals();
  const cord = new THREE.Mesh(cg, cordMat);
  cord.name = "cut cord";

  const group = new THREE.Group();
  group.name = "rotary phone";
  group.add(body, cord);
  return group;
}
