import * as THREE from "three";

// Table fan, junk: the baseline. Metres, Y up, front +Z, origin on the ground under the middle.
// The guard is a see-through shell with the wires cut out in the texture, and so are the blades' edges.

const W = 1024;
const OLD = {
  plastic: [0, 0, 512, 512],
  metal: [512, 0, 512, 512],
  blade: [0, 512, 512, 512],
  rubber: [512, 512, 256, 256],
  red: [768, 512, 256, 256],
  logo: [512, 768, 256, 256],
  copper: [768, 768, 256, 256],
};

// The detailed model's own painting, unchanged: my sheet is cut from it, so colour and wear match.
function detailedSheet() {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const x = c.getContext("2d");
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + (b - a) * rnd();

  const blotch = (rx, ry, rw, rh, col, n, rmin, rmax, alpha) => {
    for (let i = 0; i < n; i++) {
      const px = rx + rnd() * rw, py = ry + rnd() * rh, r = rr(rmin, rmax);
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(${col},${alpha})`);
      g.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = g;
      x.fillRect(px - r, py - r, r * 2, r * 2);
    }
  };
  const clip = (r, fn) => {
    x.save();
    x.beginPath();
    x.rect(r[0], r[1], r[2], r[3]);
    x.clip();
    fn(r[0], r[1], r[2], r[3]);
    x.restore();
  };

  // A: faded sage plastic, yellowed, grimy toward the bottom edge (low v)
  clip(OLD.plastic, (X, Y, w, h) => {
    x.fillStyle = "#a9bdad";
    x.fillRect(X, Y, w, h);
    blotch(X, Y, w, h, "205,180,100", 40, 30, 90, 0.16);
    blotch(X, Y, w, h, "120,140,125", 30, 20, 70, 0.15);
    for (let i = 0; i < 90; i++) {
      x.fillStyle = `rgba(70,50,30,${rr(0.05, 0.16)})`;
      const sx = X + rnd() * w;
      x.fillRect(sx, Y + rnd() * h * 0.4, rr(1, 5), rr(40, 260));
    }
    const g = x.createLinearGradient(0, Y + h * 0.45, 0, Y + h);
    g.addColorStop(0, "rgba(60,45,30,0)");
    g.addColorStop(1, "rgba(50,38,26,0.65)");
    x.fillStyle = g;
    x.fillRect(X, Y, w, h);
    blotch(X, Y + h * 0.5, w, h * 0.5, "45,35,25", 40, 10, 50, 0.3);
    for (let i = 0; i < 1800; i++) {
      x.fillStyle = `rgba(40,30,20,${rr(0.1, 0.4)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h, rr(1, 3), rr(1, 3));
    }
    x.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
      x.strokeStyle = `rgba(235,235,215,${rr(0.15, 0.4)})`;
      const px = X + rnd() * w, py = Y + rnd() * h;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + rr(-60, 60), py + rr(-60, 60));
      x.stroke();
    }
  });

  // B: grey steel gone to rust
  clip(OLD.metal, (X, Y, w, h) => {
    x.fillStyle = "#9da3a4";
    x.fillRect(X, Y, w, h);
    for (let i = 0; i < 160; i++) {
      x.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
      x.fillRect(X, Y + rnd() * h, w, rr(1, 4));
    }
    blotch(X, Y, w, h, "125,70,32", 120, 8, 40, 0.65);
    blotch(X, Y, w, h, "90,50,25", 60, 5, 20, 0.7);
    blotch(X, Y, w, h, "190,110,50", 50, 6, 25, 0.45);
    for (let i = 0; i < 1500; i++) {
      x.fillStyle = `rgba(50,30,20,${rr(0.2, 0.6)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h, rr(1, 3), rr(1, 3));
    }
  });

  // C: smoky blade plastic with radial dust streaks (v along the blade, up = tip)
  clip(OLD.blade, (X, Y, w, h) => {
    x.fillStyle = "#587280";
    x.fillRect(X, Y, w, h);
    for (let i = 0; i < 140; i++) {
      x.fillStyle = rnd() < 0.5
        ? `rgba(190,190,175,${rr(0.04, 0.14)})`
        : `rgba(20,25,30,${rr(0.05, 0.18)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h * 0.5, rr(2, 10), rr(100, 380));
    }
    const g = x.createLinearGradient(0, Y + h * 0.5, 0, Y + h);
    g.addColorStop(0, "rgba(30,28,22,0)");
    g.addColorStop(1, "rgba(30,28,22,0.6)");
    x.fillStyle = g;
    x.fillRect(X, Y, w, h);
    blotch(X, Y, w, h, "200,195,170", 30, 20, 80, 0.12);
    blotch(X, Y, w, h, "30,25,20", 20, 10, 40, 0.3);
    for (let i = 0; i < 1000; i++) {
      x.fillStyle = `rgba(20,20,20,${rr(0.1, 0.35)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h, rr(1, 3), rr(1, 3));
    }
  });

  clip(OLD.rubber, (X, Y, w, h) => {
    x.fillStyle = "#1d1d1e";
    x.fillRect(X, Y, w, h);
    for (let i = 0; i < 300; i++) {
      x.fillStyle = `rgba(120,120,120,${rr(0.04, 0.12)})`;
      x.fillRect(X + rnd() * w, Y + rnd() * h, rr(1, 4), rr(1, 4));
    }
  });
  clip(OLD.red, (X, Y, w, h) => {
    x.fillStyle = "#a63026";
    x.fillRect(X, Y, w, h);
    blotch(X, Y, w, h, "230,200,160", 12, 15, 40, 0.18);
    blotch(X, Y, w, h, "50,20,15", 12, 10, 30, 0.3);
  });
  clip(OLD.copper, (X, Y, w, h) => {
    x.fillStyle = "#b5642f";
    x.fillRect(X, Y, w, h);
    blotch(X, Y, w, h, "60,110,90", 10, 10, 30, 0.3);
  });
  // logo disc: brushed metal, ring and three-blade mark
  clip(OLD.logo, (X, Y, w, h) => {
    x.fillStyle = "#8c9092";
    x.fillRect(X, Y, w, h);
    const cx = X + w / 2, cy = Y + h / 2;
    x.strokeStyle = "#262626";
    x.lineWidth = 7;
    x.beginPath();
    x.arc(cx, cy, 88, 0, Math.PI * 2);
    x.stroke();
    x.fillStyle = "#262626";
    for (let i = 0; i < 3; i++) {
      x.save();
      x.translate(cx, cy);
      x.rotate((i * Math.PI * 2) / 3);
      x.beginPath();
      x.moveTo(0, 0);
      x.quadraticCurveTo(46, -20, 14, -72);
      x.quadraticCurveTo(-8, -34, 0, 0);
      x.fill();
      x.restore();
    }
    blotch(X, Y, w, h, "60,40,25", 10, 10, 30, 0.35);
  });

  return c;
}

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const N = 16;                       // sides of the guard's rim, as in the detailed model
const SPAN = 0.166;                 // half the width the guard's picture covers, metres
const RIM = 0.1612, Z_FRONT = 0.014, Z_BACK = -0.032;
const APEX = 0.0755, BACK_APEX = -0.0945;

// My sheet: x, y, w, h in pixels, from the top left. Solid pictures stay well clear of the see-through ones:
// close to, their colour leaks into an empty edge and draws a stray line there.
const REG = {
  plastic: [0, 0, 512, 512],
  front: [512, 0, 512, 512],        // the front guard, seen face on
  back: [752, 512, 252, 252],       // a quarter of the back guard, seen face on
  band: [0, 520, 508, 66],          // a quarter of the guard's side
  frontFin: [4, 604, 500, 98],      // the guard's profile, front and back, for the upright sheets
  backFin: [4, 710, 500, 122],
  blade: [0, 836, 400, 188],        // on its side, tip to the right
  metal: [532, 512, 188, 512],
  logo: [752, 780, 128, 128],
  keys: [720, 928, 216, 96],        // the top of the control slab
  rubber: [400, 836, 112, 94],
  rim: [912, 786, 112, 50],         // the flat bands round the rims: solid, no cut-out
  red: [400, 930, 112, 94],
  copper: [912, 850, 112, 48],
};
const CLEAR = 0.16;                 // the see-through parts keep a little alpha, so their colour survives and edges don't go dark
const CUT = 0.37;

const STATIONS = [[0.02, 0.03], [0.055, 0.054], [0.095, 0.07], [0.13, 0.064], [0.148, 0.038]];
const BLADE = { x0: -0.038, x1: 0.052, s0: 0.014, s1: 0.156 };

function makeTexture() {
  const old = detailedSheet();
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const g = c.getContext("2d");
  const copy = (from, to) => g.drawImage(old, ...from, ...to);
  copy(OLD.plastic, REG.plastic);
  copy(OLD.metal, REG.metal);
  copy([512, 512, 112, 94], REG.rubber);
  copy([768, 512, 192, 160], REG.red);
  copy([768, 768, 128, 48], REG.copper);

  // Draws a picture into a region, see-through except where `mask` paints
  const cutout = (r, picture, mask, to = g, lit = null) => {
    const p = document.createElement("canvas"); p.width = r[2]; p.height = r[3];
    const m = document.createElement("canvas"); m.width = r[2]; m.height = r[3];
    const pg = p.getContext("2d"), mg = m.getContext("2d");
    picture(pg, r[2], r[3]);
    mg.fillStyle = `rgba(0,0,0,${CLEAR})`; mg.fillRect(0, 0, r[2], r[3]);
    mg.fillStyle = mg.strokeStyle = "#000"; mask(mg, r[2], r[3]);
    if (lit) {     // wires: a dark line along the side away from the light, so they look round
      const d = document.createElement("canvas"); d.width = r[2]; d.height = r[3]; const dg = d.getContext("2d");
      dg.fillStyle = "rgba(40,31,25,0.62)"; dg.fillRect(0, 0, r[2], r[3]); dg.globalCompositeOperation = "destination-out"; dg.drawImage(m, ...lit);
      pg.drawImage(d, 0, 0);
    }
    pg.globalCompositeOperation = "destination-in"; pg.drawImage(m, 0, 0);
    to.clearRect(...r); to.drawImage(p, r[0], r[1]);
  };
  // The detailed wires squeeze the rusty metal into a pixel or two, so they read as one soft grey-brown
  const rust = (pg, w, h) => { pg.fillStyle = "#989089"; pg.fillRect(0, 0, w, h); pg.globalAlpha = 0.28; pg.drawImage(old, ...OLD.metal, 0, 0, w, h); pg.globalAlpha = 1; };

  // ---- front guard
  const F = REG.front[2] / (2 * SPAN);          // pixels per metre
  const fx = (r, th) => [256 + r * Math.cos(th) * F, 256 - r * Math.sin(th) * F];
  const wires = (mg, at, k, from, to) => { const [a, b] = at(from), [p, q] = at(to); mg.lineWidth = k; mg.beginPath(); mg.moveTo(a, b); mg.lineTo(p, q); mg.stroke(); };
  cutout(REG.front, (pg, w, h) => {
    rust(pg, w, h);
    // the dark shell behind the logo disc, which stands for its edge
    pg.save(); pg.beginPath(); pg.arc(256, 256, 0.0264 * F, 0, TAU); pg.clip(); const e = 0.027 * F; pg.drawImage(old, ...OLD.logo, 256 - e, 256 - e, e * 2, e * 2); pg.fillStyle = "rgba(50,50,50,0.4)"; pg.fillRect(0, 0, w, h); pg.restore();
  }, (mg) => {
    for (let i = 0; i < 16; i++) {
      const th = (i / 16) * TAU + 0.2;
      wires(mg, (r) => fx(r, th), WIRE.spoke * F, 0.01, i === 5 ? 0.084 : 0.17);
    }
    for (const [r, w] of [[0.09, WIRE.ring * 0.93], [0.125, WIRE.ring * 0.86]]) { mg.lineWidth = w * F; mg.beginPath(); mg.arc(256, 256, r * F, 0, TAU); mg.stroke(); }
    mg.beginPath(); mg.arc(256, 256, 0.0262 * F, 0, TAU); mg.fill();
    rim(mg, (r, th) => fx(r, th), F, 0, N);
  }, g, [-1, -1.6]);
  // The rim is straight from corner to corner, like the mesh. Everything outside it is filled too, or from
  // further off the empty part beyond the mesh's edge would thin it.
  function rim(mg, at, k, first, count) {
    mg.lineWidth = WIRE.rim * 2 * 0.9 * k; mg.lineJoin = "round";
    const line = (r) => { mg.beginPath(); for (let i = first; i <= first + count; i++) mg.lineTo(...at(r, (i / N) * TAU)); mg.stroke(); };
    for (let r = RIM; r < RIM + 0.012; r += 0.002) line(r);
  }

  // ---- back guard, a quarter: 2 spokes
  const B = REG.back[2] / SPAN;
  const bx = (r, th) => [r * Math.cos(th) * B, REG.back[3] - r * Math.sin(th) * B];
  cutout(REG.back, rust, (mg) => {
    for (let i = -1; i < 3; i++) wires(mg, (r) => bx(r, (i / 8) * TAU + 0.2), WIRE.spoke * B, 0.02, 0.17);
    rim(mg, bx, B, -1, N / 4 + 2);
  }, g, [-1, -1.6]);
  // ---- the guard's side, a quarter: 2 struts between two rims
  cutout(REG.band, rust, (mg, w, h) => {
    const k = h / (Z_FRONT - Z_BACK), across = w / ((TAU / 4) * RIM);
    for (const y of [0, h - 0.0044 * k]) mg.fillRect(0, y, w, 0.0044 * k);
    for (let i = 0; i < 2; i++) { const x = ((i / 8) * TAU + 0.2) / (TAU / 4) * w, t = WIRE.spoke * across; mg.fillRect(x - t / 2, 0, t, h); }
  }, g, [-1.2, -1.2]);

  for (const [from, to, tall] of [[520, 512, 8], [585, 586, 4]]) g.drawImage(c, 0, from, 508, 1, 0, to, 508, tall);     // the same for the band's two edges
  // ---- the flat bands: the wires' colour, a little darker along the inner edge
  { const [x, y, w, h] = REG.rim; g.save(); g.translate(x, y); rust(g, w, h); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0.55, "rgba(40,31,25,0.05)"); q.addColorStop(1, "rgba(40,31,25,0.45)"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.restore(); }

  // ---- the guard's profile, cut across the middle: the spokes seen from the side, and the logo disc's edge
  for (const [reg, prof, z0, z1] of [["frontFin", [[0.024, 0.07], [0.0871, 0.0555], [0.1581, Z_FRONT]], ...FIN.front], ["backFin", [[0.1581, 0.03], [0.1581, Z_BACK], [0, BACK_APEX]], ...FIN.back]])
    cutout(REG[reg], (pg, w, h) => { rust(pg, w, h); if (reg === "frontFin") { pg.fillStyle = "#83878a"; pg.fillRect(w / 2 - 0.0265 * w / (2 * RIM), 0, 0.053 * w / (2 * RIM), h); } }, (mg, w, h) => {
      const kx = w / (2 * RIM), ky = h / (z1 - z0), t = WIRE.spoke * kx;
      mg.lineWidth = t; mg.lineJoin = "round";
      for (const e of [-1, 1]) { mg.beginPath(); for (const [r, z] of prof) mg.lineTo(w / 2 + e * (r * kx - t * 0.3), (z1 - z) * ky + (reg === "frontFin" ? t * 0.35 : -t * 0.35)); mg.stroke(); }
      if (reg === "frontFin") { mg.beginPath(); for (const [r, z] of [[-0.0262, 0.08], [0.0262, 0.08], [0.0262, 0.0702], [0, APEX + 0.0004], [-0.0262, 0.0702]]) mg.lineTo(w / 2 + r * kx, (z1 - z) * ky); mg.fill(); }
    }, g, [0, reg === "frontFin" ? -1.6 : 1.6]);

  // ---- blade: the old picture, squeezed row by row into the blade's outline
  const wide = (s) => { let i = 0; while (i < 3 && s > STATIONS[i + 1][0]) i++; const [a, p] = STATIONS[i], [b, q] = STATIONS[i + 1]; return p + ((q - p) * (s - a)) / (b - a); };
  const upright = document.createElement("canvas"); [upright.height, upright.width] = REG.blade.slice(2);
  cutout([0, 0, upright.width, upright.height], (pg, w, h) => {
    for (let y = 0; y < h; y++) {
      const s = BLADE.s1 + ((BLADE.s0 - BLADE.s1) * (y + 0.5)) / h, k = w / (BLADE.x1 - BLADE.x0), b = Math.max(0.03, wide(Math.min(s, 0.148)));
      const v = Math.min(1, Math.max(0, (s - 0.02) / 0.13)), sy = 512 + 6 + (1 - v) * 499;
      pg.drawImage(old, 0, 512, 512, 1, 0, y, 1, 1);
      pg.drawImage(old, 6, sy, 500, 1, (-0.46 * b - BLADE.x0) * k, y, 1.08 * b * k, 1);
    }
  }, (mg, w, h) => {
    const at = (x, s) => [((x - BLADE.x0) / (BLADE.x1 - BLADE.x0)) * w, ((BLADE.s1 - s) / (BLADE.s1 - BLADE.s0)) * h];
    mg.beginPath();
    for (const [s, b] of [[0.01, 0.024], ...STATIONS]) mg.lineTo(...at(-0.42 * b, s));
    for (const [s, b] of [...[...STATIONS].reverse(), [0.01, 0.024]]) mg.lineTo(...at(0.58 * b, s));
    mg.fill(); mg.lineJoin = "round"; mg.lineWidth = 3; mg.stroke();
  }, upright.getContext("2d"));
  { const [x, y, w, h] = REG.blade; g.clearRect(x, y, w, h); g.save(); g.translate(x + w, y); g.rotate(Math.PI / 2); g.drawImage(upright, 0, 0); g.restore(); }

  // ---- logo disc: round, cut from a square
  cutout(REG.logo, (pg, w, h) => pg.drawImage(old, ...OLD.logo, 0, 0, w, h), (mg, w) => { mg.beginPath(); mg.arc(w / 2, w / 2, w * 0.485, 0, TAU); mg.fill(); });

  // ---- slab top: the snapped key's stub and a soft dark line round the two keys
  {
    const [X, Y, w, h] = REG.keys, k = w / 0.09;
    g.drawImage(old, 6, 6, 500, 500, X, Y, w, h);
    const box = (x, z, bw, bh, col, blur) => { g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.shadowColor = "rgba(20,14,8,0.75)"; g.shadowBlur = blur; g.fillStyle = col; g.fillRect(X + (x + 0.045 - bw / 2) * k, Y + (z - 0.01 - bh / 2) * k, bw * k, bh * k); g.restore(); };
    for (const x of [-0.028, 0]) box(x, 0.032, 0.019, 0.017, "#3a1a14", 9);
    box(0.0335, 0.0325, 0.01, 0.018, "#4d1711", 7);
    box(0.033, 0.0315, 0.009, 0.0155, "#b23a2e", 0);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const FIN = { front: [0.0105, 0.0785], back: [-0.075, Z_FRONT] };      // the sheets' lowest and highest z
const WIRE = { spoke: 0.0035, ring: 0.0036, rim: 0.0038 };   // widths, metres

// ---------- building ----------

// uv in a region: u across, v up, both 0..1
const at = (reg, u, v, ins = 0) => { const [x, y, w, h] = REG[reg]; return [(x + ins + u * (w - 2 * ins)) / W, 1 - (y + ins + (1 - v) * (h - 2 * ins)) / W]; };

class Shape {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  v(p, n, uv) { this.p.push(p); this.n.push(n.clone().normalize()); this.t.push(uv); return this.p.length - 1; }
  // Turns the triangle so it faces the way its corners' normals do
  tri(a, b, c) {
    const [A, B, C] = [a, b, c].map((k) => this.p[k]);
    const f = B.clone().sub(A).cross(C.clone().sub(A)), m = this.n[a].clone().add(this.n[b]).add(this.n[c]);
    this.i.push(...(f.dot(m) >= 0 ? [a, b, c] : [a, c, b]));
  }
  face(ids) { for (let k = 1; k < ids.length - 1; k++) this.tri(ids[0], ids[k], ids[k + 1]); }
  flat(points, reg, uvs, n) { this.face(points.map((p, k) => this.v(p, n, at(reg, ...uvs[k], 3)))); }
  // Joins two rows of corners, which may differ in number, taking the shorter step each time
  join(a, b) {
    let i = 0, j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      const da = i < a.length - 1 ? (i + 1) / (a.length - 1) : 9, db = j < b.length - 1 ? (j + 1) / (b.length - 1) : 9;
      if (da < db - 1e-9 || (Math.abs(da - db) < 1e-9 && a.length > b.length)) { this.tri(a[i], a[i + 1], b[j]); i++; } else { this.tri(a[i], b[j + 1], b[j]); j++; }
    }
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p.flatMap((p) => p.toArray()), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n.flatMap((p) => p.toArray()), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t.flat(), 2));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat); m.name = name; return m;
  }
}

// A ring of a turned shape. place(r cos, r sin, h) puts it in space; lean is the normal's angle: 0 outward, 90 along the axis.
function ring(s, place, { r, h, n, lean = 0, v = 0, reg = "plastic", turn = 0 }) {
  const out = [], o = place(0, 0, 0), l = THREE.MathUtils.degToRad(lean);
  for (let i = 0; i <= n; i++) {
    const a = turn + (i / n) * TAU, c = Math.cos(a), d = Math.sin(a);
    out.push(s.v(place(r * c, r * d, h), place(c * Math.cos(l), d * Math.cos(l), Math.sin(l)).sub(o), at(reg, i / n, v, 6)));
  }
  return out;
}
// Closes a ring with a flat face, its picture cut from the region at [u, v] with the given size
function lid(s, row, n, reg, u, v, size, r) {
  const pts = row.slice(0, -1).map((k) => s.p[k]), mid = pts.reduce((m, p) => m.add(p), V(0, 0, 0)).divideScalar(pts.length);
  const e = pts[0].clone().sub(mid).normalize(), f = n.clone().cross(e).normalize();
  s.face(pts.map((p) => { const d = p.clone().sub(mid); return s.v(p, n, at(reg, u + (d.dot(e) / r) * size, v + (d.dot(f) / r) * size)); }));
}
// A box without the faces named in `skip`
function box(s, [x0, x1], [y0, y1], [z0, z1], reg, skip = "", top = reg, yb = y0) {     // yb: how low the back edge goes
  const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const F = {
    f: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], V(0, 0, 1)], b: [[x1, yb, z0], [x0, yb, z0], [x0, y1, z0], [x1, y1, z0], V(0, 0, -1)],
    l: [[x0, yb, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], V(-1, 0, 0)], r: [[x1, y0, z1], [x1, yb, z0], [x1, y1, z0], [x1, y1, z1], V(1, 0, 0)],
    t: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], V(0, 1, 0)], d: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], V(0, -1, 0)],
  };
  for (const k in F) if (!skip.includes(k)) s.flat(F[k].slice(0, 4).map((p) => V(...p)), k === "t" ? top : reg, uv, F[k][4]);
}

// Push the front of the guard in where something fell on it (the detailed model's own dent)
function dent(p) {
  if (p.z < 0.005) return p;
  const cx = 0.105, cy = 0.075, k = Math.exp(-((p.x - cx) ** 2 + (p.y - cy) ** 2) / (2 * 0.05 * 0.05));
  return V(p.x - cx * 0.12 * k, p.y - cy * 0.12 * k, p.z - 0.04 * k);
}
const round = (r, th, z) => V(r * Math.cos(th), r * Math.sin(th), z);

// Puts corners on an upright sheet through the guard's middle: r across, z along the fan's axis
function fin(s, reg, th, [z0, z1]) {
  const n = V(-Math.sin(th), Math.cos(th), 0.15);
  return (r, z) => s.v(dent(round(r, th, z)), n, at(reg, r / (2 * RIM) + 0.5, (z - z0) / (z1 - z0)));
}

function frontGuard(mat) {
  const s = new Shape(), up = V(0, 0, 1);
  const uv = (p) => at("front", p.x / (2 * SPAN) + 0.5, p.y / (2 * SPAN) + 0.5);
  const add = (p, slope) => s.v(dent(p), V(p.x, p.y, 0).normalize().multiplyScalar(slope).add(up), uv(p));
  const M = 8, mid = [], out = [], hit = add(V(0.105, 0.075, 0.0326), 0.6);
  const tip = s.v(V(0, 0, APEX), up, at("front", 0.5, 0.5));
  for (let i = 0; i < M; i++) mid.push(add(round(0.0925, ((i + 1) / M) * TAU - TAU / 16 + 0.0, 0.0555), 0.4));
  for (let i = 0; i < N; i++) out.push(add(round(RIM, (i / N) * TAU, Z_FRONT), 0.9));
  const side = N / M;
  for (let i = 0; i < M; i++) {
    const j = (i + 1) % M; s.tri(tip, mid[i], mid[j]);
    // mid corner i sits over the rim's corner between; the rim's side facing it, then the one shared with the next
    const o = (k) => out[(k + N) % N], c = (i + 1) * side - 1;
    const poly = [mid[i], o(c), o(c + 1), o(c + 2), mid[j]];
    if (i === 0) { for (let k = 0; k < 5; k++) s.tri(hit, poly[k], poly[(k + 1) % 5]); } else { s.tri(poly[0], poly[1], poly[2]); s.tri(poly[0], poly[2], poly[4]); s.tri(poly[4], poly[2], poly[3]); }
  }
  // Upright sheets across the middle, one for each pair of spokes: without them the guard vanishes from the side
  const cap = 0.056;
  for (let k = 0; k < 8; k++) {
    const th = (k / 16) * TAU + 0.2, P = fin(s, "frontFin", th, FIN.front);
    const far = [P(-RIM, 0.0105), P(-cap, 0.0785)];
    if (k === 5) s.face([P(0.0845, 0.045), P(0.0845, 0.0785), far[1], far[0]]);           // the snapped one stops short
    else if (k > 2) s.face([P(RIM, 0.0105), P(cap, 0.0785), far[1], far[0]]);
    else s.face([far[0], P(RIM, 0.0105), ...(k === 1 ? [P(0.129, 0.0326)] : []), P(0.0885, 0.0575), P(0.03, 0.0785), far[1]]);   // through the dent
  }
  // the logo: a flat square, its round edge cut out in the texture
  const q = 0.0268;
  s.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => s.v(V(x * q, y * q, 0.078), up, at("logo", x / 2 + 0.5, y / 2 + 0.5))));
  return s.mesh("front guard", mat);
}

// A flat band round a rim, across the shell's edge: the shell's side shows the rim from the side, this from front and back
function hoop(s, z) {
  const row = (r, v) => Array.from({ length: N + 1 }, (_, i) => s.v(dent(round(r, (i / N) * TAU, z)), V(0, 0, 1), at("rim", i % 2, v, 3)));
  s.join(row(0.1582, 0), row(0.1631, 1));
}

function backGuard(mat) {
  const s = new Shape(), per = N / 4;
  hoop(s, Z_FRONT); hoop(s, Z_BACK);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU, b = ((i + 1) / N) * TAU, q = i % per, o = (t, z) => V(Math.cos(t), Math.sin(t), z);
    const B = (t, z, u) => s.v(dent(round(RIM, t, z)), o(t, z > 0 ? 0.3 : -0.3), at("band", u, z > 0 ? 1 : 0, 0.5));
    s.face([B(a, Z_FRONT, q / per), B(b, Z_FRONT, (q + 1) / per), B(b, Z_BACK, (q + 1) / per), B(a, Z_BACK, q / per)]);
    const K = (r, k, z) => { const t = (k / per) * (TAU / 4); return s.v(round(r, k === q ? a : b, z), o(k === q ? a : b, -1.2), at("back", (r * Math.cos(t)) / SPAN, (r * Math.sin(t)) / SPAN, 0.5)); };
    s.tri(K(RIM, q, Z_BACK), K(RIM, q + 1, Z_BACK), K(0, q, BACK_APEX));
  }
  for (let k = 0; k < 4; k++) {
    const P = fin(s, "backFin", (k / 8) * TAU + 0.2, FIN.back), z = FIN.back[0], D = 0.1581;
    if (k > 1) s.face([P(-D, Z_FRONT), P(D, Z_FRONT), P(D, z), P(-D, z)]);
    else s.face([P(D, Z_BACK), P(D, z), P(-D, z), P(-D, Z_FRONT)]);      // one end stops short of the dented rim
  }
  return s.mesh("back guard", mat);
}

function blades(mat, rows) {
  const s = new Shape();
  const pitch = (r) => { const T = [[0.02, 0.7], [0.055, 0.56], [0.095, 0.42], [0.13, 0.32], [0.148, 0.26], [0.2, 0.0]]; let i = 0; while (r > T[i + 1][0]) i++; return T[i][1] + ((T[i + 1][1] - T[i][1]) * (r - T[i][0])) / (T[i + 1][0] - T[i][0]); };
  for (let k = 0; k < 5; k++) {
    const turn = new THREE.Matrix4().makeRotationZ((k / 5) * TAU + 0.35);
    const put = (x, r) => {
      const ph = pitch(r), c = Math.cos(ph), d = Math.sin(ph), l = x < 0 ? -0.22 : 0.17;      // lean: the blade's hollow, which the mesh leaves out
      return s.v(V(x * c, r, -x * d).applyMatrix4(turn), V(d + l * c, 0, c - l * d).applyMatrix4(turn), at("blade", (r - BLADE.s0) / (BLADE.s1 - BLADE.s0), 1 - (x - BLADE.x0) / (BLADE.x1 - BLADE.x0)));
    };
    const row = ([r, a, b]) => [put(a, r), put(b, r)];
    if (k === 2) {     // snapped short, with a notch
      const [a, b] = row(rows[0]), [c, d] = [put(-0.0325, 0.123), put(0.0435, 0.113)], m = put(0.002, 0.101);
      s.tri(a, m, c); s.tri(a, b, m); s.tri(b, d, m);
    } else for (let i = 0; i < rows.length - 1; i++) { const [a, b] = row(rows[i]), [c, d] = row(rows[i + 1]); s.tri(a, b, c); s.tri(b, d, c); }
  }
  return s.mesh("blades", mat);
}

function base(mat, under) {
  const s = new Shape(), place = (a, b, h) => V(b, h, a - 0.04), up = V(0, 1, 0), n = 12;
  const R = (o) => ring(s, place, o);
  const foot = R({ r: under ? 0.1052 : 0.1025, h: 0, n, lean: under ? -12 : -20, v: 0.03 }), neck = R({ r: 0.0305, h: 0.0485, n: 7, lean: 70, v: 0.95 });
  let brow;
  if (under) s.join(foot, brow = R({ r: 0.1028, h: 0.0262, n, lean: 50, v: 0.52 }));      // the step too far: one ring for the whole rounded rim
  else { const belly = R({ r: 0.1075, h: 0.0165, n, lean: 12, v: 0.36 }); brow = R({ r: 0.0925, h: 0.0335, n, lean: 62, v: 0.6 }); s.join(foot, belly); s.join(belly, brow); }
  s.join(brow, neck);
  lid(s, foot, V(0, -1, 0), "plastic", 0.5, 0.2, 0.18, 0.1);
  // collar
  const c0 = R({ r: 0.0305, h: 0.0485, n: 7, lean: 15, v: 0.04 }), c1 = R({ r: 0.0248, h: 0.065, n: 7, lean: 20, v: 0.98 });
  s.join(c0, c1); lid(s, c1, up, "plastic", 0.5, 0.35, 0.25, 0.024);
  // control slab
  box(s, [-0.045, 0.045], [0.022, 0.044], [0.01, 0.05], "plastic", "d", "keys", 0.037);
  return s.mesh("base", mat);
}
function keys(mat) {
  const s = new Shape();
  for (const x of [-0.028, 0]) box(s, [x - 0.0095, x + 0.0095], [0.044, 0.056], [0.0235, 0.0405], "red", "d");
  return s.mesh("keys", mat);
}
function post(mat) {
  const s = new Shape(), place = (a, b, h) => V(b, h, a - 0.04);
  s.join(ring(s, place, { r: 0.0131, h: 0.06, n: 5, reg: "metal", v: 0.08 }), ring(s, place, { r: 0.0131, h: 0.232, n: 5, reg: "metal", v: 0.98 }));
  return s.mesh("post", mat);
}
function cord(mat) {
  const s = new Shape(), r = 0.0052;
  const p = [V(0, 0.015, -0.14), V(0.001, 0.0055, -0.192), V(0.036, 0.0035, -0.256), V(0.156, 0.0035, -0.297), V(0.21, 0.0035, -0.34)];
  const rows = p.map((q, i) => {
    const t = p[Math.min(i + 1, 4)].clone().sub(p[Math.max(i - 1, 0)]).normalize(), w = t.clone().cross(V(0, 1, 0)).normalize(), h = w.clone().cross(t);
    return [0, 1, 2, 3].map((k) => { const a = Math.PI / 2 + (k / 3) * TAU, d = w.clone().multiplyScalar(Math.cos(a)).addScaledVector(h, Math.sin(a)); return s.v(q.clone().addScaledVector(d, r), d, at("rubber", k / 3, i / 4, 3)); });
  });
  for (let i = 0; i < 4; i++) s.join(rows[i], rows[i + 1]);
  const e = p[4], out = V(0.05, 0, -0.04).normalize();
  s.face(rows[4].slice(0, 3).map((k) => s.v(s.p[k], out, at("rubber", 0.5, 0.5))));
  // two bare strands, each drawn to a point
  for (const x of [-1, 1]) {
    const a = V(e.x + x * 0.003, e.y, e.z), tip = V(e.x + x * 0.0105, 0.0065, e.z - 0.0248);
    const c = [0, 1, 2].map((k) => { const t = Math.PI / 2 + (k / 3) * TAU, d = V(Math.cos(t), Math.sin(t), 0); return s.v(a.clone().addScaledVector(d, 0.0021), d, at("copper", k / 3, 0.1)); });
    const q = s.v(tip, V(0, 1, -0.5), at("copper", 0.5, 0.9));
    for (let k = 0; k < 3; k++) s.tri(c[k], c[(k + 1) % 3], q);
  }
  return s.mesh("cord", mat);
}

function housing(mat) {
  const s = new Shape(), place = (a, b, h) => V(b, -a, h), n = 10;
  const R = (o) => ring(s, place, o);
  const tail = R({ r: 0.035, h: -0.14, n: 7, lean: -68, v: 0.2 }), wide = R({ r: 0.0585, h: -0.098, n, lean: -14, v: 0.44 });
  const lip = R({ r: 0.0545, h: -0.0155, n, lean: 35, v: 0.8 }), root = R({ r: 0.031, h: -0.013, n: 7, lean: 60, v: 0.93 });
  s.join(tail, wide); s.join(wide, lip); s.join(lip, root);
  s.face(tail.slice(0, -1).map((k, i) => { const a = (i / 7) * TAU; return s.v(s.p[k], s.n[k], at("plastic", 0.6 + 0.11 * Math.sin(a), 0.21 + 0.1 * Math.cos(a))); }));
  // the hub the blades sit on
  const h0 = R({ r: 0.031, h: -0.013, n: 7, lean: 20, v: 0.03 }), h1 = R({ r: 0.0135, h: 0.032, n: 5, lean: 40, v: 0.97 });
  s.join(h0, h1); lid(s, h1, V(0, 0, 1), "plastic", 0.5, 0.8, 0.06, 0.013);
  // knob on top, a little crooked
  const stem = (a, b, h) => V(b, h, a - 0.085);
  s.join(ring(s, stem, { r: 0.0055, h: 0.054, n: 3, reg: "rubber" }), ring(s, stem, { r: 0.0055, h: 0.088, n: 3, reg: "rubber", v: 1 }));
  const crook = (a, b, h) => V(b, h, a).applyAxisAngle(V(0, 0, 1), 0.12).add(V(0, 0.091, -0.085)), up = V(0, 1, 0).applyAxisAngle(V(0, 0, 1), 0.12);
  const k0 = ring(s, crook, { r: 0.0117, h: -0.005, n: 5, reg: "rubber" }), k1 = ring(s, crook, { r: 0.0117, h: 0.005, n: 5, reg: "rubber", v: 1 });
  s.join(k0, k1); lid(s, k1, up, "rubber", 0.5, 0.5, 0.3, 0.012); lid(s, k0, up.clone().negate(), "rubber", 0.5, 0.5, 0.3, 0.012);
  // tilt knobs, now reaching the yoke's arms (they floated 6 mm clear)
  for (const x of [-1, 1]) {
    const side = (a, b, h) => V(x * h, a, b - 0.04);
    const a = ring(s, side, { r: 0.0138, h: 0.072, n: 6, reg: "rubber" }), b = ring(s, side, { r: 0.0138, h: 0.09, n: 6, reg: "rubber", v: 1 });
    s.join(a, b); lid(s, b, V(x, 0, 0), "rubber", 0.5, 0.5, 0.3, 0.013);
  }
  return s.mesh("housing", mat);
}
// One U, not three boxes
function yoke(mat) {
  const s = new Shape(), X = 0.073, Y0 = -0.072, Y1 = 0.012, x = 0.06, y = -0.06, z0 = -0.055, z1 = -0.025;
  for (const [z, d] of [[z1, 1], [z0, -1]])
    for (const q of [[[-X, Y0], [X, Y0], [x, y], [-x, y]], [[-X, Y0], [-x, y], [-x, Y1], [-X, Y1]], [[X, Y0], [X, Y1], [x, Y1], [x, y]]])
      s.flat(q.map(([a, b]) => V(a, b, z)), "metal", (q[2][1] < 0 ? [[0.45, 0], [0.45, 1], [0.6, 0.92], [0.6, 0.08]] : [[0, 0], [0.25, 0.15], [0.25, 1], [0, 1]]), V(0, 0, d));
  const loop = [[-X, Y0], [X, Y0], [X, Y1], [x, Y1], [x, y], [-x, y], [-x, Y1], [-X, Y1]];
  loop.forEach(([a, b], i) => { const [c, d] = loop[(i + 1) % 8]; s.flat([V(a, b, z0), V(c, d, z0), V(c, d, z1), V(a, b, z1)], "metal", [[0.1, 0], [0.1, Math.hypot(c - a, d - b) / 0.15], [0.5, Math.hypot(c - a, d - b) / 0.15], [0.5, 0]], V(d - b, a - c, 0)); });
  return s.mesh("yoke", mat);
}

const ROWS = [[0.018, -0.0205, 0.0265], [0.095, -0.0325, 0.0435], [0.1505, -0.036, 0.050]];   // blade: distance out, left edge, right edge

export default function make(step) {
  const under = step === "under", map = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ name: "plastic", map, roughness: 0.6, metalness: 0 });
  const cut = { map, side: THREE.DoubleSide, alphaTest: CUT, alphaToCoverage: true };
  const metal = new THREE.MeshStandardMaterial({ name: "metal", map, roughness: 0.5, metalness: 0.45 });
  // The guard's own material: a sheet catches the light all at once where a round wire only glints, so it is duller
  const wire = new THREE.MeshStandardMaterial({ name: "wire", roughness: 0.85, metalness: 0.3, ...cut });
  const blade = new THREE.MeshStandardMaterial({ name: "blade", roughness: 0.4, metalness: 0, ...cut });

  const root = new THREE.Group(); root.name = "table-fan";
  root.add(base(plastic, under), keys(plastic), cord(plastic), post(metal));
  const head = new THREE.Group(); head.name = "head";
  head.position.set(0, 0.3, -0.04); head.rotation.x = -0.13;          // tilted up
  const axis = new THREE.Group(); axis.name = "axis"; axis.position.z = 0.04;
  axis.add(housing(plastic), yoke(metal), backGuard(wire), blades(blade, [ROWS[0], ROWS[2]]), frontGuard(wire));
  head.add(axis); root.add(head);
  return root;
}
