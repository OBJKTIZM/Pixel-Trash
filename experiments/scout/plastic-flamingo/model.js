import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Plastic lawn flamingo, weathered. About 1.1 m tall, ~0.85 m nose to tail.
// +Z is the front, +Y up, origin on the ground under the middle.

const TEX = 1024;
// Atlas regions in UV space (v up). Everything shares one texture.
const REG = {
  body: { u0: 0, v0: 0.5, u1: 0.5, v1: 1 },
  wing: { u0: 0.5, v0: 0.5, u1: 1, v1: 1 },
  bill: { u0: 0, v0: 0.25, u1: 0.25, v1: 0.5 },
  leg: { u0: 0.25, v0: 0.25, u1: 0.5, v1: 0.5 },
  eye: { u0: 0.5, v0: 0.25, u1: 0.75, v1: 0.5 },
};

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

function mapUV(uu, vv, reg) {
  const e = 5 / TEX;
  return [
    reg.u0 + e + uu * (reg.u1 - reg.u0 - 2 * e),
    reg.v0 + e + vv * (reg.v1 - reg.v0 - 2 * e),
  ];
}

// ---------------------------------------------------------------- texture
function makeCanvas(n) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    return c;
  }
  return new OffscreenCanvas(n, n);
}

function rectPx(r) {
  return [r.u0 * TEX, (1 - r.v1) * TEX, (r.u1 - r.u0) * TEX, (r.v1 - r.v0) * TEX];
}

function paintTexture() {
  const c = makeCanvas(TEX);
  const g = c.getContext("2d");
  const R = rng(1987);
  g.fillStyle = "#c9566c";
  g.fillRect(0, 0, TEX, TEX);

  const clip = (reg, fn) => {
    const [x, y, w, h] = rectPx(reg);
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    fn(x, y, w, h);
    g.restore();
  };
  const blob = (x, y, r, col) => {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(x, y, r, r * (0.6 + R() * 0.6), R() * 3, 0, Math.PI * 2);
    g.fill();
  };
  const chip = (x, y, s) => {
    g.fillStyle = "rgba(90,35,55,0.55)";
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = s * (0.6 + R() * 0.7);
      g.lineTo(x + Math.cos(a) * rr * 1.25, y + Math.sin(a) * rr * 1.25);
    }
    g.fill();
    g.fillStyle = "#e6d6c8";
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = s * (0.5 + R() * 0.6);
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.fill();
  };

  // ---- body (pink moulded plastic): u around, v along. top u=.25, belly u=.75
  clip(REG.body, (x, y, w, h) => {
    const gr = g.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, "#e2587d");
    gr.addColorStop(0.14, "#ecaab5");
    gr.addColorStop(0.25, "#f1b9c0");
    gr.addColorStop(0.36, "#e9809a");
    gr.addColorStop(0.5, "#de5a7c");
    gr.addColorStop(0.62, "#c9566e");
    gr.addColorStop(0.75, "#9a6668");
    gr.addColorStop(0.88, "#d65a7a");
    gr.addColorStop(1, "#e2587d");
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    // moulded feather scallops
    const cols = 24;
    const cw = w / cols;
    g.lineWidth = 2;
    for (let r = 0; r < 36; r++) {
      for (let cI = -1; cI <= cols; cI++) {
        const cx = x + cI * cw + (r % 2) * cw * 0.5;
        const cy = y + 10 + r * 14.5;
        g.strokeStyle = "rgba(120,20,55,0.16)";
        g.beginPath();
        g.arc(cx, cy, cw * 0.55, 0.15 * Math.PI, 0.85 * Math.PI);
        g.stroke();
        g.strokeStyle = "rgba(255,210,220,0.12)";
        g.beginPath();
        g.arc(cx, cy + 4, cw * 0.55, 0.2 * Math.PI, 0.8 * Math.PI);
        g.stroke();
      }
    }
    // sun-fade blotches and dark stains
    for (let i = 0; i < 90; i++) blob(x + R() * w, y + R() * h, 12 + R() * 55, "rgba(255,228,230,0.10)");
    for (let i = 0; i < 70; i++) blob(x + R() * w, y + R() * h, 8 + R() * 40, "rgba(70,30,40,0.07)");
    // grime drips, heavier toward the belly
    for (let i = 0; i < 46; i++) {
      const u = 0.45 + R() * 0.55;
      const gx = x + u * w;
      const len = 60 + R() * 260;
      const gy = y + R() * h * 0.8;
      const gg = g.createLinearGradient(0, gy, 0, gy + len);
      gg.addColorStop(0, "rgba(50,38,32,0.30)");
      gg.addColorStop(1, "rgba(50,38,32,0)");
      g.fillStyle = gg;
      g.fillRect(gx, gy, 3 + R() * 9, len);
    }
    // moss / algae on the underside
    for (let i = 0; i < 26; i++) {
      const mx = x + (0.62 + R() * 0.25) * w;
      const my = y + R() * h;
      for (let k = 0; k < 5; k++) blob(mx + (R() - 0.5) * 30, my + (R() - 0.5) * 30, 5 + R() * 14, "rgba(62,88,38,0.2)");
    }
    // chipped paint, bare plastic under it
    for (let i = 0; i < 30; i++) chip(x + R() * w, y + R() * h, 2 + R() * 5);
    // scratches
    g.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const sx = x + R() * w;
      const sy = y + R() * h;
      g.strokeStyle = "rgba(245,225,225,0.35)";
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + (R() - 0.5) * 60, sy + (R() - 0.5) * 60);
      g.stroke();
    }
    // moulding seam: a raised line down both sides (u=0/1 and u=.5)
    const seam = (sx) => {
      g.fillStyle = "rgba(255,200,210,0.35)";
      g.fillRect(sx - 8, y, 4, h);
      g.fillStyle = "rgba(95,20,50,0.32)";
      g.fillRect(sx - 4, y, 8, h);
      g.fillStyle = "rgba(255,200,210,0.25)";
      g.fillRect(sx + 4, y, 4, h);
    };
    seam(x + 5);
    seam(x + w - 5);
    seam(x + w / 2);
  });

  // ---- wing: v runs shoulder -> tip (bottom -> top of the rect)
  clip(REG.wing, (x, y, w, h) => {
    const gr = g.createLinearGradient(0, y + h, 0, y);
    gr.addColorStop(0, "#d8567a");
    gr.addColorStop(0.42, "#d44b72");
    gr.addColorStop(0.5, "#a63a5e");
    gr.addColorStop(0.58, "#3a2630");
    gr.addColorStop(1, "#1d1519");
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    // layered feather rows, scalloped, larger toward the tip
    g.lineWidth = 3;
    for (let r = 0; r < 14; r++) {
      const cy = y + h - 20 - r * (h / 14);
      const cols = 6 + Math.floor(r * 0.6);
      for (let cI = -1; cI <= cols; cI++) {
        const cx = x + (cI + (r % 2) * 0.5) * (w / cols);
        g.strokeStyle = "rgba(60,10,35,0.45)";
        g.beginPath();
        g.arc(cx, cy, (w / cols) * 0.62, 0.1 * Math.PI, 0.9 * Math.PI);
        g.stroke();
        g.strokeStyle = "rgba(255,170,190,0.2)";
        g.beginPath();
        g.arc(cx, cy + 4, (w / cols) * 0.62, 0.15 * Math.PI, 0.85 * Math.PI);
        g.stroke();
      }
    }
    // long flight-feather lines in the dark tip
    for (let i = 0; i < 26; i++) {
      const lx = x + (i / 26) * w + R() * 8;
      g.strokeStyle = "rgba(170,140,150,0.18)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(lx, y);
      g.lineTo(lx + (R() - 0.5) * 12, y + h * 0.3);
      g.stroke();
    }
    for (let i = 0; i < 60; i++) blob(x + R() * w, y + R() * h * 0.8, 10 + R() * 40, "rgba(255,225,230,0.09)");
    for (let i = 0; i < 18; i++) {
      const gx = x + R() * w, gy = y + R() * h * 0.7, len = 80 + R() * 160;
      const gg = g.createLinearGradient(0, gy, 0, gy + len);
      gg.addColorStop(0, "rgba(50,38,32,0.25)");
      gg.addColorStop(1, "rgba(50,38,32,0)");
      g.fillStyle = gg;
      g.fillRect(gx, gy, 3 + R() * 8, len);
    }
    for (let i = 0; i < 16; i++) chip(x + R() * w, y + R() * h * 0.8, 2 + R() * 5);
  });

  // ---- bill: v runs head -> tip (bottom -> top)
  clip(REG.bill, (x, y, w, h) => {
    const gr = g.createLinearGradient(0, y + h, 0, y);
    gr.addColorStop(0, "#f2bcc3");
    gr.addColorStop(0.3, "#eeb0b9");
    gr.addColorStop(0.42, "#a47680");
    gr.addColorStop(0.52, "#1d1516");
    gr.addColorStop(1, "#110c0d");
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 24; i++) blob(x + R() * w, y + R() * h, 5 + R() * 18, "rgba(255,230,230,0.12)");
    // scuffs on the black part
    g.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const sx = x + R() * w, sy = y + R() * h * 0.5;
      g.strokeStyle = "rgba(150,135,132,0.45)";
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + (R() - 0.5) * 30, sy + (R() - 0.5) * 30);
      g.stroke();
    }
    // mouth line along both sides
    g.fillStyle = "rgba(70,25,35,0.65)";
    g.fillRect(x + 3, y, 7, h);
    g.fillRect(x + w - 10, y, 7, h);
    g.fillRect(x + w / 2 - 3, y, 6, h);
  });

  // ---- leg rod: rusty steel
  clip(REG.leg, (x, y, w, h) => {
    g.fillStyle = "#5d5650";
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 160; i++) {
      const rx = x + R() * w, ry = y + R() * h;
      g.fillStyle = R() < 0.5 ? "rgba(110,55,28,0.4)" : "rgba(140,78,38,0.28)";
      g.fillRect(rx, ry, 4 + R() * 20, 10 + R() * 70);
    }
    for (let i = 0; i < 80; i++) {
      g.fillStyle = "rgba(170,165,158,0.28)";
      g.fillRect(x + R() * w, y + R() * h, 2 + R() * 5, 6 + R() * 30);
    }
    for (let i = 0; i < 40; i++) blob(x + R() * w, y + R() * h, 6 + R() * 16, "rgba(95,45,20,0.45)");
  });

  // ---- eye: yellow ring, black pupil
  clip(REG.eye, (x, y, w, h) => {
    g.fillStyle = "#17110f";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#e9c64a";
    g.beginPath();
    g.arc(x + w / 2, y + h / 2, w * 0.46, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#17110f";
    g.beginPath();
    g.arc(x + w / 2, y + h / 2, w * 0.24, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.75)";
    g.beginPath();
    g.arc(x + w * 0.42, y + h * 0.4, w * 0.05, 0, Math.PI * 2);
    g.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- geometry
function radiiAt(keys, t) {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i];
      let k = (t - a[0]) / (b[0] - a[0]);
      k = k * k * (3 - 2 * k);
      return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }
  }
  const l = keys[keys.length - 1];
  return [l[1], l[2]];
}

// Tube along a path. Ring cross-section is an ellipse (rx sideways, ry in the path's normal).
function tube(pts, keys, seg, rad, reg, off = 0) {
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const pos = [], uv = [], idx = [], tans = [];
  const X = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const P = curve.getPointAt(t);
    const T = curve.getTangentAt(t).normalize();
    tans.push(T);
    const [rx, ry] = radiiAt(keys, t);
    const Nn = new THREE.Vector3().crossVectors(T, X).normalize();
    const S = new THREE.Vector3().crossVectors(Nn, T).normalize();
    for (let j = 0; j <= rad; j++) {
      const th = (j / rad) * Math.PI * 2 + off;
      const c = Math.cos(th), s = Math.sin(th);
      pos.push(
        P.x + S.x * rx * c + Nn.x * ry * s,
        P.y + S.y * rx * c + Nn.y * ry * s,
        P.z + S.z * rx * c + Nn.z * ry * s
      );
      uv.push(...mapUV(j / rad, t, reg));
    }
  }
  for (let i = 0; i < seg; i++) {
    for (let j = 0; j < rad; j++) {
      const a = i * (rad + 1) + j, b = a + rad + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const [rx, ry] = radiiAt(keys, i / seg);
    if (rx < 1e-5 && ry < 1e-5) {
      // pointed end: normal along the path
      const d = i === 0 ? -1 : 1;
      for (let j = 0; j <= rad; j++) n.setXYZ(i * (rad + 1) + j, tans[i].x * d, tans[i].y * d, tans[i].z * d);
    } else {
      // average the duplicated seam column
      const a = i * (rad + 1), b = a + rad;
      v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, v.x, v.y, v.z);
      n.setXYZ(b, v.x, v.y, v.z);
    }
  }
  return geo;
}

function ball(r, sx, sy, sz, wseg, hseg, reg, planar) {
  const g = new THREE.SphereGeometry(r, wseg, hseg);
  const uv = g.attributes.uv;
  const p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    if (planar) {
      // face-on projection (looking along x), used for the eye disc
      const [a, b] = mapUV(0.5 + p.getZ(i) / (2 * r), 0.5 + p.getY(i) / (2 * r), reg);
      uv.setXY(i, a, b);
    } else {
      const [a, b] = mapUV(uv.getX(i), uv.getY(i), reg);
      uv.setXY(i, a, b);
    }
  }
  g.scale(sx, sy, sz);
  return g;
}

// webbed foot, flat on the ground, toes toward +Z
function foot(scale = 1) {
  const sh = new THREE.Shape();
  const P = [
    [-0.012, -0.014], [0.012, -0.014], [0.062, 0.09], [0.034, 0.078],
    [0.0, 0.13], [-0.034, 0.078], [-0.062, 0.09],
  ];
  P.forEach(([x, y], i) => (i ? sh.lineTo(x * scale, y * scale) : sh.moveTo(x * scale, y * scale)));
  sh.closePath();
  const d = 0.009;
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, steps: 1 });
  g.rotateX(Math.PI / 2); // shape y -> +z, thickness downward
  g.translate(0, d, 0);
  const uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const [a, b] = mapUV(0.62 + (p.getX(i) + 0.07) * 1.6, 0.15 + p.getZ(i) * 3, REG.body);
    uv.setXY(i, a, b);
  }
  return g;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default function make() {
  const parts = [];

  // ---- body, tail tip up at the back, chest at the front
  parts.push(
    tube(
      [V(0, 0.64, -0.49), V(0, 0.575, -0.33), V(0, 0.54, -0.17), V(0, 0.54, 0.0), V(0, 0.565, 0.13), V(0, 0.6, 0.22), V(0, 0.635, 0.27)],
      [
        [0, 0, 0],
        [0.09, 0.016, 0.02],
        [0.3, 0.085, 0.1],
        [0.5, 0.125, 0.15],
        [0.74, 0.122, 0.15],
        [0.92, 0.09, 0.105],
        [1, 0, 0],
      ],
      12, 14, REG.body
    )
  );

  // ---- neck: an S curve
  parts.push(
    tube(
      [V(0, 0.6, 0.16), V(0, 0.69, 0.29), V(0, 0.83, 0.31), V(0, 0.95, 0.22), V(0, 1.045, 0.205), V(0, 1.075, 0.225)],
      [
        [0, 0.052, 0.052],
        [0.25, 0.034, 0.036],
        [0.6, 0.022, 0.022],
        [0.85, 0.021, 0.021],
        [1, 0.024, 0.024],
      ],
      15, 8, REG.body
    )
  );

  // ---- head
  const hg = ball(0.04, 0.88, 0.95, 1.12, 8, 6, REG.body, false);
  hg.translate(0, 1.07, 0.235);
  parts.push(hg);

  // ---- bill, bent down, black tip
  parts.push(
    tube(
      [V(0, 1.068, 0.26), V(0, 1.064, 0.32), V(0, 1.042, 0.368), V(0, 1.0, 0.4)],
      [
        [0, 0.021, 0.022],
        [0.3, 0.022, 0.02],
        [0.65, 0.016, 0.014],
        [0.92, 0.008, 0.007],
        [1, 0.0035, 0.0035],
      ],
      6, 6, REG.bill, Math.PI / 6 * 0
    )
  );

  // ---- eyes
  for (const sx of [1, -1]) {
    const e = ball(0.015, 0.4, 1, 1, 6, 4, REG.eye, true);
    e.translate(sx * 0.034, 1.08, 0.245);
    if (sx < 0) {
      // face the other way: flip the projection and the mesh
      e.scale(1, 1, 1);
    }
    parts.push(e);
  }

  // ---- wings folded along the sides, black flight feathers at the tips
  for (const sx of [1, -1]) {
    parts.push(
      tube(
        [V(sx * 0.082, 0.645, 0.15), V(sx * 0.1, 0.605, -0.04), V(sx * 0.075, 0.565, -0.22), V(sx * 0.04, 0.56, -0.44)],
        [
          [0, 0, 0],
          [0.12, 0.018, 0.05],
          [0.4, 0.026, 0.075],
          [0.75, 0.017, 0.042],
          [1, 0.003, 0.004],
        ],
        8, 8, REG.wing, Math.PI / 2
      )
    );
  }

  // ---- standing leg: rusty rod, slight backward knee, planted foot
  const lx = 0.02;
  parts.push(tube([V(lx, 0.004, 0.0), V(lx, 0.29, -0.025)], [[0, 0.0105, 0.0105], [1, 0.0095, 0.0095]], 2, 6, REG.leg));
  parts.push(tube([V(lx, 0.29, -0.025), V(lx + 0.0, 0.47, 0.03)], [[0, 0.0095, 0.0095], [1, 0.0095, 0.0095]], 2, 6, REG.leg));
  const knee = ball(0.016, 1, 1, 1, 6, 4, REG.leg, false);
  knee.translate(lx, 0.29, -0.028);
  parts.push(knee);
  const f1 = foot(1.3);
  f1.translate(lx, 0, -0.012);
  parts.push(f1);

  // ---- raised leg: folded up, foot hanging loose, bent rod
  const rx = -0.048;
  parts.push(tube([V(rx, 0.47, 0.0), V(rx, 0.325, 0.105)], [[0, 0.0095, 0.0095], [1, 0.0095, 0.0095]], 2, 6, REG.leg));
  parts.push(tube([V(rx, 0.325, 0.105), V(rx, 0.405, -0.115)], [[0, 0.0095, 0.0095], [1, 0.0095, 0.0095]], 2, 6, REG.leg));
  const knee2 = ball(0.016, 1, 1, 1, 6, 4, REG.leg, false);
  knee2.translate(rx, 0.325, 0.105);
  parts.push(knee2);
  const f2 = foot(1.1);
  f2.rotateY(Math.PI);
  f2.rotateX(-0.85);
  f2.translate(rx, 0.402, -0.113);
  parts.push(f2);

  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of flat) {
    if (!g.attributes.normal) g.computeVertexNormals();
  }
  const geo = mergeGeometries(flat, false);

  const mat = new THREE.MeshStandardMaterial({
    map: paintTexture(),
    roughness: 0.58,
    metalness: 0.0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "plastic_flamingo";
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.name = "plastic-flamingo";
  group.add(mesh);
  return group;
}
