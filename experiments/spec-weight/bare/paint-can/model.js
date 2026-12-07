import * as THREE from "three";

// One-gallon paint can, ~16.7 cm wide, 19 cm tall. Y up, origin on the ground under the middle, front +Z.
// One mesh, one 512 px texture, one MeshStandardMaterial.

const N = 16;            // sides round the can
const S = 1100;          // px per metre on the flat (lid, bottom) texture islands
const H = 0.19;          // can height
const BAND_H = 205;      // texture rows used by the wrapped side band
const LID = { x: 100, y: 330 };
const BOT = { x: 290, y: 330 };
const STEEL = { x: 450, y: 330 };

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rnd = rng(11);
  const R = (a, b) => a + (b - a) * rnd();

  g.fillStyle = "#5c5750";
  g.fillRect(0, 0, 512, 512);

  // ---- side band: bare tin ----
  let grd = g.createLinearGradient(0, 0, 0, BAND_H);
  grd.addColorStop(0, "#b4b5b0");
  grd.addColorStop(0.1, "#9d9e99");
  grd.addColorStop(0.9, "#8c8a82");
  grd.addColorStop(1, "#6a5446");
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, BAND_H);
  // rolled rims catch more light, ridges at the bottom
  g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(0, 4, 512, 9);
  g.fillStyle = "rgba(40,36,30,0.35)"; g.fillRect(0, 20, 512, 2);
  g.fillStyle = "rgba(40,36,30,0.35)"; g.fillRect(0, 186, 512, 2);
  g.fillStyle = "rgba(255,255,255,0.15)"; g.fillRect(0, 191, 512, 6);
  // soldered side seam on the back
  g.fillStyle = "rgba(50,45,38,0.55)"; g.fillRect(5, 22, 3, 164);
  g.fillStyle = "rgba(255,255,255,0.2)"; g.fillRect(8, 22, 1, 164);
  g.fillStyle = "rgba(50,45,38,0.55)"; g.fillRect(507, 22, 3, 164);
  // dirty grain
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? "30,26,20" : "230,230,225"},${R(0.03, 0.12)})`;
    g.fillRect(R(0, 512), R(0, BAND_H), R(1, 4), R(1, 2));
  }
  // rust blooms, heavy at the bottom and near the seam
  const rustBloom = (x, y, r, a) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(140,66,28,${a})`);
    rg.addColorStop(0.6, `rgba(110,52,24,${a * 0.5})`);
    rg.addColorStop(1, "rgba(110,52,24,0)");
    g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (let i = 0; i < 26; i++) rustBloom(R(0, 512), R(165, 215), R(14, 36), R(0.5, 0.85));
  for (let i = 0; i < 12; i++) rustBloom(R(0, 512), R(20, 160), R(6, 16), R(0.4, 0.8));
  for (let i = 0; i < 8; i++) rustBloom(R(0, 30), R(30, 180), R(8, 18), 0.7);

  // ---- paper label on the front ----
  const lx0 = 100, lx1 = 412, ly0 = 36, ly1 = 172;
  g.save();
  g.beginPath();
  g.moveTo(lx0, ly0 + 3);
  for (let x = lx0; x <= lx1; x += 8) g.lineTo(x, ly0 + R(-2.5, 2.5));
  for (let y = ly0; y <= ly1; y += 8) g.lineTo(lx1 + R(-3, 3), y);
  for (let x = lx1; x >= lx0; x -= 8) g.lineTo(x, ly1 + R(-2.5, 2.5));
  for (let y = ly1; y >= ly0; y -= 8) g.lineTo(lx0 + R(-3, 3), y);
  g.closePath();
  g.clip();
  g.fillStyle = "#d9cfae"; g.fillRect(lx0 - 5, ly0 - 5, lx1 - lx0 + 10, ly1 - ly0 + 10);
  // colour band across the top, big swatch, fake text lines
  g.fillStyle = "#2b8a87"; g.fillRect(lx0, ly0 + 6, lx1 - lx0, 24);
  g.fillStyle = "#e8e0c4"; g.fillRect(lx0 + 24, ly0 + 13, 120, 4);
  g.fillRect(lx0 + 24, ly0 + 21, 70, 3);
  g.fillStyle = "#2b8a87"; g.fillRect(150, 82, 92, 70);
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(150, 82, 92, 8);
  g.fillStyle = "#3b3a36";
  g.fillRect(262, 84, 120, 9);
  g.fillStyle = "#6e6a60";
  for (let i = 0; i < 6; i++) g.fillRect(262, 102 + i * 8, R(70, 120), 3);
  g.fillStyle = "#3b3a36"; g.fillRect(262, 150, 48, 5);
  // water stains, grime and mildew
  for (let i = 0; i < 30; i++) {
    const x = R(lx0, lx1), y = R(ly0, ly1);
    const rg = g.createRadialGradient(x, y, 0, x, y, R(10, 30));
    rg.addColorStop(0, `rgba(${rnd() < 0.5 ? "96,70,40" : "60,56,46"},${R(0.15, 0.35)})`);
    rg.addColorStop(1, "rgba(80,60,30,0)");
    g.fillStyle = rg; g.fillRect(x - 30, y - 30, 60, 60);
  }
  g.fillStyle = "rgba(70,50,30,0.35)"; g.fillRect(lx0, ly1 - 22, lx1 - lx0, 30);
  // torn-away corner, bare tin and glue showing
  g.fillStyle = "#8f8d85";
  g.beginPath(); g.moveTo(lx0 - 2, ly1 + 3); g.lineTo(lx0 - 2, ly1 - 52); g.lineTo(lx0 + 20, ly1 - 36);
  g.lineTo(lx0 + 14, ly1 - 22); g.lineTo(lx0 + 48, ly1 - 10); g.lineTo(lx0 + 62, ly1 + 3); g.closePath(); g.fill();
  g.fillStyle = "rgba(120,80,40,0.55)";
  g.beginPath(); g.moveTo(lx0 + 20, ly1 - 36); g.lineTo(lx0 + 14, ly1 - 22); g.lineTo(lx0 + 48, ly1 - 10); g.lineTo(lx0 + 56, ly1 - 18); g.closePath(); g.fill();
  // a long scuff down the label
  g.strokeStyle = "rgba(60,55,45,0.5)"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(330, 40); g.lineTo(R(318, 345), 170); g.stroke();
  g.restore();
  g.strokeStyle = "rgba(40,36,28,0.5)"; g.lineWidth = 1;
  g.strokeRect(lx0 + 0.5, ly0 + 0.5, lx1 - lx0, ly1 - ly0);

  // ---- dried paint round the rim and down the side ----
  const drip = (x, w, len) => {
    g.fillStyle = "#2b8a87";
    g.fillRect(x - w / 2, 0, w, len);
    g.beginPath(); g.arc(x, len, w * 0.62, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(255,255,255,0.28)"; g.fillRect(x - w / 2 + 1, 0, 1.5, len);
    g.fillStyle = "rgba(10,60,58,0.45)"; g.fillRect(x + w / 2 - 2, 0, 2, len);
  };
  g.fillStyle = "#2b8a87";
  g.beginPath(); g.moveTo(0, 0);
  for (let x = 0; x <= 512; x += 16) g.lineTo(x, 15 + R(-3, 6));
  g.lineTo(512, 0); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, 3, 512, 2);
  [[188, 7, 70], [214, 5, 36], [262, 9, 118], [301, 6, 54], [338, 11, 92], [372, 5, 30],
   [418, 7, 60], [30, 8, 80], [468, 6, 44], [150, 5, 26]].forEach(a => drip(...a));
  // a few spilled splashes
  for (let i = 0; i < 14; i++) {
    g.fillStyle = "#2b8a87";
    g.beginPath(); g.arc(R(120, 480), R(30, 100), R(1.5, 4), 0, 7); g.fill();
  }

  // ---- lid, seen from above ----
  g.save();
  g.beginPath(); g.arc(LID.x, LID.y, 83, 0, Math.PI * 2); g.clip();
  g.fillStyle = "#8f908b"; g.fillRect(LID.x - 90, LID.y - 90, 180, 180);
  g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 3;
  g.beginPath(); g.arc(LID.x, LID.y, 75, 0, 7); g.stroke();
  g.fillStyle = "rgba(60,50,40,0.5)";
  g.beginPath(); g.arc(LID.x, LID.y, 70, 0, 7); g.arc(LID.x, LID.y, 60, 0, 7, true); g.fill();
  for (let i = 0; i < 16; i++) rustBloom(LID.x + R(-80, 80), LID.y + R(-80, 80), R(8, 22), R(0.3, 0.7));
  // paint puddle gone to a cracked skin
  g.fillStyle = "#2b8a87";
  g.beginPath();
  for (let a = 0; a < 6.28; a += 0.4) {
    const r = 46 + R(-7, 7);
    const px = LID.x + 6 + Math.cos(a) * r, py = LID.y - 4 + Math.sin(a) * r;
    a === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
  }
  g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,0.14)";
  g.beginPath(); g.ellipse(LID.x - 8, LID.y - 18, 22, 10, -0.4, 0, 7); g.fill();
  g.strokeStyle = "rgba(10,50,48,0.7)"; g.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) {
    g.beginPath(); let px = LID.x + R(-35, 35), py = LID.y + R(-35, 35); g.moveTo(px, py);
    for (let k = 0; k < 4; k++) { px += R(-12, 12); py += R(-12, 12); g.lineTo(px, py); }
    g.stroke();
  }
  // screwdriver pry marks at the rim
  g.fillStyle = "rgba(25,22,18,0.8)";
  for (const a of [0.6, 0.85, 3.9]) {
    g.save(); g.translate(LID.x + Math.cos(a) * 74, LID.y + Math.sin(a) * 74); g.rotate(a);
    g.fillRect(-3, -6, 7, 12); g.restore();
  }
  // splatter on the channel
  for (let i = 0; i < 20; i++) {
    g.fillStyle = "#2b8a87";
    const a = R(0, 6.28), r = R(58, 78);
    g.beginPath(); g.arc(LID.x + Math.cos(a) * r, LID.y + Math.sin(a) * r, R(1.5, 3.5), 0, 7); g.fill();
  }
  g.restore();

  // ---- bottom ----
  g.save();
  g.beginPath(); g.arc(BOT.x, BOT.y, 88, 0, Math.PI * 2); g.clip();
  g.fillStyle = "#6b5a4c"; g.fillRect(BOT.x - 90, BOT.y - 90, 180, 180);
  for (let i = 0; i < 18; i++) rustBloom(BOT.x + R(-80, 80), BOT.y + R(-80, 80), R(10, 28), R(0.5, 0.9));
  g.strokeStyle = "rgba(20,16,12,0.6)"; g.lineWidth = 3;
  g.beginPath(); g.arc(BOT.x, BOT.y, 60, 0, 7); g.stroke();
  g.restore();

  // ---- wire handle and ears: dark steel with a little rust ----
  g.fillStyle = "#585b5e"; g.fillRect(STEEL.x - 30, STEEL.y - 30, 60, 60);
  for (let i = 0; i < 6; i++) rustBloom(STEEL.x + R(-25, 25), STEEL.y + R(-25, 25), R(3, 7), 0.4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const pos = [], nor = [], uvs = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();

  // vertex = { p:[x,y,z], n:[x,y,z], uv:[u,v] }; winding fixed to match the wanted normal
  function tri(v0, v1, v2, want) {
    A.fromArray(v0.p); B.fromArray(v1.p); C.fromArray(v2.p);
    e1.subVectors(B, A); e2.subVectors(C, A); fn.crossVectors(e1, e2);
    if (fn.lengthSq() < 1e-14) return;
    const w = want || new THREE.Vector3(...v0.n).add(new THREE.Vector3(...v1.n)).add(new THREE.Vector3(...v2.n));
    if (fn.dot(w) < 0) { const t = v1; v1 = v2; v2 = t; }
    for (const v of [v0, v1, v2]) { pos.push(...v.p); nor.push(...v.n); uvs.push(...v.uv); }
  }

  // ---- body: one revolved profile, a flat-shaded step per segment, smooth round the can ----
  const bandUV = (j, y) => [j / N, 1 - ((H - y) / H * BAND_H) / 512];
  const flatUV = (o, x, z) => [(o.x + x * S) / 512, 1 - (o.y + z * S) / 512];
  const profile = [
    // [r0,y0, r1,y1, map]
    [0, 0, 0.0795, 0, "bot"],
    [0.0795, 0, 0.0835, 0.008, "band"],           // bottom chime flares out
    [0.0835, 0.008, 0.0805, 0.016, "band"],
    [0.0805, 0.016, 0.0805, 0.171, "band"],       // the wall
    [0.0805, 0.171, 0.0838, 0.18, "band"],        // top bead
    [0.0838, 0.18, 0.0775, 0.19, "band"],         // rolled over the top
    [0.0775, 0.19, 0.0735, 0.178, "band"],        // inner wall
    [0.0735, 0.178, 0, 0.1735, "lid"],            // lid, sunk a little toward the middle
  ];
  for (const [r0, y0, r1, y1, map] of profile) {
    const dr = r1 - r0, dy = y1 - y0, len = Math.hypot(dr, dy);
    const nr = dy / len, ny = -dr / len;
    const ring = (r, y, j) => {
      const th = (j / N - 0.5) * Math.PI * 2;
      const s = Math.sin(th), c = Math.cos(th);
      const p = [r * s, y, r * c];
      let uv;
      if (map === "band") uv = bandUV(j, y);
      else if (map === "lid") uv = flatUV(LID, r * s, r * c);
      else uv = flatUV(BOT, r * s, -r * c);
      return { p, n: [nr * s, ny, nr * c], uv };
    };
    for (let j = 0; j < N; j++) {
      const a0 = ring(r0, y0, j), a1 = ring(r0, y0, j + 1);
      const b0 = ring(r1, y1, j), b1 = ring(r1, y1, j + 1);
      tri(a0, b0, a1);
      tri(a1, b0, b1);
    }
  }

  // ---- ears: small wedges that hold the bail ----
  const EAR_Y = 0.166, EAR_TIP = 0.0895;
  const steelUV = [STEEL.x / 512, 1 - STEEL.y / 512];
  for (const sx of [1, -1]) {
    const P = (x, y, z) => ({ p: [x * sx, y, z], n: [0, 0, 0], uv: steelUV });
    const zs = [0.008, -0.008];
    const [a, b, t] = [[0.079, 0.156], [0.079, 0.176], [EAR_TIP, EAR_Y]];
    const cen = new THREE.Vector3(0.084 * sx, EAR_Y, 0);
    const faces = [];
    for (const z of zs) faces.push([P(a[0], a[1], z), P(b[0], b[1], z), P(t[0], t[1], z)]);
    const quad = (p, q) => {
      faces.push([P(p[0], p[1], zs[0]), P(q[0], q[1], zs[0]), P(p[0], p[1], zs[1])]);
      faces.push([P(q[0], q[1], zs[0]), P(q[0], q[1], zs[1]), P(p[0], p[1], zs[1])]);
    };
    quad(b, t); quad(t, a);
    for (const f of faces) {
      const mid = new THREE.Vector3().fromArray(f[0].p).add(new THREE.Vector3().fromArray(f[1].p)).add(new THREE.Vector3().fromArray(f[2].p)).multiplyScalar(1 / 3);
      const want = mid.sub(cen);
      A.fromArray(f[0].p); B.fromArray(f[1].p); C.fromArray(f[2].p);
      fn.crossVectors(e1.subVectors(B, A), e2.subVectors(C, A)).normalize();
      if (fn.dot(want) < 0) fn.negate();
      for (const v of f) v.n = [fn.x, fn.y, fn.z];
      tri(f[0], f[1], f[2], fn.clone());
    }
  }

  // ---- bail: a triangular wire arch, leaning back ----
  const M = 8, wireR = 0.0036;
  const lean = new THREE.Matrix4().makeRotationX(-0.62);
  const rotN = new THREE.Matrix3().setFromMatrix4(lean);
  const path = [];
  for (let i = 0; i <= M; i++) {
    const th = (i / M) * Math.PI;
    path.push(new THREE.Vector3(EAR_TIP * Math.cos(th), 0.079 * Math.sin(th), 0));
  }
  const rings = path.map((p, i) => {
    const t = path[Math.min(i + 1, M)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const bn = new THREE.Vector3(0, 0, 1);
    const nn = new THREE.Vector3().crossVectors(bn, t).normalize();
    const out = [];
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const dir = nn.clone().multiplyScalar(Math.cos(a)).add(bn.clone().multiplyScalar(Math.sin(a)));
      const q = p.clone().addScaledVector(dir, wireR).applyMatrix4(lean);
      q.y += EAR_Y;
      const n = dir.clone().applyMatrix3(rotN).normalize();
      out.push({ p: [q.x, q.y, q.z], n: [n.x, n.y, n.z], uv: steelUV });
    }
    return out;
  });
  for (let i = 0; i < M; i++) {
    for (let k = 0; k < 3; k++) {
      const k2 = (k + 1) % 3;
      tri(rings[i][k], rings[i + 1][k], rings[i][k2]);
      tri(rings[i][k2], rings[i + 1][k], rings[i + 1][k2]);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.7, metalness: 0.15 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "paint-can";
  const group = new THREE.Group();
  group.name = "paint-can";
  group.add(mesh);
  return group;
}
