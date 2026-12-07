import * as THREE from "three";

// Weathered road cone, ~0.72 m tall, square black base with a broken corner,
// leaning, dented, two raised reflective sleeves, hole in the tip.

const N = 24; // points per ring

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

// ---------- texture -------------------------------------------------------
// Canvas 1024: top 768 rows = cone body (v 0.25..1), bottom 256 rows = base/dark (v 0..0.25)
const BODY_Y0 = 0.044, BODY_Y1 = 0.70;
const bodyV = (y) => 0.25 + 0.75 * Math.min(1, Math.max(0, (y - BODY_Y0) / (BODY_Y1 - BODY_Y0)));
const canvasY = (y) => (1 - bodyV(y)) * 1024;
const BANDS = [[0.30, 0.42], [0.51, 0.60]];

function makeTexture() {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const g = c.getContext("2d");
  const R = rng(7);

  const wrap = (fn) => { for (const o of [-S, 0, S]) { g.save(); g.translate(o, 0); fn(); g.restore(); } };

  // --- body: orange, bleached at top, dirty at bottom
  let grad = g.createLinearGradient(0, 0, 0, 768);
  grad.addColorStop(0, "#e58233");
  grad.addColorStop(0.5, "#dc5f1a");
  grad.addColorStop(1, "#b9460f");
  g.fillStyle = grad; g.fillRect(0, 0, S, 768);

  // faint broad mottling
  for (let i = 0; i < 90; i++) {
    const x = R() * S, y = R() * 768, r = 30 + R() * 80;
    const light = R() < 0.5;
    wrap(() => {
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, light ? "rgba(255,190,110,0.10)" : "rgba(80,30,5,0.10)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
    });
  }

  // reflective sleeves
  for (const [y0, y1] of BANDS) {
    const a = canvasY(y1), b = canvasY(y0);
    const bg = g.createLinearGradient(0, a, 0, b);
    bg.addColorStop(0, "#dedacb");
    bg.addColorStop(1, "#b9b4a2");
    g.fillStyle = bg; g.fillRect(0, a, S, b - a);
    // dark seam lines at sleeve edges
    g.fillStyle = "rgba(60,50,35,0.45)";
    g.fillRect(0, a - 1, S, 3); g.fillRect(0, b - 1, S, 3);
    // sleeve overlap seam on the back
    g.fillStyle = "rgba(70,60,45,0.5)"; g.fillRect(8, a, 3, b - a);
    // grain
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = R() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(90,80,60,0.12)";
      g.fillRect(R() * S, a + R() * (b - a), 2, 2);
    }
  }

  // speckle noise over body
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = R() < 0.5 ? "rgba(255,230,190,0.07)" : "rgba(40,20,5,0.09)";
    g.fillRect(R() * S, R() * 768, 1 + R() * 3, 1 + R() * 3);
  }

  // road-grime gradient at the foot
  grad = g.createLinearGradient(0, 480, 0, 768);
  grad.addColorStop(0, "rgba(50,35,20,0)");
  grad.addColorStop(1, "rgba(40,28,16,0.9)");
  g.fillStyle = grad; g.fillRect(0, 480, S, 288);

  // downward dirt streaks
  for (let i = 0; i < 70; i++) {
    const x = R() * S, y = 150 + R() * 560, len = 20 + R() * 110;
    wrap(() => {
      const sg = g.createLinearGradient(0, y, 0, y + len);
      sg.addColorStop(0, "rgba(45,30,15,0.0)");
      sg.addColorStop(0.3, "rgba(45,30,15,0.22)");
      sg.addColorStop(1, "rgba(45,30,15,0)");
      g.fillStyle = sg; g.fillRect(x, y, 2 + R() * 4, len);
    });
  }

  // tyre smear across the front
  wrap(() => {
    g.strokeStyle = "rgba(20,18,16,0.28)";
    for (let k = 0; k < 3; k++) {
      g.lineWidth = 16 + k * 8;
      g.beginPath();
      g.moveTo(380, 520 + k * 14);
      g.bezierCurveTo(470, 480 + k * 10, 560, 560 + k * 8, 660, 500 + k * 12);
      g.stroke();
    }
  });

  // paint chips down to pale primer / bare plastic
  for (let i = 0; i < 16; i++) {
    const x = R() * S, y = 40 + R() * 700, r = 5 + R() * 16;
    wrap(() => {
      g.fillStyle = "rgba(60,35,15,0.55)";
      g.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * 6.283, rr = r * (0.6 + R() * 0.6);
        g.lineTo(x + Math.cos(a) * (rr + 1.5), y + Math.sin(a) * (rr + 1.5) * 0.7);
      }
      g.fill();
      g.fillStyle = "#e9c9a0";
      g.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * 6.283, rr = r * (0.55 + R() * 0.5);
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7);
      }
      g.fill();
    });
  }

  // scratches
  for (let i = 0; i < 120; i++) {
    const x = R() * S, y = R() * 760, l = 10 + R() * 50, a = R() * 3.14;
    wrap(() => {
      g.strokeStyle = R() < 0.6 ? "rgba(240,215,180,0.4)" : "rgba(30,15,5,0.35)";
      g.lineWidth = 1 + R() * 1.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    });
  }

  // --- base / dark region (canvas rows 768..1024)
  g.fillStyle = "#2b2a28"; g.fillRect(0, 768, S, 256);
  grad = g.createLinearGradient(0, 768, 0, 1024);
  grad.addColorStop(0, "rgba(110,95,75,0.45)");
  grad.addColorStop(0.35, "rgba(50,45,38,0.1)");
  grad.addColorStop(0.85, "rgba(0,0,0,0.25)");
  grad.addColorStop(1, "rgba(0,0,0,0.7)");
  g.fillStyle = grad; g.fillRect(0, 768, S, 256);
  for (let i = 0; i < 7000; i++) {
    g.fillStyle = R() < 0.5 ? "rgba(170,160,140,0.10)" : "rgba(0,0,0,0.18)";
    g.fillRect(R() * S, 768 + R() * 256, 1 + R() * 3, 1 + R() * 2);
  }
  // orange paint transfer, scuffs, dried mud
  for (let i = 0; i < 40; i++) {
    const x = R() * S, y = 790 + R() * 160, l = 15 + R() * 60;
    wrap(() => {
      g.strokeStyle = R() < 0.5 ? "rgba(215,95,30,0.5)" : "rgba(190,185,170,0.4)";
      g.lineWidth = 2 + R() * 4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (R() - 0.5) * 8); g.stroke();
    });
  }
  // faded white stencil bar on the front of the base (u = 0.5)
  g.fillStyle = "rgba(205,200,180,0.7)"; g.fillRect(450, 906, 124, 44);
  g.fillStyle = "#2b2a28"; g.fillRect(468, 916, 14, 24); g.fillRect(498, 912, 8, 30); g.fillRect(528, 916, 22, 10);
  for (let i = 0; i < 400; i++) {
    g.fillStyle = "rgba(30,28,25,0.6)";
    g.fillRect(450 + R() * 124, 906 + R() * 44, 2 + R() * 4, 2 + R() * 3);
  }
  // hole / underside: very dark
  g.fillStyle = "#0e0d0c"; g.fillRect(0, 985, S, 39);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry helpers ---------------------------------------------
function ringPoints(h, r) {
  const pts = [];
  const per = N / 4;
  for (let j = 0; j < N; j++) {
    const phi = -Math.PI + ((j + 0.5) / per) * (Math.PI / 2);
    const s = Math.sin(phi), co = Math.cos(phi);
    const sx = Math.sign(s), sz = Math.sign(co);
    pts.push([sx * (h - r) + r * s, sz * (h - r) + r * co, (j * 360 / N + 360 / N / 2) / 360]);
  }
  return pts;
}

// rings: {y, h, r, v, cx, cz}; h==r gives a circle
function loft(rings, post) {
  const pos = [], uv = [], idx = [];
  rings.forEach((rg) => {
    const pts = ringPoints(rg.h, rg.r);
    for (let j = 0; j <= N; j++) {
      const p = pts[j % N];
      pos.push(p[0] + (rg.cx || 0), rg.y, p[1] + (rg.cz || 0));
      uv.push(p[2] + (j === N ? 1 : 0), rg.v);
    }
  });
  const W = N + 1;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < N; j++) {
      const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  if (post) post(geo, rings);
  geo.computeVertexNormals();
  return geo;
}

function cap(y, r, v, up, cx = 0, cz = 0, post) {
  const pts = ringPoints(r, r);
  const pos = [cx, y, cz], uv = [0.5, v], idx = [];
  for (let j = 0; j <= N; j++) {
    const p = pts[j % N];
    pos.push(p[0] + cx, y, p[1] + cz); uv.push(0.5, v);
  }
  for (let j = 0; j < N; j++) up ? idx.push(0, j + 2, j + 1) : idx.push(0, j + 1, j + 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  if (post) post(geo);
  geo.computeVertexNormals();
  return geo;
}

// lean: the whole cone is bent a little, tip toward +X / slightly back
const lean = (y) => {
  const s = Math.max(0, (y - BODY_Y0) / (BODY_Y1 - BODY_Y0));
  const k = Math.pow(s, 1.6);
  return [0.045 * k, -0.015 * k];
};
const radius = (y) => 0.14 - 0.16875 * (y - 0.06);

// broken front-right corner of the base
function chip(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const lim = 0.27 - 0.012 * Math.sin(x * 90 + z * 60);
    if (x + z > lim) {
      const d = (x + z - lim) / 2;
      p.setX(i, x - d); p.setZ(i, z - d);
    }
  }
}

// dent in the cone wall
function dent(geo) {
  const p = geo.attributes.position;
  const y0 = 0.2, phi0 = 0.5;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const [cx, cz] = lean(y);
    const dx = p.getX(i) - cx, dz = p.getZ(i) - cz;
    const rr = Math.hypot(dx, dz);
    if (rr < 1e-5) continue;
    let dphi = Math.atan2(dx, dz) - phi0;
    dphi = Math.atan2(Math.sin(dphi), Math.cos(dphi));
    const d = Math.hypot(rr * dphi, y - y0);
    const depth = 0.042 * Math.exp(-Math.pow(d / 0.075, 2));
    p.setX(i, p.getX(i) - (dx / rr) * depth);
    p.setZ(i, p.getZ(i) - (dz / rr) * depth);
  }
}

export default function make() {
  const group = new THREE.Group();
  group.name = "traffic-cone";

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.78, metalness: 0.0,
  });

  const parts = [];
  // base
  parts.push(loft([
    { y: 0, h: 0.19, r: 0.045, v: 0.05 },
    { y: 0.006, h: 0.2, r: 0.045, v: 0.07 },
    { y: 0.03, h: 0.2, r: 0.045, v: 0.11 },
  ], chip));
  parts.push(loft([
    { y: 0.03, h: 0.2, r: 0.045, v: 0.12 },
    { y: 0.04, h: 0.186, r: 0.05, v: 0.14 },
  ], chip));
  parts.push(loft([
    { y: 0.04, h: 0.186, r: 0.05, v: 0.15 },
    { y: 0.044, h: 0.143, r: 0.143, v: 0.23 },
  ], chip));
  parts.push(cap(0, 0.15, 0.02, false, 0, 0, chip));

  // body
  const bodyYs = [0.044, 0.09, 0.14, 0.18, 0.22, 0.26, 0.298, 0.302, 0.418, 0.422, 0.47, 0.508, 0.512, 0.598, 0.602, 0.65, 0.70];
  const raised = (y) => BANDS.some(([a, b]) => y > a + 0.001 && y < b - 0.001) ? 0.0045 : 0;
  const body = bodyYs.map((y) => {
    const r = radius(y) + raised(y);
    const [cx, cz] = lean(y);
    return { y, h: r, r, v: bodyV(y), cx, cz };
  });
  parts.push(loft(body, dent));

  // tip with hole
  const mk = (y, r, v) => { const [cx, cz] = lean(y); return { y, h: r, r, v, cx, cz }; };
  parts.push(loft([
    mk(0.70, 0.032, 1), mk(0.711, 0.031, 1), mk(0.7165, 0.021, 1), mk(0.7165, 0.013, 1),
  ]));
  parts.push(loft([mk(0.7165, 0.013, 0.02), mk(0.69, 0.012, 0.02)]));
  const [tx, tz] = lean(0.69);
  parts.push(cap(0.69, 0.012, 0.02, true, tx, tz));

  for (const geo of parts) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
