import * as THREE from "three";

// Rotary desk phone, found junk. Long axis along X, dial on the sloped front, handset on the cradle hump at the back.
// One 512 px atlas: body paint (top), black rubber strip, dial card (bottom left), worn metal (bottom right).

const TEX = 512, PAD = 3;
const RECT = {
  body: { x: 0, y: 0, w: 512, h: 192 },
  black: { x: 0, y: 192, w: 512, h: 64 },
  dial: { x: 0, y: 256, w: 256, h: 256 },
  metal: { x: 256, y: 256, w: 256, h: 256 },
};
// a: 0..1 left to right, b: 0..1 bottom to top, inside a rect of the atlas
function uvIn(r, a, b) {
  return [(r.x + PAD + a * (r.w - 2 * PAD)) / TEX, 1 - (r.y + PAD + (1 - b) * (r.h - 2 * PAD)) / TEX];
}
function remap(geo, r) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = uvIn(r, uv.getX(i), uv.getY(i));
    uv.setXY(i, u, v);
  }
}
function planar(geo, r, fn) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [a, b] = fn(p.getX(i), p.getY(i), p.getZ(i));
    const [u, v] = uvIn(r, a, b);
    uv.setXY(i, u, v);
  }
}

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function paintAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const rand = rng(7731);
  const R = (a, b) => a + (b - a) * rand();

  function noise(r, amt) {
    const img = g.getImageData(r.x, r.y, r.w, r.h);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (rand() - 0.5) * amt;
      img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    g.putImageData(img, r.x, r.y);
  }
  function blobs(r, n, cols, rmin, rmax) {
    for (let i = 0; i < n; i++) {
      const x = r.x + R(0, r.w), y = r.y + R(0, r.h), rad = R(rmin, rmax);
      const c = cols[(rand() * cols.length) | 0];
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.restore();
    }
  }

  // ---- body paint: faded teal enamel, dirty at the bottom, rust and chips
  {
    const r = RECT.body;
    const gr = g.createLinearGradient(0, r.y, 0, r.y + r.h);
    gr.addColorStop(0, "#86a596"); gr.addColorStop(0.5, "#668576"); gr.addColorStop(1, "#46594f");
    g.fillStyle = gr; g.fillRect(r.x, r.y, r.w, r.h);
    blobs(r, 70, ["rgba(190,210,190,0.14)", "rgba(40,50,40,0.16)", "rgba(110,90,60,0.12)"], 12, 40);
    g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    // grime streaks running down
    for (let i = 0; i < 46; i++) {
      const x = R(0, 512), y0 = R(70, 110), len = R(30, 80), w = R(2, 7);
      const sg = g.createLinearGradient(0, y0, 0, y0 + len);
      sg.addColorStop(0, "rgba(45,35,25,0.0)"); sg.addColorStop(0.2, "rgba(45,35,25,0.28)"); sg.addColorStop(1, "rgba(45,35,25,0)");
      g.fillStyle = sg; g.fillRect(x, y0, w, len);
    }
    // dirt band at the foot
    const dg = g.createLinearGradient(0, 120, 0, 192);
    dg.addColorStop(0, "rgba(50,38,26,0)"); dg.addColorStop(1, "rgba(50,38,26,0.55)");
    g.fillStyle = dg; g.fillRect(0, 120, 512, 72);
    // rust clusters low down
    for (let c = 0; c < 26; c++) {
      const cx = R(0, 512), cy = R(120, 190);
      for (let k = 0; k < 18; k++) {
        g.fillStyle = ["#8a4a22", "#6e3a1a", "#a8622e", "#5a3318"][(rand() * 4) | 0];
        g.globalAlpha = R(0.5, 0.95);
        g.beginPath(); g.arc(cx + R(-9, 9), cy + R(-6, 6), R(1, 3.2), 0, 7); g.fill();
      }
    }
    g.globalAlpha = 1;
    // chipped paint along the top edge (bare dark metal showing)
    for (let i = 0; i < 40; i++) {
      g.fillStyle = rand() < 0.5 ? "#2b2623" : "#4a4038";
      const x = R(0, 512), y = R(0, 10);
      g.fillRect(x, y, R(2, 9), R(1, 4));
    }
    // scratches
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = rand() < 0.6 ? "rgba(205,225,210,0.35)" : "rgba(30,25,20,0.4)";
      g.lineWidth = R(0.4, 1.2);
      const x = R(0, 512), y = R(5, 180);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-40, 40), y + R(-6, 6)); g.stroke();
    }
    // a crack in the side wall, front left
    g.strokeStyle = "rgba(15,12,10,0.85)"; g.lineWidth = 1.4;
    g.beginPath(); let cx = 330, cy = 30; g.moveTo(cx, cy);
    for (let i = 0; i < 9; i++) { cx += R(-6, 8); cy += R(8, 14); g.lineTo(cx, cy); }
    g.stroke();
    g.restore();
    noise(r, 14);
  }

  // ---- black rubber (cord, horns)
  {
    const r = RECT.black;
    g.fillStyle = "#1b1d1e"; g.fillRect(r.x, r.y, r.w, r.h);
    blobs(r, 20, ["rgba(90,95,95,0.22)", "rgba(0,0,0,0.3)"], 6, 22);
    noise(r, 22);
  }

  // ---- dial card: aged paper, numbers under the finger holes
  {
    const r = RECT.dial, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const k = (r.w - 2 * PAD) / 2 / 0.056; // px per metre, plate radius 0.056
    g.fillStyle = "#2a2d2e"; g.fillRect(r.x, r.y, r.w, r.h);
    g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    g.fillStyle = "#d3c9a6"; g.beginPath(); g.arc(cx, cy, 0.0535 * k, 0, 7); g.fill();
    blobs({ x: cx - 125, y: cy - 125, w: 250, h: 250 }, 40, ["rgba(120,90,40,0.2)", "rgba(80,60,30,0.2)", "rgba(250,240,210,0.15)"], 8, 30);
    g.strokeStyle = "#3a352c"; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy, 0.0485 * k, 0, 7); g.stroke();
    g.beginPath(); g.arc(cx, cy, 0.0215 * k, 0, 7); g.stroke();
    g.fillStyle = "#1c1a16"; g.font = "bold 22px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    const labels = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
    for (let i = 0; i < 10; i++) {
      const th = THREE.MathUtils.degToRad(-20 + 30 * i);
      g.fillText(labels[i], cx + Math.cos(th) * 0.0345 * k, cy - Math.sin(th) * 0.0345 * k + 1);
    }
    // hub label (centre): cream disc, ring, invented number card
    g.fillStyle = "#e0d8bb"; g.beginPath(); g.arc(cx, cy, 0.0195 * k, 0, 7); g.fill();
    g.strokeStyle = "#7a2b22"; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, 0.0165 * k, 0, 7); g.stroke();
    g.fillStyle = "#2a2622"; g.font = "bold 11px sans-serif"; g.fillText("555", cx, cy - 4); g.fillText("0142", cx, cy + 7);
    g.restore();
    noise(r, 10);
  }

  // ---- worn chrome (wheel, stop)
  {
    const r = RECT.metal;
    g.fillStyle = "#a3a9ab"; g.fillRect(r.x, r.y, r.w, r.h);
    g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = rand() < 0.5 ? "rgba(255,255,255,0.18)" : "rgba(60,60,60,0.18)";
      g.lineWidth = R(0.5, 1.6);
      const y = r.y + R(0, r.h), x = r.x + R(0, r.w);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(30, 140), y + R(-2, 2)); g.stroke();
    }
    blobs(r, 40, ["rgba(90,70,40,0.3)", "rgba(40,40,40,0.25)", "rgba(200,200,200,0.2)"], 10, 36);
    for (let c = 0; c < 22; c++) {
      const x = r.x + R(0, r.w), y = r.y + R(0, r.h);
      for (let kk = 0; kk < 12; kk++) {
        g.fillStyle = ["#8a4a22", "#6e3a1a", "#a8622e"][(rand() * 3) | 0];
        g.beginPath(); g.arc(x + R(-7, 7), y + R(-7, 7), R(0.8, 2.6), 0, 7); g.fill();
      }
    }
    g.restore();
    noise(r, 16);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function sp(c, n) { return Math.sign(c) * Math.pow(Math.abs(c), 2 / n); }

// Superellipse loft. Ring 0 is the base; `yOf(i, x, z)` gives the height of a point on ring i.
function loft({ N, a, b, cx = 0, cz = 0, n, rings, yOf, capUV }) {
  const pos = [], uvs = [], idx = [];
  const per = N + 1;
  rings.forEach((rg, i) => {
    for (let j = 0; j <= N; j++) {
      const th = (2 * Math.PI * j) / N;
      const x = cx + a * rg.s * sp(Math.sin(th), n);
      const z = cz - b * rg.s * sp(Math.cos(th), n);
      pos.push(x, yOf(i, x, z), z);
      uvs.push(j / N, rg.v);
    }
  });
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < N; j++) {
      const A = i * per + j, B = A + 1, C = A + per, D = C + 1;
      idx.push(A, C, B, B, C, D);
    }
  }
  // flat cap, own vertices
  const last = rings.length - 1;
  const c0 = pos.length / 3;
  pos.push(cx, yOf(last, cx, cz), cz); uvs.push(0.5, 0.5);
  for (let j = 0; j <= N; j++) {
    const k = (last * per + j) * 3;
    pos.push(pos[k], pos[k + 1], pos[k + 2]);
    uvs.push(0.5, 0.5);
  }
  for (let j = 0; j < N; j++) idx.push(c0, c0 + 2 + j, c0 + 1 + j);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // close the normal seam where the loop wraps
  const nr = geo.attributes.normal;
  for (let i = 0; i < rings.length; i++) {
    const p = i * per, q = p + N;
    const v = new THREE.Vector3(nr.getX(p) + nr.getX(q), nr.getY(p) + nr.getY(q), nr.getZ(p) + nr.getZ(q)).normalize();
    nr.setXYZ(p, v.x, v.y, v.z); nr.setXYZ(q, v.x, v.y, v.z);
  }
  // cap uv from caller
  const uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = c0; i < p.count; i++) {
    const [u, v] = capUV(p.getX(i), p.getZ(i));
    uv.setXY(i, u, v);
  }
  return { geo, c0 };
}

export default function make() {
  const tex = paintAtlas();
  const mBody = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.0 });
  const mMetal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.4 });
  const mRubber = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.0 });
  const root = new THREE.Group();
  const add = (geo, mat, parent = root) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };

  // ---------------- base
  const A = 0.115, B = 0.105, SLOPE = 0.26;
  const Hz = (z) => 0.07 - SLOPE * z;
  const alpha = Math.atan(SLOPE);
  const bodyRings = [
    { v: 0.0, s: 0.95 }, { v: 0.06, s: 1.0 }, { v: 0.4, s: 1.0 }, { v: 0.75, s: 0.97 }, { v: 0.93, s: 0.93 }, { v: 1.0, s: 0.9 },
  ];
  const base = loft({
    N: 20, a: A, b: B, n: 3.0, rings: bodyRings,
    yOf: (i, x, z) => bodyRings[i].v * Hz(z),
    capUV: (x, z) => [0.5 + x / (2 * A * 0.9), 0.62 + 0.38 * (0.5 - z / (2 * B * 0.9))],
  });
  remap(base.geo, RECT.body);
  // the cap's uv was filled in 0..1 above; remap already ran over them, so redo cap uv in the rect
  {
    const uv = base.geo.attributes.uv, p = base.geo.attributes.position;
    for (let i = base.c0; i < p.count; i++) {
      const a = 0.5 + p.getX(i) / (2 * A * 0.9), b = 0.62 + 0.38 * (0.5 - p.getZ(i) / (2 * B * 0.9));
      const [u, v] = uvIn(RECT.body, a, b); uv.setXY(i, u, v);
    }
  }
  add(base.geo, mBody).name = "base";

  // cradle hump at the back
  const humpRings = [{ s: 1.0, v: 0 }, { s: 0.98, v: 0.5 }, { s: 0.9, v: 1 }];
  const humpY = [0.065, 0.105, 0.112];
  const hump = loft({
    N: 12, a: 0.104, b: 0.032, cx: 0, cz: -0.058, n: 3.2, rings: humpRings,
    yOf: (i) => humpY[i],
    capUV: () => [0.5, 0.5],
  });
  remap(hump.geo, RECT.body);
  {
    const uv = hump.geo.attributes.uv;
    for (let i = hump.c0; i < uv.count; i++) { const [u, v] = uvIn(RECT.body, 0.5, 0.85); uv.setXY(i, u, v); }
  }
  add(hump.geo, mBody).name = "cradle";

  // horns on the cradle
  for (const sx of [-1, 1]) {
    const g = new THREE.CylinderGeometry(0.015, 0.019, 0.014, 8);
    g.translate(sx * 0.075, 0.112 + 0.007, -0.058);
    planar(g, RECT.black, () => [0.5, 0.5]);
    add(g, mRubber).name = "horn";
  }

  // ---------------- dial
  const dial = new THREE.Group();
  const zc = 0.034;
  dial.position.set(0, Hz(zc) + 0.0003, zc);
  dial.rotation.x = -(Math.PI / 2 - alpha);
  root.add(dial);

  const PR = 0.056;
  const plateUV = (x, y) => [0.5 + x / (2 * PR), 0.5 + y / (2 * PR)];
  {
    const g = new THREE.CircleGeometry(PR, 20);
    planar(g, RECT.dial, (x, y) => plateUV(x, y));
    const m = add(g, mRubber, dial); m.position.z = 0.0004; m.name = "dial-plate";
  }
  {
    const g = new THREE.CylinderGeometry(0.054, 0.06, 0.004, 20, 1, true);
    g.rotateX(Math.PI / 2); g.translate(0, 0, 0.002);
    planar(g, RECT.metal, (x, y) => [0.5 + x / 0.13, 0.5 + y / 0.13]);
    add(g, mMetal, dial).name = "bezel";
  }

  // finger wheel: a flat ring with ten real holes, turned a little and stuck
  const wheel = new THREE.Group();
  dial.add(wheel);
  wheel.rotation.z = -0.18;
  {
    const WR = 0.048, IR = 0.02;
    const circ = (r, n, x0 = 0, y0 = 0) => Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2; return new THREE.Vector2(x0 + Math.cos(t) * r, y0 + Math.sin(t) * r);
    });
    const shape = new THREE.Shape(circ(WR, 20));
    shape.holes.push(new THREE.Path(circ(IR, 10)));
    for (let i = 0; i < 10; i++) {
      const th = THREE.MathUtils.degToRad(-20 + 30 * i);
      shape.holes.push(new THREE.Path(circ(0.0072, 8, Math.cos(th) * 0.0345, Math.sin(th) * 0.0345)));
    }
    const g = new THREE.ShapeGeometry(shape);
    planar(g, RECT.metal, (x, y) => [0.5 + x / (2 * WR), 0.5 + y / (2 * WR)]);
    const f = add(g, mMetal, wheel); f.position.z = 0.008; f.name = "wheel-face";
    const w = new THREE.CylinderGeometry(WR, WR, 0.004, 20, 1, true);
    w.rotateX(Math.PI / 2); w.translate(0, 0, 0.006);
    planar(w, RECT.metal, (x, y) => [0.5 + x / 0.1, 0.5 + y / 0.1]);
    add(w, mMetal, wheel).name = "wheel-edge";
  }
  // hub with the number card
  {
    const w = new THREE.CylinderGeometry(0.02, 0.02, 0.0085, 10, 1, true);
    w.rotateX(Math.PI / 2); w.translate(0, 0, 0.00425);
    planar(w, RECT.metal, () => [0.5, 0.5]);
    add(w, mMetal, dial).name = "hub-wall";
    const c = new THREE.CircleGeometry(0.02, 10);
    planar(c, RECT.dial, (x, y) => plateUV(x, y));
    const m = add(c, mRubber, dial); m.position.z = 0.0086; m.name = "hub-card";
  }
  // finger stop, lower right
  {
    const g = new THREE.BoxGeometry(0.008, 0.017, 0.013);
    planar(g, RECT.metal, () => [0.5, 0.5]);
    const th = THREE.MathUtils.degToRad(-55);
    const m = add(g, mMetal, dial);
    m.position.set(Math.cos(th) * 0.0505, Math.sin(th) * 0.0505, 0.0065);
    m.rotation.z = th; m.name = "finger-stop";
  }

  // ---------------- handset (slid off true, resting on the horns)
  const hand = new THREE.Group();
  hand.name = "handset";
  root.add(hand);
  {
    const pts = [[-0.077, -0.026], [-0.062, -0.006], [-0.036, 0.008], [0, 0.012], [0.036, 0.008], [0.062, -0.006], [0.077, -0.026]]
      .map(([x, y]) => new THREE.Vector3(x, y, 0));
    const curve = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(curve, 10, 0.0125, 6, false);
    remap(g, RECT.body);
    add(g, mBody, hand).name = "grip";
    // earpiece (right, bigger) and mouthpiece (left)
    const ear = new THREE.CylinderGeometry(0.025, 0.031, 0.026, 12);
    ear.translate(0.077, -0.04, 0); remap(ear, RECT.body); add(ear, mBody, hand).name = "earpiece";
    const mouth = new THREE.CylinderGeometry(0.022, 0.028, 0.026, 12);
    mouth.translate(-0.077, -0.04, 0); remap(mouth, RECT.body); add(mouth, mBody, hand).name = "mouthpiece";
  }
  hand.position.set(0.01, 0.1685, -0.058);
  hand.rotation.set(0, 0.12, 0.025);
  hand.updateMatrixWorld(true);

  // ---------------- cord: a coil that leaves the handset, drapes down the left side, and is cut off on the floor
  {
    const start = hand.localToWorld(new THREE.Vector3(-0.03, -0.01, 0));
    const path = new THREE.CatmullRomCurve3([
      start,
      new THREE.Vector3(-0.05, 0.11, -0.058),
      new THREE.Vector3(-0.118, 0.1, -0.075),
      new THREE.Vector3(-0.138, 0.055, -0.065),
      new THREE.Vector3(-0.15, 0.012, -0.04),
      new THREE.Vector3(-0.19, 0.006, 0.01),
      new THREE.Vector3(-0.235, 0.005, 0.05),
    ]);
    const turns = 7, per = 6, M = turns * per, rh = 0.008;
    const pts = [];
    const ref = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= M; i++) {
      const t = i / M;
      const P = path.getPoint(t), T = path.getTangent(t);
      let N = new THREE.Vector3().crossVectors(T, ref);
      if (N.lengthSq() < 1e-4) N.set(1, 0, 0);
      N.normalize();
      const Bn = new THREE.Vector3().crossVectors(T, N).normalize();
      const ph = t * turns * Math.PI * 2;
      pts.push(P.addScaledVector(N, Math.cos(ph) * rh).addScaledVector(Bn, Math.sin(ph) * rh));
    }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), M, 0.0032, 3, false);
    planar(g, RECT.black, () => [0.5, 0.5]);
    add(g, mRubber).name = "cord";
  }

  return root;
}
