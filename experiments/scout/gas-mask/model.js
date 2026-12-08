import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Gas mask, found junk. Rubber facepiece open at the back, two lenses, a front
// voicemitter, a cheek hose to a filter canister lying on the ground, torn straps.
// Metres, Y up, origin on the ground under the middle of the facepiece, face to +Z.

const S = 512;
// atlas rectangles in canvas pixels [x, y, w, h]
const R = {
  rubber: [0, 0, 256, 256],
  can: [256, 0, 256, 256],
  hose: [0, 256, 256, 128],
  web: [0, 384, 256, 128],
  glass: [256, 256, 128, 128],
  grill: [384, 256, 128, 128],
  metal: [256, 384, 128, 128],
  buckle: [384, 384, 128, 128],
};

function makeTexture() {
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(S, S);
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const fill = (r, c) => { g.fillStyle = c; g.fillRect(r[0], r[1], r[2], r[3]); };
  const speck = (r, n, cols, sz) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      const s = 1 + rnd() * sz;
      g.fillRect(r[0] + rnd() * r[2], r[1] + rnd() * r[3], s, s);
    }
  };
  const line = (pts, col, w, a = 1) => {
    g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke(); g.globalAlpha = 1;
  };
  const clip = (r, fn) => { g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip(); fn(); g.restore(); };

  // --- rubber facepiece (planar from the front: x across, y up) ---
  let r = R.rubber;
  fill(r, "#34372d");
  clip(r, () => {
    speck(r, 2600, ["#43463a", "#272a21", "#4d5043", "#2d3027"], 3);
    // pale worn patches on brow, cheeks, chin
    for (const [x, y, rx, ry, c] of [[128, 70, 60, 14, "#6a6c5a"], [60, 130, 24, 30, "#5c5e4d"], [196, 130, 24, 30, "#5c5e4d"], [128, 215, 30, 16, "#5c5e4d"]]) {
      g.globalAlpha = 0.35; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    }
    // grime streaks running down
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 256, y = rnd() * 150;
      line([[x, y], [x + rnd() * 6 - 3, y + 40 + rnd() * 80]], "#6a5535", 2 + rnd() * 3, 0.16);
    }
    // cracks in the rubber
    for (let i = 0; i < 7; i++) {
      let x = 20 + rnd() * 216, y = 30 + rnd() * 190; const p = [[x, y]];
      for (let k = 0; k < 5; k++) { x += rnd() * 18 - 9; y += 5 + rnd() * 10; p.push([x, y]); }
      line(p, "#15160f", 1.3, 0.9);
    }
    // moulded seam up the middle
    line([[128, 0], [128, 256]], "#202219", 2, 0.6);
  });

  // --- canister (u around, v along: base y225-256, side 64-225, shoulder 25-64, neck 0-25) ---
  r = R.can;
  fill(r, "#59603f");
  clip(r, () => {
    const [x0, y0] = r;
    speck(r, 2200, ["#656c49", "#4a5134", "#6d7350"], 3);
    g.fillStyle = "#2c2e28"; g.fillRect(x0, y0, 256, 26);            // neck
    g.fillStyle = "#3c3f32"; g.fillRect(x0, y0 + 225, 256, 31);       // base
    g.fillStyle = "#b9b08a"; g.fillRect(x0, y0 + 96, 256, 22);        // faded band
    g.fillStyle = "#222318"; g.fillRect(x0, y0 + 92, 256, 4); g.fillRect(x0, y0 + 118, 256, 4);
    g.fillStyle = "#1d1e16"; g.fillRect(x0 + 40, y0 + 134, 100, 56); // stencil plate
    g.fillStyle = "#c9c19a"; g.font = "bold 26px sans-serif"; g.fillText("FILTER", x0 + 46, y0 + 160);
    g.font = "bold 22px sans-serif"; g.fillText("A-7  3·", x0 + 50, y0 + 184);
    // rust bleeding up from the base, scrapes
    for (let i = 0; i < 70; i++) {
      g.fillStyle = ["#7a4623", "#5e3519", "#8b5a2b"][(rnd() * 3) | 0];
      const x = rnd() * 256, h = 4 + rnd() * 34;
      g.globalAlpha = 0.55; g.fillRect(x0 + x, y0 + 225 - h * rnd(), 2 + rnd() * 6, h);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 18; i++) {
      const x = rnd() * 250, y = 70 + rnd() * 150;
      line([[x0 + x, y0 + y], [x0 + x + 10 + rnd() * 25, y0 + y + rnd() * 8 - 4]], "#a6a58f", 1.2, 0.5);
    }
  });

  // --- hose (u along its length, v around): ribs ---
  r = R.hose;
  fill(r, "#2a2c26");
  clip(r, () => {
    const [x0, y0] = r;
    speck(r, 700, ["#3b3d34", "#1d1e19"], 2);
    for (let i = 0; i < 24; i++) {
      const x = x0 + i * (256 / 24);
      g.fillStyle = "#14150f"; g.fillRect(x, y0, 4, 128);
      g.fillStyle = "#4a4c40"; g.fillRect(x + 5, y0, 2, 128);
    }
    const gr = g.createLinearGradient(0, y0, 0, y0 + 128);
    gr.addColorStop(0, "rgba(0,0,0,0.35)"); gr.addColorStop(0.45, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0.35)");
    g.fillStyle = gr; g.fillRect(x0, y0, 256, 128);
  });

  // --- strap webbing (u across, v along) ---
  r = R.web;
  fill(r, "#55533b");
  clip(r, () => {
    const [x0, y0] = r;
    for (let x = 0; x < 256; x += 4) { g.fillStyle = x % 8 ? "#4a4833" : "#615f45"; g.fillRect(x0 + x, y0, 2, 128); }
    speck(r, 900, ["#3c3a29", "#6e6a4c", "#2f2a1c"], 3);
    g.fillStyle = "#38362a"; g.fillRect(x0, y0, 22, 128); g.fillRect(x0 + 234, y0, 22, 128);
    for (let y = 0; y < 128; y += 9) { g.fillStyle = "#2a281c"; g.fillRect(x0 + 40, y0 + y, 5, 5); g.fillRect(x0 + 211, y0 + y, 5, 5); }
    g.globalAlpha = 0.25; g.fillStyle = "#3a2a14"; g.fillRect(x0, y0 + 70, 256, 58); g.globalAlpha = 1;
  });

  // --- lens glass ---
  r = R.glass;
  clip(r, () => {
    const [x0, y0] = r; const cx = x0 + 64, cy = y0 + 64;
    const gr = g.createRadialGradient(cx - 14, cy - 16, 4, cx, cy, 70);
    gr.addColorStop(0, "#35504f"); gr.addColorStop(0.6, "#16262a"); gr.addColorStop(1, "#080f12");
    g.fillStyle = gr; g.fillRect(x0, y0, 128, 128);
    g.globalAlpha = 0.4; g.fillStyle = "#cfe6e0"; g.beginPath();
    g.moveTo(x0 + 24, y0 + 42); g.lineTo(x0 + 50, y0 + 22); g.lineTo(x0 + 62, y0 + 30); g.lineTo(x0 + 34, y0 + 56); g.fill();
    g.globalAlpha = 1;
    // crack and scratches
    line([[x0 + 120, y0 + 12], [x0 + 90, y0 + 40], [x0 + 80, y0 + 62], [x0 + 50, y0 + 78], [x0 + 36, y0 + 110]], "#b8d4cc", 1.5, 0.85);
    line([[x0 + 80, y0 + 62], [x0 + 96, y0 + 92], [x0 + 92, y0 + 124]], "#b8d4cc", 1, 0.7);
    line([[x0 + 10, y0 + 90], [x0 + 70, y0 + 100]], "#8aa", 1, 0.4);
    speck(r, 150, ["#5a6a62", "#0a0f10"], 2);
  });

  // --- voicemitter grill ---
  r = R.grill;
  clip(r, () => {
    const [x0, y0] = r; const cx = x0 + 64, cy = y0 + 64;
    g.fillStyle = "#15160f"; g.fillRect(x0, y0, 128, 128);
    g.strokeStyle = "#767669"; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, 56, 0, 7); g.stroke();
    g.lineWidth = 4;
    for (const rad of [40, 26, 12]) { g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.stroke(); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line([[cx, cy], [cx + 56 * Math.cos(a), cy + 56 * Math.sin(a)]], "#6a6a5e", 3); }
    speck(r, 150, ["#7a4a28", "#3a3a32"], 3);
  });

  // --- metal (rims, port, snout) ---
  r = R.metal;
  fill(r, "#63665f");
  clip(r, () => {
    speck(r, 700, ["#74776f", "#4c4f49", "#3a3c37"], 3);
    for (let i = 0; i < 14; i++) { g.globalAlpha = 0.5; g.fillStyle = ["#7a4623", "#8b5a2b"][i & 1]; g.fillRect(r[0] + rnd() * 120, r[1] + rnd() * 120, 4 + rnd() * 14, 3 + rnd() * 10); }
    g.globalAlpha = 1;
    for (let i = 0; i < 10; i++) { const x = rnd() * 110, y = rnd() * 120; line([[r[0] + x, r[1] + y], [r[0] + x + 16, r[1] + y + 3]], "#9a9d95", 1, 0.5); }
  });

  // --- buckle ---
  r = R.buckle;
  clip(r, () => {
    const [x0, y0] = r;
    g.fillStyle = "#222320"; g.fillRect(x0, y0, 128, 128);
    g.fillStyle = "#74776e"; g.fillRect(x0 + 8, y0 + 8, 112, 112);
    g.fillStyle = "#1c1d1a"; g.fillRect(x0 + 24, y0 + 24, 80, 30); g.fillRect(x0 + 24, y0 + 74, 80, 30);
    g.fillStyle = "#8b8e84"; g.fillRect(x0 + 8, y0 + 56, 112, 16);
    speck(r, 120, ["#7a4623", "#4c4f49"], 3);
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry helpers ----

// map a geometry's 0..1 uv into an atlas rectangle
function remap(g, rect) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (rect[0] + u * rect[2]) / S, 1 - (rect[1] + (1 - v) * rect[3]) / S);
  }
  return g;
}

// non-indexed, with only position / normal / uv, so everything merges
function prep(g, rect) {
  if (rect) remap(g, rect);
  g = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
  return g;
}

// facepiece: five rings of eight, open at the back where the face goes
function facepiece() {
  const rings = [ // y, half width, half depth, z centre
    [0.0, 0.028, 0.030, 0.0],
    [0.05, 0.068, 0.060, -0.002],
    [0.11, 0.085, 0.072, 0.0],
    [0.17, 0.080, 0.070, -0.004],
    [0.215, 0.047, 0.040, -0.012],
  ];
  const pos = [], idx = [];
  const N = 8;
  rings.forEach(([y, hw, hd, zc]) => {
    for (let k = 0; k < N; k++) {
      const th = THREE.MathUtils.degToRad(-22.5 + 45 * k);
      pos.push(hw * Math.sin(th), y, zc + hd * Math.cos(th));
    }
  });
  const bc = pos.length / 3; pos.push(0, rings[0][0], rings[0][3]);
  const tc = pos.length / 3; pos.push(0, rings[4][0], rings[4][3]);
  const keep = (s) => ![3, 4, 5].includes(s); // sector s runs from vertex s to s+1
  for (let j = 0; j < 4; j++) {
    for (let s = 0; s < N; s++) {
      if (!keep(s)) continue;
      const a = j * N + s, b = j * N + ((s + 1) % N), c = (j + 1) * N + ((s + 1) % N), d = (j + 1) * N + s;
      idx.push(a, b, c, a, c, d);
    }
  }
  for (let s = 0; s < N; s++) {
    if (!keep(s)) continue;
    const s1 = (s + 1) % N;
    idx.push(bc, s1, s);
    idx.push(tc, 4 * N + s, 4 * N + s1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const uv = [];
  for (let i = 0; i < pos.length / 3; i++) {
    const ri = Math.floor(i / N), th = i < 5 * N ? THREE.MathUtils.degToRad(-22.5 + 45 * (i % N)) : 0;
    const t = th > Math.PI ? th - 2 * Math.PI : th;
    uv.push(0.5 + (i < 5 * N ? (((i % N) > 4 ? (i % N) - 8 : (i % N)) * 45 - 22.5) * Math.PI / 180 / 4 : 0), 1 - pos[i * 3 + 1] / 0.235);
  }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return prep(g, R.rubber);
}

// ribbed tube along points
function tube(pts, rad, sides, rect) {
  const n = pts.length, pos = [], nor = [], uv = [], idx = [];
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const T = pts[Math.min(i + 1, n - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const N = new THREE.Vector3().crossVectors(Math.abs(T.y) > 0.9 ? X : Y, T).normalize();
    const B = new THREE.Vector3().crossVectors(T, N);
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const d = N.clone().multiplyScalar(Math.cos(a)).add(B.clone().multiplyScalar(Math.sin(a)));
      const p = pts[i].clone().addScaledVector(d, rad[i]);
      pos.push(p.x, p.y, p.z); nor.push(d.x, d.y, d.z); uv.push(i / (n - 1), k / sides);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const a = i * (sides + 1) + k, b = a + 1, c = a + sides + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return prep(g, rect);
}

// flat strap strip through points, width along X
function strap(pts, hw, frayed) {
  const pos = [], nor = [], uv = [];
  const X = new THREE.Vector3(1, 0, 0);
  const total = pts.reduce((s, p, i) => (i ? s + p.distanceTo(pts[i - 1]) : 0), 0);
  let run = 0;
  const rows = pts.map((p, i) => {
    if (i) run += p.distanceTo(pts[i - 1]);
    const last = frayed && i === pts.length - 1;
    return { l: p.clone().addScaledVector(X, -hw).add(last ? new THREE.Vector3(0, 0, -0.012) : new THREE.Vector3()), r: p.clone().addScaledVector(X, hw * (last ? 0.6 : 1)), v: 1 - run / total };
  });
  const push = (p, n, u, v) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(u, v); };
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], b = rows[i + 1];
    const d = b.l.clone().add(b.r).sub(a.l.clone().add(a.r));
    const n = new THREE.Vector3().crossVectors(X, d).normalize();
    if (n.y < 0) n.negate();
    const tri = (p, q, r2, up, uq, ur) => {
      const gn = new THREE.Vector3().crossVectors(q.p.clone().sub(p.p), r2.p.clone().sub(p.p));
      const list = gn.dot(n) >= 0 ? [p, q, r2] : [p, r2, q];
      list.forEach((o) => push(o.p, n, o.u, o.v));
    };
    const A = { p: a.l, u: 0, v: a.v }, B = { p: a.r, u: 1, v: a.v }, C = { p: b.l, u: 0, v: b.v }, D = { p: b.r, u: 1, v: b.v };
    tri(A, B, C); tri(B, D, C);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return prep(g, R.web);
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default function make() {
  const tex = makeTexture();
  const mk = (o) => new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, ...o });
  const matMain = mk({ roughness: 0.88, metalness: 0 });
  const matMetal = mk({ roughness: 0.5, metalness: 0.45 });
  const matGlass = mk({ roughness: 0.12, metalness: 0.2 });

  const main = [], metal = [], glass = [];

  // facepiece
  main.push(facepiece());

  // eye lenses
  for (const sx of [-1, 1]) {
    const rim = new THREE.CylinderGeometry(0.044, 0.04, 0.024, 8, 1, true);
    rim.rotateX(Math.PI / 2);
    const lens = new THREE.CircleGeometry(0.039, 8);
    lens.translate(0, 0, 0.002);
    const place = (g) => { g.rotateY(sx * 0.42); g.translate(sx * 0.05, 0.133, 0.056); return g; };
    metal.push(prep(place(rim), R.metal));
    glass.push(prep(place(lens), R.glass));
  }

  // voicemitter at the chin: short cone with a grill face
  {
    const sn = new THREE.CylinderGeometry(0.03, 0.025, 0.05, 8, 1, true);
    sn.rotateX(Math.PI / 2); sn.translate(0, 0.055, 0.065);
    metal.push(prep(sn, R.metal));
    const gr = new THREE.CircleGeometry(0.03, 8);
    gr.translate(0, 0.055, 0.09);
    metal.push(prep(gr, R.grill));
  }

  // cheek port on the right, hose, canister
  {
    const port = new THREE.CylinderGeometry(0.013, 0.021, 0.03, 6, 1, true);
    port.rotateZ(-Math.PI / 2); port.translate(0.082, 0.07, 0.0);
    metal.push(prep(port, R.metal));

    const pts = [V(0.092, 0.07, 0.0), V(0.118, 0.077, 0.006), V(0.14, 0.062, 0.016), V(0.146, 0.048, 0.026), V(0.15, 0.037, 0.04)];
    main.push(tube(pts, [0.012, 0.0095, 0.012, 0.0095, 0.012], 6, R.hose));

    const prof = [[0, 0], [0.04, 0], [0.04, 0.09], [0.02, 0.108], [0, 0.108]].map((p) => new THREE.Vector2(p[0], p[1]));
    const can = new THREE.LatheGeometry(prof, 8);
    const vs = [0, 0.12, 0.75, 0.9, 1];
    const uv = can.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, i % 5 < 2 ? 0.06 : vs[i % 5]);
    can.rotateY(Math.PI / 8); can.rotateX(-Math.PI / 2);
    can.translate(0.15, 0.037, 0.14);
    main.push(prep(can, R.can));
  }

  // buckle on a lower strap and straps
  const straps = [
    strap([V(-0.063, 0.05, -0.025), V(-0.09, 0.003, -0.07), V(-0.085, 0.003, -0.17)], 0.011, false),
    strap([V(0.063, 0.05, -0.025), V(0.095, 0.003, -0.06), V(0.13, 0.003, -0.11)], 0.011, true),
    strap([V(-0.072, 0.17, -0.03), V(-0.12, 0.06, -0.075), V(-0.15, 0.003, -0.12), V(-0.17, 0.003, -0.22)], 0.011, false),
    strap([V(0.072, 0.17, -0.03), V(0.095, 0.13, -0.05), V(0.1, 0.1, -0.06)], 0.011, true),
    strap([V(0.0, 0.205, -0.03), V(0.0, 0.14, -0.12), V(0.0, 0.003, -0.14), V(0.0, 0.003, -0.24)], 0.012, false),
  ];
  const matStrap = matMain;
  const strapGeo = mergeGeometries(straps, false);

  {
    const b = new THREE.PlaneGeometry(0.03, 0.022);
    b.rotateX(-Math.PI / 2); b.translate(-0.085, 0.0045, -0.17);
    metal.push(prep(b, R.buckle));
  }

  const group = new THREE.Group();
  group.name = "gas-mask";
  const add = (geos, mat, name) => {
    const m = new THREE.Mesh(mergeGeometries(geos, false), mat);
    m.name = name; group.add(m);
  };
  add(main, matMain, "rubber");
  group.add(Object.assign(new THREE.Mesh(strapGeo, matStrap), { name: "straps" }));
  add(metal, matMetal, "metal");
  add(glass, matGlass, "lenses");
  return group;
}
