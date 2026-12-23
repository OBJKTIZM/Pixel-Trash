import * as THREE from "three";

// A broken piece of bathroom mirror, 130 x 80 x 4 mm. Plan coordinates are in
// millimetres: u runs along X, v along Z (+v is the front).
const MM = 0.001, THICK = 4;

// Top outline: the corner of a square mirror. 0-5 are the two factory edges (front and left,
// meeting in a 12 mm rounded corner, centre -53,28); the rest is broken. 6 is a sharp angle,
// 6-10 the long hollow run, 10 the narrow point. 7 and 11 are the two ends of the crack.
const OUT = [
  [36, 40], [-53, 40], [-59, 38.4], [-63.4, 34], [-65, 28], [-65, -34],
  [-30, -40], [-6, -29], [20, -22], [44, -17.5], [65, -14], [21, 4], [29.5, 22], [28, 26.5]
];
// The underside: one corner fewer, and drawn in a little along the breaks, so they slant.
const UNDER = [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13];
const SLANT = { 6: [1, 1.6], 7: [0, 1.8], 9: [-0.8, 1.4], 11: [-1.6, -0.4], 12: [-1.2, 0.3], 13: [-0.5, 0] };

// ---------- lie of the plate: tip on the ground, far end 8 mm up, a slight fold at the crack
const P0 = OUT[7], P1 = OUT[11]; // the crack
const CL = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]);
const CN = [-(P1[1] - P0[1]) / CL, (P1[0] - P0[0]) / CL]; // towards the factory corner
const side = (u, v) => (u - P0[0]) * CN[0] + (v - P0[1]) * CN[1];
const height = (u, v) => 0.033 * (65 - u) + 0.043 * Math.max(0, side(u, v));
const top = i => new THREE.Vector3(OUT[i][0] * MM, (height(...OUT[i]) + THICK) * MM, OUT[i][1] * MM);
const under = i => {
  const u = OUT[i][0] + (SLANT[i]?.[0] || 0), v = OUT[i][1] + (SLANT[i]?.[1] || 0);
  return new THREE.Vector3(u * MM, height(u, v) * MM, v * MM);
};

// ---------- texture atlas
const W = 512, S = 3.85, PAD = 6;
const topPx = (u, v) => [PAD + (u + 65) * S, PAD + (v + 40) * S];
const S2 = 1.9;
const backPx = (u, v) => [8 + (u + 65) * S2, 336 + (v + 40) * S2];
const BROKEN = { x: 272, y: 336, w: 232, h: 56 };
const FINISH = { x: 272, y: 408, w: 232, h: 56 };
const uvOf = ([x, y]) => [x / W, 1 - y / W];

function rng(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function canvas() {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  return c;
}

function dab(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(0.55, `rgba(${rgb},${a * 0.75})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function paintAtlas() {
  const c = canvas(), g = c.getContext("2d"), R = rng(77);
  const gauss = () => (R() + R() + R() - 1.5) / 1.5;

  // silver face
  g.fillStyle = "#b9c0bf";
  g.fillRect(0, 0, W, 326);
  // the two halves differ by a breath of tone
  const half = (ids, fill) => {
    g.beginPath();
    ids.forEach((i, k) => g[k ? "lineTo" : "moveTo"](...topPx(...OUT[i])));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };
  half([7, 8, 9, 10, 11], "rgba(34,44,52,0.2)");

  // slow haze in the silver
  for (let i = 0; i < 90; i++) {
    const light = R() < 0.5;
    dab(g, R() * W, R() * 320, 22 + R() * 55, light ? "214,218,214" : "112,114,108", 0.07 + R() * 0.07);
  }

  // a faint slanted sheen, the thing that says glass
  g.save();
  g.translate(...topPx(-20, 0));
  g.rotate(0.6);
  for (const [at, wide, light] of [[-10, 46, 0.3], [34, 16, 0.2]]) {
    const gr = g.createLinearGradient(at - wide, 0, at + wide, 0);
    gr.addColorStop(0, "rgba(236,244,244,0)");
    gr.addColorStop(0.5, `rgba(236,244,244,${light})`);
    gr.addColorStop(1, "rgba(236,244,244,0)");
    g.fillStyle = gr;
    g.fillRect(at - wide, -360, wide * 2, 720);
  }
  g.restore();
  g.fillStyle = "#a6aba9";

  // bevel on the factory edge: a band about 8 mm wide
  g.save();
  g.beginPath();
  OUT.forEach((p, k) => g[k ? "lineTo" : "moveTo"](...topPx(...p)));
  g.closePath();
  g.clip();
  const inner = off => {
    const r = 12 - off, [cx, cy] = topPx(-53, 28);
    g.beginPath();
    g.moveTo(...topPx(44, 40 - off));
    g.lineTo(...topPx(-53, 40 - off));
    g.arc(cx, cy, r * S, Math.PI / 2, Math.PI);
    g.lineTo(...topPx(-65 + off, -45));
    g.stroke();
  };
  g.lineJoin = "round";
  g.lineWidth = 16 * S; g.strokeStyle = "rgba(208,212,206,0.26)"; inner(0);
  g.lineWidth = 3; g.strokeStyle = "rgba(226,234,230,0.55)"; inner(7.6);
  g.lineWidth = 2; g.strokeStyle = "rgba(62,70,68,0.45)"; inner(8.4);
  g.lineWidth = 6; g.strokeStyle = "rgba(70,84,80,0.45)"; inner(0.5);
  g.restore();

  // dust settled over the tip end
  for (let i = 0; i < 3400; i++) {
    const u = 65 - Math.abs(gauss()) * 62 - R() * 6, v = -40 + R() * 80;
    const t = Math.min(1, Math.max(0, (u - 6 + 5 * Math.sin(v * 0.17) + gauss() * 8) / 36));
    if (t <= 0) continue;
    const [x, y] = topPx(u, v);
    dab(g, x, y, 2 + R() * 8, R() < 0.7 ? "180,170,146" : "134,124,104", (0.08 + R() * 0.22) * (0.35 + t));
  }
  for (let i = 0; i < 1100; i++) {
    const u = 65 - R() * R() * 45, v = -34 + R() * 50;
    const [x, y] = topPx(u, v);
    g.fillStyle = R() < 0.6 ? "rgba(198,186,160,0.4)" : "rgba(92,80,62,0.3)";
    g.fillRect(x, y, 1 + R(), 1 + R());
  }

  // silver rot, eating in from the broken edges only
  const broken = [5, 6, 7, 8, 9, 10, 11, 12, 13, 0];
  const onEdge = (i, j, t) => [OUT[i][0] + (OUT[j][0] - OUT[i][0]) * t, OUT[i][1] + (OUT[j][1] - OUT[i][1]) * t];
  const inward = (i, j) => {
    const dx = OUT[j][0] - OUT[i][0], dy = OUT[j][1] - OUT[i][1], l = Math.hypot(dx, dy);
    return [-dy / l, dx / l];
  };
  // a thin uneven tarnish along every break
  for (let k = 0; k + 1 < broken.length; k++) {
    const i = broken[k], j = broken[k + 1], n = inward(i, j);
    const len = Math.hypot(OUT[j][0] - OUT[i][0], OUT[j][1] - OUT[i][1]);
    // uneven stretches, some nearly clean
    const stretch = Array.from({ length: Math.ceil(len / 4) + 2 }, () => R() * R());
    for (let s = 0; s < len * 11; s++) {
      const t = R(), [u, v] = onEdge(i, j, t);
      const f = t * len / 4, q = Math.floor(f);
      const heavy = stretch[q] + (stretch[q + 1] - stretch[q]) * (f - q);
      const d = R() * R() * (0.3 + 4.2 * heavy);
      const [x, y] = topPx(u + n[0] * d, v + n[1] * d);
      dab(g, x, y, 0.8 + R() * R() * 6, R() < 0.55 ? "76,58,40" : "34,28,22", (0.08 + R() * 0.3) * (0.5 + heavy));
    }
  }
  // the heavy places: [edge from, edge to, position, spread along mm, depth mm, amount]
  const rot = [
    [6, 7, 0.15, 13, 13, 1.0],
    [11, 10, 0.2, 11, 9, 0.9],
    [8, 9, 0.5, 12, 6, 0.6],
    [5, 6, 0.3, 7, 6, 0.4]
  ];
  for (const [a, b, at, spread, depth, amount] of rot) {
    const i = Math.min(a, b), j = Math.max(a, b), n = inward(i, j), t0 = a < b ? at : 1 - at;
    const len = Math.hypot(OUT[j][0] - OUT[i][0], OUT[j][1] - OUT[i][1]);
    const tan = [(OUT[j][0] - OUT[i][0]) / len, (OUT[j][1] - OUT[i][1]) / len];
    const place = (along, d) => {
      const [u, v] = onEdge(i, j, t0);
      return topPx(u + tan[0] * along + n[0] * d, v + tan[1] * along + n[1] * d);
    };
    // brown bloom, then ragged black core, then pinholes further in
    for (let s = 0; s < 260 * amount; s++) {
      const along = gauss() * spread * 1.2;
      const d = Math.abs(gauss()) * depth * (1 - Math.abs(along) / (spread * 1.5));
      dab(g, ...place(along, d), 3 + R() * 7, R() < 0.6 ? "92,68,44" : "112,90,60", 0.1 + R() * 0.2);
    }
    for (let s = 0; s < 190 * amount; s++) {
      const along = gauss() * spread, d = R() * R() * depth * 0.7 * Math.max(0.1, 1 - Math.abs(along) / spread);
      dab(g, ...place(along, d), 1.5 + R() * 5, R() < 0.75 ? "24,19,15" : "58,40,26", 0.35 + R() * 0.5);
    }
    for (let s = 0; s < 30 * amount; s++) {
      const along = gauss() * spread * 1.4, d = 1 + R() * depth * 1.25;
      const [x, y] = place(along, d);
      const r = 0.8 + R() * R() * 3.2;
      dab(g, x, y, r * 3, "112,88,58", 0.28);
      for (let q = 0; q < 6; q++)
        dab(g, x + gauss() * r * 1.8, y + gauss() * r * 1.8, 0.8 + R() * r, "36,27,19", 0.35 + R() * 0.4);
    }
  }

  // the crack: a hairline with a soft glint beside it, a little wandering
  const wander = [0, 0.15, 0.3, 0.4, 0.5, -0.15, -0.3, -0.25, -0.2, -0.1, -0.1, -0.05, 0];
  const pts = wander.map((w, k) => {
    const t = k / (wander.length - 1);
    return topPx(P0[0] + (P1[0] - P0[0]) * t + CN[0] * w * 2, P0[1] + (P1[1] - P0[1]) * t + CN[1] * w * 2);
  });
  g.lineCap = "round";
  for (let k = 0; k + 1 < pts.length; k++) {
    const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
    const line = (dx, width, style) => {
      g.lineWidth = width; g.strokeStyle = style;
      g.beginPath(); g.moveTo(x0 + dx, y0); g.lineTo(x1 + dx, y1); g.stroke();
    };
    line(2, 2.4, `rgba(218,226,222,${0.2 + 0.45 * Math.abs(Math.sin(k * 1.9))})`);
    line(0, 1.3 + R() * 0.8, `rgba(36,40,38,${0.5 + R() * 0.35})`);
  }
  for (let k = 0; k < 90; k++) {
    const t = R() * R() * 0.3, i = Math.floor(t * 12);
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], f = t * 12 - i;
    dab(g, x0 + (x1 - x0) * f + gauss() * 5, y0 + (y1 - y0) * f, 1 + R() * 3.5, R() < 0.5 ? "66,50,34" : "28,22,17", 0.45);
  }

  // back paint
  g.fillStyle = "#6f3d30";
  g.fillRect(0, 326, 264, W - 326);
  for (let i = 0; i < 45; i++)
    dab(g, 30 + R() * 200, 360 + R() * 120, 12 + R() * 26, R() < 0.5 ? "132,78,60" : "82,42,32", 0.12);

  // edges: glass seen from the side, the paint showing as a thin line underneath
  for (const [box, base, finished] of [[BROKEN, "#474d45", false], [FINISH, "#656b61", true]]) {
    g.save();
    g.beginPath();
    g.rect(box.x - 8, box.y - 8, box.w + 16, box.h + 16);
    g.clip();
    g.fillStyle = base;
    g.fillRect(box.x - 8, box.y - 8, box.w + 16, box.h + 16);
    if (finished) {
      for (let i = 0; i < 30; i++)
        dab(g, box.x + R() * box.w, box.y + R() * box.h, 8 + R() * 18, R() < 0.5 ? "126,132,120" : "74,80,70", 0.2);
      g.fillStyle = "rgba(152,158,144,0.45)";
      g.fillRect(box.x - 8, box.y + 3, box.w + 16, 5);
    } else {
      // shell-shaped ripples of a glass break
      for (let i = 0; i < 46; i++) {
        const x = box.x + R() * box.w, y = box.y + R() * box.h, r = 10 + R() * 26, a = R() * 6.28;
        g.lineWidth = 1.5 + R() * 3;
        g.strokeStyle = R() < 0.55 ? `rgba(128,136,122,${0.08 + R() * 0.2})` : `rgba(32,38,32,${0.1 + R() * 0.25})`;
        g.beginPath();
        g.arc(x, y, r, a, a + 0.6 + R());
        g.stroke();
      }
      for (let i = 0; i < 110; i++)
        dab(g, box.x + R() * box.w, box.y + box.h * (0.5 + R() * 0.5), 2 + R() * 6, "44,34,24", 0.25);
    }
    for (let x = box.x - 8; x < box.x + box.w + 8; x += 2) {
      g.fillStyle = "rgba(96,52,40,0.85)";
      g.fillRect(x, box.y + box.h - 9 - R() * 3, 2, 24);
    }
    g.restore();
  }

  // fine grain and slow unevenness over everything
  const coarse = (step) => {
    const n = Math.ceil(W / step) + 2, q = Array.from({ length: n * n }, () => R() - 0.5);
    return (x, y) => {
      const i = Math.floor(x / step), j = Math.floor(y / step), a = x / step - i, b = y / step - j;
      const at = (p, r) => q[r * n + p];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    };
  };
  const slow = coarse(38), fine = coarse(2);
  const img = g.getImageData(0, 0, W, W), d = img.data;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const k = 1 + slow(x, y) * 0.1 + fine(x, y) * 0.09 + (R() - 0.5) * 0.035;
    const o = (y * W + x) * 4;
    d[o] *= k; d[o + 1] *= k; d[o + 2] *= k;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// The bevel's slope, as a normal map for the face.
function paintNormals() {
  const c = canvas(), g = c.getContext("2d");
  const img = g.createImageData(W, W), d = img.data;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    let nx = 0, ny = 0;
    if (y < 326) {
      const u = (x - PAD) / S - 65, v = (y - PAD) / S - 40;
      let dist = 99, ou = 0, ov = 0;
      if (u < -53 && v > 28) {
        const l = Math.hypot(u + 53, v - 28);
        dist = 12 - l; ou = (u + 53) / l; ov = (v - 28) / l;
      } else {
        if (u <= 42 && v > 0) { dist = 40 - v; ov = 1; }
        if (u < -53 && u + 65 < dist) { dist = u + 65; ou = -1; ov = 0; }
      }
      const tilt = 0.2 * (1 - smooth(7.4, 8.6, dist));
      nx = ou * Math.sin(tilt); ny = -ov * Math.sin(tilt);
    }
    const o = (y * W + x) * 4;
    d[o] = 128 + nx * 127;
    d[o + 1] = 128 + ny * 127;
    d[o + 2] = 128 + Math.sqrt(1 - nx * nx - ny * ny) * 127;
    d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ---------- geometry
function bucket() {
  return { p: [], n: [], t: [] };
}
// add one triangle, turned so that it faces along `out`
function tri(b, pts, uvs, out, normal) {
  const n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
  const order = n.dot(out) < 0 ? [0, 2, 1] : [0, 1, 2];
  if (order[1] === 2) n.negate();
  for (const k of order) {
    b.p.push(...pts[k].toArray());
    b.t.push(...uvs[k]);
    b.n.push(...(normal || n).toArray());
  }
}
function toGeometry(b) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(b.t, 2));
  return g;
}

function face(b, ids, at, map, up, tilt) {
  const flat = ids.map(i => new THREE.Vector2(...OUT[i]));
  for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
    const id = t.map(k => ids[k]), p = id.map(at);
    let normal = null;
    if (tilt) {
      normal = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0])).normalize();
      if (normal.y < 0) normal.negate();
      normal.add(tilt).normalize();
    }
    tri(b, p, id.map(i => uvOf(map(...OUT[i]))), new THREE.Vector3(0, up, 0), normal);
  }
}

export default function make() {
  const front = bucket(), back = bucket(), rimBroken = bucket(), rimFinish = bucket();
  const left = [11, 12, 13, 0, 1, 2, 3, 4, 5, 6, 7], right = [7, 8, 9, 10, 11];
  face(front, left, top, topPx, 1, new THREE.Vector3(-0.03, 0, 0.06));
  face(front, right, top, topPx, 1, new THREE.Vector3(0.04, 0, -0.05));
  face(back, left.filter(i => UNDER.includes(i)), under, backPx, -1);
  face(back, right.filter(i => UNDER.includes(i)), under, backPx, -1);

  // the rim: a zip between the two outlines
  const N = OUT.length, along = [0];
  for (let i = 0; i < N; i++) {
    const a = OUT[i], b = OUT[(i + 1) % N];
    along.push(along[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const finishedLength = along[5];
  const outward = i => {
    const a = OUT[i % N], b = OUT[(i + 1) % N];
    return new THREE.Vector3(b[1] - a[1], 0, -(b[0] - a[0])).normalize();
  };
  UNDER.forEach((from, k) => {
    const to = UNDER[k + 1] ?? N, mid = from + Math.ceil((to - from) / 2);
    const finished = from < 5;
    const box = finished ? FINISH : BROKEN;
    const [start, span] = finished ? [0, finishedLength] : [finishedLength, along[N] - finishedLength];
    const uv = (i, low) => uvOf([box.x + box.w * (along[i] - start) / span, box.y + (low ? box.h - 2 : 2)]);
    const b = finished ? rimFinish : rimBroken;
    const out = new THREE.Vector3();
    for (let i = from; i < to; i++) out.add(outward(i));
    out.normalize();
    for (let i = from; i < to; i++) {
      const low = i < mid ? from : to;
      tri(b, [top(i % N), top((i + 1) % N), under(low % N)], [uv(i, false), uv(i + 1, false), uv(low, true)], outward(i));
    }
    tri(b, [under(from % N), top(mid % N), under(to % N)], [uv(from, true), uv(mid, false), uv(to, true)], out);
  });

  // round the factory corner; keep the breaks crisp but not faceted
  const soft = (b, angle) => {
    const key = i => [0, 1, 2].map(k => Math.round(b.p[i * 3 + k] * 1e5)).join();
    const at = new Map(), count = b.p.length / 3;
    const face = i => new THREE.Vector3(b.n[i * 3], b.n[i * 3 + 1], b.n[i * 3 + 2]);
    for (let i = 0; i < count; i++) at.set(key(i), [...(at.get(key(i)) || []), face(i)]);
    const n = [];
    for (let i = 0; i < count; i++) {
      const own = face(i), sum = new THREE.Vector3();
      for (const other of at.get(key(i))) if (own.angleTo(other) < angle) sum.add(other);
      n.push(...sum.normalize().toArray());
    }
    return toGeometry({ p: b.p, n, t: b.t });
  };
  const parts = [toGeometry(front), toGeometry(back), soft(rimBroken, 0.55), soft(rimFinish, 0.75)];

  const geo = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "uv"]) {
    const size = name === "uv" ? 2 : 3;
    const all = parts.flatMap(p => Array.from(p.getAttribute(name).array));
    geo.setAttribute(name, new THREE.Float32BufferAttribute(all, size));
  }
  const frontCount = parts[0].getAttribute("position").count;
  geo.addGroup(0, frontCount, 0);
  geo.addGroup(frontCount, geo.getAttribute("position").count - frontCount, 1);

  const map = new THREE.CanvasTexture(paintAtlas());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(paintNormals());
  normalMap.anisotropy = 8;

  const silver = new THREE.MeshStandardMaterial({ name: "silver", map, normalMap, metalness: 0.9, roughness: 0.18 });
  const glass = new THREE.MeshStandardMaterial({ name: "paint_and_glass", map, metalness: 0, roughness: 0.42 });

  const mesh = new THREE.Mesh(geo, [silver, glass]);
  mesh.name = "mirror_shard";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "mirror shard";
  group.add(mesh);
  return group;
}
