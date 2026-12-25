import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEX = 1024;

// ---------- layout ----------
const LEN = 0.96, HX = LEN / 2;
const RAIL_Z0 = 0.170, RAIL_Z1 = 0.200, RAIL_Y0 = 0.055, RAIL_Y1 = 0.079;
const DECK_Y0 = 0.060, DECK_Y1 = 0.076, DECK_X = 0.455;
const WHEEL_R = 0.024, WHEEL_W = 0.022;
const CAST_X = 0.428, CAST_Z = 0.190;
const KINK = -0.04, DROP = 0.038;

// the frame is bent down at the front foot corner, where the caster is gone
function sag(x, z) {
  const s = Math.max(0, (KINK - x) / (KINK + CAST_X));
  const w = Math.min(1, Math.max(0, (z + CAST_Z) / (2 * CAST_Z)));
  return DROP * s * w;
}
const P = (x, y, z) => V(x, y - sag(x, z), z);

// ---------- atlas regions (pixels) ----------
const deckUV = (x, z) => [((x + HX) / LEN) * TEX, 4 + ((z + 0.17) / 0.34) * 356];
const underUV = (x, z) => [((x + HX) / LEN) * TEX, 372 + ((z + 0.17) / 0.34) * 112];
const edgeUV = (x, t) => [((x + HX) / LEN) * TEX, 496 + t * 24];
const railTopUV = (x, t) => [((x + HX) / LEN) * TEX, 532 + t * 44];
const railSideUV = (x, t) => [((x + HX) / LEN) * TEX, 586 + t * 44];
const padUV = (x, z) => [8 + (x - 0.245) * 1000, 645 + (z + 0.195) * 960];
const sideUV = (s, t) => [262 + s * 620, 648 + t * 62];
const foamUV = (x, z) => [266 + (x - 0.31) * 1100, 726 + (z - 0.03) * 800];
const WHEEL_C = [470, 795], WHEEL_PX = 62;
const treadUV = (s, t) => [545 + s * 440, 738 + t * 34];
const forkUV = (a, b) => [545 + a * 1800, 790 + b * 1800];

// ---------- mesh builder ----------
class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  tri(a, b, c, ua, ub, uc, out, na, nb, nc) {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.dot(out) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; [nb, nc] = [nc, nb]; n.negate(); }
    n.normalize();
    for (const [v, u, vn] of [[a, ua, na], [b, ub, nb], [c, uc, nc]]) {
      this.p.push(v.x, v.y, v.z);
      const m = vn || n;
      this.n.push(m.x, m.y, m.z);
      this.uv.push(u[0] / TEX, 1 - u[1] / TEX);
    }
  }
  quad(a, b, c, d, ua, ub, uc, ud, out, na, nb, nc, nd) {
    this.tri(a, b, c, ua, ub, uc, out, na, nb, nc);
    this.tri(a, c, d, ua, uc, ud, out, na, nc, nd);
  }
  // flat polygon, triangulated in the plane given by proj
  poly(pts, uvs, out, proj) {
    const tris = THREE.ShapeUtils.triangulateShape(pts.map((v) => new THREE.Vector2(...proj(v))), []);
    for (const [i, j, k] of tris) this.tri(pts[i], pts[j], pts[k], uvs[i], uvs[j], uvs[k], out);
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// the split in the headrest vinyl, (x, z), from one side of its mouth to the other
const SPLIT = [[0.327, 0.174], [0.329, 0.108], [0.360, 0.034], [0.404, -0.040], [0.394, 0.036], [0.364, 0.110], [0.359, 0.174]];

// ---------- texture ----------
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const R = rng(41);
  const rr = (a, b) => a + R() * (b - a);
  const gauss = () => (R() + R() + R() - 1.5) / 1.5;

  // base colour with fine grain and a slow unevenness
  const lattice = Array.from({ length: 64 * 64 }, () => R() - 0.5);
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const at = (i, j) => lattice[((j & 63) * 64 + (i & 63))];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy;
  };
  const field = (x, y, w, h, c, grain = 0.05, slow = 0.1) => {
    const im = g.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = 1 + slow * (noise((x + i) / 60, (y + j) / 60) + 0.5 * noise((x + i) / 22 + 9, (y + j) / 22)) +
        grain * 2 * noise((x + i) / 1.7, (y + j) / 1.7);
      const o = (j * w + i) * 4;
      for (let q = 0; q < 3; q++) im.data[o + q] = c[q] * k;
      im.data[o + 3] = 255;
    }
    g.putImageData(im, x, y);
  };
  const clip = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  const dab = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  // hairline that thins to nothing
  const hair = (x, y, ang, len, w, col, wander = 0.35) => {
    const n = Math.max(3, Math.round(len / 6));
    for (let i = 0; i < n; i++) {
      const nx = x + Math.cos(ang) * (len / n), ny = y + Math.sin(ang) * (len / n);
      g.strokeStyle = col;
      g.lineWidth = w * (1 - i / n) + 0.3;
      g.lineCap = "round";
      g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      x = nx; y = ny;
      ang += rr(-wander, wander);
    }
  };
  const bolt = (x, y, r, col) => {
    dab(x + 1, y + 1.5, r * 2, "25,18,12", 0.45);
    g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = "rgba(30,24,18,0.7)"; g.lineWidth = 1.6;
    const a = rr(0, 3.1);
    g.beginPath(); g.moveTo(x - Math.cos(a) * r * 0.7, y - Math.sin(a) * r * 0.7); g.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); g.stroke();
  };

  // --- deck boards: grey-brown wood ---
  field(0, 0, TEX, 366, [101, 90, 75], 0.05, 0.13);
  const wood = (y0, y1, n) => clip(0, y0, TEX, y1 - y0, () => {
    for (let i = 0; i < n; i++) {
      const y = rr(y0, y1), x = rr(-150, TEX), L = rr(100, 520), dark = R() < 0.65;
      g.strokeStyle = dark ? `rgba(62,48,34,${rr(0.08, 0.24)})` : `rgba(180,166,140,${rr(0.07, 0.17)})`;
      g.lineWidth = rr(0.8, 2.2);
      g.beginPath(); g.moveTo(x, y);
      g.bezierCurveTo(x + L * 0.33, y + rr(-2.5, 2.5), x + L * 0.66, y + rr(-2.5, 2.5), x + L, y + rr(-2, 2));
      g.stroke();
    }
  });
  wood(0, 366, 430);
  const boards = [[-0.170, -0.062], [-0.054, 0.054], [0.062, 0.170]];
  boards.forEach(([za, zb], i) => {
    const ya = deckUV(0, za)[1], yb = deckUV(0, zb)[1];
    // each board its own shade, with a soft dark and light edge
    g.fillStyle = ["rgba(40,30,20,0.05)", "rgba(190,175,150,0.06)", "rgba(40,30,20,0.02)"][i];
    g.fillRect(0, ya, TEX, yb - ya);
    g.fillStyle = "rgba(215,200,170,0.22)"; g.fillRect(0, ya, TEX, 3);
    g.fillStyle = "rgba(40,28,18,0.30)"; g.fillRect(0, yb - 4, TEX, 4);
    for (const x of [-0.427, 0.427]) for (const f of [0.27, 0.73]) {
      const [px, py] = deckUV(x, za + (zb - za) * f);
      bolt(px, py, 6, "#55514a");
    }
    // dry paler ends
    for (const x of [0, TEX]) dab(x, (ya + yb) / 2, 90, "188,174,148", 0.22);
  });
  // shade where the deck meets the headrest
  const hx = deckUV(0.252, 0)[0];
  const sh = g.createLinearGradient(hx - 26, 0, hx, 0);
  sh.addColorStop(0, "rgba(30,22,14,0)"); sh.addColorStop(1, "rgba(30,22,14,0.4)");
  g.fillStyle = sh; g.fillRect(hx - 26, 0, 26, 366);

  // one large oil stain: a flat dull film with a soft ragged edge, over two boards
  {
    const [sx, sy] = deckUV(-0.075, -0.052);
    const im = g.getImageData(0, 0, TEX, 366);
    for (let j = 0; j < 366; j++) for (let i = 0; i < TEX; i++) {
      const dx = i - sx, dy = j - sy;
      const d = Math.min(Math.hypot(dx / 178, dy / 96), Math.hypot((dx - 140) / 92, (dy - 30) / 56)) +
        0.42 * noise(i / 52, j / 52) + 0.14 * noise(i / 15 + 7, j / 15);
      const t = Math.min(1, Math.max(0, (1.22 - d) / 0.48));
      if (!t) continue;
      const a = t * t * (3 - 2 * t) * (0.66 + 0.08 * noise(i / 70 + 3, j / 70));
      const o = (j * TEX + i) * 4;
      [44, 33, 22].forEach((c, q) => { im.data[o + q] += (c - im.data[o + q]) * a; });
    }
    g.putImageData(im, 0, 0);
  }

  // the split front board: hairline running on from the open end
  {
    const [x0, y0] = deckUV(-0.215, 0.114);
    hair(x0 - 8, y0, -0.03, 250, 3.2, "rgba(30,20,12,0.92)", 0.09);
    hair(x0 + 60, y0 - 2, -0.2, 70, 1.8, "rgba(35,24,15,0.8)", 0.12);
    const [ex, ey] = deckUV(-0.455, 0.114);
    for (let i = 0; i < 24; i++) dab(ex + rr(0, 260), ey + rr(-6, 6), rr(5, 11), "35,24,15", 0.16);
  }

  // underside and board edges
  field(0, 366, TEX, 124, [92, 82, 67], 0.05, 0.12);
  wood(372, 486, 130);
  field(0, 490, TEX, 36, [86, 74, 59], 0.05, 0.12);
  wood(496, 520, 40);
  clip(0, 490, TEX, 36, () => { for (let i = 0; i < 90; i++) dab(deckUV(-0.065, 0)[0] + gauss() * 150, rr(496, 520), rr(10, 26), "30,20,11", 0.14); });

  // --- frame: dull red-brown paint ---
  field(0, 527, TEX, 111, [90, 50, 43], 0.04, 0.12);
  for (const [y0, h] of [[532, 44], [586, 44]]) {
    g.fillStyle = "rgba(160,110,94,0.24)"; g.fillRect(0, y0, TEX, 4);
    g.fillStyle = "rgba(35,16,12,0.30)"; g.fillRect(0, y0 + h - 5, TEX, 5);
  }
  for (const x of [-CAST_X, 0, CAST_X]) {
    const px = ((x + HX) / LEN) * TEX;
    for (const d of [-13, 13]) bolt(px + d, 554, 5.5, "#6b6760");
  }

  // --- headrest: dull black vinyl ---
  field(0, 640, 258, 384, [50, 48, 46], 0.06, 0.16);
  field(258, 640, 640, 74, [46, 44, 42], 0.06, 0.16);
  clip(0, 640, 258, 384, () => {
    // padded: darker rolling off toward every edge
    for (const [x0, z0, x1, z1] of [[0.262, 0, 0.306, 0], [0.470, 0, 0.428, 0], [0.37, -0.178, 0.37, -0.120], [0.37, 0.178, 0.37, 0.120]]) {
      const [ax, ay] = padUV(x0, z0), [bx, by] = padUV(x1, z1);
      const gr = g.createLinearGradient(ax, ay, bx, by);
      gr.addColorStop(0, "rgba(10,8,6,0.32)"); gr.addColorStop(1, "rgba(10,8,6,0)");
      g.fillStyle = gr; g.fillRect(0, 640, 258, 384);
    }
    // stitched seam just inside the top edge
    const [ax, ay] = padUV(0.280, -0.152), [bx, by] = padUV(0.452, 0.152);
    g.strokeStyle = "rgba(12,10,9,0.55)"; g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(ax, ay, bx - ax, by - ay, 30); g.stroke();
    g.strokeStyle = "rgba(140,132,120,0.3)"; g.lineWidth = 1.2; g.setLineDash([6, 5]);
    g.beginPath(); g.roundRect(ax + 3, ay + 3, bx - ax - 6, by - ay - 6, 27); g.stroke(); g.setLineDash([]);
    // one patch where a head has rubbed it: a little paler, and crazed
    const [wx, wy] = padUV(0.415, -0.082);
    for (let i = 0; i < 110; i++) dab(wx + gauss() * 40, wy + gauss() * 58, rr(10, 24), "108,102,94", 0.055);
    const cells = [];
    for (let v = -110; v <= 110; v += 17) for (let u = -90; u <= 90; u += 17) cells.push([wx + u + rr(-8, 8), wy + v + rr(-8, 8)]);
    const x0 = Math.round(wx - 74), y0 = Math.round(wy - 96), w = 148, h = 192;
    const im = g.getImageData(x0, y0, w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      // bend the lookup a little so the cracks are not ruler straight
      const x = x0 + i + 5 * noise((x0 + i) / 9, (y0 + j) / 9), y = y0 + j + 5 * noise((x0 + i) / 9 + 31, (y0 + j) / 9);
      let d1 = 1e9, d2 = 1e9;
      for (const [cx, cy] of cells) {
        const d = Math.hypot(x - cx, y - cy);
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
      }
      const line = Math.max(0, 1 - (d2 - d1) / 2.3);
      const fade = Math.min(1, Math.max(0, 1.3 * (1 - Math.hypot((x - wx) / 70, (y - wy) / 92)) + 0.7 * noise(x / 24, y / 24)));
      const a = line * fade * 0.62;
      if (!a) continue;
      const o = (j * w + i) * 4;
      [132, 128, 120].forEach((c, q) => { im.data[o + q] += (c - im.data[o + q]) * a; });
    }
    g.putImageData(im, x0, y0);
    // the lifted lips of the split catch a little light
    for (let i = 0; i < SPLIT.length - 1; i++) for (let k = 0; k < 18; k++) {
      const f = (k + R()) / 18;
      const [px, py] = padUV(SPLIT[i][0] + (SPLIT[i + 1][0] - SPLIT[i][0]) * f, SPLIT[i][1] + (SPLIT[i + 1][1] - SPLIT[i][1]) * f);
      dab(px + rr(-2, 2), py + rr(-2, 2), rr(5, 10), "118,110,98", 0.2);
    }
  });
  clip(258, 640, 640, 74, () => {
    const roll = g.createLinearGradient(0, 648, 0, 710);
    roll.addColorStop(0, "rgba(130,122,110,0.18)"); roll.addColorStop(0.45, "rgba(0,0,0,0)"); roll.addColorStop(1, "rgba(5,4,3,0.55)");
    g.fillStyle = roll; g.fillRect(258, 640, 640, 74);
  });

  // --- foam ---
  field(262, 718, 128, 140, [141, 124, 88], 0.12, 0.2);
  clip(262, 718, 128, 140, () => {
    for (let i = 0; i < 260; i++) dab(rr(262, 390), rr(718, 858), rr(1.5, 4), R() < 0.55 ? "84,72,48" : "164,148,110", 0.45);
    for (let i = 0; i < 30; i++) dab(rr(262, 390), rr(718, 858), rr(8, 18), "82,68,46", 0.14);
    // dim under the lips, and torn vinyl biting into the opening
    for (let i = 0; i < SPLIT.length - 1; i++) {
      const [ax, ay] = foamUV(...SPLIT[i]), [bx, by] = foamUV(...SPLIT[i + 1]);
      const n = Math.round(Math.hypot(bx - ax, by - ay) / 2.5);
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n;
        dab(x + rr(-2, 2), y + rr(-2, 2), rr(9, 16), "38,28,16", 0.2);
        dab(x + rr(-2, 2), y + rr(-2, 2), rr(3, 8) * (R() < 0.1 ? 1.8 : 1), "36,33,30", 0.95);
        g.fillStyle = "#2b2927"; g.beginPath(); g.arc(x + rr(-1.5, 1.5), y + rr(-1.5, 1.5), rr(1, 3.8), 0, 7); g.fill();
      }
    }
    // and a few ragged flaps of it hanging into the gap: [side segment, how far along, depth]
    for (const [i, f, d] of [[0, 0.55, 9], [1, 0.3, 13], [1, 0.8, 8], [4, 0.45, 12], [5, 0.35, 9]]) {
      const [ax, ay] = foamUV(...SPLIT[i]), [bx, by] = foamUV(...SPLIT[i + 1]);
      const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
      const inx = i < 3 ? 1 : -1; // towards the middle of the slit
      let nx = uy * inx, ny = -ux * inx;
      if (nx * inx < 0) { nx = -nx; ny = -ny; }
      const x = ax + (bx - ax) * f, y = ay + (by - ay) * f;
      g.fillStyle = "#302e2b";
      g.beginPath(); g.moveTo(x - ux * 11, y - uy * 11);
      g.lineTo(x - ux * 3 + nx * d * 0.7, y - uy * 3 + ny * d * 0.7);
      g.lineTo(x + ux * 2 + nx * d, y + uy * 2 + ny * d);
      g.lineTo(x + ux * 4 + nx * d * 0.35, y + uy * 4 + ny * d * 0.35);
      g.lineTo(x + ux * 10, y + uy * 10); g.fill();
    }
  });

  // --- caster wheel: hard black rubber on a dull steel hub ---
  field(400, 725, 140, 140, [40, 39, 37], 0.06, 0.14);
  const [cx, cy] = WHEEL_C;
  const disc = (r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); };
  disc(WHEEL_PX - 3, "rgba(120,112,100,0.18)");
  disc(36, "#2a2927"); disc(31, "#5f5b54"); disc(29, "#69655d"); disc(14, "#46433d"); disc(8, "#726e66");
  for (let i = 0; i < 24; i++) dab(cx + gauss() * 34, cy + gauss() * 34, rr(5, 13), "90,68,46", 0.12);
  field(542, 734, 448, 42, [44, 42, 39], 0.06, 0.16);
  g.fillStyle = "rgba(150,138,118,0.28)"; g.fillRect(542, 748, 448, 14);
  g.fillStyle = "rgba(15,13,11,0.35)"; g.fillRect(542, 736, 448, 4); g.fillRect(542, 768, 448, 4);

  // --- caster forks: bare dull steel ---
  field(542, 780, 160, 160, [98, 94, 87], 0.05, 0.14);
  clip(542, 780, 160, 160, () => { for (let i = 0; i < 90; i++) dab(rr(542, 702), rr(780, 940), rr(6, 16), "98,74,55", 0.09); });

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- parts ----------
const UP = V(0, 1, 0), DOWN = V(0, -1, 0), XP = V(1, 0, 0), XN = V(-1, 0, 0), ZP = V(0, 0, 1), ZN = V(0, 0, -1);

// side rail: a bar with its outer top edge bevelled
function rail(b, side) {
  const zi = side * RAIL_Z0, zo = side * RAIL_Z1, c = 0.007;
  // the far rail keeps a square edge; its bevel is only painted
  const prof = [[zi, RAIL_Y0], [zo, RAIL_Y0], [zo, RAIL_Y1 - c], [zo - side * c, RAIL_Y1], [zi, RAIL_Y1]];
  if (side < 0) prof.splice(2, 2, [zo, RAIL_Y1]);
  const outs = [DOWN, V(0, 0, side), V(0, 1, side), UP, V(0, 0, -side)];
  if (side < 0) outs.splice(2, 1);
  const uvf = [(x, t) => railSideUV(x, 0.55 + t * 0.4), (x, t) => railSideUV(x, 1 - t), (x, t) => railSideUV(x, t * 0.12),
    (x, t) => railTopUV(x, t), (x, t) => railSideUV(x, t)];
  if (side < 0) uvf.splice(2, 1);
  const xs = side > 0 ? [-HX, KINK, HX] : [-HX, HX];
  for (let s = 0; s < xs.length - 1; s++) {
    const x0 = xs[s], x1 = xs[s + 1];
    for (let i = 0; i < prof.length; i++) {
      const [za, ya] = prof[i], [zb, yb] = prof[(i + 1) % prof.length];
      b.quad(P(x0, ya, za), P(x1, ya, za), P(x1, yb, zb), P(x0, yb, zb),
        uvf[i](x0, 0), uvf[i](x1, 0), uvf[i](x1, 1), uvf[i](x0, 1), outs[i]);
    }
  }
  for (const [x, out] of [[-HX, XN], [HX, XP]]) {
    const pts = prof.map(([z, y]) => P(x, y, z));
    const uvs = prof.map(([z, y]) => [40 + Math.abs(z - zi) * 1200, 590 + (RAIL_Y1 - y) * 1500]);
    b.poly(pts, uvs, out, (v) => [v.z, v.y]);
  }
}

function endBar(b, x0, x1, withTop) {
  const z0 = -RAIL_Z0, z1 = RAIL_Z0;
  const f = (ya, yb, xa, xb, out, uf) => {
    b.quad(P(xa, ya, z0), P(xa, ya, z1), P(xb, yb, z1), P(xb, yb, z0),
      uf(z0, 0), uf(z1, 0), uf(z1, 1), uf(z0, 1), out);
  };
  const u = (z, t) => railSideUV(-0.3 + z * 1.0, t);
  if (withTop) f(DECK_Y1, DECK_Y1, x0, x1, UP, (z, t) => railTopUV(-0.3 + z, 0.1 + t * 0.6));
  f(RAIL_Y0, RAIL_Y0, x0, x1, DOWN, u);
  f(RAIL_Y0, DECK_Y1, x0, x0, XN, u);
  f(RAIL_Y0, DECK_Y1, x1, x1, XP, u);
}

function board(b, za, zb) {
  const x0 = -DECK_X, x1 = DECK_X;
  for (const [y, out, uf] of [[DECK_Y1, UP, deckUV], [DECK_Y0, DOWN, underUV]])
    b.quad(P(x0, y, za), P(x1, y, za), P(x1, y, zb), P(x0, y, zb), uf(x0, za), uf(x1, za), uf(x1, zb), uf(x0, zb), out);
  // a face pressed against a rail is buried, so it is left out
  for (const [z, out] of [[za, ZN], [zb, ZP]]) if (Math.abs(z) < RAIL_Z0 - 0.001)
    b.quad(P(x0, DECK_Y0, z), P(x1, DECK_Y0, z), P(x1, DECK_Y1, z), P(x0, DECK_Y1, z),
      edgeUV(x0, 1), edgeUV(x1, 1), edgeUV(x1, 0), edgeUV(x0, 0), out);
}

// the front board: split from its foot end, the outer strip sprung down
function splitBoard(b, za, zb) {
  const x0 = -DECK_X, x1 = DECK_X, tip = -0.215, zc = 0.113;
  const at = (x, y, z, dy = 0) => { const p = P(x, y, z); p.y -= dy; return p; };
  const top = [
    [x1, za, 0], [x1, zb, 0], [KINK, zb, 0], [x0, zb, 0],
    [x0, zc + 0.013, 0.006], [tip, zc + 0.001, 0], [x0, zc - 0.006, 0], [x0, za, 0], [KINK, za, 0],
  ];
  for (const [y, out, uf] of [[DECK_Y1, UP, deckUV], [DECK_Y0, DOWN, underUV]]) {
    // two halves, so the bend at the kink is kept
    const head = [0, 1, 2, 8], foot = [8, 2, 3, 4, 5, 6, 7];
    for (const ids of [head, foot])
      b.poly(ids.map((i) => at(top[i][0], y, top[i][1], top[i][2])), ids.map((i) => uf(top[i][0], top[i][1])), out, (v) => [v.x, v.z]);
  }
  const wall = (i, j, out) => {
    const [xa, z_a, da] = top[i], [xb, z_b, db] = top[j];
    b.quad(at(xa, DECK_Y0, z_a, da), at(xb, DECK_Y0, z_b, db), at(xb, DECK_Y1, z_b, db), at(xa, DECK_Y1, z_a, da),
      edgeUV(xa, 1), edgeUV(xb, 1), edgeUV(xb, 0), edgeUV(xa, 0), out);
  };
  wall(7, 8, ZN); wall(8, 0, ZN);
  wall(4, 5, ZN); wall(5, 6, ZP);
}

// padded headrest: rounded corners, a soft crowned top, and a torn slit from its front edge
function headrest(b) {
  const yS = (x) => 0.097 + (0.010 * (x - 0.264)) / 0.202; // shoulder, higher toward the head end
  const ring = (x0, x1, h, r, yOf) => {
    const k = r * (1 - Math.SQRT1_2);
    return [
      [x0 + r, h], [x1 - r, h], [x1 - k, h - k], [x1, h - r], [x1, -h + r], [x1 - k, -h + k],
      [x1 - r, -h], [x0 + r, -h], [x0 + k, -h + k], [x0, -h + r], [x0, h - r], [x0 + k, h - k],
    ].map(([x, z]) => V(x, yOf(x), z));
  };
  const base = ring(0.250, 0.479, 0.190, 0.048, () => DECK_Y1);
  const top = ring(0.262, 0.467, 0.174, 0.044, yS);

  const tris = [];
  const add = (p, uv, out) => tris.push({ p, uv, out });
  const perim = [0];
  for (let i = 0; i < 12; i++) perim.push(perim[i] + base[i].distanceTo(base[(i + 1) % 12]));
  const s = (i) => perim[i] / perim[12];
  const centre = V(0.365, 0, 0);

  // slit: surface points, lips lifted a little
  const lift = [0.003, 0.0118, 0.0128, 0.0092, 0.0115, 0.0105, 0.003];
  const slit = SPLIT.map(([x, z], i) => V(x, yS(x) + lift[i], z));
  const [a, L1, L2, tip, R2, R1, bb] = slit;
  const low = V(0.343, 0.089, 0.183), M1 = V(0.346, 0.093, 0.108), M2 = V(0.377, 0.095, 0.034);

  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12;
    const out = base[i].clone().add(base[j]).multiplyScalar(0.5).sub(centre);
    out.y = 0;
    out.set(Math.abs(out.x) > 0.09 ? out.x : out.x * 0.2, 0, Math.abs(out.z) > 0.14 ? out.z : out.z * 0.2).normalize().add(UP);
    const lo = (k) => sideUV(s(k), 1), hi = (k) => sideUV(s(k), 0);
    if (i === 0) {
      const u = (v, t) => sideUV(s(0) + ((v.x - top[0].x) / (top[1].x - top[0].x)) * (s(1) - s(0)), t);
      add([base[0], low, a], [lo(0), u(low, 0.45), u(a, 0)], out);
      add([base[0], a, top[0]], [lo(0), u(a, 0), hi(0)], out);
      add([base[0], base[1], low], [lo(0), lo(1), u(low, 0.45)], out);
      add([base[1], bb, low], [lo(1), u(bb, 0), u(low, 0.45)], out);
      add([base[1], top[1], bb], [lo(1), hi(1), u(bb, 0)], out);
    } else {
      add([base[i], base[j], top[j]], [lo(i), lo(i + 1), hi(i + 1)], out);
      add([base[i], top[j], top[i]], [lo(i), hi(i + 1), hi(i)], out);
    }
  }
  // top: the shoulder outline, cut by the slit, filled out to a crown
  const outline = [top[0], ...slit, ...top.slice(1)];
  const crown = [[0.306, 0.072], [0.308, -0.098], [0.428, -0.100], [0.426, 0.080]].map(([x, z]) => V(x, yS(x) + 0.0085, z));
  const all = [...outline, ...crown];
  const flat = (v) => new THREE.Vector2(v.x, v.z);
  const cut = THREE.ShapeUtils.triangulateShape(outline.map(flat), crown.map((c) => [flat(c)]));
  for (const t of cut) {
    const p = t.map((i) => all[i]);
    add(p, p.map((v) => padUV(v.x, v.z)), UP);
  }
  const vinylCount = tris.length;
  // grey-ochre foam down in the slit
  for (const p of [[a, L1, M1], [a, M1, low], [L1, L2, M2], [L1, M2, M1], [L2, tip, M2],
    [tip, R2, M2], [R2, R1, M1], [R2, M1, M2], [R1, bb, low], [R1, low, M1]])
    add(p, p.map((v) => foamUV(v.x, v.z)), UP);
  // closes the gaps between the boards, seen from underneath
  const under = [[0.252, -0.070], [0.455, -0.070], [0.455, 0.070], [0.252, 0.070]].map(([x, z]) => V(x, DECK_Y1 - 0.0004, z));
  for (const p of [[under[0], under[1], under[2]], [under[0], under[2], under[3]]])
    add(p, [sideUV(0, 1), sideUV(0.02, 1), sideUV(0.02, 0.9)], DOWN);

  // smooth over the soft padding, hard where it meets the deck and the slit
  const faceN = tris.map(({ p, out }) => {
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
    return n.dot(out) < 0 ? n.negate() : n;
  });
  const group = (i) => (i < vinylCount ? 0 : i < vinylCount + 10 ? 1 : 2);
  tris.forEach((t, i) => {
    const ns = t.p.map((v) => {
      const sum = V(0, 0, 0);
      tris.forEach((o, j) => {
        if (group(j) !== group(i)) return;
        if (o.p.some((w) => w.distanceTo(v) < 1e-6) && faceN[j].dot(faceN[i]) > 0.3) sum.add(faceN[j]);
      });
      return sum.normalize();
    });
    b.tri(t.p[0], t.p[1], t.p[2], t.uv[0], t.uv[1], t.uv[2], t.out, ns[0], ns[1], ns[2]);
  });
}

// swivel caster, built round its swivel axis
function caster(x, z, swivel, mat, name) {
  const b = new Builder();
  const u = V(Math.cos(swivel), 0, Math.sin(swivel));
  const v = V(-u.z, 0, u.x);
  const trail = 0.013;
  const Q = (du, y, dv) => V(0, y, 0).addScaledVector(u, du).addScaledVector(v, dv);

  // wheel
  const N = 14, hw = WHEEL_W / 2;
  const ang = (i) => -Math.PI / 2 + (i / N) * Math.PI * 2;
  const rim = (i, dv) => Q(trail + Math.cos(ang(i)) * WHEEL_R, WHEEL_R + Math.sin(ang(i)) * WHEEL_R, dv);
  const radial = (i) => Q(Math.cos(ang(i)), Math.sin(ang(i)), 0);
  for (let i = 0; i < N; i++) {
    const j = i + 1;
    b.quad(rim(i, -hw), rim(j, -hw), rim(j, hw), rim(i, hw),
      treadUV(i / N, 0), treadUV(j / N, 0), treadUV(j / N, 1), treadUV(i / N, 1),
      radial(i + 0.5), radial(i), radial(j), radial(j), radial(i));
  }
  for (const side of [-1, 1]) {
    const pts = [], uvs = [];
    for (let i = 0; i < N; i++) {
      pts.push(rim(i, side * hw));
      uvs.push([WHEEL_C[0] + Math.cos(ang(i)) * WHEEL_PX, WHEEL_C[1] - Math.sin(ang(i)) * WHEEL_PX]);
    }
    for (let i = 1; i < N - 1; i++) b.tri(pts[0], pts[i], pts[i + 1], uvs[0], uvs[i], uvs[i + 1], v.clone().multiplyScalar(side));
  }

  // fork: an upturned U, wide at the swivel and narrow at the axle
  const o = 0.0162, n = hw + 0.0012, yb = 0.017, yi = 0.0492, yt = RAIL_Y0;
  const prof = [[-o, yb], [-n, yb], [-n, yi], [n, yi], [n, yb], [o, yb], [o, yt], [-o, yt]];
  const k = (y) => (y - yb) / (yt - yb);
  const front = (y) => trail + 0.009 + (0.026 - trail - 0.009) * k(y);
  const back = (y) => trail - 0.009 + (-0.015 - trail + 0.009) * k(y);
  for (let i = 0; i < prof.length; i++) {
    if (i === 2) continue; // the bridge's underside sits on the wheel and is never seen
    const [va, ya] = prof[i], [vb, ybb] = prof[(i + 1) % prof.length];
    // outline runs anticlockwise in (v, y)
    const out = v.clone().multiplyScalar(ybb - ya).addScaledVector(UP, -(vb - va));
    b.quad(Q(back(ya), ya, va), Q(front(ya), ya, va), Q(front(ybb), ybb, vb), Q(back(ybb), ybb, vb),
      forkUV(va + 0.02, 0.06 - ya), forkUV(va + 0.052, 0.06 - ya), forkUV(vb + 0.052, 0.06 - ybb), forkUV(vb + 0.02, 0.06 - ybb), out);
  }
  for (const [f, sgn] of [[front, 1], [back, -1]]) {
    const pts = prof.map(([vv, y]) => Q(f(y), y, vv));
    const uvs = prof.map(([vv, y]) => forkUV(vv + 0.02, 0.06 - y));
    const tris = THREE.ShapeUtils.triangulateShape(prof.map(([vv, y]) => new THREE.Vector2(vv, y)), []);
    for (const [i, j, l] of tris) b.tri(pts[i], pts[j], pts[l], uvs[i], uvs[j], uvs[l], u.clone().multiplyScalar(sgn));
  }
  const m = b.mesh(name, mat);
  m.position.set(x, 0, z);
  return m;
}

// what is left at the lost caster: the snapped swivel stem
function stump(b) {
  const x = -CAST_X, z = (RAIL_Z0 + RAIL_Z1) / 2;
  const at = (i, r) => [x + Math.cos((i / 6) * Math.PI * 2) * r, z + Math.sin((i / 6) * Math.PI * 2) * r];
  const foot = [], head = [];
  for (let i = 0; i < 6; i++) {
    foot.push(V(at(i, 0.011)[0], 0, at(i, 0.011)[1]));
    const [hx, hz] = at(i, 0.015);
    head.push(P(hx, RAIL_Y0, hz));
  }
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    const out = foot[i].clone().add(foot[j]).multiplyScalar(0.5).sub(V(x, 0, z));
    b.quad(foot[i], foot[j], head[j], head[i], forkUV(0.008 * i, 0.04), forkUV(0.008 * i + 0.008, 0.04), forkUV(0.008 * i + 0.008, 0.055), forkUV(0.008 * i, 0.055), out);
  }
  b.poly(foot, foot.map((v) => forkUV(v.x - x + 0.012, v.z - z + 0.012)), DOWN, (v) => [v.x, v.z]);
}

export default function make() {
  const map = paint();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.76, metalness: 0.08 });
  const creeper = new THREE.Group();
  creeper.name = "creeper";
  const body = new THREE.Group();

  const frame = new Builder();
  rail(frame, 1);
  rail(frame, -1);
  endBar(frame, -HX + 0.004, -DECK_X, true);
  endBar(frame, DECK_X, HX, false); // its top is under the headrest
  stump(frame);
  body.add(frame.mesh("frame", mat));

  const deck = new Builder();
  board(deck, -0.170, -0.062);
  board(deck, -0.054, 0.054);
  splitBoard(deck, 0.062, 0.170);
  body.add(deck.mesh("boards", mat));

  const pad = new Builder();
  headrest(pad);
  body.add(pad.mesh("headrest", mat));

  const deg = Math.PI / 180;
  body.add(caster(CAST_X, CAST_Z, 62 * deg, mat, "caster_head_front"));
  body.add(caster(CAST_X, -CAST_Z, -25 * deg, mat, "caster_head_back"));
  body.add(caster(0, CAST_Z, 128 * deg, mat, "caster_middle_front"));
  body.add(caster(0, -CAST_Z, -155 * deg, mat, "caster_middle_back"));
  body.add(caster(-CAST_X, -CAST_Z, -112 * deg, mat, "caster_foot_back"));

  body.rotation.y = -15 * deg; // headrest end a little towards the viewer
  creeper.add(body);
  return creeper;
}
