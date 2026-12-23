// Car tire baseline: the passenger tire, whole, lying flat. Sizes in mm from the detailed model, written in as numbers.
import * as THREE from "three";

const R = 317.5, RH = 204.953, SW = 215.9, TW = 168.402, OD = 635, HD = 406.4, TD = 9;

// Lower half of the outside, from the hole out to the tread's edge: [radius, height, normal out, normal up]. The detailed
// model has five rings here (heel, curve, bulge, shoulder, tread edge); four hold the same curve. The upper half is its mirror.
// The normals are the round shape's, not the flat faces'.
const HALF = [
  [RH, 24.83, -0.61, -0.79],          // heel
  [236, 0, -0.14, -0.99],             // where it lies on the ground
  [302, 7, 0.56, -0.83],              // shoulder
  [R, (SW - TW) / 2, 0.965, -0.264],  // tread edge
];
// The inside, from the top toe down to the bottom toe: [radius, height, normal out, normal up]. Two rings make the hollow.
const TOE = 44.83;
const INNER = [
  [RH, SW - TOE, 0.4, -0.92],
  [296, 197, -1, -0.08],
  [296, SW - 197, -1, 0.08],
  [RH, TOE, 0.4, 0.92],
];

const UV = {
  tread: [0, 0.52, 1, 0.98], sidewall: [0, 0.25, 1, 0.48], beads: [0, 0.16, 1, 0.21], inner: [0, 0.04, 0.68, 0.12],
};

// ---------- Geometry ----------

// Loose vertices and faces, in mm.
function mesh() {
  const pos = [], nor = [], uv = [], idx = [];
  // A ring of n + 1 vertices (the seam doubled): p = [r, y, nr, ny], u by the share of the way round, one v.
  const ring = (n, k, [r, y, nr, ny], uOf, v) => {
    const at = [], l = Math.hypot(nr, ny);
    for (let j = 0; j <= n; j++) {
      const a = (j / n - 0.5) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
      at.push(pos.length / 3);
      pos.push(r * k * s, y, r * k * c); nor.push((nr / l) * s, ny / l, (nr / l) * c); uv.push(uOf(j / n), v);
    }
    return at;
  };
  // Joins two rings, the first one earlier on the walk. They may have different counts.
  const join = (A, B) => {
    const n = A.length - 1, m = B.length - 1;
    for (let i = 0, j = 0; i < n || j < m;) {
      if (j >= m || (i < n && (i + 0.5) / n <= (j + 0.5) / m)) { idx.push(A[i], A[i + 1], B[j]); i++; }
      else { idx.push(A[i], B[j + 1], B[j]); j++; }
    }
  };
  const done = (name, material) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos.map((v) => v * 0.001), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return Object.assign(new THREE.Mesh(g, material), { name });
  };
  return { ring, join, done };
}

// sides: round the outside and the hole. inner: round the two far rings of the hollow, which are never in the outline.
function build({ sides, inner }) {
  // Fewer sides than the detailed model's 24 get a little more radius, so the average width stays. Use a multiple of 4.
  const k = (24 * Math.sin(Math.PI / 24)) / (sides * Math.sin(Math.PI / sides));
  const { color, normal } = textures();
  const mat = new THREE.MeshStandardMaterial({ map: color, normalMap: normal, roughness: 0.88, metalness: 0, side: THREE.DoubleSide, name: "rubber" });
  const group = new THREE.Group();
  group.name = "car tire";
  const add = (m, name) => { const o = m.done(name, mat); o.userData.part = name; group.add(o); };

  const vAt = (rect, f) => rect[1] + (rect[3] - rect[1]) * f;
  const uIn = (rect, mirror) => (u) => rect[0] + (rect[2] - rect[0]) * (mirror ? 1 - u : u);
  // v on the sidewall goes by how far out the ring is: 0 at the tread's edge, 1 at the hole
  const radial = (p) => vAt(UV.sidewall, 1 - (p[0] - RH) / (R - RH));
  const upper = ([r, y, nr, ny]) => [r, SW - y, nr, -ny];

  // The bead faces, flat inward, with a hard edge to the sidewall and the hollow
  const b = mesh(), face = (y) => [RH, y, -1, 0];
  for (const [a, c, va, vc] of [[TOE, HALF[0][1], 0, 1], [SW - HALF[0][1], SW - TOE, 1, 0]])
    b.join(b.ring(sides, k, face(a), uIn(UV.beads), vAt(UV.beads, va)), b.ring(sides, k, face(c), uIn(UV.beads), vAt(UV.beads, vc)));
  add(b, "beads");

  // The sidewalls. The lower one runs round the other way, so its letters read the right way from below.
  const body = mesh();
  for (const [list, mirror] of [[HALF, true], [HALF.map(upper).reverse(), false]]) {
    const rings = list.map((p) => body.ring(sides, k, p, uIn(UV.sidewall, mirror), radial(p)));
    for (let i = 0; i < rings.length - 1; i++) body.join(rings[i], rings[i + 1]);
  }
  add(body, "body");

  const t = mesh(), edge = HALF.at(-1);
  t.join(t.ring(sides, k, edge, uIn(UV.tread), UV.tread[1]), t.ring(sides, k, upper(edge), uIn(UV.tread), UV.tread[3]));
  add(t, "tread");

  // The hollow: all the sides at the two toes, where it meets the beads, and fewer on the far rings
  const l = mesh(), last = INNER.length - 1;
  const rings = INNER.map((p, i) => l.ring(i === 0 || i === last ? sides : inner, k, p, uIn(UV.inner), vAt(UV.inner, i / last)));
  for (let i = 0; i < last; i++) l.join(rings[i], rings[i + 1]);
  add(l, "inner liner");

  // The lettering is all in the texture; an empty marker keeps its name and place
  const letters = new THREE.Object3D();
  letters.name = "sidewall lettering"; letters.position.set(0, 0.2144, -0.25);
  Object.assign(letters.userData, { marker: true, on: "body", part: "sidewall lettering" });
  group.add(letters);
  group.userData.parts = ["beads", "body", "tread", "inner liner", "sidewall lettering"];

  return group;
}

// "under" is the step too far: 20 sides round the outside in place of 24.
export default function make(step) {
  return build({ sides: step === "under" ? 20 : 24, inner: 8 });
}

// ---------- Texture: the detailed model's own painting (passenger, all season, black letters) ----------

const HMAX = 16, RUBBER = "#232325";
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).toString(16).padStart(2, "0")).join("");

function paint(ctx, n, h) {
  const groove = shade(RUBBER, 0.4);
  const gray = (mmUp) => { const v = Math.round((mmUp / HMAX) * 255); return `rgb(${v},${v},${v})`; };
  const fill = (rect, color, bleed = 0.008) => { ctx.fillStyle = color; ctx.fillRect(rect[0] * n, (rect[1] - bleed) * n, (rect[2] - rect[0]) * n, (rect[3] - rect[1] + 2 * bleed) * n); };
  const C = Math.PI * OD, count = Math.round(C / 30), pitch = C / count, W = TW;
  ctx.fillStyle = h ? gray(8) : RUBBER; ctx.fillRect(0, 0, n, n);

  fill(UV.tread, h ? gray(TD) : RUBBER);
  const T = UV.tread, X = (x) => (T[0] + ((T[2] - T[0]) * x) / C) * n, Yt = (y) => (T[1] + ((T[3] - T[1]) * y) / W) * n;
  const box = (x0, y0, x1, y1) => { ctx.fillStyle = h ? gray(0) : groove; ctx.fillRect(X(x0), Yt(y0), X(x1) - X(x0), Yt(y1) - Yt(y0)); };
  for (let k = 1; k <= 4; k++) box(0, (W * k) / 5 - 5, C, (W * k) / 5 + 5);
  for (let row = 0; row < 5; row++) for (let i = 0; i <= count; i++) { const x = i * pitch + (row % 2 ? pitch / 2 : 0); box(x - 2.5, (W * row) / 5, x + 2.5, (W * (row + 1)) / 5); }

  const S = UV.sidewall, Vs = (out) => (S[1] + (S[3] - S[1]) * (1 - out)) * n, Us = (u) => (S[0] + (S[2] - S[0]) * u) * n;
  const word = (text, uMid, degrees) => {
    const hPx = Vs(0.25) - Vs(0.55), wPx = (degrees / 360) * (Us(1) - Us(0));
    for (const shift of [0, -1, 1]) {
      ctx.save(); ctx.translate(Us(uMid + shift), (Vs(0.25) + Vs(0.55)) / 2); ctx.rotate(Math.PI);
      ctx.font = `700 ${hPx * 1.3}px sans-serif`;
      const w = ctx.measureText(text).width;
      ctx.scale(wPx / w, -1); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = h ? gray(9) : RUBBER; ctx.fillText(text, 0, 0);
      ctx.restore();
    }
  };
  word("PROBE TIRE", 0, 70);
  word("215/55R16", 0.75, 40);

  fill(UV.beads, h ? gray(8) : shade(RUBBER, 0.85));
  fill(UV.inner, h ? gray(8) : shade(RUBBER, 1.15));
}

function normalMap(height, n) {
  const data = height.getContext("2d").getImageData(0, 0, n, n).data, H = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) H[i] = (data[i * 4] / 255) * HMAX;
  const scaleOf = (v) => {
    const inside = (rc) => v >= rc[1] && v <= rc[3];
    if (inside(UV.tread)) return [(Math.PI * OD) / n, TW / (n * (UV.tread[3] - UV.tread[1]))];
    if (inside(UV.sidewall)) return [(Math.PI * (OD + HD)) / 2 / n, (R - RH) / (n * (UV.sidewall[3] - UV.sidewall[1]))];
    return [1, 1];
  };
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const ctx = c.getContext("2d"), out = ctx.createImageData(n, n);
  for (let row = 0; row < n; row++) {
    const v = 1 - (row + 0.5) / n, [su, sv] = scaleOf(v), up = Math.max(row - 1, 0), dn = Math.min(row + 1, n - 1);
    for (let x = 0; x < n; x++) {
      const l = row * n + ((x - 1 + n) % n), r = row * n + ((x + 1) % n);
      const dU = (H[r] - H[l]) / (2 * su), dV = (H[up * n + x] - H[dn * n + x]) / (2 * sv);
      const k = 1 / Math.hypot(dU, dV, 1), o = (row * n + x) * 4;
      out.data[o] = (-dU * k * 0.5 + 0.5) * 255; out.data[o + 1] = (-dV * k * 0.5 + 0.5) * 255; out.data[o + 2] = (k * 0.5 + 0.5) * 255; out.data[o + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

let made = null;
function textures() {
  if (!made) {
    const n = 1024, canvas = () => { const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"); g.translate(0, n); g.scale(1, -1); return [c, g]; };
    const [hc, h] = canvas(), [cc, g] = canvas();
    paint(h, n, true); paint(g, n, false);
    const color = new THREE.CanvasTexture(cc);
    color.colorSpace = THREE.SRGBColorSpace; color.anisotropy = 4;
    made = { color, normal: normalMap(hc, n) };
  }
  return made;
}
