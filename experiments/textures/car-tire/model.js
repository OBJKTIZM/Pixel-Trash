import * as THREE from "three";
import { weather } from "/experiments/textures/kit/wear.js";

// The car tire (experiments/spec-weight/bare/car-tire) with its shape and texture layout untouched, painted by the kit.
export const steps = ["lowest"], ages = [0, 0.5, 1];

function shape() {
  const N = 48; // segments around (16 lugs of 3)
  // Half section, bead to shoulder: [z, r]
  const side = [
    [0.072, 0.19], // bead seat edge
    [0.093, 0.203], // bead lip
    [0.101, 0.238],
    [0.104, 0.275], // widest point of the sidewall
    [0.093, 0.307], // upper sidewall
  ];
  const tread = [
    [-0.072, 0.324],
    [-0.025, 0.33],
    [0.025, 0.33],
    [0.072, 0.324],
  ];
  const ring = [
    ...side.map(([z, r]) => [-z, r]), // 0..4 back side, bead -> shoulder
    ...tread, // 5..8
    ...side.slice().reverse().map(([z, r]) => [z, r]), // 9..13 front side
  ];
  const M = ring.length;

  // cumulative length along the section -> v
  const cum = [0];
  for (let j = 1; j < M; j++) {
    cum.push(cum[j - 1] + Math.hypot(ring[j][0] - ring[j - 1][0], ring[j][1] - ring[j - 1][1]));
  }
  const total = cum[M - 1];
  const vv = cum.map((c) => (c / total) * 0.96);
  const V_BORE = 0.985;

  // ---------- geometry ----------
  const pos = [];
  const uvs = [];
  const sag = 0.03;
  for (let i = 0; i <= N; i++) {
    const ii = i % N;
    const th = (2 * Math.PI * i) / N;
    const s = Math.sin(th);
    const cs = Math.cos(th);
    const lug = ii >= 15 && ii <= 19 ? 0.3 : 1; // bald patch
    let dth = th > Math.PI ? th - 2 * Math.PI : th;
    const w = Math.max(0, 1 - Math.abs(dth) / 0.6);
    for (let j = 0; j < M; j++) {
      let [z, r] = ring[j];
      if ((j === 5 || j === 8) && ii % 3 === 0) r -= 0.012 * lug;
      if ((j === 6 || j === 7) && (ii + 2) % 3 === 0) r -= 0.009 * lug;
      const f = (r - 0.19) / 0.14; // 0 at bead, 1 at tread
      // bubble on the front sidewall
      const dd = Math.min(Math.abs(ii - 34), N - Math.abs(ii - 34));
      const fall = dd === 0 ? 1 : dd === 1 ? 0.55 : dd === 2 ? 0.2 : 0;
      if (fall > 0 && j >= 9 && j <= 11) z += fall * (j === 10 ? 0.016 : j === 9 ? 0.01 : 0.008);
      // sag: bulge the sidewalls and flatten the tread at the bottom
      z *= 1 + 0.1 * f * w * (j < 7 ? 1 : 1);
      let x = r * s;
      let y = -r * cs;
      y = Math.max(y, -(r - sag * f));
      pos.push(x, y, z);
      uvs.push(ii === 0 && i === N ? 1 : i / N, vv[j]);
    }
  }
  const nMain = (N + 1) * M;
  // bore (inside of the bead hole)
  for (let i = 0; i <= N; i++) {
    const th = (2 * Math.PI * i) / N;
    for (const j of [0, M - 1]) {
      pos.push(0.19 * Math.sin(th), -0.19 * Math.cos(th), ring[j][0]);
      uvs.push(i / N, V_BORE);
    }
  }

  const idx = [];
  const P = (k) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
  const main = (i, j) => i * M + j;
  const bore = (i, k) => nMain + i * 2 + k;
  const test = (a, b, c, want) =>
    new THREE.Vector3().subVectors(P(b), P(a)).cross(new THREE.Vector3().subVectors(P(c), P(a))).dot(want) > 0;
  const q = N / 4;
  const pq = P(main(q, 6));
  const flipMain = !test(main(q, 6), main(q + 1, 6), main(q, 7), new THREE.Vector3(pq.x, pq.y, 0));
  const pb = P(bore(q, 0));
  const flipBore = !test(bore(q, 0), bore(q + 1, 0), bore(q, 1), new THREE.Vector3(-pb.x, -pb.y, 0));
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M - 1; j++) {
      const a = main(i, j), b = main(i + 1, j), c = main(i, j + 1), d = main(i + 1, j + 1);
      if (!flipMain) idx.push(a, b, c, b, d, c);
      else idx.push(a, c, b, b, c, d);
    }
    const a = bore(i, 0), b = bore(i + 1, 0), c = bore(i, 1), d = bore(i + 1, 1);
    if (!flipBore) idx.push(a, b, c, b, d, c);
    else idx.push(a, c, b, b, c, d);
  }

  // ground the lowest point
  let minY = Infinity;
  for (let k = 1; k < pos.length; k += 3) minY = Math.min(minY, pos[k]);
  for (let k = 1; k < pos.length; k += 3) pos[k] -= minY;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // weld the shading across the texture seam
  const nrm = geo.attributes.normal;
  const weld = (a, b) => {
    const x = nrm.getX(a) + nrm.getX(b), y = nrm.getY(a) + nrm.getY(b), z = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    nrm.setXYZ(a, x / l, y / l, z / l);
    nrm.setXYZ(b, x / l, y / l, z / l);
  };
  for (let j = 0; j < M; j++) weld(main(0, j), main(N, j));
  for (let k = 0; k < 2; k++) weld(bore(0, k), bore(N, k));

  return { geo, vv, total };
}

// ---------- The maker's marks, as the original draws them: grooves, ribs and moulded lettering ----------
const W = 1024, H = 1024, N = 48;
function marks(vv, total) {
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d", { willReadFrequently: true }), Y = (j) => vv[j] * H, X = (i) => (i / N) * W, k = (H * 0.96) / total / (W / (2 * Math.PI * 0.265));
  const wrap = (x, fn) => { fn(x); fn(x - W); fn(x + W); };
  const line = (y, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); };
  for (const [a, b] of [[0, 1], [12, 13]]) { g.fillStyle = "#1b1a19"; g.fillRect(0, Y(a), W, Y(b) - Y(a)); }
  for (const j of [1, 12, 4, 9]) line(Y(j), "#3b3a37", 5);
  for (const j of [2, 11]) line(Y(j), "#232220", 3);
  const texts = [[40, "TREADWELL", 21], [300, "205/55 R16", 15], [545, "TREADWELL", 21], [820, "TUBELESS", 15]];
  const label = (j0, j1, flip) => {
    const yc = (Y(j0) + Y(j1)) / 2, put = (x, dy, t) => wrap(x, (xx) => { g.save(); g.translate(xx, yc + (flip ? -dy : dy)); g.scale(1, flip ? -k : k); g.fillText(t, 0, 0); g.restore(); });
    g.fillStyle = "rgba(150,144,132,0.62)"; g.textBaseline = "middle";
    for (const [x, t, S] of texts) { g.font = `bold ${S}px Arial, Helvetica, sans-serif`; put(x, S === 15 ? 14 : 0, t); }
    g.font = "bold 11px Arial"; put(690, -40, "DOT 2B4X 0412");
  };
  label(10, 11, true); label(2, 3, false);
  g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#070706";
  for (let m = 0; m < 16; m++) {
    const a = 3 * m, b = a + 1, path = (w, ...runs) => { g.lineWidth = w; g.beginPath(); for (const r of runs) r.forEach(([i, j], n) => g[n ? "lineTo" : "moveTo"](X(i), Y(j))); g.stroke(); };
    path(7, [[a, 5], [b, 6], [b, 7], [a, 8]]); path(2, [[a + 1.5, 5], [b + 1.5, 6]], [[a + 1.5, 8], [b + 1.5, 7]]);
  }
  line((Y(5) + Y(6)) / 2, "#070706", 6); line((Y(7) + Y(8)) / 2, "#070706", 6);
  return g.getImageData(0, 0, W, H).data;
}

// ---------- The kit's patches, in mm. Each ring is unrolled from the ground round to the ground, so the join sits in the mud. ----------
const SIDE = 2 * Math.PI * 265, CROWN = 2 * Math.PI * 330;       // how long each ring is, unrolled
function patches(D, vv, mm) {
  const ring = (name, j0, j1, long, colour, features) => {
    const y0 = vv[j0] * H, tall = (vv[j1] * H - y0) * mm, at = (deg) => (long * deg) / 360;   // degrees round from the ground
    const paint = (c, x, y) => { const px = Math.min(W - 1, Math.floor((x / long) * W)), py = Math.min(H - 1, Math.floor(y0 + y / mm)), i = 4 * (py * W + px), a = D[i + 3] / 255; return a ? c.map((v, n) => v + (D[i + n] - v) * a) : c; };
    return { y0, long, tall, patch: { outline: [[0, 0], [long, 0], [long, tall], [0, tall]], wraps: true, material: "rubber", colour, coarse: 1.4, paint, features: features(at, tall) } };
  };
  const side = (flip) => (at, t) => {
    const y = (f) => t * (flip ? 1 - f : f), arc = (a, b, f) => ({ line: [[at(a), y(f)], [at(b), y(f)]] });   // f: 0 at the bead, 1 at the shoulder
    return { bead: arc(0, 360, 0.02), foot: arc(0, 24, 1), foot2: arc(336, 360, 1), sky: arc(165, 200, 0.75), flank: { area: [[at(20), y(0.35)], [at(150), y(0.35)], [at(150), y(0.85)], [at(20), y(0.85)]] },
      crack1: { at: [at(210), y(0.68)] }, crack2: { at: [at(28), y(0.72)] }, crack3: { at: [at(288), y(0.3)] }, crack4: { at: [at(120), y(0.32)] } };
  };
  return {
    back: ring("back", 0, 5, SIDE, "#2a2927", side(false)),
    tread: ring("tread", 5, 8, CROWN, "#1c1b1a", (at, t) => ({ foot: { line: [[0, t / 2], [at(13), t / 2]], r: t / 2 }, foot2: { line: [[at(347), t / 2], [at(360), t / 2]], r: t / 2 }, bald: { line: [[at(108), t * 0.42], [at(148), t * 0.55]] }, groove: { line: [[0, t * 0.17], [at(360), t * 0.17]], r: 1 }, groove2: { line: [[0, t * 0.83], [at(360), t * 0.83]], r: 1 } })),
    front: ring("front", 8, 13, SIDE, "#2a2927", side(true)),
  };
}
// It lived outdoors: a bare tire standing on its tread in a wet yard. Mud took the foot, the sun greyed the top, the flanks
// cracked where the rubber flexes, the rim it lost left rust round the bead, and one stretch of tread was already bald.
const SIDES = ["front", "back"], RUST = ["#3a2b21", "#4b3020", "#573721", "#33241b", "#3f2a1d"], DUST = ["#2e2b27", "#3d3831", "#48423a", "#353029", "#4a443b"], GAP = ["#0b0b0a", "#45433f"];
const story = [
  { cause: "aged", patch: SIDES, from: "sky", share: 0.36 },
  { cause: "aged", patch: "tread", from: "bald", share: 0.3 },
  { cause: "dried", patch: SIDES, from: "foot", reach: 48, stuff: "mud" },
  { cause: "dried", patch: "tread", from: "foot", reach: 110, stuff: "mud" },
  { cause: "dried", patch: SIDES, from: "foot2", reach: 40, stuff: "mud" },
  { cause: "dried", patch: "tread", from: "foot2", reach: 90, stuff: "mud" },
  { cause: "crevice", patch: SIDES, from: "bead", reach: 11, colour: RUST },
  { cause: "crevice", patch: "tread", from: "groove", reach: 4, as: "dirt", colour: DUST },
  { cause: "crevice", patch: "tread", from: "groove2", reach: 4, as: "dirt", colour: DUST },
  { cause: "rubbed", patch: "tread", on: "bald", wide: 48, colour: "#4b4945" },
  { cause: "split", patch: SIDES, from: "crack1", length: 170, wide: 2.5, colour: GAP },
  { cause: "split", patch: SIDES, from: "crack2", length: 150, wide: 2.5, colour: GAP },
  { cause: "split", patch: "front", from: "crack3", length: 130, wide: 2, colour: GAP },
  { cause: "split", patch: "back", from: "crack4", length: 130, wide: 2, colour: GAP },
  { cause: "dragged", patch: SIDES, on: "flank", count: 14, long: 70 },
];

const made = new Map(); let built;
function paintTire(age) {
  if (made.has(age)) return made.get(age);
  built ??= shape(); const { vv, total } = built, mm = (total * 1000) / (0.96 * H), D = marks(vv, total), rings = patches(D, vv, mm);
  const kit = weather(Object.fromEntries(Object.entries(rings).map(([n, r]) => [n, r.patch])), { age, seed: 5, lived: "outdoors", aged: 0, marks: story }, CROWN / W);
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; const g = canvas.getContext("2d"), image = g.createImageData(W, H), P = image.data;
  for (let py = 0; py < H; py++) {
    const name = py < rings.tread.y0 ? "back" : py < rings.front.y0 ? "tread" : "front", r = rings[name], y = Math.min(r.tall - 0.1, Math.max(0.1, (py + 0.5 - r.y0) * mm)), bore = py > vv[13] * H;
    for (let px = 0; px < W; px++) { const c = bore ? [18, 17, 16] : kit.at(name, ((px + 0.5) / W) * r.long, y), i = 4 * (py * W + px); P[i] = c[0]; P[i + 1] = c[1]; P[i + 2] = c[2]; P[i + 3] = 255; }
  }
  g.putImageData(image, 0, 0);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 1.2, roughness: 0.93, metalness: 0 });   // the original's own shine and bumps
  mat.userData = { asked: kit.asked, shrink: kit.shrink }; made.set(age, mat); return mat;
}

export default function make(step = "lowest", { age = 1, clean = false } = {}) {
  const mat = paintTire(clean ? 0 : age), group = new THREE.Group(), mesh = new THREE.Mesh(shape().geo, mat);
  mesh.name = group.name = "car-tire"; group.add(mesh); return group;
}
