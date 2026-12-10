import * as THREE from "three";

// Three-drawer plastic storage unit, as found: yellowed, middle drawer
// pulled half out and cracked, one front castor gone so it leans.

const A = 1024;
const R = {
  plain: [0, 0, 512, 512],
  inner: [512, 0, 256, 256],
  dark: [768, 0, 256, 256],
  front2: [512, 256, 512, 256],
  front1: [0, 512, 512, 256],
  crack: [512, 512, 512, 256],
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

function paintFront(c, w, h, rnd, cracked) {
  plasticBase(c, w, h, rnd);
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

const FACES = ["px", "nx", "py", "ny", "pz", "nz"];
function box(mat, w, h, d, x, y, z, f = {}, proj = null) {
  const g = new THREE.BoxGeometry(w, h, d);
  const pos = g.attributes.position, uv = g.attributes.uv;
  const mn = [-w / 2, -h / 2, -d / 2], sz = [w, h, d];
  for (let fi = 0; fi < 6; fi++) {
    const reg = R[f[FACES[fi]] || f.all || "plain"];
    const ax = fi < 2 ? [2, 1] : fi < 4 ? [0, 2] : [0, 1];
    const off = [x, y, z];
    for (let k = 0; k < 4; k++) {
      const i = fi * 4 + k;
      const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      let a, b;
      if (proj && fi === 4) {
        a = (p[0] + x - proj[0]) / proj[2];
        b = (p[1] + y - proj[1]) / proj[3];
      } else {
        a = (p[ax[0]] - mn[ax[0]]) / sz[ax[0]];
        b = (p[ax[1]] - mn[ax[1]]) / sz[ax[1]];
      }
      void off;
      const [u, v] = mapUV(reg, a, b);
      uv.setXY(i, u, v);
    }
  }
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  return m;
}

function remap(g, regName) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = mapUV(R[regName], uv.getX(i), uv.getY(i));
    uv.setXY(i, u, v);
  }
  return g;
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0 });
  const unit = new THREE.Group();

  // ---- frame ----
  const inn = { all: "plain" };
  unit.add(box(mat, 0.014, 0.563, 0.30, -0.183, 0.3165, 0, { all: "plain", px: "inner" }));
  unit.add(box(mat, 0.014, 0.563, 0.30, 0.183, 0.3165, 0, { all: "plain", nx: "inner" }));
  unit.add(box(mat, 0.352, 0.563, 0.012, 0, 0.3165, -0.144, { all: "plain", pz: "inner" }));
  unit.add(box(mat, 0.38, 0.012, 0.30, 0, 0.041, 0, { all: "plain", py: "inner" }));
  unit.add(box(mat, 0.39, 0.012, 0.31, 0, 0.604, 0, { all: "plain", ny: "inner" }));
  const slotH = (0.551 - 0.024) / 3;
  const floors = [0.047, 0.047 + slotH + 0.012, 0.047 + 2 * (slotH + 0.012)];
  for (const fy of [floors[1] - 0.006, floors[2] - 0.006]) {
    unit.add(box(mat, 0.352, 0.012, 0.288, 0, fy, 0.006, { all: "plain", py: "inner", ny: "inner" }));
  }
  void inn;
  // stacking lugs on top
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    unit.add(box(mat, 0.034, 0.006, 0.034, sx * 0.145, 0.613, sz * 0.105, { all: "plain" }));
  }

  // ---- drawers ----
  const W = 0.346, H = 0.168, y0 = 0.0035, hw = 0.06, yTop = y0 + H;
  const yt = yTop - 0.034, yb = yt - 0.034;
  const proj = [-W / 2, y0, W, H];
  function drawer(front) {
    const g = new THREE.Group();
    const bw = 0.338;
    g.add(box(mat, bw, 0.005, 0.268, 0, 0.0065, 0.006, { all: "plain", py: "inner" }));
    g.add(box(mat, 0.005, 0.140, 0.268, -(bw / 2 - 0.0025), 0.074, 0.006, { all: "plain", px: "inner" }));
    g.add(box(mat, 0.005, 0.140, 0.268, bw / 2 - 0.0025, 0.074, 0.006, { all: "plain", nx: "inner" }));
    g.add(box(mat, bw - 0.01, 0.140, 0.005, 0, 0.074, -0.1255, { all: "plain", pz: "inner" }));
    const cw = W / 2 - hw;
    const fz = 0.146;
    const L = box(mat, cw, H, 0.016, -(hw + cw / 2), y0 + H / 2, fz, { all: "plain", pz: front, nz: "inner", px: "inner" }, proj);
    const Rr = box(mat, cw, H, 0.016, hw + cw / 2, y0 + H / 2, fz, { all: "plain", pz: front, nz: "inner", nx: "inner" }, proj);
    g.add(L);
    g.add(Rr);
    g.add(box(mat, 2 * hw, yb - y0, 0.016, 0, (yb + y0) / 2, fz, { all: "plain", pz: front, nz: "inner", py: "inner" }, proj));
    g.add(box(mat, 2 * hw, yTop - yt, 0.016, 0, (yTop + yt) / 2, fz, { all: "plain", pz: front, nz: "inner", ny: "inner" }, proj));
    g.add(box(mat, 2 * hw, yt - yb, 0.004, 0, (yt + yb) / 2, 0.126, { all: "inner" }));
    g.add(box(mat, 0.1135, 0.0446, 0.0015, 0, yTop - 0.084 - 0.0223, 0.15475, { all: "plain", pz: front }, proj));
    return { g, Rr };
  }

  const d1 = drawer("front1");
  d1.g.position.y = floors[0];
  unit.add(d1.g);

  const d2 = drawer("crack");
  d2.g.position.set(0, floors[1], 0.14);
  d2.g.rotation.y = 0.012;
  d2.Rr.position.x += 0.002;
  d2.Rr.position.y -= 0.004;
  d2.Rr.position.z += 0.004;
  d2.Rr.rotation.z = -0.03;
  d2.Rr.rotation.y = -0.05;
  unit.add(d2.g);

  const d3 = drawer("front2");
  d3.g.position.y = floors[2];
  unit.add(d3.g);

  // ---- castors ----
  const cpos = [[-0.14, -0.10], [0.14, -0.10], [0.14, 0.10], [-0.14, 0.10]];
  const plate = (cx, cz) => box(mat, 0.038, 0.004, 0.038, cx, 0.033, cz, { all: "dark" });
  cpos.forEach(([cx, cz], i) => {
    unit.add(plate(cx, cz));
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    if (i === 3) {
      // castor gone: a broken stub of the swivel is all that is left
      const st = new THREE.Mesh(remap(new THREE.CylinderGeometry(0.008, 0.009, 0.014, 12), "dark"), mat);
      st.position.y = 0.028;
      cg.add(st);
    } else {
      cg.rotation.y = (i * 1.7) % 1.0 - 0.3;
      for (const s of [-1, 1]) cg.add(box(mat, 0.004, 0.022, 0.018, s * 0.009, 0.0205, 0, { all: "dark" }));
      const wh = new THREE.Mesh(remap(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12), "dark"), mat);
      wh.rotation.z = Math.PI / 2;
      wh.position.y = 0.014;
      cg.add(wh);
    }
    unit.add(cg);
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
  const bb = new THREE.Box3().setFromObject(root);
  unit.position.y -= bb.min.y;
  return root;
}
