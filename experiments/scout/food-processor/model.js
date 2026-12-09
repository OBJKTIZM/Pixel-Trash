import * as THREE from "three";

// Food processor, found junk. Metres, Y up, front +Z.
// Base 200 x 250 x 150 mm; bowl 180 mm across; 380 mm to the top of the feed tube.

const SIDES = 12;
const CZ = -0.02; // bowl, lid and stem centre (a little behind the middle of the base)
const SZ = 1024;
const REG = {
  body: [0, 0, 512, 512],
  bowl: [512, 0, 512, 512],
  lid: [0, 512, 512, 512],
  panel: [512, 512, 300, 125],
  metal: [512, 660, 100, 100],
  dark: [640, 660, 100, 100],
};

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

function rect(n, inset = 3) {
  const [x, y, w, h] = REG[n];
  return { u0: (x + inset) / SZ, u1: (x + w - inset) / SZ, v0: 1 - (y + h - inset) / SZ, v1: 1 - (y + inset) / SZ };
}
function place(n, u, v) {
  const r = rect(n);
  return [r.u0 + (r.u1 - r.u0) * u, r.v0 + (r.v1 - r.v0) * v];
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = SZ;
  const g = c.getContext("2d");
  const R = rng(11);
  const region = (n, fn) => {
    const [x, y, w, h] = REG[n];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    fn(w, h);
    g.restore();
  };
  const blob = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},1)`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.globalAlpha = a;
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    g.globalAlpha = 1;
  };
  const dots = (w, h, n, rgb, a, ymin = 0) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${rgb},${a * (0.4 + R())})`;
      g.fillRect(R() * w, ymin + R() * (h - ymin), 1 + R() * 2, 1 + R() * 2);
    }
  };

  // body: yellowed, grimy near the ground
  region("body", (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#b9b097");
    gr.addColorStop(0.7, "#b6ad93");
    gr.addColorStop(0.78, "#b0a584");
    gr.addColorStop(1, "#6f6248");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
      const x = R() * w, y = h * 0.7 + R() * h * 0.3, l = 10 + R() * 70;
      g.strokeStyle = `rgba(90,70,40,${0.05 + R() * 0.1})`;
      g.lineWidth = 1 + R() * 2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y + l); g.stroke();
    }
    for (let i = 0; i < 22; i++) blob(R() * w, h * (0.74 + R() * 0.24), 8 + R() * 26, "105,78,45", 0.25);
    for (let i = 0; i < 7; i++) blob(R() * w, h * (0.76 + R() * 0.1), 4 + R() * 7, "120,50,30", 0.4);
    dots(w, h, 2200, "70,55,35", 0.18, h * 0.5);
    // scuffs
    for (let i = 0; i < 30; i++) {
      g.strokeStyle = "rgba(60,50,35,0.25)";
      g.lineWidth = 1;
      const x = R() * w, y = h * (0.74 + R() * 0.25);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + R() * 30, y + (R() - 0.5) * 8); g.stroke();
    }
  });

  // bowl: cloudy, scratched, brown ring at the bottom
  region("bowl", (w, h) => {
    g.fillStyle = "#d6cdb0";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) blob(R() * w, R() * h, 40 + R() * 70, "246,242,228", 0.28);
    for (let i = 0; i < 16; i++) blob(R() * w, R() * h, 30 + R() * 60, "175,145,75", 0.2);
    blob(w * 0.5, h * 0.9, 220, "130,95,45", 0.35);
    for (let i = 0; i < 260; i++) {
      const x = R() * w, y = R() * h, l = 15 + R() * 110;
      const a = R() < 0.7 ? (R() - 0.5) * 0.5 : R() * 6.28;
      g.strokeStyle = R() < 0.65 ? `rgba(255,255,255,${0.35 + R() * 0.3})` : `rgba(70,55,30,${0.2 + R() * 0.2})`;
      g.lineWidth = 0.8 + R() * 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    dots(w, h, 800, "255,255,255", 0.2);
  });

  // lid: planar from above, 2.5 px per mm, tube opening at (171,256); cracked
  region("lid", (w, h) => {
    g.fillStyle = "#bdb59b";
    g.fillRect(0, 0, w, h);
    const rim = g.createRadialGradient(256, 256, 130, 256, 256, 250);
    rim.addColorStop(0, "rgba(90,70,40,0)");
    rim.addColorStop(1, "rgba(90,70,40,0.4)");
    g.fillStyle = rim;
    g.fillRect(0, 0, w, h);
    // faint ridge ring
    g.strokeStyle = "rgba(255,255,240,0.25)";
    g.lineWidth = 3;
    g.beginPath(); g.arc(256, 256, 205, 0, 7); g.stroke();
    for (let i = 0; i < 20; i++) blob(R() * w, R() * h, 10 + R() * 30, "110,85,50", 0.2);
    dots(w, h, 1500, "70,55,35", 0.15);
    // dark opening of the feed tube
    g.fillStyle = "#1d1a15";
    g.beginPath(); g.ellipse(171, 256, 76, 66, 0, 0, 7); g.fill();
    // crack
    const crack = (pts, wd) => {
      g.lineJoin = "round";
      g.strokeStyle = "rgba(255,255,235,0.55)";
      g.lineWidth = wd + 2;
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + 1.5, y + 1.5) : g.moveTo(x + 1.5, y + 1.5))); g.stroke();
      g.strokeStyle = "#241b12";
      g.lineWidth = wd;
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    };
    crack([[232, 322], [255, 350], [290, 375], [300, 410], [335, 425], [360, 452], [368, 466]], 4);
    crack([[290, 375], [262, 392], [250, 420], [236, 440]], 2.5);
    crack([[300, 410], [318, 440]], 2);
  });

  // front panel 120 x 50 mm at 2.5 px/mm, dial centred at (90,62), button at (250,62)
  region("panel", (w, h) => {
    g.fillStyle = "#3a372f";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(210,200,170,0.55)";
    g.lineWidth = 1.5;
    g.strokeRect(3, 3, w - 6, h - 6);
    g.strokeStyle = "rgba(215,205,175,0.7)";
    g.fillStyle = "rgba(215,205,175,0.75)";
    g.lineWidth = 1.5;
    for (let i = 0; i <= 8; i++) {
      const a = (Math.PI * (200 - i * 220 / 8)) / 180;
      g.beginPath();
      g.moveTo(90 + Math.cos(a) * 44, 62 - Math.sin(a) * 44);
      g.lineTo(90 + Math.cos(a) * 51, 62 - Math.sin(a) * 51);
      g.stroke();
    }
    g.font = "bold 13px sans-serif";
    g.textAlign = "center";
    g.fillText("OFF", 40, 100);
    g.fillText("LOW", 90, 20);
    g.fillText("HIGH", 142, 100);
    g.fillText("PULSE", 250, 36);
    g.fillStyle = "rgba(150,40,30,0.8)";
    g.beginPath(); g.arc(250, 98, 5, 0, 7); g.fill();
    // wear
    for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(20,18,15,0.35)"; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1); }
    blob(250, 62, 30, "190,180,150", 0.15);
  });

  region("metal", (w, h) => {
    g.fillStyle = "#8e8c85";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(255,255,255,${0.1 + R() * 0.15})`;
      g.beginPath(); g.moveTo(0, R() * h); g.lineTo(w, R() * h); g.stroke();
    }
    for (let i = 0; i < 6; i++) blob(R() * w, R() * h, 8 + R() * 14, "140,70,30", 0.5);
  });

  region("dark", (w, h) => {
    g.fillStyle = "#292621";
    g.fillRect(0, 0, w, h);
    dots(w, h, 200, "90,85,75", 0.2);
  });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- geometry helpers ----------

function circleRing(r, y, cx = 0, cz = 0, rz = r, n = SIDES) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(new THREE.Vector3(cx + Math.cos(a) * r, y, cz + Math.sin(a) * rz));
  }
  return pts;
}

function rrRing(hw, hd, r, cx, cz, y, seg = 3) {
  const pts = [];
  const sx = [1, -1, -1, 1], sz = [1, 1, -1, -1];
  for (let k = 0; k < 4; k++) {
    for (let s = 0; s <= seg; s++) {
      const a = (Math.PI / 2) * (k + s / seg);
      pts.push(new THREE.Vector3(cx + sx[k] * (hw - r) + Math.cos(a) * r, y, cz + sz[k] * (hd - r) + Math.sin(a) * r));
    }
  }
  return pts;
}

function loft(rings, uvFn, opt = {}) {
  const M = rings.length, N = rings[0].length, W = N + 1;
  const pos = [], uvs = [], idx = [];
  const push = (p, u) => { pos.push(p.x, p.y, p.z); uvs.push(u[0], u[1]); };
  for (let j = 0; j < M; j++) for (let i = 0; i <= N; i++) push(rings[j][i % N], uvFn(rings[j][i % N], i / N, j / (M - 1)));
  for (let j = 0; j < M - 1; j++)
    for (let i = 0; i < N; i++) {
      const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const capUv = opt.capUv || uvFn;
  const cap = (ring, top) => {
    const c = new THREE.Vector3();
    ring.forEach((p) => c.add(p));
    c.divideScalar(N);
    const ci = pos.length / 3;
    push(c, capUv(c, 0.5, top ? 1 : 0));
    ring.forEach((p) => push(p, capUv(p, 0, top ? 1 : 0)));
    for (let i = 0; i < N; i++) {
      const p0 = ci + 1 + i, p1 = ci + 1 + ((i + 1) % N);
      if (top) idx.push(ci, p1, p0); else idx.push(ci, p0, p1);
    }
  };
  if (opt.top) cap(rings[M - 1], true);
  if (opt.bottom) cap(rings[0], false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// sweep a closed section along a path; second x first = tangent (same winding as the loft rings)
function sweep(path, size, sides, ref, uvFn, opt) {
  const rings = [];
  const n = path.length;
  let first = ref.clone();
  for (let k = 0; k < n; k++) {
    const T = path[Math.min(n - 1, k + 1)].clone().sub(path[Math.max(0, k - 1)]).normalize();
    first = first.clone().sub(T.clone().multiplyScalar(first.dot(T))).normalize();
    const second = first.clone().cross(T);
    const [r1, r2] = size(k / (n - 1));
    const ring = [];
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      ring.push(path[k].clone().addScaledVector(first, Math.cos(a) * r1).addScaledVector(second, Math.sin(a) * r2));
    }
    rings.push(ring);
  }
  return loft(rings, uvFn, opt);
}

function solidUv(geo, name) {
  const [u, v] = place(name, 0.5, 0.5);
  const a = geo.attributes.uv;
  for (let i = 0; i < a.count; i++) a.setXY(i, u, v);
  return geo;
}

export default function make() {
  const tex = makeTexture();
  const std = (o) => new THREE.MeshStandardMaterial({ map: tex, ...o });
  const bodyMat = std({ roughness: 0.62, metalness: 0.0 });
  const darkMat = std({ roughness: 0.75, metalness: 0.0 });
  const metalMat = std({ roughness: 0.5, metalness: 0.45 });
  const lidMat = std({ roughness: 0.5, metalness: 0.0 });
  const panelMat = std({ roughness: 0.55, metalness: 0.0 });
  const bowlMat = std({ roughness: 0.35, metalness: 0.0, transparent: true, opacity: 0.66, depthWrite: false, side: THREE.DoubleSide });
  const handleMat = std({ roughness: 0.4, metalness: 0.0 });

  const g = new THREE.Group();
  g.name = "food-processor";
  const add = (geo, mat, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    g.add(m);
    return m;
  };

  // ---- base: one rounded, tapering shell, the front sloping back at the top ----
  const baseRings = [
    [0.0, 0.094, 0.119, 0.022, 0.0],
    [0.008, 0.099, 0.124, 0.027, 0.0],
    [0.1, 0.1, 0.125, 0.03, 0.0],
    [0.132, 0.095, 0.113, 0.03, -0.012],
    [0.15, 0.088, 0.105, 0.03, -0.02],
  ].map(([y, hw, hd, r, cz]) => rrRing(hw, hd, r, 0, cz, y));
  add(
    loft(baseRings, (p, u) => place("body", u, p.y * 1.5), {
      top: true,
      capUv: (p) => place("body", 0.5 + p.x * 1.5, 0.55 + p.z * 1.5),
    }),
    bodyMat,
    "base"
  );

  // front panel print, dial, button
  const panel = new THREE.PlaneGeometry(0.12, 0.05);
  {
    const a = panel.attributes.uv;
    for (let i = 0; i < a.count; i++) {
      const [u, v] = place("panel", a.getX(i), a.getY(i));
      a.setXY(i, u, v);
    }
  }
  const panelMesh = add(panel, panelMat, "panel");
  panelMesh.position.set(0, 0.055, 0.1257);

  const dialRings = [
    circleRing(0.0175, 0.0, 0, 0),
    circleRing(0.0155, 0.011, 0, 0),
    circleRing(0.0145, 0.0135, 0, 0),
  ];
  const dial = loft(dialRings, (p, u) => place("dark", u, 0.5), { top: true });
  dial.rotateX(Math.PI / 2);
  dial.translate(-0.026, 0.055, 0.1257);
  add(dial, darkMat, "dial");
  const pointer = solidUv(new THREE.BoxGeometry(0.003, 0.012, 0.0025), "body");
  pointer.translate(-0.026, 0.0615, 0.1257 + 0.0138);
  add(pointer, bodyMat, "dial-pointer");
  const btn = solidUv(new THREE.BoxGeometry(0.024, 0.012, 0.008), "dark");
  btn.translate(0.04, 0.055, 0.1257 + 0.004);
  add(btn, darkMat, "button");

  // ---- cord, cut short and run along the back wall ----
  const cordPath = [
    [0, 0.045, -0.118],
    [0, 0.045, -0.1295],
    [0.008, 0.045, -0.1295],
    [0.022, 0.045, -0.1295],
    [0.05, 0.046, -0.1295],
    [0.07, 0.052, -0.1295],
    [0.077, 0.066, -0.1295],
    [0.072, 0.082, -0.1295],
  ].map((a) => new THREE.Vector3(...a));
  add(
    sweep(cordPath, () => [0.0035, 0.0035], 6, new THREE.Vector3(0, 1, 0), (p, u) => place("dark", u, 0.5), { top: true }),
    darkMat,
    "cord-stub"
  );

  // ---- bowl socket collar and stem ----
  const collar = [
    [0.082, 0.149],
    [0.082, 0.161],
    [0.078, 0.166],
    [0.04, 0.166],
  ].map(([r, y]) => circleRing(r, y, 0, CZ));
  add(loft(collar, (p, u) => place("dark", u, 0.5)), darkMat, "lock-collar");

  const stem = [
    [0.036, 0.165],
    [0.036, 0.205],
    [0.017, 0.208],
    [0.015, 0.244],
  ].map(([r, y]) => circleRing(r, y, 0, CZ));
  add(loft(stem, (p, u) => place("metal", u, 0.5), { top: true }), metalMat, "stem");

  const blade = (x, y, tilt) => {
    const b = solidUv(new THREE.BoxGeometry(0.086, 0.0025, 0.02), "metal");
    b.rotateX(0.35);
    b.rotateZ(tilt);
    b.translate(x, y, CZ);
    return b;
  };
  add(blade(0.042, 0.216, 0.2), metalMat, "blade-a");
  add(blade(-0.042, 0.226, 0.2), metalMat, "blade-b");

  // ---- bowl: cloudy single surface, with a well for the stem ----
  const bowl = [
    [0.037, 0.205],
    [0.037, 0.168],
    [0.076, 0.163],
    [0.08, 0.18],
    [0.0875, 0.24],
    [0.09, 0.3],
  ].map(([r, y]) => circleRing(r, y, 0, CZ));
  add(loft(bowl, (p, u) => place("bowl", u, (p.y - 0.15) * 1.7)), bowlMat, "bowl");

  // ---- bowl handle: one loop growing out of the +x wall ----
  const hPath = new THREE.CatmullRomCurve3(
    [
      [0.087, 0.282],
      [0.112, 0.286],
      [0.136, 0.27],
      [0.146, 0.24],
      [0.138, 0.208],
      [0.113, 0.192],
      [0.081, 0.196],
    ].map(([x, y]) => new THREE.Vector3(x, y, CZ)),
    false,
    "catmullrom",
    0.5
  ).getPoints(10);
  add(
    sweep(
      hPath,
      (t) => {
        const f = 1 + 0.4 * Math.pow(Math.abs(2 * t - 1), 4);
        return [0.0135 * f, 0.0075 * f];
      },
      8,
      new THREE.Vector3(0, 0, 1),
      (p, u, v) => place("bowl", u, 0.3 + v * 0.3),
      { top: true, bottom: true }
    ),
    handleMat,
    "bowl-handle"
  );

  // ---- lid with the feed tube rising from the -x side ----
  const lidUv = (p) => place("lid", 0.5 + p.x / 0.205, 0.5 - (p.z - CZ) / 0.205);
  const lid = [
    [0.093, 0.296],
    [0.094, 0.304],
    [0.089, 0.311],
    [0.06, 0.3168],
    [0.03, 0.318],
  ].map(([r, y]) => circleRing(r, y, 0, CZ));
  add(loft(lid, lidUv, { top: true }), lidMat, "lid");

  const TX = -0.034;
  const tube = [
    [0.308, 0.046, 0.042],
    [0.32, 0.037, 0.033],
    [0.376, 0.0345, 0.0305],
    [0.381, 0.036, 0.032],
    [0.381, 0.0305, 0.0265],
    [0.318, 0.0305, 0.0265],
  ].map(([y, rx, rz]) => circleRing(rx, y, TX, CZ, rz));
  add(loft(tube, lidUv), lidMat, "feed-tube");

  return g;
}
