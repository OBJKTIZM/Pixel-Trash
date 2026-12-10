import * as THREE from "three";

// Produce bag, empty, crumpled, knotted at the neck. Lying along X, knot toward +X.
// One lofted sleeve (8-sided rings), a twisted neck, a knot, two torn ears.
// Fine crinkles live in the normal map, print and dirt in the colour map.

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

const S = 512;
const U_BODY = 0.8; // body uses u 0..0.8, the ears the strip beyond

function canvas() {
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  return c;
}

// draw a stroke so it wraps around the canvas edges (the bag wraps in v and the map must tile there)
function wrapped(ctx, fn) {
  for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
    ctx.save();
    ctx.translate(dx, dy);
    fn();
    ctx.restore();
  }
}

function heightMap(rand) {
  const c = canvas();
  const g = c.getContext("2d");
  g.fillStyle = "#808080";
  g.fillRect(0, 0, S, S);
  g.lineCap = "round";
  // a few long soft folds, running along the bag (canvas x = along the length, toward the neck)
  for (let i = 0; i < 12; i++) {
    const x = rand() * S, y = rand() * S, a = (rand() - 0.5) * 0.5, l = 90 + rand() * 150;
    const dx = Math.cos(a) * l, dy = Math.sin(a) * l, nx = -Math.sin(a), ny = Math.cos(a);
    wrapped(g, () => {
      g.lineCap = "round";
      g.lineWidth = 8 + rand() * 6;
      g.strokeStyle = "rgba(235,235,235,0.26)";
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke();
      g.lineWidth = 8;
      g.strokeStyle = "rgba(20,20,20,0.26)";
      g.beginPath(); g.moveTo(x + nx * 12, y + ny * 12); g.lineTo(x + nx * 12 + dx, y + ny * 12 + dy); g.stroke();
    });
  }
  // crinkles: many short straight sharp creases at every angle, each a thin ridge with a light and a dark side
  g.lineCap = "butt";
  const crease = (x, y, a, l) => {
    const nx = -Math.sin(a), ny = Math.cos(a);
    const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l;
    const w = 0.9 + rand() * 0.9, al = 0.3 + rand() * 0.4;
    wrapped(g, () => {
      g.lineWidth = w;
      g.strokeStyle = `rgba(252,252,252,${al})`;
      g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
      g.strokeStyle = `rgba(8,8,8,${al * 0.9})`;
      g.beginPath(); g.moveTo(x + nx * 1.6, y + ny * 1.6); g.lineTo(ex + nx * 1.6, ey + ny * 1.6); g.stroke();
    });
    return [ex, ey];
  };
  // singles
  for (let i = 0; i < 1100; i++) crease(rand() * S, rand() * S, rand() * Math.PI * 2, 4 + rand() * rand() * 30);
  // little stars: creases meeting at a point
  for (let i = 0; i < 180; i++) {
    const x = rand() * S, y = rand() * S, n = 3 + Math.floor(rand() * 3), a0 = rand() * Math.PI * 2;
    for (let k = 0; k < n; k++) crease(x, y, a0 + (k / n) * Math.PI * 2 + (rand() - 0.5) * 0.7, 5 + rand() * 18);
  }
  // zigzags: sharp straight runs that change direction at each end
  for (let i = 0; i < 180; i++) {
    let x = rand() * S, y = rand() * S, a = rand() * Math.PI * 2;
    const n = 2 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) {
      [x, y] = crease(x, y, a, 6 + rand() * 16);
      a += (rand() < 0.5 ? -1 : 1) * (0.7 + rand() * 0.8);
    }
  }
  // fine grain bumps
  const id = g.getImageData(0, 0, S, S);
  for (let i = 0; i < id.data.length; i += 4) {
    const n = (rand() - 0.5) * 14;
    id.data[i] = id.data[i + 1] = id.data[i + 2] = Math.max(0, Math.min(255, id.data[i] + n));
  }
  g.putImageData(id, 0, 0);
  return { c, data: id.data };
}

function normalFrom(hd, strength) {
  const c = canvas();
  const g = c.getContext("2d");
  const out = g.createImageData(S, S);
  const h = (x, y) => hd[(((y + S) % S) * S + ((x + S) % S)) * 4];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    // blur 3x3 a touch so grain does not alias
    const nx = (h(x - 1, y) - h(x + 1, y)) * strength / 255;
    const ny = (h(x, y + 1) - h(x, y - 1)) * strength / 255;
    const l = Math.hypot(nx, ny, 1);
    const i = (y * S + x) * 4;
    out.data[i] = (nx / l * 0.5 + 0.5) * 255;
    out.data[i + 1] = (ny / l * 0.5 + 0.5) * 255;
    out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
    out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  return c;
}

function colorMap(rand, hd) {
  const c = canvas();
  const g = c.getContext("2d");
  // 1 base: faintly green-white film, faded
  g.fillStyle = "#d3e0cf";
  g.fillRect(0, 0, S, S);
  // broad blotches of fade and dirt
  for (let i = 0; i < 46; i++) {
    const x = rand() * S, y = rand() * S, r = 30 + rand() * 90;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    const lighter = rand() < 0.5;
    const col = lighter ? "236,240,226" : (rand() < 0.5 ? "128,140,104" : "160,148,112");
    grd.addColorStop(0, `rgba(${col},${0.3 + rand() * 0.25})`);
    grd.addColorStop(1, `rgba(${col},0)`);
    wrapped(g, () => { g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2); });
  }
  // lower side (bottom is v 0 / 1 = canvas top and bottom edges) darker, dirtier
  const low = g.createLinearGradient(0, 0, 0, S);
  low.addColorStop(0, "rgba(120,108,80,0.42)");
  low.addColorStop(0.2, "rgba(120,108,80,0)");
  low.addColorStop(0.8, "rgba(120,108,80,0)");
  low.addColorStop(1, "rgba(120,108,80,0.42)");
  g.fillStyle = low; g.fillRect(0, 0, S, S);
  // the closed end (u 0) is dirtier
  const end = g.createLinearGradient(0, 0, 70, 0);
  end.addColorStop(0, "rgba(110,100,72,0.4)");
  end.addColorStop(1, "rgba(110,100,72,0)");
  g.fillStyle = end; g.fillRect(0, 0, 70, S);

  // faded printed pattern: a band of small leaves and tiny type, v around 0.45-0.75 (the top)
  g.save();
  for (let row = 0; row < 3; row++) {
    const y0 = S * (0.34 + row * 0.1);
    for (let k = 0; k < 15; k++) {
      const x = 22 + k * 25 + (row % 2) * 12 + rand() * 4;
      const y = (S - y0) + rand() * 3;
      g.save();
      g.translate(x, y);
      g.rotate((rand() - 0.5) * 1.2 + (row % 2 ? 0.5 : -0.5));
      g.fillStyle = `rgba(92,150,96,${0.3 + rand() * 0.15})`;
      g.beginPath(); g.moveTo(0, -8); g.quadraticCurveTo(7, -2, 0, 9); g.quadraticCurveTo(-7, -2, 0, -8); g.fill();
      g.strokeStyle = "rgba(60,110,70,0.32)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, -6); g.lineTo(0, 8); g.stroke();
      g.restore();
    }
  }
  // tiny invented type lines (dashes) and a faded stripe
  g.fillStyle = "rgba(80,120,100,0.28)";
  for (let l = 0; l < 3; l++) {
    let x = 30;
    while (x < 380) { const w = 4 + rand() * 12; g.fillRect(x, S * 0.62 - 26 + l * 9, w, 3); x += w + 3 + rand() * 4; }
  }
  g.fillStyle = "rgba(96,150,110,0.22)";
  g.fillRect(14, S * 0.285, 396, 5);
  g.restore();
  // print flaking and cracking all through: pale specks and hairline cracks eat into it
  for (let i = 0; i < 900; i++) {
    const x = rand() * 420, y = rand() * S, r = 1 + rand() * 2.5;
    g.fillStyle = `rgba(222,232,216,${0.5 + rand() * 0.4})`;
    g.fillRect(x, y, r, r * (0.6 + rand()));
  }
  g.strokeStyle = "rgba(226,234,220,0.6)"; g.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const x = rand() * 420, y = S * (0.25 + rand() * 0.45); let px = x, py = y;
    g.beginPath(); g.moveTo(px, py);
    for (let s = 0; s < 4; s++) { px += (rand() - 0.5) * 14; py += (rand() - 0.5) * 14; g.lineTo(px, py); }
    g.stroke();
  }

  // scuffed milky patches: broad pale streaks with grain
  for (let i = 0; i < 22; i++) {
    const x = rand() * S, y = rand() * S, a = rand() * Math.PI, l = 30 + rand() * 70;
    wrapped(g, () => {
      g.lineCap = "round";
      g.lineWidth = 6 + rand() * 14;
      g.strokeStyle = `rgba(238,240,232,${0.18 + rand() * 0.18})`;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    });
  }
  // water spots: pale centre, darker rim
  for (let i = 0; i < 16; i++) {
    const x = rand() * S, y = rand() * S, r = 4 + rand() * 12;
    wrapped(g, () => {
      g.fillStyle = "rgba(228,236,222,0.35)";
      g.beginPath(); g.ellipse(x, y, r, r * (0.7 + rand() * 0.3), rand() * 3, 0, 6.3); g.fill();
      g.strokeStyle = `rgba(122,118,88,${0.3 + rand() * 0.25})`; g.lineWidth = 1.4;
      g.stroke();
    });
  }
  // a smear of dried mud near one fold and a couple of dark grit specks
  for (let i = 0; i < 6; i++) {
    const x = 70 + rand() * 120, y = rand() * S;
    g.fillStyle = `rgba(96,80,52,${0.18 + rand() * 0.15})`;
    g.beginPath(); g.ellipse(x, y, 10 + rand() * 20, 4 + rand() * 8, rand() * 3, 0, 6.3); g.fill();
  }

  // 2 grain + 3 dirt in creases, from the height map (valleys packed with dirt, ridges whitened by stress)
  const id = g.getImageData(0, 0, S, S);
  const d = id.data;
  for (let i = 0; i < S * S; i++) {
    const hv = (hd[i * 4] - 128) / 127; // -1..1
    let r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
    if (hv < -0.15) {
      const k = Math.min(1, (-hv - 0.15) * 1.4) * 0.55;
      r += (84 - r) * k; gg += (72 - gg) * k; b += (50 - b) * k;
    } else if (hv > 0.25) {
      const k = Math.min(1, (hv - 0.25) * 1.2) * 0.4;
      r += (244 - r) * k; gg += (246 - gg) * k; b += (238 - b) * k;
    }
    const n = (rand() - 0.5) * 20 + (rand() < 0.04 ? (rand() - 0.5) * 70 : 0);
    d[i * 4] = Math.max(0, Math.min(255, r + n));
    d[i * 4 + 1] = Math.max(0, Math.min(255, gg + n));
    d[i * 4 + 2] = Math.max(0, Math.min(255, b + n * 0.9));
    d[i * 4 + 3] = 255;
  }

  // 4 broken edges: ears (strip beyond U_BODY) cut ragged; a torn hole and nibbled notches in the body
  const ear = [{ v: 0.27 }, { v: 0.73 }];
  const u0 = 0.84, u1 = 0.98, hw0 = 0.03, hw1 = 0.19;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = 1 - y / S;
    const i = (y * S + x) * 4;
    if (u > U_BODY + 0.005) {
      let a = 0;
      for (const e of ear) {
        const t = (u - u0) / (u1 - u0);
        if (t < -0.12 || t > 1.05) continue;
        const hw = hw0 + (hw1 - hw0) * Math.max(0, t);
        const s = (v - e.v) / hw;
        const jag = 0.05 * Math.sin(s * 19 + e.v * 9) + 0.04 * Math.sin(s * 41) + (rand() - 0.5) * 0.05;
        if (Math.abs(s) < 1.02 && t < 0.93 + jag - 0.2 * Math.abs(s) * Math.abs(s)) a = 255;
      }
      d[i + 3] = a;
    }
  }
  // torn hole in the top of the body
  const holes = [{ u: 0.3, v: 0.64, rx: 17, ry: 10, a: 0.4 }, { u: 0.12, v: 0.2, rx: 9, ry: 6, a: -0.6 }];
  for (const h of holes) {
    const cx = h.u * S, cy = (1 - h.v) * S;
    for (let y = -30; y <= 30; y++) for (let x = -40; x <= 40; x++) {
      const px = x * Math.cos(h.a) + y * Math.sin(h.a), py = -x * Math.sin(h.a) + y * Math.cos(h.a);
      const ang = Math.atan2(py, px);
      const rr = 1 + 0.28 * Math.sin(ang * 7 + h.u * 20) + 0.2 * Math.sin(ang * 13) + (rand() - 0.5) * 0.16;
      if ((px / h.rx) ** 2 + (py / h.ry) ** 2 < rr * rr) d[(Math.round(cy + y) * S + Math.round(cx + x)) * 4 + 3] = 0;
    }
  }
  // a few nibbled bits at the closed end where the film is brittle
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(rand() * 6), y = Math.floor(rand() * S);
    for (let k = 0; k < 4; k++) d[((y + k) % S * S + x) * 4 + 3] = rand() < 0.6 ? 0 : 255;
  }
  g.putImageData(id, 0, 0);
  return c;
}

function buildGeometry() {
  const rand = rng(7);
  const N = 8;
  const rows = [
    // x, rz, ry, z offset, twist
    { x: -0.122, rz: 0.030, ry: 0.018, zo: 0.000, twist: 0 },
    { x: -0.080, rz: 0.058, ry: 0.033, zo: 0.004, twist: 0.1 },
    { x: -0.030, rz: 0.065, ry: 0.036, zo: 0.010, twist: -0.1 },
    { x: 0.022, rz: 0.044, ry: 0.030, zo: 0.000, twist: 0.3 },
    { x: 0.064, rz: 0.013, ry: 0.013, zo: -0.014, twist: 2.4 },
    { x: 0.086, rz: 0.021, ry: 0.019, zo: -0.016, twist: 3.3 },
  ];
  const capX = -0.130, apexX = 0.101;
  const xmin = capX, xmax = 0.1;
  const pos = [], uv = [], idx = [], wind = [];
  const rowStart = [];

  // fold: two vertices pulled in on the middle rows (a long crease), one pushed out (a bulge)
  const pull = (i, k) => {
    if (i === 1 || i === 2) { if (k === 2) return 0.62; if (k === 7) return 0.82; if (k === 4) return 1.12; }
    if (i === 3 && k === 2) return 0.7;
    if (i === 2 && k === 5) return 1.1;
    return 1;
  };
  const windOf = (x) => {
    const t = (x - 0.022) / (0.064 - 0.022);
    return t >= 1 ? 0 : t <= 0 ? 1 : 1 - t * t * (3 - 2 * t) * 0.9 - 0.1 * t;
  };
  const uOf = (x) => U_BODY * (x - xmin) / (apexX - xmin);

  rows.forEach((r, i) => {
    rowStart.push(pos.length / 3);
    for (let k = 0; k <= N; k++) {
      const kk = k % N;
      const th = -Math.PI / 2 + (2 * Math.PI * kk) / N + r.twist;
      const j = (i === 0 ? 1 : 0.88 + 0.24 * ((i * 7 + kk * 13) % 5) / 4) * pull(i, kk);
      let y = r.ry * 0.95 + Math.sin(th) * r.ry * j;
      const z = r.zo + Math.cos(th) * r.rz * j;
      if (y < 0) y = 0.0;
      pos.push(r.x, y, z);
      uv.push(uOf(r.x), k / N);
      wind.push(windOf(r.x));
    }
  });
  // closed end: a fan to a flattened cap point
  const capStart = pos.length / 3;
  for (let k = 0; k < N; k++) {
    pos.push(capX, 0.012, 0.0);
    uv.push(0, (k + 0.5) / N);
    wind.push(1);
  }
  for (let k = 0; k < N; k++) idx.push(capStart + k, rowStart[0] + k + 1, rowStart[0] + k);
  // bands
  for (let i = 0; i < rows.length - 1; i++) {
    for (let k = 0; k < N; k++) {
      const a = rowStart[i] + k, b = rowStart[i] + k + 1, c = rowStart[i + 1] + k, d = rowStart[i + 1] + k + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  // knot end: fan to the knot apex
  const lastRow = rows.length - 1;
  const apexStart = pos.length / 3;
  for (let k = 0; k < N; k++) {
    pos.push(apexX, 0.017, -0.017);
    uv.push(U_BODY, (k + 0.5) / N);
    wind.push(0);
  }
  for (let k = 0; k < N; k++) idx.push(rowStart[lastRow] + k, rowStart[lastRow] + k + 1, apexStart + k);

  const bodyVerts = pos.length / 3;
  // ears: two torn flaps spreading from the knot, each a quad, drooping to the ground
  const ear = (side, v0) => {
    const o = pos.length / 3;
    const bx = apexX - 0.004, by = 0.018, bz = -0.017;
    const tipx = 0.129, tipz = bz + side * 0.017;
    pos.push(bx, by + 0.003, bz - side * 0.003, bx, by - 0.003, bz + side * 0.003);
    pos.push(tipx, 0.010, tipz - side * 0.003, tipx - 0.004, 0.006, tipz + side * 0.013);
    // map the ear into its strip, narrow at the base, wide at the tip
    const vm = v0;
    uv.push(0.84, vm - 0.03, 0.84, vm + 0.03, 0.98, vm - 0.19, 0.98, vm + 0.19);
    wind.push(0.15, 0.15, 0.6, 0.6);
    // winding picked so the face leans up
    if (side > 0) idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    else idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
  };
  // uv arrays above were pushed pairwise, fix pairing in a flat array
  ear(1, 0.27);
  ear(-1, 0.73);

  // flatten uv from the pairwise pushes: uv was pushed as numbers already, ok
  const geo = new THREE.BufferGeometry();
  const posA = new Float32Array(pos);
  geo.setAttribute("position", new THREE.BufferAttribute(posA, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uv), 2));
  const col = new Float32Array(wind.length * 3);
  wind.forEach((w, i) => { col[i * 3] = w; });
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  // weld normals across the UV seam and the caps (positions match, uv differs) on the body only
  const nA = geo.attributes.normal;
  const groups = new Map();
  for (let i = 0; i < bodyVerts; i++) {
    const key = `${posA[i * 3].toFixed(5)},${posA[i * 3 + 1].toFixed(5)},${posA[i * 3 + 2].toFixed(5)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(i);
  }
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const s = new THREE.Vector3();
    g.forEach((i) => s.add(new THREE.Vector3().fromBufferAttribute(nA, i)));
    s.normalize();
    g.forEach((i) => nA.setXYZ(i, s.x, s.y, s.z));
  }
  nA.needsUpdate = true;

  // re-centre: x middle at 0, bottom on the ground, z middle at 0
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  return geo;
}

export default function make() {
  const rand = rng(1234);
  const h = heightMap(rand);
  const normalTex = new THREE.CanvasTexture(normalFrom(h.data, 3.2));
  normalTex.colorSpace = THREE.NoColorSpace;
  normalTex.wrapS = normalTex.wrapT = THREE.RepeatWrapping;
  const colorTex = new THREE.CanvasTexture(colorMap(rng(99), h.data));
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({
    map: colorTex,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.5,
    metalness: 0.0,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(buildGeometry(), mat);
  mesh.name = "produce bag";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
