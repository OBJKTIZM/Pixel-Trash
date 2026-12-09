import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Stand mixer, tilt head, found as junk. Built in millimetres, scaled to metres at the end.
// Z is front (+) to back (-), Y up, X across. The head is tilted up about its back hinge.

const T = 1024;
const PAD = 4;
const TILT = (27 * Math.PI) / 180;
const PIV = { y: 222, z: -152 };

const REG_ENAMEL = [0, 0, 512, 512];
const REG_STEEL = [512, 0, 512, 512];
const REG_BADGE = [512, 512, 256, 128];
const REG_HEAD = [0, 768, 512, 256];
const patch = (i) => [(i % 4) * 128, 512 + Math.floor(i / 4) * 128, 128, 128];
// patches: 0 rubber, 1 dark plastic, 2 raw steel, 3 rust, 4 black dusty, 5 light chrome, 6 copper, 7 cord

function uvAt(r, u, v) {
  return [(r[0] + PAD + u * (r[2] - 2 * PAD)) / T, 1 - (r[1] + PAD + v * (r[3] - 2 * PAD)) / T];
}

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

function remapUV(geo, region) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = uvAt(region, uv.getX(i), 1 - uv.getY(i));
    uv.setXY(i, u, v);
  }
  return geo;
}

function reverseWinding(geo) {
  const idx = geo.index.array;
  for (let i = 0; i < idx.length; i += 3) {
    const t = idx[i + 1];
    idx[i + 1] = idx[i + 2];
    idx[i + 2] = t;
  }
  geo.index.needsUpdate = true;
}

function triNormal(geo, i0) {
  const p = geo.attributes.position;
  const idx = geo.index.array;
  const a = new THREE.Vector3().fromBufferAttribute(p, idx[i0]);
  const b = new THREE.Vector3().fromBufferAttribute(p, idx[i0 + 1]);
  const c = new THREE.Vector3().fromBufferAttribute(p, idx[i0 + 2]);
  return b.sub(a).cross(c.sub(a));
}

// rings: array of arrays of Vector3, each closed (last equals first).
function ringSurface(rings, region, hint) {
  const sides = rings[0].length - 1;
  const dist = [0];
  for (let i = 1; i < rings.length; i++) {
    let d = 0;
    for (let j = 0; j <= sides; j++) d += rings[i][j].distanceTo(rings[i - 1][j]);
    dist.push(dist[i - 1] + d / (sides + 1));
  }
  const total = dist[dist.length - 1];
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i < rings.length; i++) {
    for (let j = 0; j <= sides; j++) {
      const p = rings[i][j];
      pos.push(p.x, p.y, p.z);
      uv.push(...uvAt(region, j / sides, dist[i] / total));
    }
  }
  const W = sides + 1;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * W + j;
      const b = a + 1;
      const c = (i + 1) * W + j + 1;
      const d = (i + 1) * W + j;
      idx.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (hint && triNormal(g, 0).dot(hint) < 0) reverseWinding(g);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < rings.length; i++) {
    const a = i * W;
    const b = i * W + sides;
    const v = new THREE.Vector3().fromBufferAttribute(n, a).add(new THREE.Vector3().fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  g.userData.frac = dist.map((d) => d / total);
  return g;
}

// A flat cap: fan from a centre to a ring (open, no duplicate), facing `dir`.
function fan(center, ring, dir, region, u0 = 0.5, v0 = 0.5) {
  const pos = [center.x, center.y, center.z];
  const uv = [...uvAt(region, u0, v0)];
  const idx = [];
  const n = ring.length;
  ring.forEach((p, k) => {
    pos.push(p.x, p.y, p.z);
    uv.push(...uvAt(region, 0.5 + 0.4 * (p.x - center.x) * 0.01, v0));
  });
  for (let k = 0; k < n; k++) idx.push(0, 1 + k, 1 + ((k + 1) % n));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (triNormal(g, 0).dot(dir) < 0) reverseWinding(g);
  g.computeVertexNormals();
  return g;
}

const sgnPow = (c, p) => Math.sign(c) * Math.pow(Math.abs(c), p);

// Loft a rounded-box section along a curved spine in the YZ plane.
// ctrl rows: [z, y, halfWidth, halfThickness]
function loft(ctrl, samples, region, sides = 12, p = 0.75) {
  const A = new THREE.CatmullRomCurve3(ctrl.map((c) => new THREE.Vector3(c[0], c[1], c[2])), false, "catmullrom", 0.5);
  const B = new THREE.CatmullRomCurve3(ctrl.map((c) => new THREE.Vector3(c[3], 0, 0)), false, "catmullrom", 0.5);
  const rings = [];
  const info = [];
  for (let i = 0; i < samples; i++) {
    const t = i / (samples - 1);
    const a = A.getPoint(t);
    const b = B.getPoint(t).x;
    const t0 = A.getPoint(Math.max(0, t - 0.01));
    const t1 = A.getPoint(Math.min(1, t + 0.01));
    let tz = t1.x - t0.x;
    let ty = t1.y - t0.y;
    const l = Math.hypot(tz, ty);
    tz /= l;
    ty /= l;
    const nz = -ty;
    const ny = tz;
    const ring = [];
    for (let j = 0; j <= sides; j++) {
      const ang = -Math.PI / 2 + (j / sides) * Math.PI * 2;
      const x = a.z * sgnPow(Math.cos(ang), p);
      const off = b * sgnPow(Math.sin(ang), p);
      ring.push(new THREE.Vector3(x, a.y + ny * off, a.x + nz * off));
    }
    rings.push(ring);
    info.push({ c: new THREE.Vector3(0, a.y, a.x), tz, ty, ny, nz });
  }
  const parts = [ringSurface(rings, region, new THREE.Vector3(0, -info[0].ny, -info[0].nz))];
  const first = info[0];
  const last = info[info.length - 1];
  parts.push(fan(first.c, rings[0].slice(0, sides), new THREE.Vector3(0, -first.ty, -first.tz), region, 0.5, 0.0));
  parts.push(fan(last.c, rings[rings.length - 1].slice(0, sides), new THREE.Vector3(0, last.ty, last.tz), region, 0.5, 1.0));
  return mergeGeometries(parts);
}

// Bowl, 4.5 L steel, lathe-style with a rolled lip, dented.
const BOWL_PROFILE = [
  [46, 0], [54, 6], [78, 24], [94, 52], [103, 90], [108, 126], [109, 133], [107, 137],
  [104, 133], [102, 126], [98, 90], [89, 52], [74, 24], [52, 8],
];
function bowl() {
  const S = 12;
  const rings = BOWL_PROFILE.map(([r, y]) => {
    const ring = [];
    for (let j = 0; j <= S; j++) {
      const psi = Math.PI / 2 + (j / S) * Math.PI * 2;
      ring.push(new THREE.Vector3(r * Math.cos(psi), y, -r * Math.sin(psi)));
    }
    return ring;
  });
  const dents = [
    // [alpha deg from +z toward +x, y, radius mm, sigma, depth]
    [60, 72, 100, 36, 16],
    [330, 40, 88, 26, 9],
    [30, 135, 109, 22, 8],
    [180, 100, 104, 28, 6],
  ];
  for (const [al, y0, r0, sig, depth] of dents) {
    const a = (al * Math.PI) / 180;
    const P0 = new THREE.Vector3(r0 * Math.sin(a), y0, r0 * Math.cos(a));
    for (const ring of rings) {
      for (const v of ring) {
        const d = v.distanceTo(P0);
        const w = Math.exp(-Math.pow(d / sig, 2));
        if (w < 0.01) continue;
        const rad = new THREE.Vector3(v.x, 0, v.z).normalize();
        v.addScaledVector(rad, -depth * w);
      }
    }
  }
  // keep seam duplicates identical
  for (const ring of rings) ring[S].copy(ring[0]);
  const first = rings[0][0];
  const outer = ringSurface(rings, REG_STEEL, new THREE.Vector3(first.x, 0, first.z));
  const bottom = fan(new THREE.Vector3(0, 0, 0), rings[0].slice(0, S), new THREE.Vector3(0, -1, 0), REG_STEEL, 0.5, 0.0);
  const floor = fan(new THREE.Vector3(0, 8, 0), rings[rings.length - 1].slice(0, S), new THREE.Vector3(0, 1, 0), REG_STEEL, 0.5, 1.0);
  return { geo: mergeGeometries([outer, bottom, floor]), frac: outer.userData.frac };
}

// ---------- Texture ----------
function poly(c, pts, fill) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

function chip(c, x, y, r, rnd) {
  const n = 9;
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const rr = r * (0.55 + rnd() * 0.9);
    pts.push([x + Math.cos(a) * rr * 1.2, y + Math.sin(a) * rr * 0.85]);
  }
  const grow = (s) => pts.map(([px, py]) => [x + (px - x) * s, y + (py - y) * s]);
  poly(c, grow(1.25), "rgba(70,70,60,0.45)");
  poly(c, grow(1.07), "#c9d2c0");
  poly(c, pts, "#5b2b15");
  poly(c, grow(0.6).map(([px, py]) => [px + 1, py - 1]), "#7d3d1b");
  for (let k = 0; k < 3; k++) {
    c.fillStyle = "#9c5524";
    c.fillRect(x + (rnd() - 0.5) * r, y + (rnd() - 0.5) * r * 0.7, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

function blob(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

// A rust patch that grows from a spot where water sits or the paint is broken: an irregular
// flake where the paint is gone (thin pale lifted edge), dull umber rust inside and bleeding
// a little past it, built from many small low-opacity dabs so the edge breaks up.
// (x, y) is its heart in the region, r its size, run the length of the streaks that run down
// (toward smaller y). Drawn again one width over so it wraps across the strip's seam.
function rustPatch(c, rnd, R, x, y, r, run, sx = 1.2, sy = 0.8) {
  const [x0, y0, w, h] = R;
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const wob = (a) => 1 + 0.32 * Math.sin(2 * a + ph[0]) + 0.22 * Math.sin(3 * a + ph[1]) + 0.14 * Math.sin(5 * a + ph[2]);
  const flake = [];
  for (let k = 0; k < 34; k++) {
    const a = (k / 34) * Math.PI * 2;
    const rr = r * wob(a) * (0.9 + rnd() * 0.2);
    flake.push([Math.cos(a) * rr * sx, Math.sin(a) * rr * sy]);
  }
  const path = (pts, k = 1) => {
    c.beginPath();
    pts.forEach(([px, py], i) => (i ? c.lineTo(px * k, py * k) : c.moveTo(px * k, py * k)));
    c.closePath();
  };
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const umber = ["rgba(90,58,34,", "rgba(110,70,38,", "rgba(138,90,50,", "rgba(74,46,28,"];
  const dabs = [];
  for (let k = 0; k < 90; k++) dabs.push([gauss() * r * 1.4 * sx, gauss() * r * 1.4 * sy, 1 + rnd() * 3.2, umber[Math.floor(rnd() * 4)] + (0.12 + rnd() * 0.22) + ")"]);
  const flecks = [];
  for (let k = 0; k < 9; k++) {
    const a = rnd() * 6.28;
    const rr = r * wob(a) * (0.85 + rnd() * 0.5);
    flecks.push([Math.cos(a) * rr * sx, Math.sin(a) * rr * sy, 0.8 + rnd() * 1.6]);
  }
  const streaks = [];
  const ns = 2 + Math.floor(rnd() * 3);
  for (let k = 0; k < ns; k++) streaks.push([(rnd() - 0.5) * r * 1.4 * sx, run * 1.7 * (0.45 + rnd() * 0.55), 1.6 + rnd() * 2.2, (rnd() - 0.5) * 3]);
  for (const ox of [0, -w, w]) {
    c.save();
    c.beginPath();
    c.rect(x0, y0, w, h);
    c.clip();
    c.translate(x + ox, y);
    // streaks: thin brown runs, wider at the top and fading to nothing
    for (const [dx, len, wd, drift] of streaks) {
      const gl = c.createLinearGradient(0, 0, 0, -len);
      gl.addColorStop(0, "rgba(92,60,34,0.38)");
      gl.addColorStop(0.5, "rgba(100,66,38,0.16)");
      gl.addColorStop(1, "rgba(100,66,38,0)");
      c.fillStyle = gl;
      c.beginPath();
      c.moveTo(dx - wd, 0);
      c.lineTo(dx + wd, 0);
      c.lineTo(dx + drift + 0.3, -len);
      c.lineTo(dx + drift - 0.3, -len);
      c.closePath();
      c.fill();
    }
    // faint stain feathering into the paint
    for (const d of dabs.slice(0, 40)) blob(c, d[0], d[1], d[2] * 4, "rgba(110,72,40,0.1)");
    // the lifted edge of the paint, pale, thin and broken
    path(flake, 1.07);
    c.strokeStyle = "rgba(222,226,206,0.55)";
    c.lineWidth = 1.4;
    c.setLineDash([5, 2, 3, 3]);
    c.stroke();
    c.setLineDash([]);
    // bare metal inside the flake, dull rust brown
    path(flake);
    c.fillStyle = "rgba(96,62,36,0.82)";
    c.fill();
    path(flake, 0.6);
    c.fillStyle = "rgba(70,44,26,0.55)";
    c.fill();
    // dabs build the texture and bleed past the edge
    for (const [dx, dy, dr, col] of dabs) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(dx, dy, dr * 1.3, dr * 0.9, rnd() * 3, 0, 6.28);
      c.fill();
    }
    // orange only as a thin broken rim and a few flecks
    for (const [fx, fy, fr] of flecks) {
      c.fillStyle = "rgba(160,96,48,0.5)";
      c.fillRect(fx, fy, fr * 1.6, fr);
    }
    for (let k = 0; k < 26; k++) {
      c.fillStyle = rnd() < 0.6 ? "rgba(30,18,10,0.6)" : "rgba(150,96,52,0.4)";
      c.fillRect(gauss() * r * sx, gauss() * r * sy, 0.8 + rnd() * 1.2, 0.8 + rnd() * 1.2);
    }
    c.restore();
  }
}

function paintEnamel(c, rnd, x0, y0, w, h, kind) {
  const R = [x0, y0, w, h];
  c.save();
  c.beginPath();
  c.rect(x0, y0, w, h);
  c.clip();
  c.fillStyle = "#b6c8b3";
  c.fillRect(x0, y0, w, h);
  for (let i = 0; i < 200; i++) {
    const col = rnd() < 0.5 ? "rgba(225,232,214,0.22)" : rnd() < 0.5 ? "rgba(170,165,110,0.2)" : "rgba(80,85,70,0.12)";
    blob(c, x0 + rnd() * w, y0 + rnd() * h, 20 + rnd() * 60, col);
  }
  // yellowed, grimy: dirt sinks toward the underside (the strip's edges) and the base
  for (const [ex, dir] of [[x0, 1], [x0 + w, -1]]) {
    const gr = c.createLinearGradient(ex, 0, ex + dir * w * 0.2, 0);
    gr.addColorStop(0, "rgba(70,62,40,0.38)");
    gr.addColorStop(1, "rgba(70,62,40,0)");
    c.fillStyle = gr;
    c.fillRect(Math.min(ex, ex + dir * w * 0.2), y0, w * 0.2, h);
  }
  for (let i = 0; i < 2200; i++) {
    c.fillStyle = rnd() < 0.5 ? "rgba(40,40,30,0.18)" : "rgba(255,255,240,0.16)";
    c.fillRect(x0 + rnd() * w, y0 + rnd() * h, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
  }
  // light hairline scratches
  for (let i = 0; i < 40; i++) {
    const sx = x0 + rnd() * w;
    const sy = y0 + rnd() * h;
    c.strokeStyle = "rgba(235,235,220,0.3)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx + (rnd() - 0.5) * 30, sy + (rnd() - 0.5) * 12);
    c.stroke();
  }
  // Rust: a few patches, only where water sits or the paint broke. Most of the paint stays clean.
  // u runs round the section (0 and 1 are the underside, 0.25 and 0.75 the sides, 0.5 the top);
  // y runs along the spine from front/hinge (top of strip) to back/nose (bottom of strip).
  const P = (u, v, r, run, sx, sy) => rustPatch(c, rnd, R, x0 + u * w, y0 + v * h, r, run, sx, sy);
  if (kind === "body") {
    // the foot's front edge and the underside seam, where the base sits in damp
    P(0.04, 0.07, 22, 60);
    P(0.93, 0.1, 26, 70);
    P(0.07, 0.4, 24, 55);
    // where the foot bends up into the column, water pools in the corner
    P(0.9, 0.55, 30, 90, 1.5, 1);
    P(0.12, 0.6, 20, 50);
    // round the tilt-lock lever on the left side of the column and its screws
    P(0.74, 0.8, 20, 120, 1, 1.2);
    // top of the column, under the hinge where the head's edge rubs and wets it
    P(0.2, 0.96, 18, 60);
    P(0.55, 0.97, 16, 40);
    P(0.8, 0.96, 24, 80);
    // one chip on the rear, a knock
    P(0.5, 0.7, 14, 70);
  } else {
    // hinge end of the head
    P(0.15, 0.04, 20, 20);
    P(0.78, 0.05, 22, 20);
    // lower side edges and underside seam along the head
    P(0.92, 0.3, 20, 60);
    P(0.06, 0.45, 18, 60);
    // round the hub on the underside and the speed lever on the right side
    P(0.0, 0.7, 26, 60);
    P(0.27, 0.55, 18, 70);
    // badge corners and the nose collar
    P(0.74, 0.35, 12, 40);
    P(0.5, 0.97, 16, 20);
    P(0.9, 0.96, 18, 40);
  }
  c.restore();
}

function paintSteel(c, rnd, x0, y0, w, h, frac) {
  c.save();
  c.beginPath();
  c.rect(x0, y0, w, h);
  c.clip();
  c.fillStyle = "#a9adb0";
  c.fillRect(x0, y0, w, h);
  // brushed streaks run around the bowl (horizontal in the strip)
  for (let i = 0; i < 700; i++) {
    const yy = y0 + rnd() * h;
    c.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,0.1)" : "rgba(60,65,70,0.09)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x0, yy);
    c.lineTo(x0 + w, yy + (rnd() - 0.5) * 2);
    c.stroke();
  }
  // tarnish patches
  for (let i = 0; i < 40; i++) blob(c, x0 + rnd() * w, y0 + rnd() * h, 20 + rnd() * 50, rnd() < 0.6 ? "rgba(120,100,70,0.22)" : "rgba(70,75,80,0.2)");
  // dried gunk lines: a brown ring inside, near the bottom, and a band under the lip
  const yIn = y0 + h * (frac[11] * 0.5 + frac[12] * 0.5);
  for (let i = 0; i < 60; i++) blob(c, x0 + rnd() * w, yIn + (rnd() - 0.5) * 40, 25 + rnd() * 25, "rgba(95,65,35,0.3)");
  const yLip = y0 + h * (frac[9] + 0.01);
  c.fillStyle = "rgba(110,85,50,0.35)";
  c.fillRect(x0, yLip, w, 8 + rnd() * 6);
  // scratches
  for (let i = 0; i < 140; i++) {
    const sx = x0 + rnd() * w;
    const sy = y0 + rnd() * h;
    const a = rnd() * Math.PI;
    const l = 8 + rnd() * 40;
    c.strokeStyle = rnd() < 0.5 ? "rgba(240,240,240,0.5)" : "rgba(50,50,55,0.4)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l);
    c.stroke();
  }
  // rust on steel is fine pitting and a brown haze gathered at the foot ring and the rolled lip
  for (const vv of [frac[1], frac[2], frac[8], frac[9]]) {
    const yy = y0 + h * vv;
    const hz = c.createLinearGradient(0, yy - 14, 0, yy + 14);
    hz.addColorStop(0, "rgba(125,70,30,0)");
    hz.addColorStop(0.5, "rgba(125,70,30,0.32)");
    hz.addColorStop(1, "rgba(125,70,30,0)");
    c.fillStyle = hz;
    c.fillRect(x0, yy - 14, w, 28);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = rnd() < 0.5 ? "rgba(90,42,16,0.7)" : "rgba(170,95,42,0.55)";
      c.fillRect(x0 + rnd() * w, yy + (rnd() - 0.5) * 16, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
    }
  }
  c.restore();
}

function paintPatches(c, rnd) {
  const cols = ["#262626", "#33353a", "#8a8d8f", "#7a3d1e", "#1b1b1c", "#cfd2d3", "#b8672e", "#2a2a2c"];
  for (let i = 0; i < 8; i++) {
    const [x, y, w, h] = patch(i);
    c.fillStyle = cols[i];
    c.fillRect(x, y, w, h);
    for (let k = 0; k < 40; k++) blob(c, x + rnd() * w, y + rnd() * h, 10 + rnd() * 25, rnd() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.12)");
    for (let k = 0; k < 160; k++) {
      c.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.15)";
      c.fillRect(x + rnd() * w, y + rnd() * h, 2, 1);
    }
  }
  // rust on the raw steel patch edges
  const [sx, sy, sw, sh] = patch(2);
  for (let k = 0; k < 6; k++) blob(c, sx + rnd() * sw, sy + rnd() * sh, 12, "rgba(120,60,25,0.5)");
}

function paintBadge(c, rnd) {
  const [x, y, w, h] = REG_BADGE;
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, "#d6d8d6");
  g.addColorStop(1, "#aeb2b0");
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  c.strokeStyle = "#4b4f50";
  c.lineWidth = 4;
  c.strokeRect(x + 8, y + 8, w - 16, h - 16);
  c.fillStyle = "#28403d";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "bold 44px sans-serif";
  c.fillText("HALCYON", x + w / 2, y + 48);
  c.font = "bold 18px sans-serif";
  c.fillText("10 SPEED  4.5 L", x + w / 2, y + 90);
  for (let k = 0; k < 20; k++) {
    c.strokeStyle = "rgba(40,40,40,0.45)";
    c.lineWidth = 1;
    const sx = x + rnd() * w;
    const sy = y + rnd() * h;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx + 10 + rnd() * 20, sy + (rnd() - 0.5) * 12);
    c.stroke();
  }
  for (let k = 0; k < 4; k++) blob(c, x + rnd() * w, y + rnd() * h, 10 + rnd() * 10, "rgba(120,60,25,0.55)");
}

// ---------- Model ----------
export default function make() {
  const bucket = { enamel: [], steel: [], dark: [] };
  const HM = new THREE.Matrix4()
    .makeTranslation(0, PIV.y, PIV.z)
    .multiply(new THREE.Matrix4().makeRotationX(-TILT));
  const add = (mat, geo, matrix) => {
    if (matrix) geo.applyMatrix4(matrix);
    bucket[mat].push(geo);
    return geo;
  };
  const tr = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

  // base + column: one curved body
  const body = [
    [167, 17, 40, 7],
    [160, 18, 72, 12],
    [146, 19, 98, 17],
    [110, 19, 108, 19],
    [40, 19, 110, 19],
    [-50, 20, 106, 20],
    [-105, 32, 98, 26],
    [-140, 70, 88, 32],
    [-152, 120, 84, 36],
    [-152, 175, 82, 36],
    [-152, 205, 78, 35],
    [-152, 222, 58, 26],
  ];
  add("enamel", loft(body, 17, REG_ENAMEL));

  // head: one lofted shell, hinged at the top of the column, tilted up
  const head = [
    [-36, 0, 36, 12],
    [-30, 2, 72, 26],
    [0, 5, 94, 36],
    [60, 6, 98, 38],
    [130, 5, 99, 38],
    [190, 1, 96, 36],
    [235, -5, 88, 32],
    [262, -9, 80, 29],
    [276, -11, 66, 24],
    [281, -12, 50, 18],
  ];
  add("enamel", loft(head, 12, REG_HEAD), HM);

  // head hub underneath (beater gone: only the collar and the bare shaft stub remain)
  add("steel", remapUV(new THREE.CylinderGeometry(22, 24, 14, 12, 1).translate(0, -41, 190), patch(2)), HM);
  add("steel", remapUV(new THREE.CylinderGeometry(7, 7, 28, 12, 1).translate(0, -62, 190), patch(2)), HM);
  // front attachment hub cover
  add("dark", remapUV(new THREE.CylinderGeometry(17, 17, 10, 12, 1).rotateX(Math.PI / 2).translate(0, -12, 281), patch(1)), HM);
  // speed lever on the right of the head
  add("steel", remapUV(new THREE.BoxGeometry(14, 7, 7).translate(104, -14, 150), patch(5)), HM);
  add("steel", remapUV(new THREE.BoxGeometry(5, 14, 12).translate(113, -14, 150), patch(5)), HM);
  // badge plates, both sides
  const badgeR = remapUV(new THREE.PlaneGeometry(64, 32).rotateY(Math.PI / 2).translate(99.6, 8, 85), REG_BADGE);
  const badgeL = remapUV(new THREE.PlaneGeometry(64, 32).rotateY(-Math.PI / 2).translate(-99.6, 8, 85), REG_BADGE);
  add("steel", badgeR, HM);
  add("steel", badgeL, HM);

  // tilt-lock lever on the column, left side
  add("steel", remapUV(new THREE.BoxGeometry(12, 10, 34).translate(-88, 168, -150), patch(5)));

  // bowl pad and the bowl
  add("steel", remapUV(new THREE.CylinderGeometry(60, 62, 10, 12, 1).translate(0, 39, 38), patch(2)));
  const b = bowl();
  add("steel", b.geo, tr(0, 44, 38));

  // cord, cut short, curling against the back of the column
  const cp = [
    new THREE.Vector3(30, 52, -168),
    new THREE.Vector3(30, 44, -188),
    new THREE.Vector3(46, 34, -196),
    new THREE.Vector3(70, 28, -192),
    new THREE.Vector3(92, 26, -176),
    new THREE.Vector3(100, 28, -158),
  ];
  const curve = new THREE.CatmullRomCurve3(cp, false, "catmullrom", 0.5);
  const N = 7;
  const S = 6;
  const fr = curve.computeFrenetFrames(N, false);
  const cring = [];
  for (let i = 0; i <= N; i++) {
    const P = curve.getPoint(i / N);
    const ring = [];
    for (let j = 0; j <= S; j++) {
      const a = (j / S) * Math.PI * 2;
      ring.push(P.clone().addScaledVector(fr.normals[i], Math.cos(a) * 4.5).addScaledVector(fr.binormals[i], Math.sin(a) * 4.5));
    }
    cring.push(ring);
  }
  const c0 = cring[0][0].clone().sub(curve.getPoint(0));
  const cordGeo = ringSurface(cring, patch(7), c0);
  const endC = curve.getPoint(1);
  const endTan = curve.getTangent(1);
  const cap = fan(endC, cring[N].slice(0, S), endTan, patch(6));
  add("dark", mergeGeometries([cordGeo, cap]));

  // recentre: origin on the ground under the middle of the box
  const all = new THREE.Box3();
  for (const k of Object.keys(bucket)) for (const g of bucket[k]) {
    g.computeBoundingBox();
    all.union(g.boundingBox);
  }
  const cx = (all.min.x + all.max.x) / 2;
  const cz = (all.min.z + all.max.z) / 2;
  const fix = new THREE.Matrix4().makeScale(0.001, 0.001, 0.001).multiply(tr(-cx, -all.min.y, -cz));

  // texture
  const cv = document.createElement("canvas");
  cv.width = cv.height = T;
  const c = cv.getContext("2d");
  c.fillStyle = "#777";
  c.fillRect(0, 0, T, T);
  paintEnamel(c, rng(11), ...REG_ENAMEL, "body");
  paintEnamel(c, rng(17), ...REG_HEAD, "head");
  paintSteel(c, rng(23), ...REG_STEEL, b.frac);
  paintPatches(c, rng(5));
  paintBadge(c, rng(9));
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const mats = {
    enamel: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.1 }),
    steel: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.5, side: THREE.DoubleSide }),
    dark: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.05 }),
  };

  const group = new THREE.Group();
  group.name = "stand mixer";
  for (const k of Object.keys(bucket)) {
    const merged = mergeGeometries(bucket[k]);
    merged.applyMatrix4(fix);
    merged.computeBoundingSphere();
    const m = new THREE.Mesh(merged, mats[k]);
    m.name = k;
    group.add(m);
  }
  return group;
}
