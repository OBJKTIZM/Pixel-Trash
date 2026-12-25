import * as THREE from "three";

// Baseline of the three-drawer plastic storage unit: one frame shell, the two shut
// drawers as proud faces on it, the open middle drawer, and small parts.
// The painting is the detailed model's; finger holes, label cards and drawer gaps are paint.

const A = 1024;
const R = {
  plain: [0, 0, 512, 512],
  inner: [512, 0, 256, 256],
  dark: [768, 0, 256, 256],
  front2: [512, 256, 512, 256],
  front1: [0, 512, 512, 256],
  crack: [512, 512, 512, 256],
  face: [0, 768, 1024, 128],   // frame front, lying on its side
  back: [0, 896, 1024, 128],   // frame back, lying on its side
};

function rng(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function blotch(c, rnd, w, h, n, rmin, rmax, rgb, amax) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = rmin + rnd() * (rmax - rmin);
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${amax * (0.3 + 0.7 * rnd())})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}
function grain(c, rnd, w, h, n, rgb, amax) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(${rgb},${amax * rnd()})`;
    c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}
function edgeBand(c, w, h, size, rgb, a) {
  const sides = [[0, 0, 0, size, 0, 0, w, size], [0, h, 0, h - size, 0, h - size, w, size],
    [0, 0, size, 0, 0, 0, size, h], [w, 0, w - size, 0, w - size, 0, size, h]];
  for (const s of sides) {
    const g = c.createLinearGradient(s[0], s[1], s[2], s[3]);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(s[4], s[5], s[6], s[7]);
  }
}

function plasticBase(c, w, h, rnd) {
  c.fillStyle = "#e4dcbf";
  c.fillRect(0, 0, w, h);
  blotch(c, rnd, w, h, 45, 20, 90, "205,180,100", 0.22);
  blotch(c, rnd, w, h, 25, 20, 70, "250,248,235", 0.25);
  grain(c, rnd, w, h, 3500, "110,95,60", 0.12);
  grain(c, rnd, w, h, 2500, "255,252,240", 0.18);
  for (let i = 0; i < 12; i++) {
    const x = rnd() * w, g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(150,120,60,0.10)");
    g.addColorStop(1, "rgba(150,120,60,0)");
    c.fillStyle = g;
    c.fillRect(x, 0, 1 + rnd() * 3, h);
  }
  edgeBand(c, w, h, 14, "120,100,60", 0.28);
  const g = c.createLinearGradient(0, h, 0, h - h * 0.25);
  g.addColorStop(0, "rgba(90,75,45,0.38)");
  g.addColorStop(1, "rgba(90,75,45,0)");
  c.fillStyle = g;
  c.fillRect(0, h * 0.75, w, h * 0.25);
  // scuffs near the edges
  for (let i = 0; i < 70; i++) {
    const edge = rnd();
    let x = rnd() * w, y = rnd() * h;
    if (edge < 0.25) y = rnd() * 14; else if (edge < 0.5) y = h - rnd() * 14;
    else if (edge < 0.75) x = rnd() * 14; else x = w - rnd() * 14;
    c.strokeStyle = rnd() < 0.5 ? "rgba(120,112,95,0.35)" : "rgba(252,250,240,0.55)";
    c.lineWidth = 1 + rnd() * 1.5;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (rnd() - 0.5) * 26, y + (rnd() - 0.5) * 26);
    c.stroke();
  }
}

// the dark inside of a finger hole, seen a little from above
function paintHole(c, rnd) {
  const x = 168, y = 52, w = 176, h = 52;
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = "#8f876a";
  c.fillRect(x, y, w, h);
  c.translate(x, y);
  blotch(c, rnd, w, h, 14, 10, 34, "55,48,32", 0.35);
  blotch(c, rnd, w, h, 8, 8, 24, "175,165,130", 0.25);
  grain(c, rnd, w, h, 260, "40,34,22", 0.3);
  const g = c.createLinearGradient(0, 0, 0, 22);
  g.addColorStop(0, "rgba(40,34,22,0.65)");
  g.addColorStop(1, "rgba(40,34,22,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, w, 22);
  c.fillStyle = "rgba(40,34,22,0.4)";
  c.fillRect(0, 0, 6, h);
  c.fillRect(w - 6, 0, 6, h);
  c.fillStyle = "rgba(235,228,200,0.6)";
  c.fillRect(0, h - 5, w, 5);
  c.restore();
}

function paintFront(c, w, h, rnd, cracked) {
  plasticBase(c, w, h, rnd);
  paintHole(c, rng(cracked ? 11 : 13)); // its own dice, so the front's wear stays put
  // moulded bevel
  c.lineWidth = 3;
  c.strokeStyle = "rgba(90,78,50,0.4)";
  c.strokeRect(14, 14, w - 28, h - 28);
  c.strokeStyle = "rgba(255,255,248,0.7)";
  c.strokeRect(18, 18, w - 36, h - 36);
  // finger pull surround
  c.strokeStyle = "rgba(70,60,35,0.55)";
  c.lineWidth = 5;
  c.strokeRect(165, 49, 181, 58);
  // label card
  c.fillStyle = "#efeadb";
  c.fillRect(172, 128, 168, 68);
  c.strokeStyle = "rgba(80,70,45,0.6)";
  c.lineWidth = 2;
  c.strokeRect(172, 128, 168, 68);
  c.fillStyle = "rgba(40,50,90,0.45)";
  c.font = "bold 30px sans-serif";
  c.textAlign = "center";
  c.fillText(cracked ? "NAILS" : "RAGS", 256, 175);
  // moulded ribs
  c.strokeStyle = "rgba(100,88,55,0.25)";
  c.lineWidth = 2;
  for (const y of [222, 232]) { c.beginPath(); c.moveTo(30, y); c.lineTo(w - 30, y); c.stroke(); }
  if (cracked) {
    const line = (pts, col, wd) => {
      c.strokeStyle = col; c.lineWidth = wd; c.beginPath();
      pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
    };
    const up = [[343, 52], [339, 36], [345, 22], [341, 8], [344, 0]];
    const dn = [[343, 104], [347, 130], [341, 156], [346, 190], [342, 256]];
    const br = [[341, 156], [370, 170], [392, 168]];
    for (const p of [up, dn, br]) {
      line(p, "rgba(110,90,40,0.5)", 6);
      line(p, "rgba(30,22,10,0.9)", 2);
    }
    blotch(c, rnd, w, h, 14, 8, 22, "70,55,25", 0.25);
  }
}

function paintInner(c, w, h, rnd) {
  c.fillStyle = "#938a6c";
  c.fillRect(0, 0, w, h);
  blotch(c, rnd, w, h, 30, 15, 60, "55,48,32", 0.35);
  blotch(c, rnd, w, h, 20, 10, 40, "175,165,130", 0.25);
  grain(c, rnd, w, h, 2500, "40,34,22", 0.3);
  edgeBand(c, w, h, 12, "40,34,22", 0.45);
}
function paintDark(c, w, h, rnd) {
  c.fillStyle = "#2e2e2e";
  c.fillRect(0, 0, w, h);
  grain(c, rnd, w, h, 2500, "120,120,120", 0.35);
  blotch(c, rnd, w, h, 12, 10, 40, "90,85,70", 0.3);
}

// frame front and back, drawn upright in millimetres (380 x 563) and laid on their side
function paintUpright(c, rnd, isFront) {
  c.fillStyle = "#e4dcbf";
  c.fillRect(0, 0, 1024, 128);
  // same inset as mapUV, so a millimetre painted here lands on that millimetre
  c.transform(0, -(128 - 2 * PAD) / 380, -(1024 - 2 * PAD) / 563, 0, 1024 - PAD, 128 - PAD);
  plasticBase(c, 380, 563, rnd);
  if (isFront) {
    c.fillStyle = "rgba(236,229,202,0.75)"; // the posts stay as light as the side walls
    c.fillRect(0, 0, 14, 563);
    c.fillRect(366, 0, 14, 563);
    c.fillRect(14, 551, 352, 12); // and the foot
    c.fillStyle = "rgba(70,58,34,0.82)";
    // the slot each drawer sits in: only its rim shows, as the gap round the drawer
    for (const [y0, y1] of SLOTS) c.fillRect(14, (0.598 - y1) * 1000, 352, (y1 - y0) * 1000);
  } else {
    c.fillStyle = "rgba(100,85,50,0.3)";
    c.fillRect(13, 0, 3, 563);
    c.fillRect(364, 0, 3, 563);
    c.fillRect(0, 550, 380, 3);
    c.fillStyle = "rgba(255,252,238,0.45)";
    c.fillRect(0, 0, 13, 563);
    c.fillRect(367, 0, 13, 563);
  }
}

const slotH = (0.551 - 0.024) / 3;
const FLOORS = [0.047, 0.047 + slotH + 0.012, 0.047 + 2 * (slotH + 0.012)];
const SLOTS = FLOORS.map((f) => [f, f + slotH]);

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = A;
  const c = cv.getContext("2d");
  c.fillStyle = "#888";
  c.fillRect(0, 0, A, A);
  const rnd = rng(7);
  const sub = (reg, fn) => {
    c.save();
    c.beginPath(); c.rect(reg[0], reg[1], reg[2], reg[3]); c.clip();
    c.translate(reg[0], reg[1]);
    fn(reg[2], reg[3]);
    c.restore();
  };
  sub(R.plain, (w, h) => plasticBase(c, w, h, rnd));
  sub(R.inner, (w, h) => paintInner(c, w, h, rnd));
  sub(R.dark, (w, h) => paintDark(c, w, h, rnd));
  sub(R.front1, (w, h) => paintFront(c, w, h, rnd, false));
  sub(R.front2, (w, h) => paintFront(c, w, h, rnd, false));
  sub(R.crack, (w, h) => paintFront(c, w, h, rnd, true));
  sub(R.face, () => paintUpright(c, rnd, true));
  sub(R.back, () => paintUpright(c, rnd, false));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const PAD = 3;
function mapUV(reg, a, b) {
  const [x, y, w, h] = reg;
  return [(x + PAD + a * (w - 2 * PAD)) / A, 1 - (y + PAD + (1 - b) * (h - 2 * PAD)) / A];
}

// a small mesh builder with flat shading: each face has its own corners
function builder() {
  const pos = [], nor = [], uv = [], idx = [];
  const b = {
    // pts: corners; tris: index triples, wound so the face looks outwards; uvf: corner -> [region, a, b]
    face(pts, tris, uvf) {
      const n0 = pos.length / 3;
      const [i, j, k] = tris[0];
      const n = new THREE.Vector3().subVectors(new THREE.Vector3(...pts[j]), new THREE.Vector3(...pts[i]))
        .cross(new THREE.Vector3().subVectors(new THREE.Vector3(...pts[k]), new THREE.Vector3(...pts[i]))).normalize();
      for (const p of pts) {
        pos.push(...p); nor.push(n.x, n.y, n.z);
        const [reg, a, bb] = uvf(p);
        uv.push(...mapUV(R[reg], a, bb));
      }
      for (const t of tris) idx.push(n0 + t[0], n0 + t[1], n0 + t[2]);
    },
    quad(pts, uvf) { b.face(pts, [[0, 1, 2], [0, 2, 3]], uvf); },
    // the listed faces of a box, textured like the detailed model's boxes
    box(x0, x1, y0, y1, z0, z1, faces) {
      const mn = [x0, y0, z0], mx = [x1, y1, z1];
      const at = (ax, reg) => (p) => [reg, (p[ax[0]] - mn[ax[0]]) / (mx[ax[0]] - mn[ax[0]]), (p[ax[1]] - mn[ax[1]]) / (mx[ax[1]] - mn[ax[1]])];
      const F = {
        px: [[[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [2, 1]],
        nx: [[[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [2, 1]],
        py: [[[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 2]],
        ny: [[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, 2]],
        pz: [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 1]],
        nz: [[[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 1]],
      };
      for (const k in faces) {
        const f = faces[k];
        b.quad(F[k][0], typeof f === "function" ? f : at(F[k][1], f));
      }
    },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    },
  };
  return b;
}

export default function make(step) {
  if (step === "under") return null;
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.5, metalness: 0 });
  const unit = new THREE.Group();
  const add = (parent, name, b) => {
    const m = new THREE.Mesh(b.geo(), mat);
    m.name = name;
    parent.add(m);
    return m;
  };

  // ---- frame: one shell, open in front where the middle drawer goes ----
  const X = 0.19, Y0 = 0.035, Y1 = 0.598, Z = 0.15;
  const fr = builder();
  fr.box(-X, X, Y0, Y1, -Z, Z, {
    px: "plain", nx: "plain", ny: "plain",
    nz: (p) => ["back", (p[1] - Y0) / (Y1 - Y0), (X - p[0]) / (2 * X)],
  });
  const onFace = (p) => ["face", (p[1] - Y0) / (Y1 - Y0), (p[0] + X) / (2 * X)];
  const ox = 0.176, [oy0, oy1] = SLOTS[1];
  fr.face([[-X, Y0, Z], [X, Y0, Z], [X, Y1, Z], [-X, Y1, Z], [-ox, oy0, Z], [ox, oy0, Z], [ox, oy1, Z], [-ox, oy1, Z]],
    [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]], onFace);
  // the dark box the middle drawer leaves
  const bz = -0.138;
  const inX = (p) => ["inner", (p[2] - bz) / (Z - bz), (p[1] - oy0) / (oy1 - oy0)];
  const inY = (p) => ["inner", (p[0] + ox) / (2 * ox), (p[2] - bz) / (Z - bz)];
  fr.quad([[-ox, oy0, bz], [ox, oy0, bz], [ox, oy1, bz], [-ox, oy1, bz]], (p) => ["inner", (p[0] + ox) / (2 * ox), (p[1] - oy0) / (oy1 - oy0)]);
  fr.quad([[-ox, oy0, Z], [-ox, oy0, bz], [-ox, oy1, bz], [-ox, oy1, Z]], inX);
  fr.quad([[ox, oy0, bz], [ox, oy0, Z], [ox, oy1, Z], [ox, oy1, bz]], inX);
  fr.quad([[-ox, oy0, Z], [ox, oy0, Z], [ox, oy0, bz], [-ox, oy0, bz]], inY);
  fr.quad([[-ox, oy1, bz], [ox, oy1, bz], [ox, oy1, Z], [-ox, oy1, Z]], inY);
  add(unit, "frame", fr);

  // ---- the two shut drawers: a face 4 mm proud, with its two side edges ----
  const W = 0.346, H = 0.168, y0 = 0.0035;
  const proj = (reg, floor) => (p) => [reg, (p[0] + W / 2) / W, (p[1] - floor - y0) / H];
  for (const [name, reg, floor] of [["drawer-bottom", "front1", FLOORS[0]], ["drawer-top", "front2", FLOORS[2]]]) {
    const d = builder();
    d.box(-W / 2, W / 2, floor + y0, floor + y0 + H, Z, 0.154, { pz: proj(reg, floor), px: "plain", nx: "plain" });
    add(unit, name, d);
  }

  // ---- top plate and its four lugs ----
  const top = builder();
  top.box(-0.195, 0.195, Y1, 0.61, -0.155, 0.155, { px: "plain", nx: "plain", py: "plain", ny: "plain", pz: "plain", nz: "plain" });
  add(unit, "top-plate", top);
  const lugs = builder();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.145, z = sz * 0.105;
    lugs.box(x - 0.017, x + 0.017, 0.61, 0.616, z - 0.017, z + 0.017, { px: "plain", nx: "plain", py: "plain", pz: "plain", nz: "plain" });
  }
  add(unit, "lugs", lugs);

  // ---- the open middle drawer ----
  const dr = new THREE.Group();
  dr.name = "drawer-middle";
  dr.position.set(0, FLOORS[1], 0.14);
  dr.rotation.y = 0.012;
  unit.add(dr);

  // thin-walled box; the right wall runs a little further, to reach the sprung piece of the front
  const bx = 0.169, ix = 0.164, b0 = 0.004, b1 = 0.009, th = 0.144, zb = -0.128, zi = -0.123, zl = 0.139, zr = 0.145;
  const bin = builder();
  const side = (reg) => (p) => [reg, (p[2] - zb) / (zr - zb), (p[1] - b0) / (th - b0)];
  const endw = (reg) => (p) => [reg, (p[0] + bx) / (2 * bx), (p[1] - b0) / (th - b0)];
  const flat = (reg) => (p) => [reg, (p[0] + bx) / (2 * bx), (p[2] - zb) / (zr - zb)];
  // outside
  bin.quad([[-bx, b0, zb], [-bx, b0, zl], [-bx, th, zl], [-bx, th, zb]], side("plain"));
  bin.quad([[bx, b0, zr], [bx, b0, zb], [bx, th, zb], [bx, th, zr]], side("plain"));
  bin.quad([[bx, b0, zb], [-bx, b0, zb], [-bx, th, zb], [bx, th, zb]], endw("plain"));
  bin.quad([[-bx, b0, zb], [bx, b0, zb], [bx, b0, zr], [-bx, b0, zl]], flat("plain"));
  // inside
  bin.quad([[-ix, b1, zl], [-ix, b1, zi], [-ix, th, zi], [-ix, th, zl]], side("inner"));
  bin.quad([[ix, b1, zi], [ix, b1, zr], [ix, th, zr], [ix, th, zi]], side("inner"));
  bin.quad([[-ix, b1, zi], [ix, b1, zi], [ix, th, zi], [-ix, th, zi]], endw("inner"));
  bin.quad([[-ix, b1, zl], [ix, b1, zr], [ix, b1, zi], [-ix, b1, zi]], flat("inner"));
  // rim: one U-shaped strip
  bin.face([[-bx, th, zl], [-ix, th, zl], [-ix, th, zi], [ix, th, zi], [ix, th, zr], [bx, th, zr], [bx, th, zb], [-bx, th, zb]],
    [[0, 1, 2], [0, 2, 7], [7, 2, 3], [7, 3, 6], [6, 3, 4], [6, 4, 5]], flat("plain"));
  add(dr, "drawer-box", bin);

  // the front, in two pieces split at the crack
  const fz0 = 0.138, fz1 = 0.154, cx = 0.06;
  const front = proj("crack", 0);
  const L = builder();
  L.box(-W / 2, cx, y0, y0 + H, fz0, fz1, { pz: front, nz: "inner", nx: "plain", px: "plain", py: "plain", ny: "plain" });
  add(dr, "drawer-front", L);
  const Rt = builder();
  Rt.box(cx, W / 2, y0, y0 + H, fz0, fz1, { pz: front, nz: "inner", nx: "inner", px: "plain", py: "plain", ny: "plain" });
  const rm = add(dr, "drawer-front-sprung", Rt);
  const centre = new THREE.Vector3((cx + W / 2) / 2, y0 + H / 2, (fz0 + fz1) / 2);
  rm.geometry.translate(-centre.x, -centre.y, -centre.z);
  rm.position.copy(centre).add(new THREE.Vector3(0.002, -0.004, 0.004));
  rm.rotation.set(0, -0.05, -0.03);

  // ---- castors: three left, a broken stub at the front left ----
  const dark = (p) => ["dark", 0.5 + p[0] * 8, p[1] * 16];
  const under = (p) => ["dark", 0.5 + (p[0] % 0.02) * 10, 0.5 + (p[2] % 0.02) * 10];
  const cpos = [[-0.14, -0.10], [0.14, -0.10], [0.14, 0.10], [-0.14, 0.10]];
  const plates = builder();
  for (const [x, z] of cpos) {
    plates.quad([[x - 0.019, 0.034, z - 0.019], [x + 0.019, 0.034, z - 0.019], [x + 0.019, 0.034, z + 0.019], [x - 0.019, 0.034, z + 0.019]],
      (p) => ["dark", (p[0] - x) / 0.038 + 0.5, (p[2] - z) / 0.038 + 0.5]);
  }
  add(unit, "castor-plates", plates);
  cpos.forEach(([x, z], i) => {
    const b = builder();
    if (i === 3) {
      const n = 5, ring = (r, y) => Array.from({ length: n }, (_, k) => {
        const a = (k / n) * Math.PI * 2;
        return [r * Math.sin(a), y, r * Math.cos(a)];
      });
      const lo = ring(0.010, 0.021), hi = ring(0.009, 0.035);
      for (let k = 0; k < n; k++) b.quad([lo[k], lo[(k + 1) % n], hi[(k + 1) % n], hi[k]], under);
      b.face(lo, [[0, 2, 1], [0, 3, 2], [0, 4, 3]], under);
      add(unit, "castor-stub", b).position.set(x, 0, z);
      return;
    }
    // wheel and fork as one six-cornered shape, its neck up into the frame
    const prof = [[0.035, -0.009], [0.015, -0.0145], [0, -0.007], [0, 0.007], [0.015, 0.0145], [0.035, 0.009]];
    const w = 0.0085;
    const a = prof.map(([y, pz]) => [-w, y, pz]), c = prof.map(([y, pz]) => [w, y, pz]);
    const fan = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]];
    b.face(c, fan.map(([p, q, r]) => [p, r, q]), dark);
    b.face(a, fan, dark);
    for (let k = 0; k < 5; k++) b.quad([a[k], c[k], c[k + 1], a[k + 1]], under);
    const m = add(unit, `castor-${i + 1}`, b);
    m.position.set(x, 0, z);
    m.rotation.y = (i * 1.7) % 1.0 - 0.3;
  });

  // ---- lean: rocks on the diagonal of the two castors beside the missing one ----
  const root = new THREE.Group();
  const axis = new THREE.Vector3(0.28, 0, 0.20).normalize();
  const q = new THREE.Quaternion().setFromAxisAngle(axis, 0.087);
  const pivot = new THREE.Vector3(-0.14, 0, -0.10);
  unit.quaternion.copy(q);
  unit.position.copy(pivot).sub(pivot.clone().applyQuaternion(q));
  root.add(unit);
  root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(root, true);
  unit.position.y -= bb.min.y;
  return root;
}
