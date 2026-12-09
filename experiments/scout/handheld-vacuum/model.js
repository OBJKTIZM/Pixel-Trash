import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Zones on the 1024 canvas (x, y, w, h in px)
const Z = {
  motor: [0, 0, 512, 512],
  cup: [512, 0, 512, 512],
  dark: [0, 512, 256, 256],
  grip: [256, 512, 256, 256],
  chrome: [512, 512, 256, 256],
  accent: [768, 512, 256, 256],
  nozzle: [0, 768, 512, 256],
  handle: [512, 768, 512, 256],
};

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const S = 1024;
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(S, S);
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const R = rng(7);
  const zone = (k, fn) => {
    const [x, y, w, h] = Z[k];
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y);
    fn(w, h); g.restore();
  };
  const dabs = (w, h, n, cols, rmin, rmax, a) => {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = a * (0.4 + R() * 0.6);
      g.fillStyle = cols[(R() * cols.length) | 0];
      const r = rmin + R() * (rmax - rmin);
      g.beginPath(); g.ellipse(R() * w, R() * h, r, r * (0.5 + R()), R() * 3, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  };
  const cream = (w, h, base) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    dabs(w, h, 260, ["#e0d5b6", "#b4a67f", "#c4b690"], 3, 18, 0.12);
    // dirt streaks along the length
    for (let i = 0; i < 18; i++) {
      const x = R() * w, y = R() * h * 0.7, l = 30 + R() * 120;
      const gr = g.createLinearGradient(0, y, 0, y + l);
      gr.addColorStop(0, "rgba(90,78,50,0.22)"); gr.addColorStop(1, "rgba(90,78,50,0)");
      g.fillStyle = gr; g.fillRect(x, y, 3 + R() * 6, l);
    }
    // scuffs
    g.strokeStyle = "rgba(70,62,45,0.35)"; g.lineWidth = 1.5;
    for (let i = 0; i < 25; i++) {
      const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + R() * 25, y + (R() - 0.5) * 8); g.stroke();
    }
  };
  zone("motor", (w, h) => {
    cream(w, h, "#cdbf9c");
    // faded teal band round the motor housing
    g.fillStyle = "#6f9792"; g.fillRect(0, h * 0.42, w, h * 0.09);
    dabs(w, h, 80, ["#cdbf9c", "#4e6e6a"], 3, 10, 0.25);
    g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(0, h * 0.42, w, 2);
  });
  zone("nozzle", (w, h) => {
    cream(w, h, "#d0c2a0");
    // dust-darkened tip end (bottom of the zone = tip direction is t=0 -> top)
    const gr = g.createLinearGradient(0, 0, 0, h * 0.4);
    gr.addColorStop(0, "rgba(60,54,44,0.55)"); gr.addColorStop(1, "rgba(60,54,44,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.4);
  });
  zone("handle", (w, h) => {
    cream(w, h, "#cbbd9a");
    g.fillStyle = "rgba(235,225,195,0.35)"; g.fillRect(0, h * 0.35, w, h * 0.2);
  });
  zone("cup", (w, h) => {
    g.fillStyle = "#b7bfbb"; g.fillRect(0, 0, w, h);
    // packed grey fluff seen through the plastic
    dabs(w, h, 700, ["#8a8984", "#a09e98", "#6f6e6a", "#bdbab2", "#7b7a76"], 6, 30, 0.55);
    dabs(w, h, 300, ["#5e5d5a", "#d0ccc2"], 2, 8, 0.45);
    // clearer band along the top (u 0.18..0.32), fluff thinner
    g.fillStyle = "rgba(196,210,210,0.75)"; g.fillRect(w * 0.18, 0, w * 0.14, h);
    dabs(w * 0.14, h, 40, ["#9a9892"], 4, 12, 0.3);
    // cracks
    const crack = (x, y, dx, dy, n, wd) => {
      g.lineJoin = "round";
      const pts = [[x, y]];
      for (let i = 0; i < n; i++) { x += dx + (R() - 0.5) * 22; y += dy + (R() - 0.5) * 14; pts.push([x, y]); }
      for (const [col, lw] of [["rgba(235,238,235,0.7)", wd + 2.5], ["#2b2c2c", wd]]) {
        g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
        pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
      }
      return pts;
    };
    const p1 = crack(w * 0.06, 20, 5, 36, 12, 3);
    crack(p1[5][0], p1[5][1], 14, 12, 6, 2.2);
    crack(p1[8][0], p1[8][1], -14, 14, 5, 2);
    crack(w * 0.97, h * 0.4, -6, 30, 7, 2.4);
    // grimy rim at both ends
    for (const [a, b] of [[0, 0.06], [0.94, 1]]) { g.fillStyle = "rgba(50,48,44,0.35)"; g.fillRect(0, h * a, w, h * (b - a)); }
  });
  zone("dark", (w, h) => {
    g.fillStyle = "#4b4c4b"; g.fillRect(0, 0, w, h);
    dabs(w, h, 120, ["#5e5f5d", "#383938"], 3, 12, 0.3);
    g.strokeStyle = "rgba(170,170,160,0.3)"; g.lineWidth = 1.2;
    for (let i = 0; i < 18; i++) { const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + R() * 18, y + 3); g.stroke(); }
  });
  zone("grip", (w, h) => {
    g.fillStyle = "#3d3e3d"; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 14) { g.fillStyle = "#2a2a2a"; g.fillRect(0, y, w, 5); g.fillStyle = "#59595a"; g.fillRect(0, y + 6, w, 2); }
    dabs(w, h, 100, ["#6e6e68"], 4, 14, 0.18);
  });
  zone("chrome", (w, h) => {
    g.fillStyle = "#a8a9a5"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = R() < 0.5 ? "rgba(255,255,255,0.18)" : "rgba(60,60,58,0.18)"; g.fillRect(0, R() * h, w, 1 + R() * 2); }
    dabs(w, h, 160, ["#6b5640", "#8a735a"], 1, 5, 0.3);
  });
  zone("accent", (w, h) => {
    g.fillStyle = "#c68e5c"; g.fillRect(0, 0, w, h);
    dabs(w, h, 80, ["#a97650", "#dbb088"], 3, 14, 0.3);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const sgn = (v) => (v < 0 ? -1 : 1);

// rings: array of arrays of THREE.Vector3 (n points each, ring wraps).
// Builds a lofted skin with a UV rect and optional end caps.
function skin(rings, zoneKey, caps = {}) {
  const n = rings[0].length, m = rings.length;
  const [zx, zy, zw, zh] = Z[zoneKey];
  const pad = 5;
  const pos = [], uv = [], idx = [];
  let total = 0; const cum = [0];
  for (let i = 1; i < m; i++) {
    const a = rings[i - 1].reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / n);
    const b = rings[i].reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / n);
    total += a.distanceTo(b); cum.push(total);
  }
  for (let i = 0; i < m; i++) {
    for (let k = 0; k <= n; k++) {
      const p = rings[i][k % n]; pos.push(p.x, p.y, p.z);
      const px = zx + pad + (k / n) * (zw - 2 * pad), py = zy + pad + (cum[i] / total) * (zh - 2 * pad);
      uv.push(px / 1024, 1 - py / 1024);
    }
  }
  const W = n + 1;
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) {
    const a = i * W + k, b = a + 1, c = a + W + 1, d = a + W;
    idx.push(a, d, b, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  // check outward orientation with first quad
  const P = geo.attributes.position;
  const v = (j) => new THREE.Vector3().fromBufferAttribute(P, j);
  const c0 = rings[0].reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / n);
  const tri = new THREE.Triangle(v(idx[0]), v(idx[1]), v(idx[2])), nn = new THREE.Vector3();
  tri.getNormal(nn);
  if (nn.dot(v(idx[0]).sub(c0)) < 0) {
    for (let t = 0; t < idx.length; t += 3) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; }
    geo.setIndex(idx);
  }
  geo.computeVertexNormals();
  // weld normals across the uv seam
  const N = geo.attributes.normal;
  for (let i = 0; i < m; i++) {
    const a = i * W, b = i * W + n;
    const s = new THREE.Vector3().fromBufferAttribute(N, a).add(new THREE.Vector3().fromBufferAttribute(N, b)).normalize();
    N.setXYZ(a, s.x, s.y, s.z); N.setXYZ(b, s.x, s.y, s.z);
  }
  const parts = [geo.toNonIndexed()];
  const capGeo = (ring, outward, ck) => {
    const cc = ring.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / n);
    const [cx, cy, cw, ch] = Z[ck];
    const u = (cx + cw / 2) / 1024, vv = 1 - (cy + ch / 2) / 1024;
    const ps = [];
    for (let k = 0; k < n; k++) {
      const a = ring[k], b = ring[(k + 1) % n];
      const t = new THREE.Triangle(cc, a, b), nr = new THREE.Vector3(); t.getNormal(nr);
      if (nr.dot(outward) >= 0) ps.push(cc, a, b); else ps.push(cc, b, a);
    }
    const g2 = new THREE.BufferGeometry().setFromPoints(ps);
    const nrm = [], uvs = [];
    for (let i = 0; i < ps.length; i++) { nrm.push(outward.x, outward.y, outward.z); uvs.push(u, vv); }
    g2.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g2.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    return g2;
  };
  const dirS = rings[0].reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / n)
    .sub(rings[1].reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / n)).normalize();
  const dirE = rings[m - 1].reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / n)
    .sub(rings[m - 2].reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / n)).normalize();
  if (caps.start) parts.push(capGeo(rings[0], dirS, caps.start));
  if (caps.end) parts.push(capGeo(rings[m - 1], dirE, caps.end));
  return parts;
}

// Superellipse section along z.
function secRing(s, n = 12) {
  const p = s.p || 3, e = 2 / p, pts = [];
  for (let k = 0; k < n; k++) {
    const a = (2 * Math.PI * k) / n, c = Math.cos(a), sn = Math.sin(a);
    const x = sgn(c) * Math.pow(Math.abs(c), e) * s.w / 2;
    const y = s.cy + sgn(sn) * Math.pow(Math.abs(sn), e) * s.h / 2;
    pts.push(new THREE.Vector3(x, y, s.z + ((s.dz && s.dz[k]) || 0)));
  }
  return pts;
}
const sections = (list) => list.map((s) => secRing(s));

function catmull(pts, per) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((d) => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out; // [y, z]
}

function handleRings(path, width, thick, n = 10) {
  return path.map((c, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    let ty = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(ty, tz); ty /= l; tz /= l;
    const my = tz, mz = -ty; // in-plane normal
    const pts = [];
    for (let k = 0; k < n; k++) {
      const an = (2 * Math.PI * k) / n, cc = Math.cos(an), ss = Math.sin(an);
      const lx = sgn(cc) * Math.pow(Math.abs(cc), 0.7) * width / 2;
      const ly = sgn(ss) * Math.pow(Math.abs(ss), 0.7) * thick / 2;
      pts.push(new THREE.Vector3(lx, c[0] + my * ly, c[1] + mz * ly));
    }
    return pts;
  });
}

function box(w, h, d, x, y, z, zoneKey) {
  const g = new THREE.BoxGeometry(w, h, d);
  const [zx, zy, zw, zh] = Z[zoneKey];
  const u = (zx + zw / 2) / 1024, v = 1 - (zy + zh / 2) / 1024;
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v);
  g.translate(x, y, z);
  return g.toNonIndexed();
}

export default function make() {
  const S = 0.001; // mm -> m
  const parts = [];

  // nozzle tip: chipped corner on the +x side
  const nozzle = [
    { z: 200, w: 62, h: 22, cy: 41, p: 4, dz: { 0: -9, 1: -5, 11: -6 } },
    { z: 186, w: 66, h: 27, cy: 42, p: 3.6 },
    { z: 162, w: 76, h: 39, cy: 44 },
    { z: 142, w: 90, h: 62, cy: 41 },
    { z: 128, w: 98, h: 80, cy: 40 },
  ];
  parts.push(...skin(sections(nozzle), "nozzle", { start: "dark" }));
  // dust cup
  const cup = [
    { z: 128, w: 98, h: 80, cy: 40 },
    { z: 118, w: 104, h: 90, cy: 45 },
    { z: 76, w: 106, h: 92, cy: 46 },
    { z: 42, w: 104, h: 90, cy: 45 },
  ];
  parts.push(...skin(sections(cup), "cup"));
  // chrome collar between cup and motor
  const ring = [
    { z: 42, w: 111, h: 96, cy: 48 },
    { z: 29, w: 111, h: 96, cy: 48 },
  ];
  parts.push(...skin(sections(ring), "chrome", { start: "chrome" }));
  // motor housing
  const motor = [
    { z: 29, w: 112, h: 98, cy: 49 },
    { z: -10, w: 114, h: 101, cy: 50.5 },
    { z: -60, w: 108, h: 95, cy: 47.5 },
    { z: -110, w: 94, h: 80, cy: 40 },
  ];
  parts.push(...skin(sections(motor), "motor"));
  // battery pack, one run on from the motor
  const batt = [
    { z: -110, w: 94, h: 80, cy: 40 },
    { z: -128, w: 82, h: 74, cy: 37 },
    { z: -200, w: 74, h: 68, cy: 34 },
  ];
  parts.push(...skin(sections(batt), "dark", { end: "dark" }));

  // handle: a loop rising off the back, hand's gap beneath
  const pts = [[84, -30], [128, -40], [158, -62], [167, -92], [167, -150], [158, -170], [128, -180], [68, -182]];
  const path = catmull(pts, 3);
  parts.push(...skin(handleRings(path, 38, 25), "handle"));
  // rubber grip sleeve over the top bar
  const gp = catmull([[158, -62], [167, -92], [167, -150], [158, -170]], 2);
  parts.push(...skin(handleRings(gp, 41, 28), "grip", { start: "grip", end: "grip" }));

  // power button, cup latch, vent slots
  parts.push(box(18, 5, 20, 0, 102, 6, "accent"));
  parts.push(box(18, 6, 22, 0, 92, 58, "chrome"));
  for (const sx of [-1, 1]) for (const zz of [-24, -36, -48]) parts.push(box(3, 30, 5, sx * 56.5, 52, zz, "dark"));

  const geo = mergeGeometries(parts, false);
  geo.scale(S, S, S);
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.72, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(mesh);
  group.name = "handheld vacuum";
  return group;
}
