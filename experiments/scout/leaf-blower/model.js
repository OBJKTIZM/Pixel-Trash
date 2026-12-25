// Leaf blower, hand-held, found as junk. Length runs along X (nozzle to +X), intake faces +Z.
import * as THREE from "three";

const TEX = 1024;
// atlas areas in pixels: [x, y, w, h]
const A = {
  face:   [4, 4, 504, 392],
  grille: [524, 4, 272, 272],
  dark:   [812, 4, 100, 100],  // dim inside
  blade:  [920, 4, 100, 100],  // fan
  edge:   [812, 112, 100, 100],// broken plastic wall
  trig:   [920, 112, 100, 100],
  lip:    [812, 220, 100, 60], // nozzle cut wall
  band:   [4, 408, 1016, 124],
  ring:   [4, 544, 504, 52],
  motor:  [4, 608, 504, 184],
  mend:   [4, 800, 160, 48],
  cap:    [180, 800, 120, 48],
  handle: [524, 544, 496, 112],
  tube:   [524, 668, 496, 180],
  nozzle: [4, 856, 320, 164],
  back:   [648, 856, 372, 164],
};

// ---------- painting ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const R = rng(7);
  const RED = "#623631", DARK = "#33322f";

  const clip = (r, fn, pad = 4) => {
    g.save(); g.beginPath();
    g.rect(r[0] - pad, r[1] - pad, r[2] + 2 * pad, r[3] + 2 * pad); g.clip();
    fn(r[0], r[1], r[2], r[3]); g.restore();
  };
  const blob = (x, y, rx, ry, col, a) => {
    g.save(); g.translate(x, y); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };
  // base colour with a slow soft unevenness
  const base = (r, col, n = 26) => clip(r, (x, y, w, h) => {
    g.fillStyle = col; g.fillRect(x - 4, y - 4, w + 8, h + 8);
    for (let i = 0; i < n; i++) {
      const light = R() < 0.5;
      blob(x + R() * w, y + R() * h, 25 + R() * 70, 18 + R() * 45,
        light ? "175,160,145" : "20,14,10", light ? 0.055 : 0.09);
    }
  });
  const line = (pts, wdt = 2) => {
    const stroke = (dx, dy, col) => {
      g.strokeStyle = col; g.lineWidth = wdt; g.lineCap = "round";
      g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)); g.stroke();
    };
    stroke(0, 0, "rgba(15,8,6,0.5)");
    stroke(0, wdt, "rgba(215,185,165,0.2)");
  };
  const screw = (x, y, rad) => {
    g.fillStyle = "rgba(20,10,8,0.55)"; g.beginPath(); g.arc(x, y, rad + 3, 0, 7); g.fill();
    g.fillStyle = "#5d5a54"; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    blob(x - 2, y - 2, rad, rad, "170,165,150", 0.4);
    g.strokeStyle = "rgba(20,16,12,0.8)"; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x - rad * 0.6, y + rad * 0.35); g.lineTo(x + rad * 0.6, y - rad * 0.35); g.stroke();
  };

  g.fillStyle = RED; g.fillRect(0, 0, TEX, TEX);

  // housing face: x -0.39..-0.05, y 0.26..0
  base(A.face, RED, 34);
  clip(A.face, (x, y, w, h) => {
    const P = (mx, my) => [x + (mx + 0.39) / 0.34 * w, y + (0.26 - my) / 0.26 * h];
    const [cx, cy] = P(-0.25, 0.128), k = w / 0.34;
    // moulded step round the intake
    g.lineWidth = 3; g.strokeStyle = "rgba(20,8,6,0.4)";
    g.beginPath(); g.arc(cx, cy, 0.095 * k, -0.3, 4.9); g.stroke();
    g.strokeStyle = "rgba(215,185,165,0.16)";
    g.beginPath(); g.arc(cx, cy + 3, 0.095 * k, -0.3, 4.9); g.stroke();
    // dim floor behind the cover
    g.fillStyle = "#282522"; g.beginPath(); g.arc(cx, cy, 0.084 * k, 0, 7); g.fill();
    blob(cx + 8, cy - 10, 0.07 * k, 0.07 * k, "115,104,90", 0.3);
    screw(...P(-0.335, 0.045), 7); screw(...P(-0.175, 0.202), 7); screw(...P(-0.097, 0.088), 6);
    line([P(-0.15, 0.108), P(-0.092, 0.103), P(-0.088, 0.04), P(-0.17, 0.02)], 3);
    // small rating plate on the flat of the duct
    const [lx, ly] = P(-0.130, 0.064);
    g.fillStyle = "#8c846f"; g.fillRect(lx - 34, ly - 22, 68, 44);
    g.fillStyle = "#2b2723"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 22px sans-serif"; g.fillText("26 cc", lx, ly - 8);
    g.font = "bold 13px sans-serif"; g.fillText("HOT  7500", lx, ly + 12);
    blob(lx - 8, ly + 16, 40, 18, "90,72,58", 0.25);
  });

  // band round the snail: two halves joined down the middle
  base(A.band, RED, 40);
  clip(A.band, (x, y, w, h) => {
    line([[x, y + h * 0.5], [x + w, y + h * 0.5]], 3);
    screw(x + w * 0.3, y + h * 0.33, 6); screw(x + w * 0.66, y + h * 0.66, 6);
  });
  base(A.back, RED, 14);
  base(A.ring, "#5e342f", 14);
  clip(A.ring, (x, y, w, h) => line([[x, y + h * 0.55], [x + w, y + h * 0.55]], 3));

  // slotted intake cover
  base(A.grille, "#643732", 14);
  clip(A.grille, (x, y, w, h) => {
    const cx = x + w / 2, cy = y + h / 2, k = w / 0.172;
    const slot = (a0, r0, r1, wd) => {
      const p = (r, a) => [cx + Math.cos(a) * r * k, cy - Math.sin(a) * r * k];
      const path = (dx, dy) => {
        g.beginPath();
        const s = p(r0, a0), m = p((r0 + r1) / 2, a0 + 0.13), e = p(r1, a0 + 0.2);
        g.moveTo(s[0] + dx, s[1] + dy); g.quadraticCurveTo(m[0] + dx, m[1] + dy, e[0] + dx, e[1] + dy); g.stroke();
      };
      g.lineCap = "round";
      g.strokeStyle = "rgba(225,190,165,0.3)"; g.lineWidth = wd; path(1.5, 2.5);
      g.strokeStyle = "#1d1715"; g.lineWidth = wd; path(0, 0);
    };
    for (let i = 0; i < 16; i++) slot(i / 16 * Math.PI * 2, 0.034, 0.068, 10);
    line(Array.from({ length: 33 }, (_, i) => [cx + Math.cos(i / 32 * 6.2832) * 0.075 * k, cy + Math.sin(i / 32 * 6.2832) * 0.075 * k]), 2.5);
    g.fillStyle = "rgba(20,10,8,0.45)"; g.beginPath(); g.arc(cx, cy, 0.025 * k, 0, 7); g.fill();
    g.fillStyle = "#603530"; g.beginPath(); g.arc(cx, cy, 0.022 * k, 0, 7); g.fill();
    screw(cx, cy, 8);
    // one soft dust haze over the slots, heavier low down, with a fine crumb in it
    const haze = g.createRadialGradient(cx - 12, cy + 34, 0, cx - 12, cy + 34, 0.094 * k);
    haze.addColorStop(0, "rgba(160,146,121,0.62)"); haze.addColorStop(0.55, "rgba(160,146,121,0.42)");
    haze.addColorStop(1, "rgba(160,146,121,0)");
    g.fillStyle = haze; g.beginPath(); g.arc(cx, cy, 0.078 * k, 0, 7); g.fill();
    for (let i = 0; i < 900; i++) {
      const a = R() * 6.2832, r = (0.03 + R() * 0.044) * k;
      const x1 = cx + Math.cos(a) * r, y1 = cy - Math.sin(a) * r;
      g.fillStyle = `rgba(170,154,128,${y1 > cy ? 0.28 : 0.13})`;
      g.fillRect(x1, y1, 2, 2);
    }
  });

  base(A.dark, "#211f1d", 3);
  base(A.blade, "#49463f", 5);
  clip(A.blade, (x, y, w, h) => {
    const gr = g.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, "rgba(190,180,160,0.22)"); gr.addColorStop(1, "rgba(10,8,6,0.4)");
    g.fillStyle = gr; g.fillRect(x - 4, y - 4, w + 8, h + 8);
  });
  base(A.edge, "#7f544a", 3);
  base(A.trig, "#57302b", 4);
  base(A.lip, "#48443d", 3);

  // motor cover: u round, v from the rear (top) to the snail
  base(A.motor, RED, 20);
  clip(A.motor, (x, y, w, h) => {
    line([[x, y + h * 0.3], [x + w, y + h * 0.3]], 3);
    // ring corner 0 is +Z, a quarter is the top, half is the back
    for (const u0 of [0.04, 0.46]) for (let i = 0; i < 5; i++) {
      const u = x + (u0 + i * 0.026) * w;
      g.lineCap = "round";
      g.strokeStyle = "rgba(225,190,165,0.25)"; g.lineWidth = 6; g.beginPath(); g.moveTo(u + 2, y + h * 0.4); g.lineTo(u + 2, y + h * 0.66); g.stroke();
      g.strokeStyle = "#1d1614"; g.beginPath(); g.moveTo(u, y + h * 0.4); g.lineTo(u, y + h * 0.66); g.stroke();
    }
  });
  base(A.mend, DARK, 4);
  clip(A.mend, (x, y, w, h) => { for (let i = 1; i < 4; i++) line([[x + 30, y + h * i / 4], [x + w - 30, y + h * i / 4]], 4); });
  base(A.cap, DARK, 4);
  clip(A.cap, (x, y, w, h) => { for (let i = 0; i < 20; i++) line([[x + i * w / 20 + 3, y + 8], [x + i * w / 20 + 3, y + h]], 2); });

  base(A.handle, DARK, 22);
  clip(A.handle, (x, y, w, h) => {
    // hand grip ribs along the top run
    for (let i = 0; i < 9; i++) line([[x + w * (0.38 + i * 0.033), y], [x + w * (0.38 + i * 0.033), y + h]], 3);
    blob(x + w * 0.5, y + h * 0.5, w * 0.2, h * 0.8, "150,142,128", 0.1);
  });

  // blower tube
  base(A.tube, DARK, 26);
  clip(A.tube, (x, y, w, h) => {
    line([[x + 8, y], [x + 8, y + h]], 3);
    line([[x + w - 30, y], [x + w - 30, y + h]], 3);
    line([[x, y + h * 0.5], [x + w, y + h * 0.5]], 2);
  });

  // nozzle: u from the joint to the tip, v round (0 and 1 = top)
  base(A.nozzle, DARK, 20);
  clip(A.nozzle, (x, y, w, h) => {
    line([[x + w * 0.17, y], [x + w * 0.17, y + h]], 3);
    // dry soil film over the tip, thickest at the very end and underneath
    for (let i = 0; i < 1700; i++) {
      const t = 1 - Math.pow(R(), 1.7) * 0.5, v = R();
      const s = 2 + R() * 9, under = 1 - Math.abs(v - 0.5) * 2;
      const a = Math.max(0, (t - 0.5) / 0.5) * (0.17 + under * 0.1);
      blob(x + t * w, y + v * h, s * 2.8, s, R() < 0.25 ? "146,128,104" : "112,96,78", a);
    }
    blob(x + w * 1.02, y + h * 0.5, w * 0.16, h, "120,104,84", 0.55);
    for (let i = 0; i < 900; i++) {
      const t = 1 - Math.pow(R(), 2) * 0.32;
      g.fillStyle = R() < 0.5 ? "rgba(160,142,116,0.35)" : "rgba(50,40,30,0.3)";
      g.fillRect(x + t * w, y + R() * h, 4, 2);
    }
  });

  // fine grain over everything
  const im = g.getImageData(0, 0, TEX, TEX), d = im.data, N = rng(91);
  const cell = new Float32Array(512 * 512);
  for (let i = 0; i < cell.length; i++) cell[i] = N() - 0.5;
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const n = cell[(y >> 1) * 512 + (x >> 1)] * 7 + (N() - 0.5) * 5;
    const i = (y * TEX + x) * 4;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(im, 0, 0);
  return cv;
}

// ---------- geometry ----------
const UV = (r, s, t) => [(r[0] + s * r[2]) / TEX, 1 - (r[1] + t * r[3]) / TEX];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// one smooth group: vertices shared by index, so normals average inside it only
class Group {
  constructor() { this.p = []; this.u = []; this.i = []; }
  v(pos, uv) { this.p.push(pos.x, pos.y, pos.z); this.u.push(uv[0], uv[1]); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g.toNonIndexed();
  }
}

function merge(groups) {
  const pos = [], nor = [], uv = [];
  for (const gr of groups) {
    const g = gr.geo();
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    uv.push(...g.attributes.uv.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

// rings of points (ccw seen from the far end); region u round, v along
function loft(rings, region, vs, { around = true, flip = false } = {}) {
  const g = new Group(), n = rings[0].length;
  const ids = rings.map((ring, j) => {
    const row = [];
    for (let k = 0; k <= n; k++) {
      const s = k / n, t = vs[j];
      row.push(g.v(ring[k % n], around ? UV(region, s, t) : UV(region, t, s)));
    }
    return row;
  });
  for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < n; k++) {
    const a = ids[j][k], b = ids[j][k + 1], c = ids[j + 1][k + 1], d = ids[j + 1][k];
    flip ? g.quad(a, d, c, b) : g.quad(a, b, c, d);
  }
  return g;
}

// flat face from a ring, no centre point
function cap(ring, uvOf, flip = false) {
  const g = new Group();
  const ids = ring.map(p => g.v(p, uvOf(p)));
  const n = V(0, 0, 0);
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    n.x += (p.y - q.y) * (p.z + q.z); n.y += (p.z - q.z) * (p.x + q.x); n.z += (p.x - q.x) * (p.y + q.y);
  });
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  const flat = ring.map(p => ax > ay && ax > az ? new THREE.Vector2(p.y, p.z) : ay > az ? new THREE.Vector2(p.z, p.x) : new THREE.Vector2(p.x, p.y));
  const sign = ax > ay && ax > az ? Math.sign(n.x) : ay > az ? Math.sign(n.y) : Math.sign(n.z);
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(flat, [])) {
    const u = flat[b].clone().sub(flat[a]), v = flat[c].clone().sub(flat[a]);
    const forward = Math.sign(u.x * v.y - u.y * v.x) === sign;
    (forward !== flip) ? g.tri(ids[a], ids[b], ids[c]) : g.tri(ids[a], ids[c], ids[b]);
  }
  return g;
}

export default function make() {
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.74, metalness: 0.04, side: THREE.DoubleSide });

  const root = new THREE.Group();
  root.name = "leaf blower";
  const body = new THREE.Group();
  root.add(body);
  const add = (name, groups) => {
    const m = new THREE.Mesh(merge(groups), mat);
    m.name = name; body.add(m); return m;
  };

  // ---- snail fan housing ----
  const CX = -0.25, CY = 0.128, HW = 0.068;
  const outline = []; // {x, y, w: width factor}
  const ARC = 13;
  for (let i = 0; i <= ARC; i++) {
    const t = i / ARC, a = THREE.MathUtils.degToRad(-42 + 312 * t);
    const r = 0.090 + 0.042 * t;
    let y = CY + Math.sin(a) * r;
    if (y < 0.016) y = 0;
    outline.push({ x: CX + Math.cos(a) * r, y, w: 1 });
  }
  const X1 = -0.074;
  outline.push({ x: X1, y: 0.031, w: 0.6 });
  outline.push({ x: X1, y: 0.113, w: 0.6 });
  const N = outline.length;
  // inward offset for the rounded side edges
  const inset = outline.map((p, i) => {
    const a = outline[(i + N - 1) % N], b = outline[(i + 1) % N];
    const n1 = new THREE.Vector2(-(p.y - a.y), p.x - a.x).normalize();
    const n2 = new THREE.Vector2(-(b.y - p.y), b.x - p.x).normalize();
    const m = n1.clone().add(n2).normalize();
    const d = 0.014 / Math.max(0.55, m.dot(n1));
    return { x: p.x + m.x * d, y: p.y + m.y * d, w: p.w };
  });
  const ringAt = (pts, z) => pts.map(p => V(p.x, p.y, z * p.w));
  const slices = [ringAt(inset, -HW), ringAt(outline, -HW + 0.018), ringAt(outline, HW - 0.018), ringAt(inset, HW)];
  const vz = [0, 0.16, 0.84, 1];
  const len = [0];
  for (let k = 1; k <= N; k++) len.push(len[k - 1] + Math.hypot(outline[k % N].x - outline[k - 1].x, outline[k % N].y - outline[k - 1].y));
  // smooth chains: the curl, the duct floor, the socket end, the tongue
  const chain = (from, to) => {
    const g = new Group(), rows = slices.map(() => []);
    for (let k = from; k <= to; k++) slices.forEach((s, j) => rows[j].push(g.v(s[k % N], UV(A.band, len[k] / len[N], vz[j]))));
    for (let j = 0; j < 3; j++) for (let k = 0; k < to - from; k++) g.quad(rows[j][k], rows[j][k + 1], rows[j + 1][k + 1], rows[j + 1][k]);
    return g;
  };
  const faceUV = p => UV(A.face, (p.x + 0.39) / 0.34, (0.26 - p.y) / 0.26);
  const backUV = p => UV(A.back, (p.x + 0.39) / 0.34, (0.26 - p.y) / 0.26);
  add("housing", [
    chain(0, ARC), chain(ARC, ARC + 1), chain(ARC + 1, ARC + 2), chain(ARC + 2, N),
    cap(slices[3], faceUV), cap(slices[0], backUV, true),
  ]);

  // ---- intake cover, broken open ----
  const ZF = HW, ZC = HW + 0.03;
  const circ = (r, z, n = 16) => Array.from({ length: n }, (_, k) => {
    const a = k / n * Math.PI * 2;
    return V(CX + Math.cos(a) * r, CY + Math.sin(a) * r, z);
  });
  const wall = loft([circ(0.089, ZF), circ(0.080, ZC)], A.ring, [1, 0]);
  const gUV = p => UV(A.grille, 0.5 + (p.x - CX) / 0.172, 0.5 - (p.y - CY) / 0.172);
  const rim = circ(0.080, ZC);
  const P = (dx, dy) => V(CX + dx, CY + dy, ZC);
  // rim corners 1..6 are gone: the hole runs from corner 1 to corner 6 by a jagged edge
  const jag = [rim[6], P(-0.040, 0.038), P(-0.012, 0.030), P(-0.008, -0.004), P(0.022, -0.012), P(0.034, -0.036), P(0.052, -0.012), rim[0]];
  // remaining sheet: round the rim from corner 6 to corner 0, then back along the break
  const poly = [...rim.slice(6), rim[0], ...jag.slice(1, -1).reverse()];
  const thick = new Group();
  for (let i = 0; i < jag.length - 1; i++) {
    const a = jag[i], b = jag[i + 1], d = V(0, 0, -0.0045);
    const q = [a, b, b.clone().add(d), a.clone().add(d)].map(p => thick.v(p, UV(A.edge, 0.5, 0.5)));
    thick.quad(q[0], q[1], q[2], q[3]);
  }
  // the rim lip left standing round the hole
  const lip = new Group();
  const inner = circ(0.072, ZC);
  for (let k = 0; k < 6; k++) {
    const q = [rim[k], rim[k + 1], inner[k + 1], inner[k]].map(p => lip.v(p, gUV(p)));
    lip.quad(q[0], q[1], q[2], q[3]);
  }
  add("intake cover", [wall, cap(poly, gUV), thick, lip]);

  // ---- fan, seen through the break ----
  const fan = [];
  for (let i = 0; i < 9; i++) {
    const g = new Group();
    const a0 = i / 9 * Math.PI * 2 + 0.2;
    const pt = (r, a, z) => V(CX + Math.cos(a) * r, CY + Math.sin(a) * r, z);
    const row = [[0.022, 0], [0.049, 0.16], [0.076, 0.42]].map(([r, sw], j) => [
      g.v(pt(r, a0 + sw, ZF + 0.022), UV(A.blade, j / 2, 0.05)),
      g.v(pt(r, a0 + sw + 0.34, ZF + 0.003), UV(A.blade, j / 2, 0.95)),
    ]);
    for (let j = 0; j < 2; j++) g.quad(row[j][1], row[j + 1][1], row[j + 1][0], row[j][0]);
    fan.push(g);
  }
  const hub = circ(0.024, ZF + 0.025, 8);
  fan.push(loft([circ(0.027, ZF, 8), hub], A.blade, [0.9, 0.3]));
  fan.push(cap(hub, p => UV(A.blade, 0.5 + (p.x - CX) / 0.08, 0.3 - (p.y - CY) / 0.1)));
  add("fan", fan);

  // ---- motor bulge behind ----
  const oval = (x, cy, cz, hy, hz, n, pow) => Array.from({ length: n }, (_, k) => {
    const a = k / n * Math.PI * 2, c = -Math.cos(a), s = Math.sin(a);
    // corner 0 is at -Z
    return V(x, cy + Math.sign(s) * Math.pow(Math.abs(s), pow) * hy, cz + Math.sign(c) * Math.pow(Math.abs(c), pow) * hz);
  });
  const motorRing = (x, hy, hz, cz) => oval(x, 0.127, cz, hy, hz, 10, 0.75);
  const spin = r => [...r.slice(5), ...r.slice(0, 5)]; // corner 0 to +Z
  const m0 = spin(motorRing(-0.450, 0.050, 0.052, -0.045));
  const m = [m0,
    spin(motorRing(-0.434, 0.070, 0.074, -0.044)),
    spin(motorRing(-0.375, 0.083, 0.088, -0.035)),
    spin(motorRing(-0.300, 0.072, 0.060, -0.010))];
  const rearUV = p => UV(A.mend, 0.5 + (p.z + 0.045) / 0.12, 0.5 - (p.y - 0.127) / 0.11);
  add("motor cover", [loft(m, A.motor, [0, 0.16, 0.62, 1]), cap(m0, rearUV, true)]);

  // ---- fuel cap ----
  const knob = (y, r) => Array.from({ length: 10 }, (_, k) => {
    const a = k / 10 * Math.PI * 2;
    return V(-0.428 + Math.cos(a) * r, y, -0.062 - Math.sin(a) * r);
  });
  const kt = knob(0.214, 0.022);
  add("fuel cap", [loft([knob(0.180, 0.025), kt], A.cap, [1, 0.1]), cap(kt, p => UV(A.cap, 0.5 + (p.x + 0.428) / 0.1, 0.04))]);

  // ---- handle arching over the top ----
  const bend = (cx, cy, rx, ry, from) => Array.from({ length: 5 }, (_, i) => {
    const a = THREE.MathUtils.degToRad(from - i * 22.5);
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, i === 0 && from === 180 ? 0.0175 : 0.019];
  });
  const path = [[-0.398, 0.170, 0.017], ...bend(-0.323, 0.243, 0.071, 0.068, 180),
    ...bend(-0.208, 0.249, 0.062, 0.062, 90), [-0.160, 0.170, 0.021]];
  const hr = path.map(([x, y, r], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const t = new THREE.Vector2(b[0] - a[0], b[1] - a[1]).normalize();
    return Array.from({ length: 6 }, (_, k) => {
      const q = k / 6 * Math.PI * 2;
      const c = Math.cos(q) * r * 0.97, s = Math.sin(q) * r * 1.18;
      return V(x - t.y * c, y + t.x * c, s);
    });
  });
  const run = [0];
  for (let i = 1; i < path.length; i++) run.push(run[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  add("handle", [loft(hr, A.handle, run.map(d => d / run[run.length - 1]), { around: false })]);

  // ---- trigger ----
  const tp = [[-0.258, 0.297], [-0.218, 0.297], [-0.220, 0.258], [-0.233, 0.249], [-0.239, 0.277]];
  const tr = z => tp.map(([x, y]) => V(x, y, z));
  const tuv = p => UV(A.trig, (p.x + 0.265) / 0.05, (0.3 - p.y) / 0.05);
  const side = tp.map((_, k) => {
    const g = new Group(), j = (k + 1) % tp.length;
    const q = [tr(-0.007)[k], tr(-0.007)[j], tr(0.007)[j], tr(0.007)[k]].map(p => g.v(p, tuv(p)));
    g.quad(q[0], q[1], q[2], q[3]);
    return g;
  });
  add("trigger", [...side, cap(tr(0.007), tuv), cap(tr(-0.007), tuv, true)]);

  // ---- tube: collar, long taper ----
  const T0 = V(X1, 0.072, 0), T1 = V(0.272, 0.042, 0);
  const dir = T1.clone().sub(T0).normalize(), up = V(-dir.y, dir.x, 0);
  const round = (c, r, n = 10) => Array.from({ length: n }, (_, k) => {
    const a = k / n * Math.PI * 2;
    return c.clone().addScaledVector(up, Math.sin(a) * r).add(V(0, 0, -Math.cos(a) * r));
  });
  const at = x => T0.clone().lerp(T1, (x - T0.x) / (T1.x - T0.x));
  add("tube", [
    loft([round(at(-0.092), 0.054), round(at(-0.042), 0.056)], A.tube, [0, 0.12], { around: false }),
    loft([round(at(-0.042), 0.056), round(at(-0.042), 0.045)], A.tube, [0.12, 0.14], { around: false }),
    loft([round(at(-0.042), 0.045), round(at(0.262), 0.036)], A.tube, [0.14, 0.95], { around: false }),
  ]);

  // ---- nozzle: flared, pressed flat, split at the end ----
  // corner 0 is the top, going round towards +Z first
  const sec = (x, y, hy, hz, pow) => Array.from({ length: 10 }, (_, k) => {
    const a = Math.PI / 2 + k / 10 * Math.PI * 2, c = -Math.cos(a), s = Math.sin(a);
    return V(x, y + Math.sign(s) * Math.pow(Math.abs(s), pow) * hy, Math.sign(c) * Math.pow(Math.abs(c), pow) * hz);
  });
  const lipR = sec(0.268, 0.042, 0.042, 0.042, 1);
  const n1 = sec(0.310, 0.040, 0.039, 0.043, 1);
  const n2 = sec(0.375, 0.0235, 0.0225, 0.063, 0.82);
  const tip = sec(0.450, 0.0085, 0.0085, 0.076, 0.6);
  // pressed unevenly: one corner of the end kicked up and back
  tip[1].y += 0.010; tip[2].y += 0.006; tip[2].x -= 0.008; tip[8].x += 0.002;
  const N0 = V(0.366, 0.047, -0.003);              // the end of the split
  const L = V(0.450, 0.031, 0.022), Rr = V(0.446, 0.0165, -0.012);  // its two sprung lips
  const shrink = (ring, cx, cy, x, ky, kz) => ring.map(p => V(x ?? p.x, cy + (p.y - cy) * ky, p.z * kz));
  const tipIn = shrink(tip, 0, 0.0090, null, 0.6, 0.95);
  const backIn = shrink(n2, 0, 0.0235, 0.362, 0.82, 0.92);
  const LI = V(L.x, L.y - 0.0035, L.z), RI = V(Rr.x, Rr.y - 0.0035, Rr.z), NI = V(N0.x - 0.002, N0.y - 0.005, N0.z);
  const nozUV = (p, k) => UV(A.nozzle, THREE.MathUtils.clamp((p.x - 0.268) / 0.182, 0, 1), k / 10);

  const shell = new Group();
  const rows = [lipR, n1, n2].map(r => Array.from({ length: 11 }, (_, k) => shell.v(r[k % 10], nozUV(r[k % 10], k))));
  const tipRow = Array.from({ length: 11 }, (_, k) => shell.v(tip[k % 10], nozUV(tip[k % 10], k)));
  for (let j = 0; j < 2; j++) for (let k = 0; k < 10; k++) shell.quad(rows[j][k], rows[j][k + 1], rows[j + 1][k + 1], rows[j + 1][k]);
  const n = rows[2];
  for (let k = 1; k < 9; k++) shell.quad(n[k], n[k + 1], tipRow[k + 1], tipRow[k]);
  const lv = shell.v(L, nozUV(L, 0.3)), nv = shell.v(N0, nozUV(N0, 0)), rv = shell.v(Rr, nozUV(Rr, 9.7)), nv2 = shell.v(N0, nozUV(N0, 10));
  shell.tri(n[0], n[1], tipRow[1]); shell.tri(n[0], tipRow[1], lv); shell.tri(n[0], lv, nv);
  shell.tri(n[10], tipRow[9], n[9]); shell.tri(n[10], rv, tipRow[9]); shell.tri(n[10], nv2, rv);

  // inside of the mouth, dim
  const dim = () => UV(A.dark, 0.5, 0.5);
  const inside = new Group();
  const bi = backIn.map(p => inside.v(p, dim())), ti = tipIn.map(p => inside.v(p, dim()));
  for (let k = 1; k < 9; k++) inside.quad(bi[k], ti[k], ti[k + 1], bi[k + 1]);
  const li = inside.v(LI, dim()), ri = inside.v(RI, dim()), ni = inside.v(NI, dim());
  inside.tri(bi[0], ti[1], bi[1]); inside.tri(bi[0], li, ti[1]); inside.tri(bi[0], ni, li);
  inside.tri(bi[0], bi[9], ti[9]); inside.tri(bi[0], ti[9], ri); inside.tri(bi[0], ri, ni);

  // the cut wall round the mouth and down the split
  const cut = new Group();
  const lipUV = UV(A.lip, 0.5, 0.5);
  const outerLoop = [...tip.slice(1), L, N0, Rr];
  const innerLoop = [...tipIn.slice(1), LI, NI, RI];
  // order: corners 1..9, then R, N, L back to corner 1
  const ol = [...tip.slice(1), Rr, N0, L], il = [...tipIn.slice(1), RI, NI, LI];
  for (let k = 0; k < ol.length; k++) {
    const j = (k + 1) % ol.length;
    const q = [ol[k], il[k], il[j], ol[j]].map(p => cut.v(p, lipUV));
    cut.quad(q[0], q[1], q[2], q[3]);
  }
  add("nozzle", [
    shell, inside, cut,
    loft([round(at(0.262), 0.036), lipR], A.tube, [0.95, 1], { around: false }),
    cap(backIn, dim),
  ]);

  // turn the working end a little to the viewer, then sit it on the ground, centred
  body.rotation.y = -THREE.MathUtils.degToRad(15);
  body.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(body, true);
  body.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  return root;
}
