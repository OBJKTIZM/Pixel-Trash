import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Folding aluminium lawn chair, rusted, with sun-faded webbing: one strap torn,
// one missing, one sagging, one front leg knocked outward.
export default function make() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---------- texture atlas (512): left half metal, top-right webbing, bottom-right wood
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  // metal
  g.fillStyle = "#8d9293"; g.fillRect(0, 0, S / 2, S);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(${150 + rnd() * 40},${150 + rnd() * 40},${150 + rnd() * 40},0.18)`;
    g.fillRect(rnd() * S / 2, rnd() * S, 1 + rnd() * 3, 6 + rnd() * 40);
  }
  for (let i = 0; i < 90; i++) { // rust blooms
    const x = rnd() * S / 2, y = rnd() * S, r = 6 + rnd() * 34;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const c = rnd() < 0.5 ? "150,70,25" : "110,50,20";
    gr.addColorStop(0, `rgba(${c},0.85)`); gr.addColorStop(0.6, `rgba(${c},0.35)`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(60,30,15,${0.2 + rnd() * 0.4})`; g.fillRect(rnd() * S / 2, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2); }
  // webbing: vertical stripes (u across the strap)
  const wx = S / 2, wy = 0, ww = S / 2, wh = S / 2;
  const stripes = [["#7fa6a0", 0.22], ["#e4e1d2", 0.12], ["#4f8079", 0.28], ["#e4e1d2", 0.12], ["#7fa6a0", 0.26]];
  let sx = wx;
  for (const [c, f] of stripes) { g.fillStyle = c; g.fillRect(sx, wy, ww * f + 1, wh); sx += ww * f; }
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "40,40,30"},${rnd() * 0.12})`; g.fillRect(wx + rnd() * ww, wy + rnd() * wh, 1 + rnd() * 3, 1); }
  for (let y = 0; y < wh; y += 3) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(wx, wy + y, ww, 1); } // weave
  for (let i = 0; i < 40; i++) { // dirt / mildew
    const x = wx + rnd() * ww, y = wy + rnd() * wh, r = 8 + rnd() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(70,60,35,0.45)"); gr.addColorStop(1, "rgba(70,60,35,0)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // wood armrest (grain runs along u)
  const px = S / 2, py = S / 2, pw = S / 2, ph = S / 2;
  g.fillStyle = "#6b5336"; g.fillRect(px, py, pw, ph);
  for (let y = 0; y < ph; y++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "30,20,10" : "150,120,80"},${0.06 + rnd() * 0.16})`; g.fillRect(px, py + y, pw, 1); }
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(25,18,10,0.35)"; g.fillRect(px + rnd() * pw, py + rnd() * ph, 8 + rnd() * 30, 1); }
  for (let i = 0; i < 20; i++) { const x = px + rnd() * pw, y = py + rnd() * ph, r = 8 + rnd() * 25; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(190,190,170,0.35)"); gr.addColorStop(1, "rgba(190,190,170,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.15, side: THREE.DoubleSide });

  // uv regions [u0,v0,u1,v1]
  const R_METAL = [0.01, 0.01, 0.49, 0.99];
  const R_WEB = [0.51, 0.51, 0.99, 0.99];
  const R_WOOD = [0.51, 0.01, 0.99, 0.49];
  const remap = (geo, r) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + uv.getX(i) * (r[2] - r[0]), r[1] + uv.getY(i) * (r[3] - r[1]));
    return geo;
  };
  const flat = (geo) => { const n = geo.index ? geo.toNonIndexed() : geo; return n; };

  const parts = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = new THREE.Vector3(0, 1, 0);

  function tube(a, b, r, sides = 8) {
    const len = a.distanceTo(b);
    const geo = new THREE.CylinderGeometry(r, r, len, sides, 1, true);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
    geo.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
    parts.push(remap(flat(geo), R_METAL));
  }
  function disc(p, axisX, r, h, sides = 6) { // bolt / rivet / foot
    const geo = new THREE.CylinderGeometry(r, r, h, sides, 1, false);
    geo.rotateZ(Math.PI / 2); geo.translate(p.x, p.y, p.z);
    parts.push(remap(flat(geo), R_METAL));
  }
  function foot(p, side) {
    const geo = new THREE.CylinderGeometry(0.019, 0.022, 0.035, 8, 1, false);
    geo.translate(p.x, 0.0175, p.z);
    parts.push(remap(flat(geo), R_METAL));
  }
  // ribbon through points; width vector w (full width)
  function ribbon(pts, w, region = R_WEB) {
    const pos = [], uv = [], idx = [];
    pts.forEach((p, i) => {
      const t = i / (pts.length - 1);
      const a = p.clone().addScaledVector(w, -0.5), b = p.clone().addScaledVector(w, 0.5);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      uv.push(0, t, 1, t);
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    parts.push(remap(flat(geo), region));
  }

  // ---------- frame dimensions
  const X = 0.275;       // half span of side frames
  const rT = 0.0125;     // tube radius
  const side = (s) => {
    const x = s * X;
    // front leg (right side is knocked outward a little at the foot)
    const footOut = s > 0 ? 0.035 : 0;
    const frontFoot = V(x + s * footOut, 0.03, 0.34);
    const frontTop = V(x, 0.62, 0.27);
    tube(frontFoot, frontTop, rT);
    foot(frontFoot);
    // rear leg
    const rearFoot = V(x, 0.03, -0.46);
    const rearJoin = V(x, 0.46, -0.275);
    tube(rearFoot, rearJoin, rT);
    foot(rearFoot);
    // seat rail
    const seatF = V(x, 0.405, 0.30), seatR = V(x, 0.31, -0.22);
    tube(seatF, seatR, rT);
    // back post
    const postLo = V(x, 0.25, -0.215), postHi = V(x, 0.98, -0.43);
    tube(postLo, postHi, rT);
    // armrest support + armrest
    const arm = (zA, zB, y) => V(x, y, zA);
    tube(V(x, 0.62, 0.27), V(x, 0.62, -0.31), 0.009);
    // brace between leg and rear leg low
    tube(V(x, 0.20, 0.31), V(x, 0.20, -0.40), 0.008);
    // wooden armrest slab
    const w = 0.055, h = 0.024, len = 0.5, cz = -0.02, cy = 0.645;
    const geo = new THREE.BoxGeometry(w, h, len, 1, 1, 1);
    geo.translate(x, cy, cz);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      uv.setXY(i, (p.getZ(i) - (cz - len / 2)) / len, 0.5 + (p.getX(i) - x) * 6 + (p.getY(i) - cy) * 6);
    }
    // round the front end a little by pinching the corners
    for (let i = 0; i < p.count; i++) if (p.getZ(i) > cz + len / 2 - 1e-4) { p.setX(i, x + (p.getX(i) - x) * 0.8); }
    geo.computeVertexNormals();
    parts.push(remap(flat(geo), R_WOOD));
    // bolts through the joints
    disc(V(x + s * 0.017, 0.62, 0.27), 1, 0.011, 0.012);
    disc(V(x + s * 0.017, 0.46, -0.275), 1, 0.011, 0.012);
    disc(V(x + s * 0.017, 0.405, 0.30), 1, 0.009, 0.01);
    disc(V(x + s * 0.017, 0.20, 0.31), 1, 0.009, 0.01);
    // top cap on back post
    const cap = new THREE.CylinderGeometry(0.0125, 0.0125, 0.006, 8);
    cap.translate(postHi.x, postHi.y, postHi.z);
    parts.push(remap(flat(cap), R_METAL));
  };
  side(1); side(-1);

  // cross tubes
  tube(V(-X, 0.405, 0.30), V(X, 0.405, 0.30), 0.011);   // seat front
  tube(V(-X, 0.31, -0.22), V(X, 0.31, -0.22), 0.011);   // seat rear
  tube(V(-X, 0.98, -0.43), V(X, 0.98, -0.43), 0.012);   // back top
  tube(V(-X, 0.20, 0.31), V(X, 0.20, 0.31), 0.008);      // front spreader
  tube(V(-X, 0.30, -0.40), V(X, 0.30, -0.40), 0.008);    // rear spreader (leg line)

  // ---------- webbing
  const sagCurve = (t) => 1 - Math.pow(2 * t - 1, 2);
  const N = 7;
  function strap(point, dirW, width, sagVec, sagAmt, x0 = -X, x1 = X, hang = false) {
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const p = point.clone(); p.x = x0 + (x1 - x0) * t;
      p.addScaledVector(sagVec, sagAmt * sagCurve(t));
      pts.push(p);
    }
    ribbon(pts, dirW.clone().multiplyScalar(width));
  }
  // seat: along rail from front (t=0) to rear (t=1)
  const sF = V(0, 0.405, 0.30), sR = V(0, 0.31, -0.22);
  const sDir = sR.clone().sub(sF).normalize();
  const nSeat = 9;
  for (let k = 0; k < nSeat; k++) {
    const t = 0.03 + 0.94 * k / (nSeat - 1);
    const p = sF.clone().lerp(sR, t); p.y += 0.014; // sits on top of rails
    if (k === 2) { // torn: left half remains, the loose end hangs
      const pts = [];
      for (let i = 0; i <= 3; i++) { const q = p.clone(); q.x = -X + 0.33 * i / 3; q.y -= 0.02 * Math.sin(i / 3 * Math.PI) * 0.0 + 0.0; pts.push(q); }
      const last = pts[pts.length - 1];
      pts.push(V(last.x + 0.03, last.y - 0.1, last.z + 0.01));
      pts.push(V(last.x + 0.04, last.y - 0.2, last.z + 0.02));
      ribbon(pts, sDir.clone().multiplyScalar(0.05));
      continue;
    }
    if (k === 6) continue; // missing strap
    const sag = k === 4 ? 0.075 : 0.035 + 0.012 * Math.sin(k);
    strap(p, sDir, 0.05 - (k === 7 ? 0.004 : 0), V(0, -1, 0), sag);
  }
  // back: along post from low (t=0) to high (t=1)
  const bL = V(0, 0.27, -0.222), bH = V(0, 0.975, -0.43);
  const bDir = bH.clone().sub(bL).normalize();
  const bNorm = V(0, 0.28, 0.96).normalize(); // pointing forward
  const nBack = 10;
  for (let k = 0; k < nBack; k++) {
    const t = 0.07 + 0.88 * k / (nBack - 1);
    const p = bL.clone().lerp(bH, t).addScaledVector(bNorm, 0.014);
    if (k === 8) { // snapped: attached on the right, the loose end dangles
      const pts = [];
      for (let i = 0; i <= 4; i++) { const q = p.clone(); q.x = X - 0.40 * i / 4; q.addScaledVector(bNorm, -0.02 * Math.sin(i / 4 * Math.PI)); pts.push(q); }
      const e = pts[pts.length - 1];
      pts.push(e.clone().addScaledVector(bDir, -0.07).addScaledVector(bNorm, -0.03).add(V(-0.02, 0, 0)));
      pts.push(e.clone().addScaledVector(bDir, -0.15).addScaledVector(bNorm, -0.06).add(V(-0.03, 0, 0)));
      ribbon(pts, bDir.clone().multiplyScalar(0.05));
      continue;
    }
    const sag = (k === 3 ? 0.06 : 0.025) * (0.6 + 0.4 * Math.sin(t * 3));
    strap(p, bDir, 0.05, bNorm.clone().multiplyScalar(-1), sag);
  }

  const merged = mergeGeometries(parts, false);
  const mesh = new THREE.Mesh(merged, mat);
  const group = new THREE.Group();
  group.add(mesh);
  group.name = "lawn-chair";
  return group;
}
