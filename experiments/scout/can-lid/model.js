import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A food-can end (73 mm), torn open with its pull tab: the rim curl lies on the
// ground, half of the panel is still in place, the other half is a jagged flap
// bent up on its hinge, the aluminium tab lifted off it.

const S = 0.078; // metres covered by the texture square
const R_PANEL = 0.030;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture() {
  const N = 512;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d");
  const rnd = rng(7);
  const px = (m) => (m / S) * N;
  const cx = N / 2, cy = N / 2;

  // base: dull tinplate
  g.fillStyle = "#6c7176";
  g.fillRect(0, 0, N, N);
  // brushed variation
  for (let i = 0; i < 900; i++) {
    const v = 120 + rnd() * 40;
    g.fillStyle = `rgba(${v},${v + 3},${v + 6},0.10)`;
    g.fillRect(rnd() * N, rnd() * N, 10 + rnd() * 50, 1 + rnd() * 2);
  }

  // rim curl: lighter crown, dark inner and outer edges (top view)
  const ring = (r0, r1, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(cx, cy, px(r1), 0, Math.PI * 2);
    g.arc(cx, cy, px(r0), 0, Math.PI * 2, true);
    g.fill("evenodd");
  };
  ring(0.0300, 0.0316, "#5d6266"); // chuck wall in shade
  ring(0.0316, 0.0345, "#8d9296"); // curl crown
  ring(0.0345, 0.0372, "#555a5e"); // curl outer, rolling away

  // panel embossing: concentric ribs
  for (const [r, w] of [[0.0255, 3], [0.0185, 2], [0.0105, 2]]) {
    g.lineWidth = w;
    g.strokeStyle = "rgba(60,64,68,0.55)";
    g.beginPath(); g.arc(cx, cy, px(r), 0, Math.PI * 2); g.stroke();
    g.lineWidth = w;
    g.strokeStyle = "rgba(210,214,216,0.45)";
    g.beginPath(); g.arc(cx, cy, px(r) + w, 0, Math.PI * 2); g.stroke();
  }

  // grime + rust: soft blobs
  const blob = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col.replace("A", a));
    gr.addColorStop(1, col.replace("A", 0));
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  for (let k = 0; k < 7; k++) {
    const a0 = rnd() * Math.PI * 2, d0 = px(0.026 + rnd() * 0.01);
    for (let i = 0; i < 12; i++) {
      const a = a0 + (rnd() - 0.5) * 0.7, d = d0 + (rnd() - 0.5) * 28;
      blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 5 + rnd() * 16, "rgba(150,66,22,A)", 0.5 + rnd() * 0.3);
    }
  }
  for (let i = 0; i < 160; i++) {
    const a = rnd() * Math.PI * 2, d = px(rnd() * 0.036);
    g.fillStyle = `rgba(${120 + rnd() * 50},${50 + rnd() * 30},20,${0.4 + rnd() * 0.4})`;
    g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2, d = px(rnd() * 0.03);
    blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 14 + rnd() * 30, "rgba(40,30,22,A)", 0.35);
  }
  // deep rust on the curl, bottom-left and top
  for (let i = 0; i < 14; i++) {
    const a = 2.3 + rnd() * 1.2, d = px(0.0335);
    blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 8 + rnd() * 14, "rgba(120,48,18,A)", 0.7);
  }
  // food stain on the fixed half (front, +z = lower half of the image)
  blob(cx - 40, cy + 70, 55, "rgba(70,45,25,A)", 0.55);
  blob(cx + 55, cy + 95, 30, "rgba(90,60,30,A)", 0.45);

  // score line: torn edge, dark, along the panel edge
  g.lineWidth = 3;
  g.strokeStyle = "rgba(25,22,20,0.85)";
  g.beginPath(); g.arc(cx, cy, px(0.0298), 0, Math.PI * 2); g.stroke();
  // hinge crease along the diameter
  g.lineWidth = 2;
  g.strokeStyle = "rgba(35,30,28,0.7)";
  g.beginPath(); g.moveTo(cx - px(0.03), cy); g.lineTo(cx + px(0.03), cy); g.stroke();
  // rust along the tear on the flap side
  for (let i = 0; i < 18; i++) {
    const a = Math.PI + rnd() * Math.PI, d = px(0.029 + rnd() * 0.003);
    blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 6 + rnd() * 10, "rgba(140,55,18,A)", 0.8);
  }

  // date code dashes on the fixed half
  g.fillStyle = "rgba(30,30,32,0.6)";
  for (let i = 0; i < 9; i++) g.fillRect(cx - 26 + i * 6, cy + px(0.016), 3, 6 + (i % 3) * 2);

  // scratches
  for (let i = 0; i < 40; i++) {
    const a = rnd() * Math.PI * 2, d = px(rnd() * 0.034);
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, l = 8 + rnd() * 30, b = rnd() * 6.28;
    g.strokeStyle = rnd() < 0.5 ? "rgba(220,224,226,0.35)" : "rgba(40,40,44,0.35)";
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke();
  }

  // clear everything outside the lid to neutral, then the tab patch (aluminium) in the corner
  g.fillStyle = "#adb3b8";
  g.fillRect(0, 0, 48, 48);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(${90 + rnd() * 80},${90 + rnd() * 80},${95 + rnd() * 80},0.35)`;
    g.fillRect(rnd() * 48, rnd() * 48, 2 + rnd() * 6, 1);
  }
  blob(36, 12, 10, "rgba(120,70,40,A)", 0.5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

class Builder {
  constructor() { this.p = []; this.uv = []; this.i = []; }
  v(x, y, z, u, w) { this.p.push(x, y, z); this.uv.push(u, w); return this.p.length / 3 - 1; }
  top(x, y, z, fx = x, fz = z) { return this.v(x, y, z, 0.5 + fx / S, 0.5 - fz / S); }
  tri(a, b, c) { this.i.push(a, b, c); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g;
  }
}

const angd = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

export default function make() {
  const parts = [];
  const NSEG = 18;
  const TAU = Math.PI * 2;

  // ---------- rim: chuck wall + rolled curl ----------
  const prof = [
    [0.0300, 0.0020], // a: foot of the countersink
    [0.0308, 0.0046], // b: chuck wall top
    [0.0328, 0.0060], // c: curl, inner top
    [0.0355, 0.0056], // d: curl, outer top
    [0.0370, 0.0030], // e: curl, widest
    [0.0360, 0.0004], // f: curl, underside on the ground
  ];
  const rim = new Builder();
  const grid = [];
  for (let j = 0; j < NSEG; j++) {
    const th = (j / NSEG) * TAU;
    const dent = Math.exp(-Math.pow(angd(th, 1.05) / 0.5, 2));      // crushed in, front right
    const kink = Math.exp(-Math.pow(angd(th, 3.5) / 0.4, 2));       // curl lifted, left rear
    const warp = Math.sin(th * 2 + 1.0);
    const row = [];
    prof.forEach(([r, y], k) => {
      let rr = r, yy = y;
      if (k >= 2) {
        rr -= 0.0030 * dent * (k === 2 ? 0.6 : 1);
        yy -= 0.0016 * dent * (k <= 3 ? 1 : 0.2);
        yy += 0.0012 * kink * (k <= 4 ? 1 : 0.5);
        yy += 0.0003 * warp * (k <= 3 ? 1 : 0);
      }
      const x = rr * Math.cos(th), z = rr * Math.sin(th);
      row.push(rim.top(x, yy, z, r * Math.cos(th), r * Math.sin(th)));
    });
    grid.push(row);
  }
  for (let j = 0; j < NSEG; j++) {
    const j2 = (j + 1) % NSEG;
    for (let k = 0; k < prof.length - 1; k++) {
      const a = grid[j][k], b = grid[j2][k], c = grid[j2][k + 1], d = grid[j][k + 1];
      rim.tri(a, b, c); rim.tri(a, c, d);
    }
  }
  parts.push(rim.geo());

  // ---------- fixed half of the panel (front, z > 0) ----------
  const fix = new Builder();
  const fc = fix.top(0, 0.0012, 0.003); // dished in a little
  const arc = [];
  for (let j = 0; j <= NSEG / 2; j++) {
    const th = (j / NSEG) * TAU;
    const r = R_PANEL;
    arc.push(fix.top(r * Math.cos(th), 0.0020, r * Math.sin(th)));
  }
  for (let j = 0; j < NSEG / 2; j++) fix.tri(fc, arc[j + 1], arc[j]);
  parts.push(fix.geo());

  // ---------- flap (back half, z < 0), bent up on the hinge ----------
  const PHI = (56 * Math.PI) / 180;
  const CURL = (38 * Math.PI) / 180;
  const D1 = 0.015;
  const Y0 = 0.0020;
  // flat (x, d) with d = distance behind the hinge  ->  world
  const flapPos = (x, d) => {
    const d1 = Math.min(d, D1), d2 = Math.max(d - D1, 0);
    const y = Y0 + d1 * Math.sin(PHI) + d2 * Math.sin(PHI + CURL);
    const z = -(d1 * Math.cos(PHI) + d2 * Math.cos(PHI + CURL));
    return [x, y, z];
  };
  const flap = new Builder();
  const fcen = flap.top(...flapPos(0, 0), 0, 0);
  const inner = [], outer = [];
  const jag = [0, 0.0016, -0.0008, 0.0021, -0.0004, 0.0012, 0.0024, -0.001, 0.0014, 0];
  for (let j = 0; j <= NSEG / 2; j++) {
    const th = Math.PI + (j / NSEG) * TAU; // 180..360
    const c = Math.cos(th), s = Math.sin(th);
    const ri = 0.0150;
    const ro = R_PANEL + (j === 0 || j === NSEG / 2 ? 0 : jag[j] - 0.0008);
    const di = -ri * s, do_ = -ro * s;
    inner.push(flap.top(...flapPos(ri * c, di), ri * c, ri * s));
    outer.push(flap.top(...flapPos(ro * c, do_), ro * c, ro * s));
  }
  for (let j = 0; j < NSEG / 2; j++) {
    flap.tri(fcen, inner[j + 1], inner[j]);
    flap.tri(inner[j], inner[j + 1], outer[j + 1]);
    flap.tri(inner[j], outer[j + 1], outer[j]);
  }
  parts.push(flap.geo());

  // ---------- pull tab: lifted off the flap, hinged at the rivet ----------
  const tab = new Builder();
  const nrm = new THREE.Vector3(0, Math.cos(PHI), Math.sin(PHI));  // flap up
  const along = new THREE.Vector3(0, Math.sin(PHI), -Math.cos(PHI)); // away from hinge
  const side = new THREE.Vector3(1, 0, 0);
  const rivet = new THREE.Vector3(...flapPos(0, 0.0105)).addScaledVector(nrm, 0.0014);
  const PSI = (38 * Math.PI) / 180;
  const tdir = along.clone().multiplyScalar(Math.cos(PSI)).addScaledVector(nrm, Math.sin(PSI));
  const tup = nrm.clone().multiplyScalar(Math.cos(PSI)).addScaledVector(along, -Math.sin(PSI));
  const T = (u, w, h = 0) => rivet.clone().addScaledVector(tdir, u).addScaledVector(side, w).addScaledVector(tup, h);
  let tu = 0;
  const tv = (p) => { tu++; return tab.v(p.x, p.y, p.z, 0.02 + (p.x * 0.3 + 0.5) * 0.04, 0.96 + (tu % 5) * 0.004); };
  // nose + shank plate
  const n0 = tv(T(-0.0025, -0.0030)), n1 = tv(T(-0.0025, 0.0030));
  const n2 = tv(T(0.0045, 0.0030)), n3 = tv(T(0.0045, -0.0030));
  tab.tri(n0, n3, n2); tab.tri(n0, n2, n1);
  // ring
  const RC = 0.0125, RO = [0.0082, 0.0072], RI = [0.0052, 0.0041], NR = 8;
  const ro = [], ri = [];
  for (let j = 0; j < NR; j++) {
    const a = (j / NR) * TAU;
    ro.push(tv(T(RC + RO[0] * Math.cos(a), RO[1] * Math.sin(a))));
    ri.push(tv(T(RC + RI[0] * Math.cos(a), RI[1] * Math.sin(a))));
  }
  for (let j = 0; j < NR; j++) {
    const j2 = (j + 1) % NR;
    tab.tri(ro[j], ri[j2], ri[j]);
    tab.tri(ro[j], ro[j2], ri[j2]);
  }
  // rivet head
  const rc = tv(T(0, 0, 0.0014));
  const rr = [];
  for (let j = 0; j < 6; j++) { const a = (j / 6) * TAU; rr.push(tv(T(0.0026 * Math.cos(a), 0.0026 * Math.sin(a), 0.0003))); }
  for (let j = 0; j < 6; j++) tab.tri(rc, rr[(j + 1) % 6], rr[j]);
  parts.push(tab.geo());

  const geo = mergeGeometries(parts, false);
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    metalness: 0.35,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "can-lid";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
