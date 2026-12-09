import * as THREE from "three";

// Rotary desk phone, ~0.23 x 0.245 x 0.17 m. One 512 px atlas, two materials.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const S = 512;

// atlas regions (canvas pixels)
const R_WHEEL = { x: 0, y: 0, w: 256, h: 256 };
const R_BODY = { x: 256, y: 0, w: 256, h: 256 };
const R_PLATE = { x: 0, y: 256, w: 256, h: 256 };
const R_GRILLE = { x: 256, y: 320, w: 128, h: 128 };
const R_METAL = { x: 256, y: 256, w: 64, h: 64 };
const R_BLACK = { x: 320, y: 256, w: 64, h: 64 };

// tu, tv in 0..1 inside a region, tv up
const ruv = (r, tu, tv) => [(r.x + tu * r.w) / S, 1 - (r.y + (1 - tv) * r.h) / S];
const flat = (r) => () => ruv(r, 0.5, 0.5);

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  const rand = rng(7);
  const circle = (x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); };
  const clip = (r) => { c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip(); c.translate(r.x, r.y); };

  c.fillStyle = "#222"; c.fillRect(0, 0, S, S);

  // body: oxblood red plastic, mottled, speckled, a few scuffs
  clip(R_BODY);
  c.fillStyle = "#9a231b"; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    const x = rand() * 256, y = rand() * 256, rr = 20 + rand() * 50;
    c.save(); c.translate(x, y); c.scale(rr, rr);
    g.addColorStop(0, rand() < 0.5 ? "rgba(255,150,120,0.07)" : "rgba(40,0,0,0.10)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
  }
  for (let i = 0; i < 1800; i++) {
    c.fillStyle = rand() < 0.5 ? "rgba(0,0,0,0.10)" : "rgba(255,200,180,0.08)";
    c.fillRect(rand() * 256, rand() * 256, 1 + rand() * 1.5, 1 + rand() * 1.5);
  }
  c.lineCap = "round";
  for (let i = 0; i < 28; i++) {
    const x = rand() * 256, y = rand() * 256, a = rand() * TAU, l = 6 + rand() * 24;
    c.strokeStyle = rand() < 0.7 ? "rgba(235,170,150,0.30)" : "rgba(30,0,0,0.30)";
    c.lineWidth = 0.8 + rand() * 0.8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  c.restore();

  // finger wheel: brushed aluminium, ten holes with numerals, centre card
  clip(R_WHEEL);
  c.fillStyle = "#2a2523"; c.fillRect(0, 0, 256, 256);
  const g = c.createRadialGradient(100, 95, 10, 128, 128, 126);
  g.addColorStop(0, "#dfe2e4"); g.addColorStop(1, "#a4a8ab");
  circle(128, 128, 126, g);
  c.lineWidth = 1;
  for (let r = 40; r < 124; r += 3) {
    c.strokeStyle = rand() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.07)";
    c.beginPath(); c.arc(128, 128, r, 0, TAU); c.stroke();
  }
  c.strokeStyle = "#7d8185"; c.lineWidth = 4; c.beginPath(); c.arc(128, 128, 122, 0, TAU); c.stroke();
  const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
  c.textAlign = "center"; c.textBaseline = "middle";
  digits.forEach((d, i) => {
    const th = ((75 - 30 * i) * Math.PI) / 180;
    const x = 128 + 92 * Math.sin(th), y = 128 - 92 * Math.cos(th);
    circle(x, y, 22, "#6b6f73");
    circle(x, y, 20, "#14100f");
    c.font = "bold 26px Arial, Helvetica, sans-serif";
    c.fillStyle = "#efe8d4"; c.fillText(d, x, y + 1);
  });
  circle(128, 128, 40, "#7d8185");
  circle(128, 128, 36, "#ece4cf");
  c.fillStyle = "#3a2e28"; c.font = "bold 13px Arial, sans-serif";
  c.fillText("KLEIN", 128, 112);
  c.font = "bold 17px Arial, sans-serif"; c.fillText("2-4087", 128, 130);
  c.font = "9px Arial, sans-serif"; c.fillText("DIAL TONE 1", 128, 148);
  c.restore();

  // dial plate: chrome rim, dark inside, finger stop
  clip(R_PLATE);
  c.clearRect(0, 0, 256, 256);
  const pg = c.createRadialGradient(100, 100, 20, 128, 128, 126);
  pg.addColorStop(0, "#f0f2f3"); pg.addColorStop(1, "#aeb2b5");
  circle(128, 128, 126, pg);
  circle(128, 128, 106, "#1d1917");
  const st = (120 * Math.PI) / 180;
  c.save(); c.translate(128, 128); c.rotate(st);
  c.fillStyle = "#e8eaeb"; c.strokeStyle = "#555"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, -122); c.lineTo(0, -92); c.lineTo(0, -92); c.stroke();
  c.beginPath(); c.rect(-9, -124, 18, 36); c.fill(); c.stroke();
  c.restore();
  c.restore();

  // grille for the handset ends
  clip(R_GRILLE);
  c.fillStyle = "#2b2321"; c.fillRect(0, 0, 128, 128);
  circle(64, 64, 58, "#4a403d");
  [[0, 1], [16, 6], [30, 12], [44, 18]].forEach(([r, n]) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      circle(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, r === 0 ? 5 : 4.2, "#0e0b0a");
    }
  });
  c.restore();

  // swatches
  c.fillStyle = "#b9bcbf"; c.fillRect(R_METAL.x, R_METAL.y, 64, 64);
  c.fillStyle = "#151212"; c.fillRect(R_BLACK.x, R_BLACK.y, 64, 64);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// body-region UV: planar, projected along the face's dominant axis
function uvBody(p, n) {
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  let a, b;
  if (ay >= ax && ay >= az) { a = p.x; b = p.z; }
  else if (ax >= az) { a = p.z; b = p.y - 0.04; }
  else { a = p.x; b = p.y - 0.04; }
  const cl = (t) => Math.min(0.98, Math.max(0.02, t));
  return ruv(R_BODY, cl((a + 0.13) / 0.26), cl((b + 0.13) / 0.26));
}

export default function make() {
  const tex = makeAtlas();
  const matBody = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36, metalness: 0.0 });
  const matMetal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.5 });

  const mk = () => ({ p: [], n: [], u: [] });
  const gBody = mk(), gMetal = mk();

  // tri: third-from-last arg is either an array of 3 normals or a Vector3 centre (flat shading, faces away from it)
  function tri(g, a, b, c, nr, uvf) {
    const gn = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    let N = null, hint;
    if (Array.isArray(nr)) { N = nr.slice(); hint = nr[0].clone().add(nr[1]).add(nr[2]); }
    else hint = a.clone().add(b).add(c).divideScalar(3).sub(nr);
    let A = a, B = b, C = c;
    if (gn.dot(hint) < 0) { B = c; C = b; gn.negate(); if (N) { const t = N[1]; N[1] = N[2]; N[2] = t; } }
    [A, B, C].forEach((v, i) => {
      g.p.push(v.x, v.y, v.z);
      const n = N ? N[i] : gn;
      g.n.push(n.x, n.y, n.z);
      g.u.push(...uvf(v, gn));
    });
  }
  const quad = (g, a, b, c, d, cen, uvf) => { tri(g, a, b, c, cen, uvf); tri(g, a, c, d, cen, uvf); };

  // ---- base: extruded side profile, a little narrower at the top
  const prof = [[-0.105, 0], [0.115, 0], [0.125, 0.015], [0.125, 0.035], [-0.03, 0.08], [-0.115, 0.085], [-0.12, 0.015]];
  const hw = (y) => 0.113 - 0.07 * y;
  const BL = prof.map(([z, y]) => V(-hw(y), y, z));
  const BR = prof.map(([z, y]) => V(hw(y), y, z));
  const cB = V(0, 0.04, 0);
  for (let i = 1; i < prof.length - 1; i++) {
    tri(gBody, BR[0], BR[i], BR[i + 1], cB, uvBody);
    tri(gBody, BL[0], BL[i], BL[i + 1], cB, uvBody);
  }
  for (let i = 0; i < prof.length; i++) {
    const j = (i + 1) % prof.length;
    quad(gBody, BL[i], BL[j], BR[j], BR[i], cB, uvBody);
  }

  // ---- frustum helper (smooth sides)
  function frustum(g, cx, cz, y0, y1, r0, r1, seg, o) {
    const bot = [], top = [];
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU, c = Math.cos(a), s = Math.sin(a);
      bot.push(V(cx + c * r0, y0, cz + s * r0));
      top.push(V(cx + c * r1, y1, cz + s * r1));
    }
    const sl = (r0 - r1) / (y1 - y0);
    const nrm = (i) => { const a = (i / seg) * TAU; return V(Math.cos(a), sl, Math.sin(a)).normalize(); };
    const up = V(0, 1, 0), dn = V(0, -1, 0);
    const Tc = V(cx, y1, cz), Bc = V(cx, y0, cz);
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      tri(g, bot[i], bot[j], top[j], [nrm(i), nrm(j), nrm(j)], uvBody);
      tri(g, bot[i], top[j], top[i], [nrm(i), nrm(j), nrm(i)], uvBody);
      tri(g, Tc, top[i], top[j], [up, up, up], uvBody);
      if (o && o.bottomUV) tri(g, Bc, bot[i], bot[j], [dn, dn, dn], o.bottomUV(cx, cz, r0));
    }
  }

  // ---- cradle posts the handset rests on
  const HX = 0.082, HZ = -0.06;
  frustum(gBody, -HX, HZ, 0.078, 0.1, 0.021, 0.013, 6);
  frustum(gBody, HX, HZ, 0.078, 0.1, 0.021, 0.013, 6);

  // ---- handset ends (earpiece left, mouthpiece right)
  const grilleUV = (cx, cz, r) => (p) => ruv(R_GRILLE, 0.5 + 0.5 * (p.x - cx) / r, 0.5 - 0.5 * (p.z - cz) / r);
  frustum(gBody, -HX, HZ, 0.1, 0.128, 0.029, 0.021, 8, { bottomUV: (cx, cz, r) => grilleUV(cx, cz, r) });
  frustum(gBody, HX, HZ, 0.1, 0.128, 0.029, 0.021, 8, { bottomUV: (cx, cz, r) => grilleUV(cx, cz, r) });

  // ---- generic tube sweep
  function tube(g, pts, radA, radB, sides, phase, uvf, miter) {
    const rings = [];
    for (let i = 0; i < pts.length; i++) {
      const t0 = i > 0 ? pts[i].clone().sub(pts[i - 1]).normalize() : null;
      const t1 = i < pts.length - 1 ? pts[i + 1].clone().sub(pts[i]).normalize() : null;
      const t = t0 && t1 ? t0.clone().add(t1).normalize() : (t0 || t1).clone();
      let sc = 1;
      if (miter && t0 && t1) sc = 1 / Math.max(0.5, t.dot(t0));
      const ref = Math.abs(t.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
      const u = t.clone().cross(ref).normalize();
      const v = t.clone().cross(u).normalize();
      const ra = Array.isArray(radA) ? radA[i] : radA;
      const rb = Array.isArray(radB) ? radB[i] : radB;
      const ring = [], nn = [];
      for (let k = 0; k < sides; k++) {
        const a = phase + (k / sides) * TAU;
        const d = u.clone().multiplyScalar(Math.cos(a)).add(v.clone().multiplyScalar(Math.sin(a)));
        nn.push(d);
        ring.push(pts[i].clone()
          .add(u.clone().multiplyScalar(Math.cos(a) * ra))
          .add(v.clone().multiplyScalar(Math.sin(a) * rb * sc)));
      }
      rings.push({ ring, nn });
    }
    for (let i = 0; i < pts.length - 1; i++) {
      for (let k = 0; k < sides; k++) {
        const k2 = (k + 1) % sides;
        const A = rings[i], B = rings[i + 1];
        tri(g, A.ring[k], A.ring[k2], B.ring[k2], [A.nn[k], A.nn[k2], B.nn[k2]], uvf);
        tri(g, A.ring[k], B.ring[k2], B.ring[k], [A.nn[k], B.nn[k2], B.nn[k]], uvf);
      }
    }
  }

  // ---- handle: hex section, thicker in the grip
  const hp = [V(-HX, 0.12, HZ), V(-0.064, 0.157, HZ), V(0.064, 0.157, HZ), V(HX, 0.12, HZ)];
  tube(gBody, hp, [0.011, 0.0135, 0.0135, 0.011], [0.0105, 0.0125, 0.0125, 0.0105], 6, Math.PI / 6, uvBody, true);

  // ---- handset cord, sagging back to the base
  const cp = [V(0.04, 0.145, HZ), V(0.046, 0.124, -0.074), V(0.058, 0.104, -0.096), V(0.068, 0.09, -0.108), V(0.07, 0.07, -0.108)];
  tube(gBody, cp, 0.0042, 0.0042, 3, 0.4, flat(R_BLACK), false);

  // ---- dial, sitting on the sloped face
  const alpha = Math.atan2(0.045, 0.155);
  const nS = V(0, Math.cos(alpha), Math.sin(alpha));
  const Cc = V(0, 0.035 + (0.125 - 0.04) * (0.045 / 0.155), 0.04);
  const M = new THREE.Matrix4().compose(
    Cc.clone().add(nS.clone().multiplyScalar(0.0008)),
    new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), alpha),
    V(1, 1, 1)
  );
  const T = (x, y, z) => V(x, y, z).applyMatrix4(M);
  const TN = (x, y, z) => V(x, y, z).transformDirection(M);

  const RP = 0.066, SEG = 16;
  {
    const ctr = T(0, 0, 0), nU = TN(0, 1, 0);
    for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * TAU, a1 = ((i + 1) % SEG / SEG) * TAU;
      const p0 = T(Math.cos(a0) * RP, 0, Math.sin(a0) * RP), p1 = T(Math.cos(a1) * RP, 0, Math.sin(a1) * RP);
      const loc = [[0, 0], [Math.cos(a0) * RP, Math.sin(a0) * RP], [Math.cos(a1) * RP, Math.sin(a1) * RP]];
      const pts = [ctr, p0, p1];
      // per-vertex local coords via lookup by identity
      const f = (v) => { const idx = pts.indexOf(v); return ruv(R_PLATE, 0.5 + 0.49 * loc[idx][0] / RP, 0.5 - 0.49 * loc[idx][1] / RP); };
      tri(gMetal, ctr, p0, p1, [nU, nU, nU], f);
    }
  }
  {
    const RW = 0.055, y0 = 0.0015, y1 = 0.0085;
    const bot = [], top = [], loc = new Map();
    for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * TAU, c = Math.cos(a), s = Math.sin(a);
      bot.push(T(c * RW, y0, s * RW)); top.push(T(c * RW, y1, s * RW));
      loc.set(top[i], [c * RW, s * RW]);
    }
    const tc = T(0, y1, 0); loc.set(tc, [0, 0]);
    const nU = TN(0, 1, 0);
    const wUV = (v) => { const l = loc.get(v); return ruv(R_WHEEL, 0.5 + 0.49 * l[0] / RW, 0.5 - 0.49 * l[1] / RW); };
    const side = flat(R_METAL);
    for (let i = 0; i < SEG; i++) {
      const j = (i + 1) % SEG;
      const a0 = (i / SEG) * TAU, a1 = (j / SEG) * TAU;
      const n0 = TN(Math.cos(a0), 0, Math.sin(a0)), n1 = TN(Math.cos(a1), 0, Math.sin(a1));
      tri(gMetal, bot[i], bot[j], top[j], [n0, n1, n1], side);
      tri(gMetal, bot[i], top[j], top[i], [n0, n1, n0], side);
      tri(gMetal, tc, top[i], top[j], [nU, nU, nU], wUV);
    }
  }

  function toMesh(g, mat) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(g.p, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(g.n, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(g.u, 2));
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  const group = new THREE.Group();
  group.name = "rotary phone";
  const body = toMesh(gBody, matBody); body.name = "body";
  const metal = toMesh(gMetal, matMetal); metal.name = "dial";
  group.add(body, metal);
  return group;
}
