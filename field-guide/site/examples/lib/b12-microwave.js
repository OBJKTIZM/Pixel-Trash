/* A countertop microwave built in code, with damage that can be dialed in. Metres, base at y = 0, door toward +z.

   buildMicrowave(material)  "steel" or "plastic" case. Returns { group, set(state), free() }
     state  { dent: 0..1 and dentAt [x, y, z], crack: 0..1, glass: true (whole) or false, soot: 0..1 (from below), char: 0..1, sag: 0..1 }
   The brand is invented. */
import * as THREE from "three";
import { Paint, plain, tube } from "./b04-kit.js";
import { fbm, noise, rng, smooth } from "./pilotb-booth.js";
import { once } from "./b12-kit.js";

const W = 0.46, H = 0.275, D = 0.35, FOOT = 0.014, FRONT = 0.165;
const DOOR = { x: -0.063, w: 0.326, y: FOOT + 0.134, h: 0.254 }, WIN = { w: 0.226, h: 0.152, x: -0.073, y: FOOT + 0.128 };

// A box with rounded edges, cut finely enough to dent. skip: the side left open.
function roundBox(w, h, d, r, cut, skip = null) {
  const g = new THREE.BoxGeometry(w, h, d, ...cut), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(THREE.MathUtils.clamp(v.x, -w / 2 + r, w / 2 - r), THREE.MathUtils.clamp(v.y, -h / 2 + r, h / 2 - r), THREE.MathUtils.clamp(v.z, -d / 2 + r, d / 2 - r));
    v.sub(c);
    if (v.lengthSq() > 1e-12) { v.normalize(); n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r); }
  }
  if (skip !== null) { const s = g.groups[skip], ix = [...g.index.array]; ix.splice(s.start, s.count); g.setIndex(ix); }
  g.clearGroups();
  return g;
}
const doorPaint = once(() => {
  const P = new Paint(1024, 800), r = rng(21);
  P.rect(0, 0, 1024, 800, "#17181a", 0.22);
  P.text("HALVETT", 512, 742, 46, 260, "#b9bdc0", { weight: 700 });
  P.rect(0, 0, 1024, 800, "rgba(0,0,0,0)");
  P.c.strokeStyle = "rgba(170,174,178,.55)"; P.c.lineWidth = 4; P.c.strokeRect(130, 118, 722, 494);
  P.wear(r, 0.7);
  return P;
});
const panelPaint = once(() => {
  const P = new Paint(512, 1024), r = rng(22);
  P.rect(0, 0, 512, 1024, "#1b1c1e", 0.34);
  P.rect(60, 60, 392, 118, "#0b1410", 0.12); P.text("12:47", 256, 124, 92, 320, "#7df0b4", { font: "'Courier New', monospace", weight: 700 });
  const names = ["DEFROST", "REHEAT", "POPCORN", "1", "2", "3", "4", "5", "6", "7", "8", "9", "CLEAR", "0", "START"];
  names.forEach((t, i) => { const x = 52 + (i % 3) * 140, y = 222 + Math.floor(i / 3) * 96; P.c.fillStyle = t === "START" ? "#3f7d4d" : t === "CLEAR" ? "#8a3a30" : "#3a3d40"; P.c.beginPath(); P.c.roundRect(x, y, 128, 78, 12); P.c.fill(); P.text(t, x + 64, y + 41, t.length > 1 ? 26 : 44, 112, "#e6e8ea"); });
  P.text("850 W", 256, 742, 30, 200, "#9ba0a4");
  P.wear(r, 0.6);
  return P;
});
const meshPaint = once(() => {
  const S = 512, c = Object.assign(document.createElement("canvas"), { width: S, height: S }), x = c.getContext("2d");
  x.fillStyle = "rgba(10,11,12,.86)"; x.fillRect(0, 0, S, S);
  x.globalCompositeOperation = "destination-out";
  for (let j = 0; j < 46; j++) for (let i = 0; i < 64; i++) { x.fillStyle = "rgba(0,0,0,.75)"; x.beginPath(); x.arc((i + (j % 2) / 2) * 8 + 4, j * 11.2 + 5, 2.2, 0, 7); x.fill(); }
  return c;
});
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export function buildMicrowave(material = "steel") {
  const group = new THREE.Group(), parts = [], add = (g, m, name, at = [0, 0, 0]) => { g.translate(...at); const o = Object.assign(new THREE.Mesh(g, m), { name }); o.castShadow = o.receiveShadow = true; group.add(o); parts.push(o); return o; };
  const steel = material === "steel", mid = FOOT + H / 2 - 0.0015;
  const shellMat = steel ? plain("#a9adab", 0.42, 0.35, rng(31)) : plain("#e4e0d3", 0.6, 0, rng(32)), black = plain("#191a1c", 0.42, 0, rng(33)), chrome = plain("#b4b7ba", 0.28, 0.85, rng(34));
  add(roundBox(W, H, D - 0.02, 0.012, [22, 14, 16], 4), shellMat, "case", [0, mid, FRONT - (D - 0.02) / 2]);
  // Cooking space, seen through the window
  const cavity = new THREE.BoxGeometry(0.29, 0.2, 0.27, 2, 2, 2);
  cavity.scale(-1, 1, 1); cavity.index.array.reverse(); cavity.computeVertexNormals();
  add(cavity, new THREE.MeshStandardMaterial({ color: 0x4b4a46, roughness: 0.6, side: THREE.DoubleSide }), "cavity", [WIN.x, WIN.y + 0.004, FRONT - 0.137]);
  add(new THREE.CylinderGeometry(0.115, 0.115, 0.007, 28), new THREE.MeshStandardMaterial({ color: 0xb9cfce, roughness: 0.1, metalness: 0.1 }), "plate", [WIN.x, WIN.y - 0.083, FRONT - 0.137]);
  // The front of the case behind the door, with a hole for the window
  const face = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector2(x * (W / 2 - 0.003), mid + y * (H / 2 - 0.003)))), gap = new THREE.Path();
  [[-1, -1], [-1, 1], [1, 1], [1, -1]].forEach(([x, y], i) => gap[i ? "lineTo" : "moveTo"](WIN.x + (x * WIN.w) / 2, WIN.y + (y * WIN.h) / 2));
  face.holes.push(gap);
  add(new THREE.ShapeGeometry(face), new THREE.MeshStandardMaterial({ color: 0x2a2c2d, roughness: 0.7, side: THREE.DoubleSide }), "face", [0, 0, FRONT - 0.003]);
  // Door: a frame of four bars around the window, with its print on the front
  const depth = 0.03, z = FRONT + depth / 2 + 0.002, bar = (w, h, x, y, cut) => { const g = new THREE.BoxGeometry(w, h, depth, ...cut, 1), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) { u.setXY(i, (p.getX(i) + x - DOOR.x) / DOOR.w + 0.5, (p.getY(i) + y - DOOR.y) / DOOR.h + 0.5); } return add(g, doorMat, "door", [x, y, z]); };
  const doorMat = doorPaint().material();
  const l = DOOR.x - DOOR.w / 2, r0 = DOOR.x + DOOR.w / 2, t = DOOR.y + DOOR.h / 2, b = DOOR.y - DOOR.h / 2, wl = WIN.x - WIN.w / 2, wr = WIN.x + WIN.w / 2, wt = WIN.y + WIN.h / 2, wb = WIN.y - WIN.h / 2;
  bar(DOOR.w, t - wt, DOOR.x, (t + wt) / 2, [12, 2]); bar(DOOR.w, wb - b, DOOR.x, (wb + b) / 2, [12, 2]);
  bar(wl - l, WIN.h, (wl + l) / 2, WIN.y, [2, 6]); bar(r0 - wr, WIN.h, (wr + r0) / 2, WIN.y, [2, 6]);
  // Glass: whole, and what is left of it
  const glassMat = new THREE.MeshStandardMaterial({ map: tex(meshPaint()), transparent: true, roughness: 0.06, metalness: 0.1, side: THREE.DoubleSide }), gz = z + 0.004;
  const whole = add(new THREE.PlaneGeometry(WIN.w, WIN.h, 8, 6), glassMat, "glass", [WIN.x, WIN.y, gz]);
  const rnd = rng(5), hole = new THREE.Path(), n = 17;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = i % 2 ? 0.95 : 0.5 + rnd() * 0.3, x = 0.012 + Math.cos(a) * WIN.w * 0.45 * k, y = -0.004 + Math.sin(a) * WIN.h * 0.45 * k; if (i) hole.lineTo(x, y); else hole.moveTo(x, y); }
  const rest = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector2((x * WIN.w) / 2, (y * WIN.h) / 2)));
  rest.holes.push(hole);
  const left = new THREE.ShapeGeometry(rest), lu = left.attributes.uv, lp = left.attributes.position;
  for (let i = 0; i < lp.count; i++) lu.setXY(i, lp.getX(i) / WIN.w + 0.5, lp.getY(i) / WIN.h + 0.5);
  const broken = add(left, glassMat, "broken glass", [WIN.x, WIN.y, gz]);
  // Cracks running on from the hole, pale like broken glass edges
  const rays = [];
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + rnd() * 0.3; let x = WIN.x + 0.012 + Math.cos(a) * WIN.w * 0.3, y = WIN.y + Math.sin(a) * WIN.h * 0.3; for (let k = 0; k < 4; k++) { const nx = THREE.MathUtils.clamp(x + Math.cos(a + (rnd() - 0.5)) * 0.02, wl, wr), ny = THREE.MathUtils.clamp(y + Math.sin(a + (rnd() - 0.5)) * 0.02, wb, wt); rays.push(x, y, gz + 0.001, nx, ny, gz + 0.001); x = nx; y = ny; } }
  const lineGeo = new THREE.BufferGeometry(); lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(rays, 3));
  const cracks = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0xd8e2e4 }));
  group.add(cracks);
  // Handle, control panel, dial, button
  add(roundBox(0.018, 0.2, 0.016, 0.006, [3, 10, 3]), chrome, "handle", [0.078, DOOR.y, z + 0.036]);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.012, 0.014, 0.03), chrome, "handle post", [0.078, DOOR.y + s * 0.08, z + 0.02]);
  const px = 0.163, pw = 0.124, pg = new THREE.BoxGeometry(pw, DOOR.h, depth - 0.003, 4, 8, 1);
  add(pg, panelPaint().material(), "panel", [px, DOOR.y, z - 0.0015]);
  add(new THREE.CylinderGeometry(0.021, 0.023, 0.016, 20).rotateX(Math.PI / 2), chrome, "dial", [px - 0.026, b + 0.034, z + 0.02]);
  add(roundBox(0.046, 0.026, 0.01, 0.004, [2, 2, 2]), black, "button", [px + 0.03, b + 0.034, z + 0.016]);
  // Vents, feet, cord
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.002, 0.004, 0.09), black, "vent", [s * (W / 2 + 0.0002), FOOT + 0.14 + i * 0.011, -0.04]);
  for (const x of [-1, 1]) for (const fz of [-0.13, 0.12]) add(new THREE.CylinderGeometry(0.014, 0.012, FOOT + 0.002, 10), black, "foot", [x * 0.19, FOOT / 2, fz]);
  group.add(Object.assign(new THREE.Mesh(tube([[150, 40, -185], [160, 30, -215], [190, 8, -235], [235, 6, -225], [262, 6, -190]], 3.4, { segments: 24 }), black), { name: "cord", castShadow: true }));

  for (const o of parts) {
    const p = o.geometry.attributes.position, k = new Float32Array(p.count * 3).fill(1);
    o.userData.rest = p.array.slice(); o.userData.normal = o.geometry.attributes.normal.array.slice();
    o.geometry.setAttribute("color", new THREE.BufferAttribute(k, 3));
    o.material.vertexColors = true;
  }
  // A crack in a plastic case: dark seams from one corner
  const seams = new THREE.Group(), seamMat = new THREE.MeshBasicMaterial({ color: 0x14110d }), R2 = rng(77);
  for (let i = 0; i < 6; i++) {
    let a = 2.2 + i * 0.3, x = W / 2 - 0.004, zz = FRONT - 0.012; const top = i < 4, pts = [];
    for (let k = 0; k < 6; k++) { pts.push(top ? [x, FOOT + H - 0.0005, zz] : [W / 2 + 0.0005, FOOT + H - 0.01 - k * 0.026, FRONT - 0.02 - k * 0.012 * (i - 3) - R2() * 0.012]); a += (R2() - 0.5) * 0.7; x += Math.cos(a) * 0.034; zz -= Math.abs(Math.sin(a)) * 0.034; }
    for (let k = 1; k < pts.length; k++) { const s = new THREE.Vector3(...pts[k - 1]), d = new THREE.Vector3(...pts[k]).sub(s), m = new THREE.Mesh(new THREE.BoxGeometry(0.0035 - k * 0.0004, d.length() + 0.002, 0.0035 - k * 0.0004), seamMat); m.position.copy(s).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); seams.add(m); }
  }
  group.add(seams);

  const v = new THREE.Vector3(), q = new THREE.Vector3();
  return {
    group, material, size: [W, FOOT + H, D],
    set({ dent = 0, dentAt = [W / 2, FOOT + H, FRONT], crack = 0, glass = true, soot = 0, char = 0, sag = 0 } = {}) {
      whole.visible = glass; broken.visible = cracks.visible = !glass; seams.visible = crack > 0;
      for (const o of parts) {
        const { rest: P, normal: N } = o.userData, p = o.geometry.attributes.position, col = o.geometry.attributes.color, inner = o.name === "cavity" || o.name === "plate";
        for (let i = 0; i < p.count; i++) {
          v.fromArray(P, i * 3);
          if (dent && !inner) {
            q.fromArray(dentAt);
            const dist = v.distanceTo(q), k = smooth(0.17, 0.0, dist) * dent;
            if (k > 0) { const f = 0.75 + 0.5 * noise(v.x * 34, v.y * 34, v.z * 34); v.addScaledVector(q.set(0, mid, 0).sub(v).normalize(), k * 0.062 * f); }
          }
          if (sag) {
            const up = (v.y - FOOT) / H, w = fbm(v.x * 6 + 3, 1, v.z * 6, 3), side = fbm(v.y * 9, v.x * 5 + 2, v.z * 5 + 7, 2) - 0.5;
            v.y -= sag * up * up * (0.035 + 0.12 * w) * smooth(0.26, 0.05, Math.hypot(v.x * 0.8, v.z));
            v.y -= sag * up * 0.045 * w; v.x += sag * side * 0.03 * (1 - up * 0.4); v.z += sag * up * 0.03 * (w - 0.3);
          }
          p.setXYZ(i, v.x, v.y, v.z);
          let k = 1, rust = 0;
          if (soot || char) {
            const h = (P[i * 3 + 1] - FOOT) / H, spots = fbm(P[i * 3] * 11, P[i * 3 + 1] * 11, P[i * 3 + 2] * 11, 3);
            const s = smooth(0.62, 0.0, h + (spots - 0.5) * 0.7) * soot, c = char * smooth(0.15, 0.6, 0.55 + (spots - 0.5) * 1.3 + (1 - h) * 0.35);
            k = Math.max(0.035, (1 - 0.93 * s) * (1 - 0.94 * c));
            rust = char * smooth(0.58, 0.7, spots) * 0.5;
          }
          col.setXYZ(i, Math.min(1, k + rust * 0.28), k + rust * 0.15, k + rust * 0.1);
        }
        p.needsUpdate = col.needsUpdate = true;
        if (dent || sag) o.geometry.computeVertexNormals(); else o.geometry.attributes.normal.array.set(N);
        o.geometry.attributes.normal.needsUpdate = true;
      }
    },
  };
}
// Pieces of window glass lying about, for a broken door.
export function glassShards(seed = 3, spread = 0.16) {
  const r = rng(seed), pos = [];
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * spread, x = Math.cos(a) * d * 1.5, z = Math.sin(a) * d, s = 0.006 + r() * r() * 0.032, t = r() * 6.28;
    for (let k = 0; k < 3; k++) pos.push(x + Math.cos(t + k * 2.1 + r() * 0.5) * s, 0.002 + r() * 0.004, z + Math.sin(t + k * 2.1) * s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xcfe0e2, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  m.castShadow = true;
  return m;
}
