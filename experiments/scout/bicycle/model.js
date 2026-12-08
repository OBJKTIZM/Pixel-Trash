import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Abandoned city bicycle: faded teal diamond frame, rusty rack and basket,
// flat front tyre, bent handlebar, missing left pedal, hanging chain,
// broken rear mudguard, resting on its kickstand.
// Metres, Y up, front +Z, origin on the ground under the middle.

const V = THREE.Vector3;
const P = (x, y, z) => new V(x, y, z);
const CELL = { frame: 0, rubber: 1, steel: 2, leather: 3, black: 4, chrome: 5, red: 6, rust: 7 };

// ---------------------------------------------------------------- texture
function makeTexture() {
  const S = 1024, C = 256;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const hash = (x, y, s) => {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const vn = (x, y, s) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), e = hash(x0 + 1, y0 + 1, s);
    return (a + (b - a) * sx) * (1 - sy) + (c + (e - c) * sx) * sy;
  };
  const fbm = (x, y, s, sc) =>
    vn(x / sc, y / sc, s) * 0.55 + vn(x / (sc / 2.3), y / (sc / 2.3), s + 11) * 0.3 + vn(x / (sc / 5), y / (sc / 5), s + 23) * 0.15;
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;

  for (let py = 0; py < S; py++) {
    for (let px = 0; px < S; px++) {
      const cell = ((py / C) | 0) * 4 + ((px / C) | 0);
      const lx = px % C;
      const fine = hash(px, py, 3) - 0.5;
      const lo = fbm(px, py, cell * 7 + 1, 60);
      const rm = ss(0.5, 0.62, fbm(px, py, cell * 7 + 2, 40));
      const rv = 0.75 + 0.5 * vn(px / 5, py / 5, 8);
      let r, g, b;
      switch (cell) {
        case 0: { // faded teal paint, rust, chips
          const f = ss(0.35, 0.7, lo);
          r = mix(58, 118, f); g = mix(104, 146, f); b = mix(98, 132, f);
          const chip = ss(0.77, 0.8, vn(px / 7, py / 7, 99));
          r = mix(r, 112, chip); g = mix(g, 98, chip); b = mix(b, 92, chip);
          r = mix(r, 130 * rv, rm); g = mix(g, 68 * rv, rm); b = mix(b, 32 * rv, rm);
          r += fine * 16; g += fine * 16; b += fine * 16;
          break;
        }
        case 1: { // rubber with tread and dust
          const tread = (lx % 12) < 5 ? -9 : 0;
          const dust = ss(0.55, 0.8, lo) * 38;
          r = g = b = 30 + lo * 10 + fine * 9 + tread + dust;
          r += dust * 0.15;
          break;
        }
        case 2: { // rusty steel
          r = 100 + lo * 20; g = 94 + lo * 18; b = 90 + lo * 16;
          const m = ss(0.42, 0.55, fbm(px, py, 31, 30));
          r = mix(r, 142 * rv, m); g = mix(g, 76 * rv, m); b = mix(b, 36 * rv, m);
          r += fine * 14; g += fine * 14; b += fine * 14;
          break;
        }
        case 3: { // cracked leather
          const worn = ss(0.5, 0.75, lo);
          r = mix(92, 140, worn); g = mix(58, 100, worn); b = mix(34, 66, worn);
          const cr = 1 - ss(0, 0.04, Math.abs(vn(px / 10, py / 10, 5) - 0.5));
          r = mix(r, 30, cr * 0.9); g = mix(g, 18, cr * 0.9); b = mix(b, 10, cr * 0.9);
          r += fine * 12; g += fine * 12; b += fine * 12;
          break;
        }
        case 4: { // black plastic, worn
          const w = ss(0.55, 0.8, lo) * 50;
          r = g = b = 34 + w + fine * 10;
          break;
        }
        case 5: { // dull chrome, pitted
          const v = 112 + (lo - 0.5) * 50;
          r = v; g = v + 2; b = v - 3;
          const m = ss(0.58, 0.68, fbm(px, py, 22, 25));
          r = mix(r, 120, m); g = mix(g, 70, m); b = mix(b, 40, m);
          const pit = ss(0.8, 0.85, vn(px / 4, py / 4, 41));
          r -= pit * 60; g -= pit * 60; b -= pit * 60;
          r += fine * 12; g += fine * 12; b += fine * 12;
          break;
        }
        case 6: { // red reflector, dirty
          r = 165 + lo * 40; g = 24 + lo * 10; b = 24 + lo * 10;
          const dirt = ss(0.6, 0.8, lo);
          r = mix(r, 90, dirt); g = mix(g, 60, dirt); b = mix(b, 45, dirt);
          r += fine * 10;
          break;
        }
        default: { // rust-orange painted-off wire
          const dk = ss(0.45, 0.6, fbm(px, py, 52, 35));
          r = mix(125, 70, dk) * rv; g = mix(68, 38, dk) * rv; b = mix(32, 22, dk) * rv;
          const br = ss(0.7, 0.8, lo) * 30;
          r += br; g += br * 0.6;
          r += fine * 16; g += fine * 12; b += fine * 8;
        }
      }
      const i = (py * S + px) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- helpers
function setCell(g, cell) {
  const uv = g.attributes.uv;
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    if (u < u0) u0 = u; if (u > u1) u1 = u;
    if (v < v0) v0 = v; if (v > v1) v1 = v;
  }
  const du = u1 - u0 || 1, dv = v1 - v0 || 1;
  const col = cell % 4, row = (cell / 4) | 0;
  for (let i = 0; i < uv.count; i++) {
    const u = (uv.getX(i) - u0) / du, v = (uv.getY(i) - v0) / dv;
    uv.setXY(i, (col + 0.06 + 0.88 * u) / 4, 1 - (row + 0.06 + 0.88 * (1 - v)) / 4);
  }
}

const Yax = new V(0, 1, 0);
const Zax = new V(0, 0, 1);

function tube(a, b, r0, r1, seg = 5, cap = false, ext = 0) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  dir.normalize();
  const A = a.clone().addScaledVector(dir, -ext);
  const B = b.clone().addScaledVector(dir, ext);
  const g = new THREE.CylinderGeometry(r1, r0, len + 2 * ext, seg, 1, !cap);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Yax, dir));
  const m = A.add(B).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  return g;
}

function strip(a, b, w, t) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  dir.normalize();
  const g = new THREE.BoxGeometry(w, t, len);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Zax, dir));
  const m = a.clone().add(b).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  return g;
}

// ---------------------------------------------------------------- model
export default function make() {
  const tex = makeTexture();
  const matRough = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.05 });
  const matMetal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.3 });

  const LEAN = -0.2, STEER = 0.3;
  const ML = new THREE.Matrix4().makeRotationZ(LEAN);

  // ---- frame geometry points
  const H = 0.345;
  const BB = P(0, 0.285, -0.03);
  const RA = P(0, H, -0.51);
  const sdir = P(0, Math.sin(1.274), -Math.cos(1.274)); // seat tube, 73 deg
  const SC = BB.clone().addScaledVector(sdir, 0.52);
  const postTop = BB.clone().addScaledVector(sdir, 0.72);
  const u = P(0, Math.sin(1.239), -Math.cos(1.239)).normalize(); // head tube, 71 deg
  const HB = P(0, 0.70, 0.44);
  const HT = HB.clone().addScaledVector(u, 0.14);
  const FA = P(0, 0.31, 0.60); // front axle, lowered by the flat tyre

  const MS = new THREE.Matrix4()
    .makeTranslation(HB.x, HB.y, HB.z)
    .multiply(new THREE.Matrix4().makeRotationAxis(u, STEER))
    .multiply(new THREE.Matrix4().makeTranslation(-HB.x, -HB.y, -HB.z));

  const parts = [];
  function add(g, cell, o = {}) {
    setCell(g, CELL[cell]);
    if (o.steer) g.applyMatrix4(MS);
    if (!o.noLean) g.applyMatrix4(ML);
    parts.push({ g: g.index ? g.toNonIndexed() : g, metal: !!o.metal });
  }

  // ---- frame
  const fx = (x, p) => P(x, p.y, p.z);
  add(tube(HB, HT, 0.021, 0.021, 6, true), "frame");
  add(tube(HB.clone().addScaledVector(u, -0.012), HB.clone().addScaledVector(u, 0.014), 0.026, 0.026, 6, true), "steel");
  add(tube(HT.clone().addScaledVector(u, -0.014), HT.clone().addScaledVector(u, 0.012), 0.026, 0.026, 6, true), "steel");
  const ttFront = HB.clone().addScaledVector(u, 0.115);
  const dtFront = HB.clone().addScaledVector(u, 0.03);
  const ttBack = SC.clone().addScaledVector(sdir, 0.02);
  add(tube(ttBack, ttFront, 0.016, 0.016, 5, false, 0.012), "frame");           // top tube
  add(tube(BB, dtFront, 0.02, 0.019, 5, false, 0.012), "frame");                 // down tube
  add(tube(BB, SC, 0.016, 0.015, 5, false, 0.012), "frame");                    // seat tube
  // stays
  const ssTop = BB.clone().addScaledVector(sdir, 0.47);
  for (const s of [-1, 1]) {
    const ra = P(s * 0.065, H, RA.z);
    add(tube(P(s * 0.035, BB.y, BB.z), ra, 0.011, 0.008, 5, false, 0.006), "frame"); // chain stay
    add(tube(P(s * 0.018, ssTop.y, ssTop.z), ra, 0.009, 0.007, 5, false, 0.006), "frame"); // seat stay
  }
  add(tube(P(-0.02, ssTop.y - 0.02, ssTop.z - 0.01), P(0.02, ssTop.y - 0.02, ssTop.z - 0.01), 0.007, 0.007, 4), "frame"); // bridge
  add(tube(P(-0.036, BB.y, BB.z), P(0.036, BB.y, BB.z), 0.019, 0.019, 6, true), "steel"); // BB shell

  // seat post + saddle
  add(tube(SC.clone().addScaledVector(sdir, -0.03), postTop, 0.0125, 0.0125, 5, true), "chrome", { metal: true });
  {
    const sh = new THREE.Shape();
    const pts = [[-0.02, -0.14], [0.02, -0.14], [0.034, -0.08], [0.048, 0.0], [0.078, 0.055], [0.074, 0.105],
      [0.04, 0.132], [-0.04, 0.132], [-0.074, 0.105], [-0.078, 0.055], [-0.048, 0.0], [-0.034, -0.08]];
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 1 });
    sg.rotateX(-Math.PI / 2);
    sg.rotateX(-0.12); // nose tipped up
    sg.translate(postTop.x, postTop.y + 0.032, postTop.z - 0.015);
    add(sg, "leather");
    for (const s of [-1, 1]) {
      add(tube(P(s * 0.03, postTop.y + 0.018, postTop.z - 0.1), P(s * 0.025, postTop.y + 0.026, postTop.z + 0.09), 0.004, 0.004, 3), "steel", { metal: true });
    }
    add(tube(P(-0.04, postTop.y + 0.012, postTop.z), P(0.04, postTop.y + 0.012, postTop.z), 0.008, 0.008, 4), "steel", { metal: true });
  }

  // ---- drivetrain
  const xR = -0.085; // drive side chain line
  {
    const ring = new THREE.CylinderGeometry(0.09, 0.09, 0.004, 10);
    ring.rotateZ(Math.PI / 2); ring.translate(xR, BB.y, BB.z);
    add(ring, "steel", { metal: true });
    const cog = new THREE.CylinderGeometry(0.04, 0.04, 0.01, 8);
    cog.rotateZ(Math.PI / 2); cog.translate(xR, RA.y, RA.z);
    add(cog, "steel", { metal: true });
    const a1 = P(xR, BB.y + 0.09, BB.z), a2 = P(xR, RA.y + 0.04, RA.z);
    const b1 = P(xR, BB.y - 0.09, BB.z), b2 = P(xR, RA.y - 0.04, RA.z);
    add(strip(a1, a2, 0.012, 0.006), "steel", { metal: true });
    // lower run has jumped off and hangs
    const mid = b1.clone().lerp(b2, 0.5); mid.y -= 0.075;
    add(strip(b1, mid, 0.012, 0.006), "steel", { metal: true });
    add(strip(mid, b2.clone().lerp(b1, 0.12).add(P(0, -0.02, 0)), 0.012, 0.006), "steel", { metal: true });
    // cranks
    const ang = -0.35;
    const cr = P(0, Math.sin(ang) * 0.17, Math.cos(ang) * 0.17);
    const endR = BB.clone().add(cr).add(P(-0.1, 0, 0));
    const endL = BB.clone().sub(cr).add(P(0.075, 0, 0));
    add(tube(BB.clone().add(P(-0.1, 0, 0)), endR, 0.012, 0.009, 5, true), "steel", { metal: true });
    add(tube(BB.clone().add(P(0.075, 0, 0)), endL, 0.012, 0.009, 5, true), "steel", { metal: true });
    add(tube(P(-0.1, BB.y, BB.z), P(0.075, BB.y, BB.z), 0.008, 0.008, 4), "steel", { metal: true });
    // right pedal only
    const pb = new THREE.BoxGeometry(0.1, 0.022, 0.09);
    pb.translate(endR.x - 0.06, endR.y, endR.z);
    add(pb, "black");
    add(tube(endR, P(endR.x - 0.1, endR.y, endR.z), 0.006, 0.006, 4), "steel", { metal: true });
    // left pedal snapped off: a stub
    add(tube(endL, P(endL.x + 0.03, endL.y, endL.z), 0.007, 0.006, 4, true), "steel", { metal: true });
  }

  // ---- wheels
  function addWheel(c, steer, flat, missing) {
    const o = { steer };
    const tire = new THREE.TorusGeometry(0.32, 0.025, 6, 26);
    tire.rotateY(Math.PI / 2);
    if (flat) {
      const pos = tire.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i), z = pos.getZ(i), x = pos.getX(i);
        const rr = Math.hypot(y, z);
        const ang = Math.atan2(z, -y);
        let w = Math.max(0, 1 - Math.abs(ang) / 0.6);
        w = w * w * (3 - 2 * w);
        const nr = 0.298 + (rr - 0.298) * (1 - 0.8 * w);
        pos.setXYZ(i, x * (1 + 0.8 * w), (y / rr) * nr, (z / rr) * nr);
      }
    }
    tire.translate(c.x, c.y, c.z);
    add(tire, "rubber", o);
    const rim = new THREE.TorusGeometry(0.289, 0.0075, 4, 24);
    rim.rotateY(Math.PI / 2); rim.scale(1.8, 1, 1); rim.translate(c.x, c.y, c.z);
    add(rim, "chrome", { ...o, metal: true });
    const hub = new THREE.CylinderGeometry(0.018, 0.018, 0.07, 6);
    hub.rotateZ(Math.PI / 2); hub.translate(c.x, c.y, c.z);
    add(hub, "chrome", { ...o, metal: true });
    for (const s of [-1, 1]) {
      const fl = new THREE.CylinderGeometry(0.03, 0.03, 0.004, 6);
      fl.rotateZ(Math.PI / 2); fl.translate(c.x + s * 0.03, c.y, c.z);
      add(fl, "chrome", { ...o, metal: true });
    }
    const n = 16;
    for (let i = 0; i < n; i++) {
      if (missing.includes(i)) continue;
      const a = (i / n) * Math.PI * 2;
      const s = i % 2 ? 1 : -1;
      const ra = a + s * 0.5;
      const h = P(c.x + s * 0.03, c.y + Math.cos(a) * 0.03, c.z + Math.sin(a) * 0.03);
      const r = P(c.x, c.y + Math.cos(ra) * 0.283, c.z + Math.sin(ra) * 0.283);
      add(tube(h, r, 0.0025, 0.0025, 3), "chrome", { ...o, metal: true });
    }
  }
  addWheel(RA, false, false, [3, 8, 13]);
  addWheel(FA, true, true, [5]);

  // ---- fork, steerer, bars (steered)
  const S0 = HT.clone().addScaledVector(u, 0.09);
  const crown = HB.clone().addScaledVector(u, -0.028);
  add(tube(crown, S0, 0.011, 0.011, 5, true), "steel", { steer: true });
  add(tube(P(-0.054, crown.y, crown.z), P(0.054, crown.y, crown.z), 0.016, 0.016, 5, true), "frame", { steer: true });
  for (const s of [-1, 1]) {
    const top = P(s * 0.054, crown.y, crown.z);
    const bot = P(s * 0.05, FA.y, FA.z);
    const mid = top.clone().lerp(bot, 0.72).add(P(0, 0.006, 0.016));
    add(tube(top, mid, 0.012, 0.01, 5, false, 0.004), "frame", { steer: true });
    add(tube(mid, bot, 0.01, 0.008, 5, true), "frame", { steer: true });
  }
  // stem and bars
  const S = S0.clone().add(P(0, 0.008, 0.065));
  {
    const st = new THREE.BoxGeometry(0.035, 0.03, 0.075);
    st.translate(S.x, S.y - 0.005, S.z - 0.03);
    add(st, "steel", { steer: true, metal: true });
    for (const s of [-1, 1]) {
      const p1 = P(s * 0.16, S.y, S.z);
      const p2 = P(s * 0.3, S.y + (s > 0 ? 0 : 0.02), S.z - 0.115);
      const p3 = s > 0 ? P(0.315, S.y - 0.065, S.z - 0.19) : P(-0.322, S.y + 0.02, S.z - 0.215); // left end is bent down
      add(tube(P(0, S.y, S.z), p1, 0.0115, 0.0115, 5, false, 0.01), "chrome", { steer: true, metal: true });
      add(tube(p1, p2, 0.0115, 0.0115, 5, false, 0.01), "chrome", { steer: true, metal: true });
      add(tube(p2.clone().lerp(p3, 0.15), p3, 0.017, 0.017, 6, true), "black", { steer: true });
      // brake lever
      const lv = s > 0 ? 0.045 : 0.09;
      const l0 = p2.clone().lerp(p3, 0.4).add(P(0, -0.012, 0.01));
      add(strip(l0, l0.clone().add(P(s * 0.012, -0.035, lv)), 0.01, 0.008), "black", { steer: true });
    }
    // brake cable from the right lever to the fork crown
    const c0 = P(-0.29, S.y - 0.04, S.z - 0.12);
    const c1 = P(-0.12, S.y - 0.11, S.z + 0.04);
    const c2 = P(-0.02, crown.y + 0.03, crown.z + 0.03);
    add(tube(c0, c1, 0.0025, 0.0025, 3), "black", { steer: true });
    add(tube(c1, c2, 0.0025, 0.0025, 3), "black", { steer: true });
    // bell
    const bell = new THREE.SphereGeometry(0.028, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    bell.translate(0.1, S.y + 0.012, S.z);
    add(bell, "chrome", { steer: true, metal: true });
    // basket on brackets, front right top corner crushed
    const yb = 0.78, yt = 0.945, z0 = 0.44, z1 = 0.7, hx = 0.17;
    const C = (sx, up, fr) => {
      let p = P(sx * hx, up ? yt : yb, fr ? z1 : z0);
      if (sx < 0 && up && fr) p = P(-hx - 0.012, yt - 0.04, z1 + 0.025); // dent
      return p;
    };
    const wire = (a, b) => add(tube(a, b, 0.0035, 0.0035, 3), "rust", { steer: true });
    for (const up of [0, 1]) {
      wire(C(-1, up, 0), C(1, up, 0)); wire(C(-1, up, 1), C(1, up, 1));
      wire(C(-1, up, 0), C(-1, up, 1)); wire(C(1, up, 0), C(1, up, 1));
    }
    for (const sx of [-1, 1]) for (const fr of [0, 1]) wire(C(sx, 0, fr), C(sx, 1, fr));
    for (const fr of [0, 1]) for (const k of [-0.057, 0.057]) {
      wire(P(k, yb, fr ? z1 : z0), P(k, yt, fr ? z1 : z0));
    }
    for (const sx of [-1, 1]) wire(P(sx * hx, yb, (z0 + z1) / 2), P(sx * hx, yt, (z0 + z1) / 2));
    for (const k of [-0.057, 0, 0.057]) wire(P(k, yb, z0), P(k, yb, z1));
    // brackets
    for (const s of [-1, 1]) add(tube(P(s * 0.1, S.y, S.z), P(s * 0.1, yt - 0.01, z0), 0.005, 0.005, 3), "rust", { steer: true });
    add(tube(HT.clone().addScaledVector(u, -0.04).add(P(0, 0, 0.02)), P(0, yb, z0 + 0.02), 0.005, 0.005, 3), "rust", { steer: true });
  }

  // ---- rear rack, reflector, mudguard
  {
    const ry = 0.75, zr0 = -0.7, zr1 = -0.27, hw = 0.06;
    for (const s of [-1, 1]) {
      add(tube(P(s * hw, ry, zr0), P(s * hw, ry, zr1), 0.004, 0.004, 4), "rust");
      // rear strut to axle: the left one is bent
      const ax = P(s * 0.075, H, RA.z);
      if (s > 0) {
        const kink = P(0.105, 0.55, -0.62);
        add(tube(P(s * hw, ry, zr0 + 0.02), kink, 0.004, 0.004, 4), "rust");
        add(tube(kink, ax, 0.004, 0.004, 4), "rust");
      } else {
        add(tube(P(s * hw, ry, zr0 + 0.02), ax, 0.004, 0.004, 4), "rust");
      }
      // front strut to the seat stay
      const onStay = P(s * 0.018, ssTop.y, ssTop.z).lerp(P(s * 0.065, H, RA.z), 0.45);
      add(tube(P(s * hw, ry, zr1), onStay, 0.004, 0.004, 4), "rust");
    }
    for (const z of [-0.3, -0.42, -0.54, -0.66]) add(tube(P(-hw, ry, z), P(hw, ry, z), 0.004, 0.004, 4), "rust");
    const rf = new THREE.BoxGeometry(0.06, 0.035, 0.012);
    rf.translate(0, ry - 0.025, zr0 - 0.01);
    add(rf, "red");
    add(strip(P(0, ry - 0.005, zr0 + 0.01), P(0, ry - 0.02, zr0 - 0.004), 0.01, 0.008), "black");
    // mudguard: from behind the wheel up over the top, front half snapped off
    const fg = new THREE.TorusGeometry(0.375, 0.0045, 4, 12, 2.0);
    fg.rotateZ(0.2);
    fg.rotateY(Math.PI / 2);
    fg.scale(9, 1, 1);
    fg.translate(0, H, RA.z);
    add(fg, "frame");
    add(tube(P(0, H + 0.373, RA.z + 0.0), P(0, ssTop.y - 0.02, ssTop.z - 0.01), 0.004, 0.004, 3), "steel");
  }

  // ---- kickstand (rests in the world, not leaned)
  {
    const bp = P(0.04, BB.y, BB.z).lerp(P(0.065, H, RA.z), 0.55);
    const A = bp.clone().applyMatrix4(ML);
    const F = P(A.x + 0.14, 0.0, A.z - 0.03);
    const plate = new THREE.BoxGeometry(0.03, 0.022, 0.03);
    plate.translate(A.x + 0.005, A.y, A.z);
    add(plate, "steel", { noLean: true });
    add(tube(A, F, 0.007, 0.007, 5, false, 0.0), "steel", { noLean: true });
    const foot = new THREE.BoxGeometry(0.045, 0.008, 0.05);
    foot.translate(F.x + 0.01, 0.004, F.z);
    add(foot, "black", { noLean: true });
  }

  // ---- merge
  const group = new THREE.Group();
  group.name = "bicycle";
  const geoms = { rough: [], metal: [] };
  for (const p of parts) (p.metal ? geoms.metal : geoms.rough).push(p.g);
  const gr = mergeGeometries(geoms.rough);
  const gm = mergeGeometries(geoms.metal);
  const box = new THREE.Box3();
  for (const g of [gr, gm]) { g.computeBoundingBox(); box.union(g.boundingBox); }
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  for (const g of [gr, gm]) g.translate(-cx, -box.min.y, -cz);
  const m1 = new THREE.Mesh(gr, matRough);
  const m2 = new THREE.Mesh(gm, matMetal);
  m1.name = "bicycle-body"; m2.name = "bicycle-metal";
  m1.castShadow = m2.castShadow = true;
  m1.receiveShadow = m2.receiveShadow = true;
  group.add(m1, m2);
  return group;
}
