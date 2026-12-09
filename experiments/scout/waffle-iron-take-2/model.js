import * as THREE from "three";

// Round waffle iron, found as junk: lid open about 70 degrees, grids rusty and caked.
// Metres. Y up, front +Z, origin on the ground under the middle of the base.

const TEX = 512;
const RC = {
  plateBase: { x: 0, y: 0, w: 256, h: 256 },
  plateLid: { x: 256, y: 0, w: 256, h: 256 },
  body: { x: 0, y: 256, w: 512, h: 128 },
  dark: { x: 0, y: 384, w: 128, h: 128 },
  top: { x: 128, y: 384, w: 128, h: 128 },
  steel: { x: 256, y: 384, w: 128, h: 128 },
};

function rng(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function uvOf(rc, u, v) {
  const x = rc.x + 3 + (rc.w - 6) * u;
  const y = rc.y + 3 + (rc.h - 6) * (1 - v);
  return [x / TEX, 1 - y / TEX];
}

/* ---------- texture ---------- */

function blob(ctx, R, x, y, r, rgb, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawPlate(ctx, rc, seed, burnt) {
  const R = rng(seed);
  const { x, y, w, h } = rc;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  // cold, dark, greasy metal: ridges a dull grey-brown, pockets near black
  ctx.fillStyle = "#4a4338"; ctx.fillRect(x, y, w, h);
  const pitch = 16, n = w / pitch;
  const blobs = [];
  for (let k = 0; k < 7; k++) blobs.push([R() * w, R() * h, 22 + R() * 40]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const px = x + i * pitch + 2, py = y + j * pitch + 2;
    let caked = false;
    for (const b of blobs) {
      const d = Math.hypot(i * pitch + 8 - b[0], j * pitch + 8 - b[1]);
      if (d < b[2] * burnt) caked = true;
    }
    const v = R();
    let col = "#17130f";
    if (caked) col = v < 0.55 ? "#3a2c1b" : "#0b0907";
    else if (v < 0.25 * burnt) col = "#0a0807";
    else if (v < 0.4) col = "#221c14";
    ctx.fillStyle = col;
    ctx.fillRect(px, py, pitch - 4, pitch - 4);
    if (caked && v < 0.55) { // dull crust highlight
      ctx.fillStyle = "rgba(120,100,70,0.28)";
      ctx.fillRect(px + 1, py + 1, pitch - 9, 3);
    }
  }
  // burnt specks and a greasy sheen
  for (let k = 0; k < 700; k++) {
    ctx.fillStyle = R() < 0.5 ? "rgba(90,84,72,0.7)" : "rgba(8,6,4,0.8)";
    ctx.fillRect(x + R() * w, y + R() * h, 1 + R() * 2, 1 + R() * 2);
  }
  for (let k = 0; k < 18; k++) blob(ctx, R, x + R() * w, y + R() * h, 8 + R() * 24, "10,8,6", 0.5);
  for (let k = 0; k < 8; k++) blob(ctx, R, x + R() * w, y + R() * h, 10 + R() * 20, "120,112,96", 0.15);
  // dark edge ring
  const g = ctx.createRadialGradient(x + w / 2, y + h / 2, w * 0.38, x + w / 2, y + h / 2, w * 0.5);
  g.addColorStop(0, "rgba(5,4,3,0)");
  g.addColorStop(1, "rgba(5,4,3,0.8)");
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function drawBody(ctx, rc, seed) {
  const R = rng(seed);
  const { x, y, w, h } = rc;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#c9b98c"); g.addColorStop(0.5, "#d6cba8"); g.addColorStop(1, "#bfae80");
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  for (let k = 0; k < 160; k++) { // grime streaks
    const sx = x + R() * w, len = 10 + R() * 70;
    const fromTop = R() < 0.4;
    ctx.fillStyle = `rgba(95,66,30,${0.08 + R() * 0.18})`;
    ctx.fillRect(sx, fromTop ? y : y + h - len, 1 + R() * 3, len);
  }
  // rust at the bottom edge (t = 0)
  const rg = ctx.createLinearGradient(0, y + h, 0, y + h - 40);
  rg.addColorStop(0, "rgba(82,42,22,0.92)"); rg.addColorStop(1, "rgba(82,42,22,0)");
  ctx.fillStyle = rg; ctx.fillRect(x, y + h - 40, w, 40);
  for (let k = 0; k < 40; k++) blob(ctx, R, x + R() * w, y + h - R() * 34, 4 + R() * 12, "100,50,24", 0.7);
  // burnt batter stain at the top edge (t = 1)
  const bg = ctx.createLinearGradient(0, y, 0, y + 26);
  bg.addColorStop(0, "rgba(38,22,10,0.95)"); bg.addColorStop(1, "rgba(38,22,10,0)");
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, 30);
  for (let k = 0; k < 20; k++) blob(ctx, R, x + R() * w, y + R() * 30, 4 + R() * 12, "40,22,10", 0.6);
  // old drips: thin tapering runs of batter and grease from the lip down the wall, each ending in a bead.
  // The strip is stretched ~2.3x sideways against its height, so widths are drawn narrow to come out round.
  for (let k = 0; k < 30; k++) {
    const dx = x + 4 + R() * (w - 8);
    const top = y + 3 + (R() < 0.45 ? 0 : R() * 26); // some start over the lip
    const len = 22 + R() * 58;
    const w0 = 0.35 + R() * 0.4, w1 = w0 + 0.6 + R() * 0.7; // half-widths, narrow at the top
    const col = R() < 0.4 ? "rgba(46,29,12,0.88)" : "rgba(118,80,34,0.9)";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(dx - w0, top);
    ctx.lineTo(dx + w0, top);
    ctx.lineTo(dx + w1, top + len);
    ctx.lineTo(dx - w1, top + len);
    ctx.fill();
    ctx.beginPath(); ctx.ellipse(dx, top + len + 1, w1 + 0.9, 3.4, 0, 0, 6.2832); ctx.fill(); // bead
    ctx.fillStyle = "rgba(210,170,100,0.35)";
    ctx.fillRect(dx - w1 * 0.5, top + len - 1, 0.8, 1.5);
  }
  // enamel chips down to rust
  for (let k = 0; k < 40; k++) {
    const cx = x + R() * w, cy = y + R() * h, s = 2 + R() * 5;
    ctx.fillStyle = R() < 0.6 ? "#8a4a1e" : "#4b3320";
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + s, cy + s * 0.3); ctx.lineTo(cx + s * 0.4, cy + s); ctx.fill();
  }
  ctx.restore();
}

function drawTop(ctx, rc, seed) {
  const R = rng(seed);
  const { x, y, w, h } = rc;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = "#d2c69f"; ctx.fillRect(x, y, w, h);
  blob(ctx, R, x + w * 0.35, y + h * 0.35, 50, "255,248,220", 0.5);
  ctx.strokeStyle = "rgba(110,60,30,0.5)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w * 0.3, 0, 6.2832); ctx.stroke();
  for (let k = 0; k < 40; k++) blob(ctx, R, x + R() * w, y + R() * h, 4 + R() * 14, "95,66,30", 0.3);
  for (let k = 0; k < 14; k++) blob(ctx, R, x + R() * w, y + R() * h, 3 + R() * 8, "150,66,20", 0.6);
  const e = ctx.createRadialGradient(x + w / 2, y + h / 2, w * 0.35, x + w / 2, y + h / 2, w * 0.5);
  e.addColorStop(0, "rgba(90,50,20,0)"); e.addColorStop(1, "rgba(90,50,20,0.7)");
  ctx.fillStyle = e; ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function drawPlain(ctx, rc, seed, base, scuff, rustAmt) {
  const R = rng(seed);
  const { x, y, w, h } = rc;
  ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
  for (let k = 0; k < 60; k++) {
    ctx.fillStyle = scuff;
    ctx.fillRect(x + R() * w, y + R() * h, 2 + R() * 14, 1);
  }
  for (let k = 0; k < rustAmt; k++) blob(ctx, R, x + R() * w, y + R() * h, 3 + R() * 9, "150,66,20", 0.6);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#555"; ctx.fillRect(0, 0, TEX, TEX);
  drawPlate(ctx, RC.plateBase, 11, 1.0);
  drawPlate(ctx, RC.plateLid, 29, 0.8);
  drawBody(ctx, RC.body, 5);
  drawPlain(ctx, RC.dark, 3, "#1b1612", "rgba(90,80,70,0.7)", 6);
  drawTop(ctx, RC.top, 8);
  drawPlain(ctx, RC.steel, 4, "#77746d", "rgba(190,188,180,0.6)", 22);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ---------- geometry helpers ---------- */

function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

class Mesh {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  tri(a, b, c) { // each {p, n, uv}; winding fixed to match the normals
    const g = cross(sub(b.p, a.p), sub(c.p, a.p));
    const avg = [a.n[0] + b.n[0] + c.n[0], a.n[1] + b.n[1] + c.n[1], a.n[2] + b.n[2] + c.n[2]];
    if (dot(g, avg) < 0) { const t = b; b = c; c = t; }
    for (const v of [a, b, c]) { this.p.push(...v.p); this.n.push(...v.n); this.uv.push(...v.uv); }
  }
  get count() { return this.p.length / 9; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}

// Surface of revolution. profile: [[r, y], ...] going up and in so normals face out.
// maps[i]: "cyl" (strip) or {rect, Rm} planar, for band i.
function lathe(profile, maps, off, segs = 12) {
  const m = new Mesh();
  let total = 0;
  const len = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const d = Math.hypot(profile[i + 1][0] - profile[i][0], profile[i + 1][1] - profile[i][1]);
    len.push(maps[i] === "cyl" ? d : 0);
    total += len[i];
  }
  let acc = 0;
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
    const nn = norm([y1 - y0, -(r1 - r0), 0]); // (radial, vertical)
    const t0 = acc / total, t1 = (acc + len[i]) / total;
    acc += len[i];
    for (let s = 0; s < segs; s++) {
      const mk = (r, y, ph, t, u) => {
        const c = Math.cos(ph), sn = Math.sin(ph);
        const p = [off[0] + r * c, off[1] + y, off[2] + r * sn];
        const n = norm([nn[0] * c, nn[1], nn[0] * sn]);
        let uv;
        if (maps[i] === "cyl") uv = uvOf(RC.body, u, t);
        else uv = uvOf(maps[i].rect, 0.5 + (r * c) / (2 * maps[i].Rm), 0.5 + (r * sn) / (2 * maps[i].Rm));
        return { p, n, uv };
      };
      const pa = (s / segs) * Math.PI * 2, pb = ((s + 1) / segs) * Math.PI * 2;
      const a0 = mk(r0, y0, pa, t0, s / segs), b0 = mk(r0, y0, pb, t0, (s + 1) / segs);
      const a1 = mk(r1, y1, pa, t1, s / segs), b1 = mk(r1, y1, pb, t1, (s + 1) / segs);
      if (r0 === 0) m.tri(a0, a1, b1);
      else if (r1 === 0) m.tri(a0, b0, a1);
      else { m.tri(a0, a1, b1); m.tri(a0, b1, b0); }
    }
  }
  return m;
}

// Tube through stations {c, ax, ay, w, h}; smooth radial normals; optional flat end caps.
function loft(stations, sides, rc, startAngle, capStart, capEnd) {
  const m = new Mesh();
  const ring = (st, k, vv) => {
    const a = startAngle + (k / sides) * Math.PI * 2;
    const cx = Math.cos(a), sy = Math.sin(a);
    const p = [0, 1, 2].map((i) => st.c[i] + st.ax[i] * cx * st.w / 2 + st.ay[i] * sy * st.h / 2);
    const n = norm([0, 1, 2].map((i) => st.ax[i] * cx / st.w * 2 + st.ay[i] * sy / st.h * 2));
    return { p, n, uv: uvOf(rc, k / sides, vv) };
  };
  for (let i = 0; i < stations.length - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const a0 = ring(stations[i], k, i / (stations.length - 1)), b0 = ring(stations[i], k + 1, i / (stations.length - 1));
      const a1 = ring(stations[i + 1], k, (i + 1) / (stations.length - 1)), b1 = ring(stations[i + 1], k + 1, (i + 1) / (stations.length - 1));
      m.tri(a0, a1, b1); m.tri(a0, b1, b0);
    }
  }
  const cap = (st, dir) => {
    const axis = norm(cross(st.ax, st.ay));
    const n = dir > 0 ? axis : [-axis[0], -axis[1], -axis[2]];
    const mid = uvOf(rc, 0.5, 0.5);
    const vs = [];
    for (let k = 0; k < sides; k++) vs.push({ p: ring(st, k, 0.5).p, n, uv: mid });
    for (let k = 1; k < sides - 1; k++) m.tri(vs[0], vs[k], vs[k + 1]);
  };
  if (capStart) cap(stations[0], -1);
  if (capEnd) cap(stations[stations.length - 1], 1);
  return m;
}

// Flat-shaded convex solid from faces (arrays of points), facing away from its centre.
function solid(faces, centre, rc) {
  const m = new Mesh();
  for (const f of faces) {
    let n = norm(cross(sub(f[1], f[0]), sub(f[2], f[0])));
    const fc = f.reduce((s, p) => [s[0] + p[0] / f.length, s[1] + p[1] / f.length, s[2] + p[2] / f.length], [0, 0, 0]);
    if (dot(n, sub(fc, centre)) < 0) n = [-n[0], -n[1], -n[2]];
    const vs = f.map((p, i) => ({ p, n, uv: uvOf(rc, i % 2 ? 0.9 : 0.1, i < 2 ? 0.1 : 0.9) }));
    for (let k = 1; k < f.length - 1; k++) m.tri(vs[0], vs[k], vs[k + 1]);
  }
  return m;
}

/* ---------- the model ---------- */

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.1 });
  const root = new THREE.Group();
  const add = (mesh, parent = root) => { const o = new THREE.Mesh(mesh.geometry(), mat); parent.add(o); return o; };

  // base: foot, shoulder, wall, lip, grid dish
  const base = lathe(
    [[0, 0], [0.100, 0], [0.120, 0.018], [0.120, 0.048], [0.110, 0.056], [0.098, 0.050], [0, 0.046]],
    [{ rect: RC.dark, Rm: 0.1 }, "cyl", "cyl", "cyl", "cyl", { rect: RC.plateBase, Rm: 0.098 }],
    [0, 0, 0]
  );
  add(base);

  // small latch tab on the base's front lip, under the handle
  const tab = solid([
    [[-0.027, 0.054, 0.108], [0.027, 0.054, 0.108], [0.018, 0.050, 0.150], [-0.018, 0.050, 0.150]],
    [[-0.027, 0.030, 0.108], [0.027, 0.030, 0.108], [0.018, 0.032, 0.150], [-0.018, 0.032, 0.150]],
    [[-0.018, 0.050, 0.150], [0.018, 0.050, 0.150], [0.018, 0.032, 0.150], [-0.018, 0.032, 0.150]],
    [[-0.027, 0.054, 0.108], [-0.018, 0.050, 0.150], [-0.018, 0.032, 0.150], [-0.027, 0.030, 0.108]],
    [[0.027, 0.054, 0.108], [0.018, 0.050, 0.150], [0.018, 0.032, 0.150], [0.027, 0.030, 0.108]],
  ], [0, 0.042, 0.13], RC.dark);
  add(tab);

  // cut-off power cord stub out of the back
  const X = [1, 0, 0], Y = [0, 1, 0];
  const cord = loft([
    { c: [0.02, 0.024, -0.112], ax: X, ay: Y, w: 0.017, h: 0.017 },
    { c: [0.03, 0.022, -0.17], ax: X, ay: Y, w: 0.016, h: 0.016 },
    { c: [0.045, 0.014, -0.212], ax: X, ay: Y, w: 0.016, h: 0.016 },
  ], 4, RC.dark, Math.PI / 4, false, true);
  add(cord);

  // hinge barrel at the back
  const HZ = -0.128, HY = 0.057;
  const hinge = loft([
    { c: [-0.04, HY, HZ], ax: [0, 0, 1], ay: Y, w: 0.030, h: 0.030 },
    { c: [0.04, HY, HZ], ax: [0, 0, 1], ay: Y, w: 0.030, h: 0.030 },
  ], 6, RC.steel, 0, true, true);
  add(hinge);

  // lid on its pivot, opened 70 degrees
  const pivot = new THREE.Group();
  pivot.position.set(0, HY, HZ);
  pivot.rotation.x = -70 * Math.PI / 180;
  root.add(pivot);

  const lid = lathe(
    [[0, 0.004], [0.104, 0], [0.120, 0.008], [0.120, 0.036], [0.100, 0.050], [0, 0.053]],
    [{ rect: RC.plateLid, Rm: 0.104 }, { rect: RC.dark, Rm: 0.12 }, "cyl", "cyl", { rect: RC.top, Rm: 0.1 }],
    [0, 0, -HZ]
  );
  add(lid, pivot);

  // handle: grows out of the lid's front edge, swells and lifts at the tip
  const handle = loft([
    { c: [0, 0.022, 0.236], ax: X, ay: Y, w: 0.056, h: 0.028 },
    { c: [0, 0.025, 0.305], ax: X, ay: Y, w: 0.046, h: 0.036 },
    { c: [0, 0.027, 0.368], ax: X, ay: Y, w: 0.038, h: 0.030 },
  ], 6, RC.dark, 0, false, true);
  add(handle, pivot);

  root.userData.triangles = base.count + tab.count + cord.count + hinge.count + lid.count + handle.count;
  return root;
}
