import * as THREE from "three";

// Hot air popcorn popper, as found: scorched base, yellowed cracked hood, burnt kernels, cord cut short.
// Metres, Y up, front +Z. One 512 px texture drawn in code, shared by two materials.

const SIDES = 12;
const W = SIDES + 1;
const TS = 512;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- texture atlas layout (pixels) ----
const BODY_W = 450; // body strip, 0.8 px per mm
const PATCH_X = 456; // solid colour patches, 32 px squares
const PATCHES = { dark: 0, cream: 40, kernel: 80, cord: 120 };
const HOOD = { x0: 0, x1: 336, y0: 140, y1: 350 };

function patchRect(name) {
  const y = PATCHES[name];
  const cx = PATCH_X + 16;
  const cy = y + 16;
  return { x0: cx, x1: cx, y0: cy, y1: cy };
}

// ---- geometry builder ----
class Builder {
  constructor() {
    this.p = [];
    this.uv = [];
    this.idx = [];
    this.seams = [];
  }
  get count() {
    return this.p.length / 3;
  }
  vert(v, uv) {
    this.p.push(v.x, v.y, v.z);
    this.uv.push(uv[0], uv[1]);
    return this.count - 1;
  }
  P(i) {
    return new THREE.Vector3(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]);
  }
  tri(a, b, c, expect) {
    const pa = this.P(a);
    const n = this.P(b).sub(pa).cross(this.P(c).sub(pa));
    if (expect && n.dot(expect) < 0) this.idx.push(a, c, b);
    else this.idx.push(a, b, c);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const n = g.getAttribute("normal");
    for (const [a, b] of this.seams) {
      const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, v.x, v.y, v.z);
      n.setXYZ(b, v.x, v.y, v.z);
    }
    return g;
  }
}

function uvOf(rect, u, f) {
  const px = rect.x0 + u * (rect.x1 - rect.x0);
  const py = rect.y1 - f * (rect.y1 - rect.y0);
  return [px / TS, 1 - py / TS];
}

// rings: [{ pts: Vector3[SIDES+1], f }] ; expect(): outward direction at ring 0, side 0
function loft(b, rings, rect, expect) {
  const start = b.count;
  rings.forEach((r, k) => {
    r.pts.forEach((p, j) => b.vert(p, uvOf(rect, j / SIDES, r.f)));
    b.seams.push([start + k * W, start + k * W + SIDES]);
  });
  const a0 = b.P(start);
  const flip = b.P(start + 1).sub(a0).cross(b.P(start + W).sub(a0)).dot(expect) < 0;
  for (let k = 0; k < rings.length - 1; k++) {
    for (let j = 0; j < SIDES; j++) {
      const a = start + k * W + j;
      const bb = a + 1;
      const c = a + W;
      const d = c + 1;
      if (flip) b.idx.push(a, c, bb, bb, c, d);
      else b.idx.push(a, bb, c, bb, d, c);
    }
  }
}

function fan(b, center, pts, patch, normal, sides) {
  const uv = uvOf(patchRect(patch), 0, 0);
  const c = b.vert(center, uv);
  const ids = pts.map((p) => b.vert(p, uv));
  for (let j = 0; j < sides; j++) b.tri(c, ids[j], ids[j + 1], normal);
}

function box(b, size, matrix, patch) {
  const g = new THREE.BoxGeometry(size[0], size[1], size[2]);
  g.applyMatrix4(matrix);
  const uv = uvOf(patchRect(patch), 0, 0);
  const pos = g.getAttribute("position");
  const base = b.count;
  for (let i = 0; i < pos.count; i++) b.vert(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)), uv);
  const ix = g.index.array;
  for (let i = 0; i < ix.length; i++) b.idx.push(base + ix[i]);
}

function octa(b, c, d, patch, tilt) {
  // a lumpy kernel: 6 points, 8 flat faces; d = half sizes, tilt = small offsets of the poles
  const uv = uvOf(patchRect(patch), 0, 0);
  const o = new THREE.Vector3(...c);
  const v = [
    [d[0], tilt[0], 0],
    [-d[0] * 0.8, -tilt[0], tilt[1]],
    [tilt[1], d[1], -tilt[0]],
    [-tilt[1], -d[1] * 0.9, tilt[0]],
    [tilt[0], tilt[1], d[2]],
    [-tilt[1], tilt[0], -d[2] * 0.85],
  ].map((p) => new THREE.Vector3(...p).add(o));
  const faces = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
  for (const f of faces) {
    const ids = f.map((i) => b.vert(v[i], uv));
    const mid = f.reduce((s, i) => s.add(v[i]), new THREE.Vector3()).multiplyScalar(1 / 3);
    b.tri(ids[0], ids[1], ids[2], mid.sub(o));
  }
}

// ---- texture ----
function paintBody(g, R, bounds) {
  const H = bounds.H;
  const py = (f) => H * (1 - f);
  // base colour: faded tomato red
  g.fillStyle = "#a8432e";
  g.fillRect(0, 0, BODY_W + 6, H + 6);

  // pale sun-faded wash and grime speckle
  for (let i = 0; i < 1400; i++) {
    const x = R() * BODY_W;
    const y = R() * H;
    g.fillStyle = R() < 0.5 ? "rgba(235,200,150,0.07)" : "rgba(40,20,10,0.10)";
    g.fillRect(x, y, 1 + R() * 3, 1 + R() * 2);
  }
  // drips of brown grime from the ring downward
  for (let i = 0; i < 26; i++) {
    const x = R() * BODY_W;
    const len = 12 + R() * 50;
    const gr = g.createLinearGradient(0, py(bounds.fTaperTop), 0, py(bounds.fTaperTop) + len);
    gr.addColorStop(0, "rgba(70,45,20,0.45)");
    gr.addColorStop(1, "rgba(70,45,20,0)");
    g.fillStyle = gr;
    g.fillRect(x, py(bounds.fTaperTop), 1 + R() * 3, len);
  }

  const taperTop = py(bounds.fTaperTop);
  const taperBot = py(bounds.fTaperBot);

  // foot band: dark, sooty
  g.fillStyle = "#2b2623";
  g.fillRect(0, taperBot, BODY_W + 6, H - taperBot + 6);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = "rgba(90,80,70,0.25)";
    g.fillRect(R() * BODY_W, taperBot + R() * (H - taperBot), 1 + R() * 6, 1);
  }

  // scorch rising from the foot, uneven, worst on the front left and the right
  const sc = g.createLinearGradient(0, taperBot, 0, taperBot - 52);
  sc.addColorStop(0, "rgba(14,10,8,0.95)");
  sc.addColorStop(0.5, "rgba(24,14,10,0.6)");
  sc.addColorStop(1, "rgba(24,14,10,0)");
  g.fillStyle = sc;
  g.fillRect(0, taperBot - 52, BODY_W + 6, 52);
  const tongues = [[170, 62], [196, 46], [150, 38], [340, 58], [362, 40], [60, 44], [275, 34]];
  for (const [x, h] of tongues) {
    const gr = g.createLinearGradient(0, taperBot, 0, taperBot - h);
    gr.addColorStop(0, "rgba(12,8,6,0.9)");
    gr.addColorStop(1, "rgba(12,8,6,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x, taperBot - h * 0.3, 14 + R() * 8, h, 0, 0, Math.PI * 2);
    g.fill();
  }

  // vent slots, two staggered rows low on the taper
  for (let row = 0; row < 2; row++) {
    const y = taperBot - 15 - row * 14;
    for (let i = 0; i < 28; i++) {
      const x = 8 + i * 16 + (row ? 8 : 0);
      if (x > 196 && x < 252) continue; // keep the switch clear
      g.fillStyle = "#120d0b";
      g.fillRect(x, y, 4, 9);
      g.fillStyle = "rgba(255,230,200,0.18)";
      g.fillRect(x + 4, y, 1, 9);
    }
  }

  // switch plate on the front (u = 0.5)
  const sy = taperBot - 33;
  g.fillStyle = "#2a2320";
  g.fillRect(205, sy - 15, 40, 30);
  g.fillStyle = "rgba(255,255,255,0.12)";
  g.fillRect(205, sy - 15, 40, 2);

  // invented print, faded
  g.fillStyle = "rgba(244,228,190,0.82)";
  g.font = "bold 15px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("POPPLE", 225, taperTop + 22);
  g.font = "bold 8px sans-serif";
  g.fillStyle = "rgba(244,228,190,0.6)";
  g.fillText("HOT AIR POPPER", 225, taperTop + 36);
  // scuffs through the print
  for (let i = 0; i < 40; i++) {
    g.fillStyle = "rgba(168,67,46,0.7)";
    g.fillRect(180 + R() * 90, taperTop + 12 + R() * 32, 1 + R() * 4, 1);
  }

  // ring: charcoal plastic, scuffed and browned
  const ringTop = 0;
  const ringBot = py(bounds.fTaperTop);
  g.fillStyle = "#37332f";
  g.fillRect(0, ringTop, BODY_W + 6, ringBot - ringTop + 1);
  for (let i = 0; i < 220; i++) {
    g.fillStyle = R() < 0.5 ? "rgba(120,105,85,0.28)" : "rgba(0,0,0,0.3)";
    g.fillRect(R() * BODY_W, ringTop + R() * (ringBot - ringTop), 1 + R() * 7, 1);
  }
  const rb = g.createLinearGradient(0, 0, 0, ringBot);
  rb.addColorStop(0, "rgba(130,95,40,0.5)");
  rb.addColorStop(1, "rgba(130,95,40,0.0)");
  g.fillStyle = rb;
  g.fillRect(0, 0, BODY_W + 6, ringBot);
}

function paintHood(g, R) {
  const { x0, x1, y0, y1 } = HOOD;
  const gr = g.createLinearGradient(0, y1, 0, y0);
  gr.addColorStop(0, "#efe3ad");
  gr.addColorStop(0.35, "#e0c673");
  gr.addColorStop(0.75, "#c99a45");
  gr.addColorStop(1, "#9c6a2a");
  g.fillStyle = gr;
  g.fillRect(x0, y0 - 4, x1 - x0 + 16, y1 - y0 + 8);

  // streaky stains
  for (let i = 0; i < 70; i++) {
    const x = R() * (x1 - x0);
    const y = y0 + R() * (y1 - y0);
    g.fillStyle = R() < 0.6 ? "rgba(110,70,20,0.12)" : "rgba(255,245,200,0.14)";
    g.fillRect(x, y, 1 + R() * 3, 8 + R() * 40);
  }
  // soot haze toward the mouth
  const soot = g.createLinearGradient(0, y0, 0, y0 + 60);
  soot.addColorStop(0, "rgba(40,25,10,0.55)");
  soot.addColorStop(1, "rgba(40,25,10,0)");
  g.fillStyle = soot;
  g.fillRect(x0, y0 - 4, x1 - x0 + 16, 64);
  // greasy cloudy blotches
  for (let i = 0; i < 18; i++) {
    g.fillStyle = "rgba(255,250,225,0.16)";
    g.beginPath();
    g.ellipse(R() * (x1 - x0), y0 + R() * (y1 - y0), 6 + R() * 16, 4 + R() * 10, 0, 0, Math.PI * 2);
    g.fill();
  }

  // cracks, mostly on the front (u around 0.5 -> x about 168)
  const cracks = [
    [[160, 350], [165, 320], [158, 296], [170, 270], [166, 244], [178, 222], [190, 205]],
    [[170, 270], [186, 262], [200, 248], [214, 246]],
    [[166, 244], [152, 236], [140, 220]],
    [[222, 140], [214, 160], [220, 180], [208, 200], [212, 222]],
    [[90, 350], [96, 330], [90, 312], [100, 296]],
  ];
  for (const pts of cracks) {
    g.lineJoin = "round";
    g.strokeStyle = "rgba(255,248,215,0.7)";
    g.lineWidth = 2.4;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x + 1, y) : g.moveTo(x + 1, y)));
    g.stroke();
    g.strokeStyle = "rgba(50,30,10,0.9)";
    g.lineWidth = 1.4;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }
}

function paintPatches(g, R) {
  const cols = { dark: "#241c17", cream: "#cdbf9c", kernel: "#160e08", cord: "#1d1c1b" };
  for (const [name, y] of Object.entries(PATCHES)) {
    g.fillStyle = cols[name];
    g.fillRect(PATCH_X, y, 32, 32);
    if (name === "cream") {
      for (let i = 0; i < 30; i++) {
        g.fillStyle = "rgba(90,70,30,0.2)";
        g.fillRect(PATCH_X + R() * 30, y + R() * 30, 3, 2);
      }
    }
  }
}

function makeTexture(bounds) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TS;
  const g = cv.getContext("2d");
  const R = rng(11);
  g.fillStyle = "#7d3a2a";
  g.fillRect(0, 0, TS, TS);
  paintBody(g, R, bounds);
  paintHood(g, R);
  paintPatches(g, R);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---- model ----
export default function make() {
  const group = new THREE.Group();
  group.name = "popcorn maker";
  const solid = new Builder();
  const clear = new Builder();

  // body profile (r, y): foot, taper, flare ring, flat top of the ring
  const prof = [
    [0.086, 0.0],
    [0.09, 0.02],
    [0.066, 0.128],
    [0.077, 0.145],
    [0.067, 0.145],
  ];
  const segLen = [];
  for (let i = 0; i < prof.length - 1; i++) {
    segLen.push(Math.hypot(prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]));
  }
  const total = segLen.reduce((a, b) => a + b, 0);
  const Hs = Math.round(total * 800);
  const cum = [0];
  segLen.forEach((l) => cum.push(cum[cum.length - 1] + l / total));
  const bounds = { H: Hs, fTaperBot: cum[1], fTaperTop: cum[2] };

  const ringAt = (r, y) => {
    const pts = [];
    for (let j = 0; j <= SIDES; j++) {
      const th = (j / SIDES) * Math.PI * 2;
      pts.push(new THREE.Vector3(-r * Math.sin(th), y, -r * Math.cos(th)));
    }
    return pts;
  };
  for (let s = 0; s < prof.length - 1; s++) {
    const [r0, y0] = prof[s];
    const [r1, y1] = prof[s + 1];
    const dr = r1 - r0;
    const dy = y1 - y0;
    const l = Math.hypot(dr, dy);
    const nr = dy / l;
    const ny = -dr / l;
    const rect = { x0: 0, x1: BODY_W, y0: Hs * (1 - cum[s + 1]), y1: Hs * (1 - cum[s]) };
    loft(
      solid,
      [
        { pts: ringAt(r0, y0), f: 0 },
        { pts: ringAt(r1, y1), f: 1 },
      ],
      rect,
      new THREE.Vector3(0, ny, -nr)
    );
  }
  // underside
  fan(solid, new THREE.Vector3(0, 0, 0), ringAt(prof[0][0], 0), "dark", new THREE.Vector3(0, -1, 0), SIDES);

  // on/off rocker switch on the front of the taper
  const m = new THREE.Matrix4()
    .makeTranslation(0, 0.058, 0.0815)
    .multiply(new THREE.Matrix4().makeRotationX(-Math.atan(0.024 / 0.108)));
  box(solid, [0.03, 0.02, 0.014], m, "cream");

  // hood: one swept tube, vertical out of the ring, bending over, narrowing into the chute
  // [y, z, radius]
  const path = [
    [0.145, 0.0, 0.066],
    [0.222, 0.0, 0.063],
    [0.25, 0.036, 0.05],
    [0.246, 0.086, 0.037],
    [0.2, 0.125, 0.029],
  ];
  const cs = path.map(([y, z]) => new THREE.Vector3(0, y, z));
  const dirs = [];
  for (let k = 0; k < cs.length - 1; k++) dirs.push(cs[k + 1].clone().sub(cs[k]).normalize());
  const plen = [0];
  for (let k = 0; k < cs.length - 1; k++) plen.push(plen[k] + cs[k].distanceTo(cs[k + 1]));
  const X = new THREE.Vector3(1, 0, 0);
  const hoodRings = path.map(([, , r], k) => {
    let t;
    if (k === 0) t = dirs[0].clone();
    else if (k === cs.length - 1) t = dirs[k - 1].clone();
    else t = dirs[k - 1].clone().add(dirs[k]).normalize();
    const miter = k === 0 || k === cs.length - 1 ? 1 : 1 / t.dot(dirs[k]);
    const n = t.clone().cross(X).normalize();
    const pts = [];
    for (let j = 0; j <= SIDES; j++) {
      const ph = (j / SIDES) * Math.PI * 2;
      pts.push(
        cs[k]
          .clone()
          .addScaledVector(n, r * Math.cos(ph) * miter)
          .addScaledVector(X, -r * Math.sin(ph))
      );
    }
    return { pts, f: plen[k] / plen[plen.length - 1], t, n };
  });
  loft(clear, hoodRings, HOOD, hoodRings[0].pts[0].clone().sub(cs[0]));

  // dark mouth at the chute's tip
  const last = hoodRings[hoodRings.length - 1];
  fan(solid, cs[cs.length - 1].clone(), last.pts, "dark", last.t.clone(), SIDES);

  // burnt kernels stuck to the inside of the hood
  octa(solid, [-0.043, 0.176, 0.03], [0.011, 0.008, 0.009], "kernel", [0.002, 0.003]);
  octa(solid, [0.044, 0.198, 0.022], [0.009, 0.01, 0.008], "kernel", [0.003, -0.002]);
  octa(solid, [0.004, 0.224, 0.046], [0.01, 0.008, 0.009], "kernel", [-0.002, 0.003]);

  // power cord, cut short: out of the back, curling round to the right
  const cp = [
    [0, 0.03, -0.085],
    [0, 0.022, -0.13],
    [0.035, 0.01, -0.15],
    [0.085, 0.007, -0.125],
  ].map((a) => new THREE.Vector3(...a));
  const cdir = [];
  for (let k = 0; k < cp.length - 1; k++) cdir.push(cp[k + 1].clone().sub(cp[k]).normalize());
  const CS = 5;
  const cordRings = cp.map((c, k) => {
    let t;
    if (k === 0) t = cdir[0].clone();
    else if (k === cp.length - 1) t = cdir[k - 1].clone();
    else t = cdir[k - 1].clone().add(cdir[k]).normalize();
    const side = t.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const up = side.clone().cross(t).normalize();
    const pts = [];
    for (let j = 0; j <= CS; j++) {
      const ph = (j / CS) * Math.PI * 2;
      pts.push(c.clone().addScaledVector(side, 0.0045 * Math.cos(ph)).addScaledVector(up, 0.0045 * Math.sin(ph)));
    }
    return { pts, f: 0, t };
  });
  // the loft helper assumes SIDES; build the cord with its own count
  {
    const start = solid.count;
    const uv = uvOf(patchRect("cord"), 0, 0);
    cordRings.forEach((r) => r.pts.forEach((p) => solid.vert(p, uv)));
    const Wc = CS + 1;
    const a0 = solid.P(start);
    const flip = solid.P(start + 1).sub(a0).cross(solid.P(start + Wc).sub(a0)).dot(cordRings[0].pts[0].clone().sub(cp[0])) < 0;
    for (let k = 0; k < cordRings.length - 1; k++) {
      for (let j = 0; j < CS; j++) {
        const a = start + k * Wc + j;
        const bb = a + 1;
        const c = a + Wc;
        const d = c + 1;
        if (flip) solid.idx.push(a, c, bb, bb, c, d);
        else solid.idx.push(a, bb, c, bb, d, c);
      }
    }
    for (let k = 0; k < cordRings.length; k++) solid.seams.push([start + k * Wc, start + k * Wc + CS]);
    // cut end
    const endR = cordRings[cordRings.length - 1];
    fan(solid, cp[cp.length - 1].clone(), endR.pts, "cord", endR.t.clone(), CS);
  }

  const tex = makeTexture(bounds);
  const bodyMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.02 });
  const hoodMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.25,
    metalness: 0.0,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });

  const body = new THREE.Mesh(solid.geometry(), bodyMat);
  body.name = "body";
  const hood = new THREE.Mesh(clear.geometry(), hoodMat);
  hood.name = "hood";
  hood.renderOrder = 2;
  group.add(body, hood);
  return group;
}
