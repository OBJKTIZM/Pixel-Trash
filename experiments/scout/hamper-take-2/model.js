import * as THREE from "three";

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const N = 1024;
// atlas regions in canvas pixels (x, y from top, w, h)
const OUT = { x: 0, y: 0, w: 1024, h: 376 };
const INN = { x: 0, y: 384, w: 1024, h: 376 };
const LID = { x: 0, y: 768, w: 320, h: 256 };
const ROPE = { x: 336, y: 768, w: 688, h: 120 };
const DARK = { x: 336, y: 896, w: 688, h: 128 };

function weave(g, R, o) {
  const r = rng(o.seed);
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
  g.fillStyle = "#17110b"; g.fillRect(R.x, R.y, R.w, R.h);
  const sp = o.sp, wp = o.wp, rows = Math.ceil(R.h / wp), cols = Math.ceil(R.w / sp) + 1;
  // upright stakes, continuous
  for (let i = 0; i < cols; i++) {
    const x = R.x + i * sp, l = 44 + r() * 10;
    const gr = g.createLinearGradient(x, 0, x + sp, 0);
    gr.addColorStop(0, `hsl(34,8%,${l - 22}%)`); gr.addColorStop(.3, `hsl(36,9%,${l + 4}%)`);
    gr.addColorStop(.7, `hsl(36,9%,${l}%)`); gr.addColorStop(1, `hsl(34,8%,${l - 24}%)`);
    g.fillStyle = gr; g.fillRect(x + 1, R.y, sp - 2, R.h);
  }
  // weavers over and under: over three stakes, under one, stepping along (a twill)
  for (let j = 0; j < rows; j++) {
    const y = R.y + j * wp, shift = Math.floor(r() * 0.15 * 4);
    const l = 50 + r() * 11, hue = 33 + r() * 6;
    let i = 0;
    while (i < cols) {
      const under = (((i - j + shift) % 4) + 4) % 4 === 0;
      if (under) { i++; continue; }
      let k = i; while (k < cols && !((((k - j + shift) % 4) + 4) % 4 === 0)) k++;
      const x0 = R.x + i * sp - 1, x1 = R.x + k * sp + 1;
      const ll = l + (r() - .5) * 6;
      const gr = g.createLinearGradient(0, y, 0, y + wp);
      gr.addColorStop(0, `hsl(${hue},9%,${ll - 26}%)`); gr.addColorStop(.25, `hsl(${hue},10%,${ll + 4}%)`);
      gr.addColorStop(.5, `hsl(${hue},9%,${ll + 9}%)`); gr.addColorStop(.8, `hsl(${hue},9%,${ll - 4}%)`);
      gr.addColorStop(1, `hsl(${hue},8%,${ll - 28}%)`);
      g.shadowColor = "rgba(0,0,0,.65)"; g.shadowBlur = 3; g.shadowOffsetY = 1.5;
      g.fillStyle = gr; g.beginPath(); g.roundRect(x0, y + 0.5, x1 - x0, wp - 1, 3); g.fill();
      g.shadowColor = "transparent"; g.shadowBlur = 0; g.shadowOffsetY = 0;
      // grain along the strand
      for (let n = 0; n < (x1 - x0) / 5; n++) {
        const yy = y + 1.5 + r() * (wp - 3), xx = x0 + r() * (x1 - x0);
        g.strokeStyle = r() < .5 ? `rgba(30,22,14,${.15 + r() * .15})` : `rgba(225,215,195,${.12 + r() * .14})`;
        g.lineWidth = 1; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 5 + r() * 14, yy + (r() - .5) * 1.2); g.stroke();
      }
      i = k;
    }
  }
  // grain on stakes
  for (let n = 0; n < R.w * R.h / 60; n++) {
    g.strokeStyle = r() < .5 ? `rgba(30,22,14,${.08 + r() * .1})` : `rgba(225,215,195,${.06 + r() * .1})`;
    const xx = R.x + r() * R.w, yy = R.y + r() * R.h; g.lineWidth = 1; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + (r() - .5), yy + 3 + r() * 6); g.stroke();
  }
  // soft tone blotches: sun-bleached, dry
  for (let n = 0; n < 60; n++) {
    const bx = R.x + r() * R.w, by = R.y + r() * R.h, br = 20 + r() * 60;
    const gr = g.createRadialGradient(bx, by, 0, bx, by, br);
    const c = r() < .5 ? "230,225,210" : "50,40,28";
    gr.addColorStop(0, `rgba(${c},${.05 + r() * .07})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(bx - br, by - br, br * 2, br * 2);
  }
  if (o.dark) { g.fillStyle = `rgba(14,10,6,${o.dark})`; g.fillRect(R.x, R.y, R.w, R.h); }
  if (o.grime) { // dirt gathers toward the bottom of the band
    const gr = g.createLinearGradient(0, R.y + R.h * .45, 0, R.y + R.h);
    gr.addColorStop(0, "rgba(34,28,20,0)"); gr.addColorStop(1, "rgba(34,28,20,.55)");
    g.fillStyle = gr; g.fillRect(R.x, R.y, R.w, R.h);
  }
  g.restore();
}

function paintHole(g, R, hx, hy, rx, ry, seed) {
  const r = rng(seed);
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
  const cx = R.x + hx, cy = R.y + hy;
  // dark worn halo first, then the see-through hole
  const gr = g.createRadialGradient(cx, cy, ry * .6, cx, cy, ry * 2.1);
  gr.addColorStop(0, "rgba(20,14,8,.7)"); gr.addColorStop(1, "rgba(20,14,8,0)");
  g.fillStyle = gr; g.fillRect(cx - rx * 2.4, cy - ry * 2.4, rx * 4.8, ry * 4.8);
  g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; g.beginPath();
  const M = 26;
  for (let a = 0; a < M; a++) {
    const ang = a / M * 6.2832, k = .72 + r() * .38;
    const px = cx + Math.cos(ang) * rx * k, py = cy + Math.sin(ang) * ry * k;
    a ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.fill(); g.globalCompositeOperation = "source-over";
  // snapped strand ends around the edge
  for (let a = 0; a < 18; a++) {
    const ang = a / 18 * 6.2832 + r() * .3, d = 1.02 + r() * .25;
    const px = cx + Math.cos(ang) * rx * d, py = cy + Math.sin(ang) * ry * d;
    g.strokeStyle = `rgba(${r() < .5 ? "190,178,150" : "70,56,40"},.8)`; g.lineWidth = 2;
    g.beginPath(); g.moveTo(px, py); g.lineTo(px - Math.cos(ang) * (4 + r() * 8), py - Math.sin(ang) * (3 + r() * 6)); g.stroke();
  }
  g.restore();
}

function rope(g, R, seed, dark) {
  const r = rng(seed);
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
  const gr = g.createLinearGradient(0, R.y, 0, R.y + R.h);
  gr.addColorStop(0, "hsl(35,8%,22%)"); gr.addColorStop(.25, "hsl(36,9%,56%)"); gr.addColorStop(.5, "hsl(36,9%,62%)");
  gr.addColorStop(.75, "hsl(35,9%,52%)"); gr.addColorStop(1, "hsl(34,8%,22%)");
  g.fillStyle = gr; g.fillRect(R.x, R.y, R.w, R.h);
  // twisted strands slanting across the roll
  for (let x = R.x - 20; x < R.x + R.w; x += 4) {
    g.strokeStyle = `rgba(25,18,10,${.3 + r() * .25})`; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x, R.y); g.lineTo(x + 18, R.y + R.h); g.stroke();
    g.strokeStyle = `rgba(230,220,200,${.1 + r() * .14})`;
    g.beginPath(); g.moveTo(x + 2, R.y); g.lineTo(x + 20, R.y + R.h); g.stroke();
  }
  for (let n = 0; n < 40; n++) {
    const bx = R.x + r() * R.w, by = R.y + r() * R.h, br = 18 + r() * 40;
    const gg = g.createRadialGradient(bx, by, 0, bx, by, br);
    gg.addColorStop(0, `rgba(40,32,22,${.1 + r() * .12})`); gg.addColorStop(1, "rgba(40,32,22,0)");
    g.fillStyle = gg; g.fillRect(bx - br, by - br, br * 2, br * 2);
  }
  if (dark) { g.fillStyle = `rgba(14,10,6,${dark})`; g.fillRect(R.x, R.y, R.w, R.h); }
  g.restore();
}

function atlas() {
  const c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d");
  g.fillStyle = "#17110b"; g.fillRect(0, 0, N, N);
  weave(g, OUT, { seed: 11, sp: 14, wp: 9, grime: true });
  weave(g, INN, { seed: 5, sp: 14, wp: 9, dark: .62, grime: true });
  weave(g, LID, { seed: 21, sp: 14, wp: 9 });
  rope(g, ROPE, 3, 0);
  weave(g, DARK, { seed: 8, sp: 16, wp: 10, dark: .55 });
  // one worn hole, low on the front, through both the outside and the inside layer
  paintHole(g, OUT, 614, 300, 52, 36, 31);
  paintHole(g, INN, 614, 300, 52, 36, 31);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

const uvOf = (R, fu, fv) => [(R.x + fu * R.w) / N, 1 - (R.y + fv * R.h) / N];

// rounded rectangle path, starting at the back centre, going round to the right then the front.
function path(hx, hz, r) {
  const pts = []; // {x,z,nx,nz}
  pts.push({ x: 0, z: -hz, nx: 0, nz: -1 });
  const corner = (cx, cz, a0) => { for (let k = 0; k <= 3; k++) { const a = (a0 + k * 30) * Math.PI / 180; pts.push({ x: cx + r * Math.cos(a), z: cz + r * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a) }); } };
  corner(hx - r, -hz + r, -90); corner(hx - r, hz - r, 0);
  pts.push({ x: 0, z: hz, nx: 0, nz: 1 });
  corner(-hx + r, hz - r, 90); corner(-hx + r, -hz + r, 180);
  let s = 0; pts[0].s = 0;
  for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; s += Math.hypot(b.x - a.x, b.z - a.z); if (i < pts.length) pts[i].s = s; }
  pts.total = s; return pts;
}

class Mesh {
  constructor() { this.P = []; this.U = []; this.I = []; }
  v(x, y, z, uv) { this.P.push(x, y, z); this.U.push(uv[0], uv[1]); return this.P.length / 3 - 1; }
  tri(a, b, c) { this.I.push(a, b, c); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.U, 2));
    g.setIndex(this.I); g.computeVertexNormals(); return g;
  }
}

// lofted wall: rings = [{hx,hz,r,y,fv}]
function wall(m, rings, R, inset) {
  const base = []; 
  for (const rg of rings) {
    const p = path(rg.hx - inset, rg.hz - inset, Math.max(rg.r - inset, 0.01)); const row = [];
    for (let i = 0; i <= p.length; i++) { const q = p[i % p.length]; row.push(m.v(q.x, rg.y, q.z, uvOf(R, i === p.length ? 1 : q.s / p.total, rg.fv))); }
    base.push(row);
  }
  for (let j = 0; j < base.length - 1; j++) for (let i = 0; i < base[j].length - 1; i++) {
    const a = base[j][i], b = base[j][i + 1], c = base[j + 1][i + 1], d = base[j + 1][i];
    m.tri(a, d, c); m.tri(a, c, b);
  }
}

// rolled band round a closed path
function roll(m, p, cy, R, rad, out, sides, du) {
  const rows = [];
  for (let i = 0; i <= p.length; i++) {
    const q = p[i % p.length], row = [];
    for (let k = 0; k <= sides; k++) {
      const f = k / sides, a = f * 2 * Math.PI, ca = Math.cos(a) * rad, sa = Math.sin(a) * rad;
      const ox = q.nx * (out + ca), oz = q.nz * (out + ca);
      row.push(m.v(q.x + ox, cy + sa, q.z + oz, uvOf(ROPE, (i === p.length ? 1 : q.s / p.total) * du % 1.0001 || 0, f)));
    }
    rows.push(row);
  }
  for (let i = 0; i < p.length; i++) for (let k = 0; k < sides; k++) {
    const a = rows[i][k], b = rows[i][k + 1], c = rows[i + 1][k + 1], d = rows[i + 1][k];
    m.tri(a, b, c); m.tri(a, c, d);
  }
}

function fan(m, p, y, R, sx, sz, flip) {
  const c = m.v(0, y, 0, uvOf(R, .5, .5)), ids = [];
  for (const q of p) ids.push(m.v(q.x, y, q.z, uvOf(R, .5 + q.x / sx, .5 + q.z / sz)));
  for (let i = 0; i < ids.length; i++) { const a = ids[i], b = ids[(i + 1) % ids.length]; flip ? m.tri(c, b, a) : m.tri(c, a, b); }
}

function ribbon(m, from, dir, len, bend, w, uvf) {
  // a snapped strand: three points curving over, drawn as a flat ribbon of two quads
  const segs = 2, pts = [];
  for (let i = 0; i <= segs; i++) { const t = i / segs; pts.push(new THREE.Vector3().copy(from).addScaledVector(dir, len * t).addScaledVector(bend, len * t * t)); }
  const side = new THREE.Vector3().crossVectors(dir, bend).normalize().multiplyScalar(w / 2);
  const ids = [];
  pts.forEach((p, i) => { const tw = 1 - i / segs * .75; const u = uvOf(ROPE, uvf + i * .01, 0.3);
    ids.push([m.v(p.x - side.x * tw, p.y - side.y * tw, p.z - side.z * tw, u), m.v(p.x + side.x * tw, p.y + side.y * tw, p.z + side.z * tw, uvOf(ROPE, uvf + i * .01, .7))]); });
  for (let i = 0; i < segs; i++) { const [a, b] = ids[i], [c, d] = ids[i + 1]; m.tri(a, b, d); m.tri(a, d, c); }
}

export default function make() {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: atlas(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95, metalness: 0 });

  // dimensions in metres
  const H = 0.50, y0 = 0.0;
  const B = { hx: 0.19, hz: 0.14, r: 0.032 }, T = { hx: 0.208, hz: 0.158, r: 0.038 };
  const rings = [
    { ...B, y: y0, fv: 1 },
    { hx: 0.2, hz: 0.15, r: 0.036, y: y0 + H * .45, fv: .55 },
    { ...T, y: y0 + H, fv: 0 }
  ];

  const body = new Mesh();
  wall(body, rings, OUT, 0);
  wall(body, rings.map(r => ({ ...r, y: r.y === y0 ? y0 + 0.02 : r.y })), INN, 0.012);
  const pB = path(B.hx - 0.012, B.hz - 0.012, B.r - 0.012);
  fan(body, pB, y0 + 0.02, DARK, 0.5, 0.4, false);
  // thick rolled rim round the top, and a rolled foot band
  roll(body, path(T.hx + 0.002, T.hz + 0.002, T.r + 0.002), y0 + H, ROPE, 0.017, 0.0, 6, 24);
  roll(body, path(B.hx, B.hz, B.r), y0 + 0.012, ROPE, 0.011, 0.002, 5, 24);
  // snapped strands sticking out of the outline
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  ribbon(body, V(0.2, H + 0.01, 0.16), V(0.5, 0.8, 0.3).normalize(), 0.06, V(0.4, -0.1, 0.5).normalize(), 0.008, .1);
  ribbon(body, V(-0.1, H + 0.012, 0.172), V(-0.1, 0.8, 0.5).normalize(), 0.05, V(0, -0.3, 0.7).normalize(), 0.007, .3);
  ribbon(body, V(-0.205, H - 0.06, 0.05), V(-0.8, 0.5, 0.1).normalize(), 0.032, V(-0.3, -0.5, 0).normalize(), 0.007, .5);
  ribbon(body, V(-0.19, 0.09, 0.1), V(-0.5, 0.3, 0.8).normalize(), 0.045, V(0, -0.6, 0.5).normalize(), 0.007, .7);
  ribbon(body, V(-0.17, 0.11, 0.152), V(-0.2, -0.3, 0.9).normalize(), 0.04, V(-0.3, -0.5, 0.3).normalize(), 0.007, .8);
  ribbon(body, V(0.2, 0.2, 0.0), V(0.9, 0.3, 0.1).normalize(), 0.03, V(0.2, -0.7, 0).normalize(), 0.007, .2);
  grp.add(new THREE.Mesh(body.geometry(), mat));

  // lid: a woven slab with its own rolled rim and a loop, knocked askew
  const lid = new Mesh();
  const L = { hx: 0.216, hz: 0.168, r: 0.04 };
  const pL = path(L.hx - 0.006, L.hz - 0.006, L.r - 0.006);
  fan(lid, pL, 0.02, LID, 2 * L.hx, 2 * L.hz, false);
  fan(lid, pL, 0.004, DARK, 2 * L.hx, 2 * L.hz, true);
  roll(lid, path(L.hx, L.hz, L.r), 0.012, ROPE, 0.013, 0.0, 6, 24);
  const curve = new THREE.CatmullRomCurve3([[-0.055, 0.016, 0], [-0.05, 0.046, 0], [0, 0.062, 0], [0.05, 0.046, 0], [0.055, 0.016, 0]].map(a => new THREE.Vector3(...a)));
  const ps = curve.getPoints(8), sd = 6;
  const ring = [];
  ps.forEach((p, i) => {
    const t = curve.getTangentAt(i / (ps.length - 1)), nrm = new THREE.Vector3(0, 0, 1), bn = new THREE.Vector3().crossVectors(t, nrm).normalize(), row = [];
    for (let k = 0; k <= sd; k++) { const a = k / sd * 2 * Math.PI; const o = nrm.clone().multiplyScalar(Math.cos(a) * .009).addScaledVector(bn, Math.sin(a) * .009);
      row.push(lid.v(p.x + o.x, p.y + o.y, p.z + o.z, uvOf(ROPE, i / (ps.length - 1) * .3, k / sd))); }
    ring.push(row);
  });
  for (let i = 0; i < ring.length - 1; i++) for (let k = 0; k < sd; k++) { const a = ring[i][k], b = ring[i][k + 1], c = ring[i + 1][k + 1], d = ring[i + 1][k]; lid.tri(a, b, c); lid.tri(a, c, d); }
  ribbon(lid, V(0.15, 0.02, 0.17), V(0.2, 0.7, 0.6).normalize(), 0.045, V(0.3, -0.5, 0.5).normalize(), 0.008, .4);
  const lidMesh = new THREE.Mesh(lid.geometry(), mat);
  const lg = new THREE.Group(); lg.add(lidMesh);
  // askew: the back right rides up on the rim, the front left sits on it, turned a little
  lg.rotation.set(0.05, 0.09, -0.05);
  lg.position.set(0.012, y0 + H + 0.038, -0.004);
  grp.add(lg);
  return grp;
}
