import * as THREE from "three";

// Till receipt, 80 x 210 mm flat, curled, lying along X. Top of the print is at the -X end.
// One 512 px texture: front page on the left half, back on the right.
const W = 80, L = 210;                 // mm
const TW = 512, TH = 512, HW = TW / 2;
const SX = HW / W, SY = TH / L;        // texels per mm, per page

// Side profile from the top end to the bottom end: [length mm, heading deg].
// 4 spans of loose curl, 4 of crumple, 1 flat, 6 of tight curl.
const SPANS = [
  [13, -45], [14, -30], [16, -15], [27, -2],
  [14, 17], [10, -23], [11, 24], [18, -16],
  [28, 1], [9.8, 30], [9.8, 66], [9.8, 104], [9.8, 143], [9.8, 181], [9.8, 219],
];
const CRUMPLE = [4, 7];                // spans shaded flat
// Uneven nodes: [dx for the +Z edge, dy, dx for the -Z edge, dy]
const SKEW = {
  0: [0, 3.5, 0, 0],                   // one buckled corner
  5: [5, 0.8, -4, -1.6],
  6: [-2, -0.3, 4.5, 1.2],
  7: [3, -1.8, -2.5, 1.6],
  12: [0.8, 0.8, -0.8, -0.6], 13: [1.4, 1.2, -1.2, -1], 14: [2, 1.6, -1.6, -1.2], 15: [2.4, 1.8, -2, -1.4],
};

function profile() {
  const nodes = [];
  let x = 0, y = 0, s = 0;
  const push = () => {
    const k = SKEW[nodes.length] || [0, 0, 0, 0];
    nodes.push({
      s,
      a: new THREE.Vector3(x + k[0], y + k[1], W / 2),
      b: new THREE.Vector3(x + k[2], y + k[3], -W / 2),
      sa: s + k[0], sb: s + k[2],
    });
  };
  push();
  for (const [len, deg] of SPANS) {
    const t = THREE.MathUtils.degToRad(deg);
    x += len * Math.cos(t); y += len * Math.sin(t); s += len;
    push();
  }
  return nodes;
}

// ---------- texture ----------
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function valueNoise(seed) {
  const r = rng(seed), G = 64, g = Array.from({ length: G * G }, r);
  const at = (i, j) => g[((j & 63) * G) + (i & 63)];
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

const INK = "#43384f";
// Drawing helpers, working in mm on one page.
function pen(g) {
  g.setTransform(SX / 10, 0, 0, SY / 10, 0, 0);
  g.fillStyle = INK; g.textBaseline = "alphabetic";
  const r = rng(11);
  return {
    text(str, x, y, size, { align = "left", weight = 700, width, font = '"Courier New", Courier, monospace' } = {}) {
      g.font = `${weight} ${size * 10}px ${font}`;
      g.textAlign = align;
      g.fillText(str, x * 10, y * 10, width ? width * 10 : undefined);
      // thicken: thermal dots bleed a little
      g.strokeStyle = g.fillStyle; g.lineWidth = size * 0.3;
      g.strokeText(str, x * 10, y * 10, width ? width * 10 : undefined);
    },
    rect(x, y, w, h) { g.fillRect(x * 10, y * 10, w * 10, h * 10); },
    dashes(x, y, w, h = 0.7) { for (let i = x; i < x + w - 1; i += 3.6) this.rect(i, y, 2.3, h); },
    // small print: broken uneven strokes standing for words
    fine(x, y, w, h = 1.3) {
      let i = x;
      while (i < x + w - 2) {
        const word = Math.min(2.5 + r() * 7, x + w - i);
        for (let k = i; k < i + word; k += 1.15) this.rect(k, y + r() * 0.3, 0.85, h * (0.6 + r() * 0.4));
        i += word + 1.8;
      }
    },
  };
}

function drawFront(g) {
  const p = pen(g);
  const sans = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  p.text("DUNMOOR", 40, 20, 13, { align: "center", weight: 900, font: sans, width: 66 });
  p.text("MARKET & SUPPLY", 40, 27.5, 5.4, { align: "center", width: 62 });
  p.fine(17, 30.5, 46); p.fine(23, 33.5, 34);
  p.dashes(6, 38, 68);
  const items = [
    ["LAMP OIL 1L", "4.85"], ["TINNED PEARS", "1.30"], ["MATCHES x6", "0.90"], ["BAR SOAP", "1.15"],
    ["SALT 2KG", "2.40"], ["WOOL SOCKS", "5.60"], ["SEED PACKET", "0.75"], ["ROPE 10M", "7.20"],
    ["CANDLES", "3.10"], ["BATTERY AA", "4.45"], ["OATS 1KG", "2.05"],
  ];
  items.forEach(([n, v], i) => {
    const y = 45.5 + i * 7.1;
    p.text(n, 6, y, 5.1, { width: 50 });
    p.text(v, 74, y, 5.1, { align: "right" });
  });
  p.dashes(6, 120.5, 68);
  p.text("TOTAL", 6, 131, 9.5, { weight: 900 });
  p.text("33.75", 74, 131, 9.5, { align: "right", weight: 900 });
  p.fine(6, 135, 30); p.fine(58, 135, 16);
  // barcode
  const r = rng(5);
  for (let x = 10; x < 70;) {
    const w = [0.8, 0.8, 1.6, 2.5][(r() * 4) | 0];
    p.rect(x, 141, Math.min(w, 70 - x), 19);
    x += w + [0.9, 0.9, 1.7][(r() * 3) | 0];
  }
  p.text("0 48213 90577", 40, 165.5, 4.8, { align: "center" });
  p.text("THANK YOU", 40, 178, 7.5, { align: "center", weight: 900 });
  p.fine(14, 182, 52); p.fine(20, 186, 40); p.fine(16, 192, 48); p.fine(27, 196, 26);
}

function drawBack(g) {
  const p = pen(g);
  g.fillStyle = "#6c627a";
  p.text("KEEP THIS SLIP", 40, 20, 6, { align: "center" });
  p.fine(10, 25, 60); p.fine(10, 29, 56); p.fine(10, 33, 60); p.fine(10, 37, 34);
  // coupon, on the outside of the tight curl, turned to read upright from there
  g.save();
  g.translate(400, 1690); g.rotate(Math.PI); g.translate(-400, -1690);
  for (const y of [146, 192]) p.dashes(7, y, 66, 1.1);
  for (let y = 148; y < 191; y += 4.2) { p.rect(7, y, 1.1, 2.4); p.rect(71.9, y, 1.1, 2.4); }
  p.text("SAVE 10%", 40, 164, 12, { align: "center", weight: 900, width: 60 });
  p.text("ON LAMP OIL", 40, 174, 6, { align: "center" });
  p.fine(14, 180, 52); p.fine(22, 185, 36);
  g.restore();
}

function makeTexture(nodes) {
  const paper = canvas(TW, TH), g = paper.getContext("2d");
  g.fillStyle = "#b9b6ae"; g.fillRect(0, 0, TW, TH);

  // print, on its own layers so it can fade
  const layers = [drawFront, drawBack].map((draw) => {
    const c = canvas(HW, TH); draw(c.getContext("2d")); return c;
  });
  const patch = valueNoise(3);
  layers.forEach((c, side) => {
    const cg = c.getContext("2d");
    const d = cg.getImageData(0, 0, HW, TH);
    for (let y = 0; y < TH; y++) for (let x = 0; x < HW; x++) {
      const i = (y * HW + x) * 4 + 3;
      if (!d.data[i]) continue;
      const mx = x / SX, my = y / SY;
      // fades toward the bottom end, unevenly
      const wob = (patch(mx / 13, my / 13) - 0.5) * 34 + (side ? 0 : (mx - 40) * 0.22);
      const k = side ? 0.15 : smooth(80, 180, my + wob);
      d.data[i] *= (1 - 0.9 * k) * (0.88 + 0.12 * patch(mx / 3, my / 3));
    }
    cg.putImageData(d, 0, 0);
    g.drawImage(c, side * HW, 0);
  });

  // crumple: rubbed-white creases with a soft shade beside them, thinning to nothing
  const crease = (side, x0, y0, x1, y1, amp) => {
    g.save();
    g.setTransform(SX, 0, 0, SY, side * HW, 0);
    g.beginPath(); g.rect(0, 0, W, L); g.clip();
    if (side) { x0 = W - x0; x1 = W - x1; amp *= 0.8; }
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
    const lens = (off, half, style) => {
      g.fillStyle = style;
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo((x0 + x1) / 2 + nx * (off + half), (y0 + y1) / 2 + ny * (off + half), x1, y1);
      g.quadraticCurveTo((x0 + x1) / 2 + nx * (off - half), (y0 + y1) / 2 + ny * (off - half), x0, y0);
      g.fill();
    };
    for (let k = 4; k >= 1; k--) {
      lens(k * 0.7, k * 1.5, `rgba(80,74,72,${0.06 * amp})`);
      lens(-k * 0.45, k * 0.8, `rgba(232,230,222,${0.08 * amp})`);
    }
    lens(0, 0.7, `rgba(232,230,223,${0.55 * amp})`);
    g.restore();
  };
  const n = (i, e) => (e ? nodes[i].sb : nodes[i].sa);
  for (const side of [0, 1]) {
    for (const i of [4, 5, 6, 7, 8]) crease(side, 0, n(i, 0), 80, n(i, 1), i === 4 || i === 8 ? 0.6 : 1);
    crease(side, 0, n(5, 0), 80, n(6, 1), 0.65);
    crease(side, 0, n(6, 0), 80, n(7, 1), 0.55);
    crease(side, 80, n(4, 1), 34, n(5, 0) + 3, 0.7);
    crease(side, 0, n(7, 0) + 1, 37, n(6, 0) - 1, 0.7);
    crease(side, 80, n(7, 1) - 2, 46, n(8, 0) - 5, 0.55);
  }

  // grain, unevenness, heat stain, zigzag cut
  const img = g.getImageData(0, 0, TW, TH), px = img.data;
  const grain = rng(21), soft = valueNoise(8), edge = valueNoise(14), fineN = valueNoise(17);
  const TOOTH = 5, DEEP = 3.4;
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const i = (y * TW + x) * 4, side = x < HW ? 0 : 1;
    const local = (x - side * HW + 0.5) / SX;
    const mx = side ? W - local : local;          // mm across, in front-page terms
    const my = (y + 0.5) / SY;
    const tone = 1 + (soft(mx / 17 + side * 9, my / 17) - 0.5) * 0.09
      + (fineN(x / 2.2, y / 2.2) - 0.5) * 0.055 + (grain() - 0.5) * 0.035;
    for (let c = 0; c < 3; c++) px[i + c] = Math.min(255, px[i + c] * tone);

    // one heat stain by the +Z edge
    const d = Math.hypot((mx - 8) / 24, (my - 71 - (mx - 8) * 0.35) / 19)
      + (edge(mx / 9, my / 9) - 0.5) * 0.85 + (edge(mx / 2.6 + 20, my / 2.6) - 0.5) * 0.26;
    const halo = 1 - smooth(0.55, 1.12, d);
    if (halo > 0) {
      const core = 1 - smooth(0.05, 0.75, d);
      const rim = Math.exp(-(((d - 0.78) / 0.11) ** 2)) * 0.22;
      const blot = 0.8 + 0.4 * edge(mx / 4.5 + 40, my / 4.5);
      const a = Math.min(0.92, (halo * 0.55 + core * 0.35 + rim) * blot) * (side ? 0.6 : 1);
      const tint = [152 - 68 * core, 118 - 62 * core, 70 - 40 * core];
      for (let c = 0; c < 3; c++) px[i + c] *= 1 - a + (a * tint[c]) / 188;
    }

    const f = (mx / TOOTH) % 1, tooth = DEEP * Math.abs(2 * f - 1);
    px[i + 3] = my < tooth || L - my < DEEP - tooth ? 0 : 255;
  }

  const tex = new THREE.DataTexture(new Uint8Array(px.buffer), TW, TH, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// ---------- geometry ----------
function makeGeometry(nodes) {
  const pos = [], nor = [], uv = [];
  const last = nodes.length - 1;
  const spanNormal = (i, e) => {
    const p = nodes[i][e], q = nodes[i + 1][e];
    return new THREE.Vector3(-(q.y - p.y), q.x - p.x, 0).normalize();
  };
  const nodeNormal = (i, e) => {
    const n = new THREE.Vector3();
    if (i > 0) n.add(spanNormal(i - 1, e));
    if (i < last) n.add(spanNormal(i, e));
    return n.normalize();
  };
  const isFlat = (i) => i >= CRUMPLE[0] && i <= CRUMPLE[1];
  const HAIR = 0.03; // half the gap between the two faces, mm

  for (const side of [0, 1]) {
    const dir = side ? -1 : 1;
    const vert = (i, e, span) => {
      const node = nodes[i];
      const p = node[e].clone().addScaledVector(nodeNormal(i, e), HAIR * dir);
      // smooth across curls, hard where a crumpled span begins or ends
      let n;
      const prev = i > 0 && isFlat(i - 1), next = i < last && isFlat(i);
      if (prev || next) n = spanNormal(span, e);
      else n = nodeNormal(i, e);
      const across = e === "a" ? 0 : 1;
      const s = e === "a" ? node.sa : node.sb;
      return { p, n: n.multiplyScalar(dir), u: side ? 0.5 + (1 - across) * 0.5 : across * 0.5, v: s / L };
    };
    const tri = (a, b, c, flat) => {
      if (side) [b, c] = [c, b];
      const fn = new THREE.Triangle(a.p, b.p, c.p).getNormal(new THREE.Vector3());
      for (const q of [a, b, c]) {
        const n = flat ? fn : q.n;
        pos.push(q.p.x, q.p.y, q.p.z); nor.push(n.x, n.y, n.z); uv.push(q.u, q.v);
      }
    };
    for (let i = 0; i < last; i++) {
      const a0 = vert(i, "a", i), a1 = vert(i + 1, "a", i), b0 = vert(i, "b", i), b1 = vert(i + 1, "b", i);
      const flat = isFlat(i);
      tri(a0, a1, b1, flat);
      tri(a0, b1, b0, flat);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  geo.scale(0.001, 0.001, 0.001);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

export default function make() {
  const nodes = profile();
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(nodes), roughness: 0.82, metalness: 0, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(makeGeometry(nodes), mat);
  mesh.name = "receipt";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "receipt";
  group.add(mesh);
  return group;
}
