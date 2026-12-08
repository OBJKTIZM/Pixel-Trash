import * as THREE from "three";

// Junk car battery (group-24 sized, top-post). Y up, origin on the ground under the middle, front +Z.
// Length along X (0.26), width along Z (0.17). One 512 px atlas: faces in the left/top, colour swatches bottom-right.

const TS = 512;
const SW = { // swatch index -> grid position
  lead: 0, crust: 1, red: 2, cable: 3, copper: 4, case: 5, handle: 6, cap: 7, clamp: 8,
};
const swRect = (i) => {
  const x = 346 + (i % 4) * 40, y = 190 + Math.floor(i / 4) * 40;
  return [x, y, x + 36, y + 36];
};
const swC = (i) => { const r = swRect(i); const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2; return [cx - 2, cy - 2, cx + 2, cy + 2]; };

// atlas rectangles [x0,y0,x1,y1] in pixels (y down)
const R = {
  front: [0, 0, 256, 172], back: [256, 0, 512, 172],
  endP: [0, 185, 170, 357], endN: [170, 185, 340, 357],
  lid: [0, 375, 220, 512],
};
const sub = (r, y0, y1) => [r[0], y0, r[2], y1]; // bottom strip helper

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- geometry builder ----------------------------------------------------
class Builder {
  constructor() { this.pos = []; this.uv = []; this.idx = []; }
  vert(p, u, v) { this.pos.push(p[0], p[1], p[2]); this.uv.push(u / TS, 1 - v / TS); return this.pos.length / 3 - 1; }
  quad(c, r) { // c: 4 corners bl,br,tr,tl ; r: pixel rect
    const a = this.vert(c[0], r[0], r[3]), b = this.vert(c[1], r[2], r[3]);
    const d = this.vert(c[2], r[2], r[1]), e = this.vert(c[3], r[0], r[1]);
    this.idx.push(a, b, d, a, d, e);
  }
  box(cx, cy, cz, w, h, d, f, bottom = false) {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    const def = f.def || swC(SW.case);
    if (f.pz !== null) this.quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], f.pz || def);
    if (f.nz !== null) this.quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], f.nz || def);
    if (f.px !== null) this.quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], f.px || def);
    if (f.nx !== null) this.quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], f.nx || def);
    if (f.py !== null) this.quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], f.py || def);
    if (bottom) this.quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], def);
  }
  // frustum along local +Y from base centre; q = quaternion, p = base position
  tube(p, rb, rt, h, seg, q, side, capTop, capBot, a0 = 0) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), q || new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
    const T = (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(m); return [v.x, v.y, v.z]; };
    const s = side, bot = [], top = [];
    for (let i = 0; i < seg; i++) {
      const a = a0 + (i / seg) * Math.PI * 2;
      bot.push(this.vert(T(Math.cos(a) * rb, 0, Math.sin(a) * rb), s[0], s[1]));
      top.push(this.vert(T(Math.cos(a) * rt, h, Math.sin(a) * rt), s[0], s[1]));
    }
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      this.idx.push(bot[i], top[j], bot[j], bot[i], top[i], top[j]);
    }
    const cap = (y, r, uvp, up) => {
      const c = this.vert(T(0, y, 0), uvp[0], uvp[1]);
      const ring = [];
      for (let i = 0; i < seg; i++) {
        const a = a0 + (i / seg) * Math.PI * 2;
        ring.push(this.vert(T(Math.cos(a) * r, y, Math.sin(a) * r), uvp[0], uvp[1]));
      }
      for (let i = 0; i < seg; i++) {
        const j = (i + 1) % seg;
        if (up) this.idx.push(c, ring[j], ring[i]); else this.idx.push(c, ring[i], ring[j]);
      }
    };
    if (capTop) cap(h, rt, capTop, true);
    if (capBot) cap(0, rb, capBot, false);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

// ---- texture -------------------------------------------------------------
function drawTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TS;
  const g = c.getContext("2d");
  const rnd = mulberry32(24);
  const rr = (a, b) => a + rnd() * (b - a);
  g.fillStyle = "#202224"; g.fillRect(0, 0, TS, TS);

  const speckle = (r, n, cols, s0, s1) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      const s = rr(s0, s1);
      g.fillRect(rr(r[0], r[2] - s), rr(r[1], r[3] - s), s, s);
    }
  };
  const clipRect = (r, fn) => { g.save(); g.beginPath(); g.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]); g.clip(); fn(); g.restore(); };
  const grime = (r, bottomDirt = 0.5) => clipRect(r, () => {
    // dust streaks from the top
    for (let i = 0; i < 16; i++) {
      const x = rr(r[0], r[2]), w = rr(5, 22), h = rr(30, 120);
      const gr = g.createLinearGradient(0, r[1], 0, r[1] + h);
      gr.addColorStop(0, "rgba(176,170,150,0.10)"); gr.addColorStop(1, "rgba(176,170,150,0)");
      g.fillStyle = gr; g.fillRect(x, r[1], w, h);
    }
    // dirt climbing from the ground
    const gr = g.createLinearGradient(0, r[3], 0, r[3] - 70);
    gr.addColorStop(0, `rgba(96,78,52,${bottomDirt})`); gr.addColorStop(1, "rgba(96,78,52,0)");
    g.fillStyle = gr; g.fillRect(r[0], r[3] - 70, r[2] - r[0], 70);
    speckle(r, 260, ["rgba(120,112,98,0.35)", "rgba(10,10,10,0.35)", "rgba(140,90,50,0.3)"], 1, 3);
  });
  const caseBase = (r, col = "#26292b") => {
    g.fillStyle = col; g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    // subtle moulded panel edge lines
    g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(r[0], r[1] + 3, r[2] - r[0], 2);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(r[0], r[3] - 22, r[2] - r[0], 2); // foot ledge seam
  };

  // FRONT with label
  const F = R.front;
  caseBase(F);
  // moulded recessed panel
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(22, 18, 212, 134);
  g.strokeStyle = "rgba(255,255,255,0.08)"; g.strokeRect(22.5, 18.5, 211, 133);
  // label
  g.fillStyle = "#b9b29c"; g.fillRect(34, 28, 188, 112);
  g.fillStyle = "#a22a20"; g.fillRect(34, 28, 188, 30);
  g.fillStyle = "#e6dfcb"; g.font = "bold 24px sans-serif"; g.textBaseline = "middle";
  g.fillText("12V  540 CCA", 46, 44);
  g.fillStyle = "#2a2a28"; g.font = "bold 40px sans-serif";
  g.fillText("60Ah", 46, 86);
  g.font = "11px sans-serif"; g.fillText("MAINTENANCE FREE", 48, 116);
  g.fillText("MADE FOR COLD STARTS", 48, 129);
  // barcode
  for (let i = 0; i < 26; i++) { g.fillStyle = "#2a2a28"; g.fillRect(150 + i * 2.6, 72, rnd() > 0.5 ? 2 : 1, 34); }
  // warning triangle
  g.fillStyle = "#d1b32a"; g.beginPath(); g.moveTo(196, 112); g.lineTo(210, 112); g.lineTo(203, 100); g.fill();
  // peeled corner showing case + glue
  g.fillStyle = "#26292b"; g.beginPath(); g.moveTo(222, 140); g.lineTo(190, 140); g.lineTo(222, 112); g.fill();
  g.fillStyle = "#8c8574"; g.beginPath(); g.moveTo(190, 140); g.lineTo(222, 112); g.lineTo(206, 134); g.fill();
  // rust/acid stains over the label
  clipRect([34, 28, 222, 140], () => {
    for (let i = 0; i < 5; i++) {
      const x = rr(40, 210), gr = g.createLinearGradient(0, 28, 0, 140);
      gr.addColorStop(0, "rgba(120,70,30,0.55)"); gr.addColorStop(1, "rgba(120,70,30,0)");
      g.fillStyle = gr; g.fillRect(x, 28, rr(4, 14), rr(50, 112));
    }
    g.fillStyle = "rgba(90,70,40,0.35)"; g.fillRect(34, 120, 188, 20);
    speckle([34, 28, 222, 140], 200, ["rgba(60,45,30,0.4)", "rgba(220,210,190,0.35)"], 1, 3);
    g.fillStyle = "rgba(70,60,48,0.22)"; g.fillRect(34, 28, 188, 112);
    g.fillStyle = "rgba(150,140,120,0.18)"; g.fillRect(34, 60, 90, 80);
    // scratch
    g.strokeStyle = "rgba(40,36,30,0.7)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(60, 120); g.lineTo(130, 70); g.stroke();
  });
  grime(F);
  // acid crust trails below terminals
  const crustTrail = (r, x) => clipRect(r, () => {
    const gr = g.createLinearGradient(0, r[1], 0, r[1] + 60);
    gr.addColorStop(0, "rgba(206,230,216,0.8)"); gr.addColorStop(1, "rgba(206,230,216,0)");
    g.fillStyle = gr; g.fillRect(x - 10, r[1], 20, 60);
  });
  crustTrail(F, 222);

  // BACK
  const B = R.back; caseBase(B);
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(278, 18, 212, 134);
  for (let i = 0; i < 4; i++) { g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(286, 36 + i * 28, 196, 3); }
  g.fillStyle = "rgba(190,190,180,0.5)"; g.font = "bold 12px sans-serif"; g.fillText("+", 280, 30);
  g.font = "10px sans-serif"; g.fillText("DATE 11/09  LOT 24-F7", 330, 150);
  grime(B, 0.6); crustTrail(B, 440);

  // END +x (positive side): ribs and a dent crack
  const EP = R.endP; caseBase(EP);
  for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(EP[0] + 22 + i * 28, 20, 4, 126); }
  grime(EP, 0.6);
  // END -x: cracked
  const EN = R.endN; caseBase(EN);
  for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(EN[0] + 22 + i * 28, 20, 4, 126); }
  grime(EN, 0.6);
  g.strokeStyle = "#0a0a0a"; g.lineWidth = 3; g.lineJoin = "round"; g.beginPath();
  g.moveTo(EN[0] + 20, 330); g.lineTo(EN[0] + 48, 305); g.lineTo(EN[0] + 44, 282); g.lineTo(EN[0] + 78, 262); g.lineTo(EN[0] + 70, 240); g.stroke();
  g.strokeStyle = "rgba(210,225,215,0.5)"; g.lineWidth = 1; g.beginPath();
  g.moveTo(EN[0] + 22, 331); g.lineTo(EN[0] + 50, 306); g.lineTo(EN[0] + 46, 283); g.lineTo(EN[0] + 80, 263); g.stroke();

  // LID (top view; +z toward the bottom of the image)
  const L = R.lid, lw = L[2] - L[0], lh = L[3] - L[1];
  const lid = (x, z) => [L[0] + ((x + 0.124) / 0.248) * lw, L[1] + ((z + 0.079) / 0.158) * lh];
  g.fillStyle = "#2b2e30"; g.fillRect(L[0], L[1], lw, lh);
  clipRect(L, () => {
    g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(L[0] + 6, L[1] + 6, lw - 12, 2);
    g.fillRect(L[0] + 6, L[3] - 8, lw - 12, 2);
    // cap seats
    for (let i = 0; i < 6; i++) {
      const [px, py] = lid(-0.0925 + i * 0.037, -0.003);
      g.fillStyle = "rgba(0,0,0,0.45)"; g.beginPath(); g.arc(px, py, 14, 0, 7); g.fill();
      g.strokeStyle = "rgba(255,255,255,0.1)"; g.lineWidth = 1; g.stroke();
    }
    // missing cap -> dark open cell with acid ring (cap 2)
    let [hx, hy] = lid(-0.0185, -0.003);
    g.fillStyle = "#cfe0d2"; g.beginPath(); g.arc(hx, hy, 14, 0, 7); g.fill();
    g.fillStyle = "#050606"; g.beginPath(); g.arc(hx, hy, 9, 0, 7); g.fill();
    g.fillStyle = "rgba(180,170,120,0.8)"; g.beginPath(); g.arc(hx + 2, hy + 2, 3, 0, 7); g.fill();
    // polarity marks
    const [pxp, pyp] = lid(0.056, 0.058);
    g.strokeStyle = "#c33a2c"; g.lineWidth = 4; g.beginPath();
    g.moveTo(pxp - 7, pyp); g.lineTo(pxp + 7, pyp); g.moveTo(pxp, pyp - 7); g.lineTo(pxp, pyp + 7); g.stroke();
    const [pxn, pyn] = lid(-0.056, 0.058);
    g.strokeStyle = "#a8a8a0"; g.beginPath(); g.moveTo(pxn - 7, pyn); g.lineTo(pxn + 7, pyn); g.stroke();
    // white acid crust around terminals
    for (const tx of [-0.088, 0.088]) {
      const [cx, cy] = lid(tx, 0.05);
      const gr = g.createRadialGradient(cx, cy, 4, cx, cy, 28);
      gr.addColorStop(0, "rgba(214,236,224,0.95)"); gr.addColorStop(0.6, "rgba(190,220,205,0.5)"); gr.addColorStop(1, "rgba(190,220,205,0)");
      g.fillStyle = gr; g.fillRect(cx - 30, cy - 30, 60, 60);
    }
    speckle(L, 140, ["rgba(190,220,205,0.5)", "rgba(10,10,10,0.4)", "rgba(130,120,100,0.35)"], 1, 3);
    // dirt
    for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(120,100,70,0.08)"; g.beginPath(); g.arc(rr(L[0], L[2]), rr(L[1], L[3]), rr(10, 30), 0, 7); g.fill(); }
  });

  // swatches
  const sw = (i, base, speck, spk = 90) => {
    const r = swRect(i);
    g.fillStyle = base; g.fillRect(r[0] - 2, r[1] - 2, r[2] - r[0] + 4, r[3] - r[1] + 4);
    speckle([r[0], r[1], r[2], r[3]], spk, speck, 1, 3);
  };
  sw(SW.lead, "#7c7f82", ["rgba(60,62,64,0.5)", "rgba(190,195,198,0.5)", "rgba(210,236,224,0.35)"]);
  sw(SW.crust, "#cfe3d4", ["rgba(120,175,150,0.6)", "rgba(255,255,255,0.7)", "rgba(80,140,120,0.5)"], 140);
  sw(SW.red, "#8e2c24", ["rgba(40,10,10,0.5)", "rgba(190,90,70,0.4)"]);
  sw(SW.cable, "#151617", ["rgba(80,82,84,0.4)", "rgba(0,0,0,0.5)"]);
  sw(SW.copper, "#a5693a", ["rgba(60,130,100,0.8)", "rgba(220,150,90,0.6)", "rgba(40,90,70,0.7)"], 150);
  sw(SW.case, "#27292b", ["rgba(120,112,98,0.35)", "rgba(10,10,10,0.35)", "rgba(96,78,52,0.4)"], 220);
  sw(SW.handle, "#32363a", ["rgba(120,120,115,0.35)", "rgba(10,10,10,0.35)"], 160);
  sw(SW.cap, "#8e8a78", ["rgba(60,56,44,0.5)", "rgba(200,194,170,0.5)", "rgba(110,90,50,0.45)"], 120);
  sw(SW.clamp, "#55585a", ["rgba(30,32,34,0.5)", "rgba(180,190,190,0.4)", "rgba(190,230,210,0.5)"], 120);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- model ---------------------------------------------------------------
export default function make() {
  const tex = drawTexture();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.0 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.35 });

  const L = 0.26, W = 0.17, H = 0.175;      // case
  const lidY = H, lidH = 0.012, lidTop = H + lidH;
  const P = new Builder(); // plastic parts
  const M = new Builder(); // metal parts

  // case body (full height, label face etc.)
  P.box(0, H / 2, 0, L, H, W, { pz: R.front, nz: R.back, px: R.endP, nx: R.endN, py: swC(SW.case) });
  // foot flange, a bit proud of the body; reuse the bottom strip of each face
  P.box(0, 0.01, 0, L + 0.008, 0.02, W + 0.008, {
    pz: [0, 152, 256, 172], nz: [256, 152, 512, 172], px: [0, 337, 170, 357], nx: [170, 337, 340, 357], py: swC(SW.case),
  });
  // inset lid
  P.box(0, lidY + lidH / 2, 0, 0.248, lidH, 0.158, {
    py: R.lid, pz: swC(SW.case), nz: swC(SW.case), px: swC(SW.case), nx: swC(SW.case),
  });
  // carry handle at the back (two posts and a bar)
  const hy = lidTop;
  for (const sx of [-1, 1]) {
    P.box(sx * 0.06, hy + 0.012, -0.056, 0.014, 0.024, 0.016, { def: swC(SW.handle), py: swC(SW.handle), pz: null, nz: null }); // posts
  }
  P.box(0, hy + 0.030, -0.056, 0.134, 0.012, 0.018, { def: swC(SW.handle) }, true);

  // vent caps (row of six): cap 2 missing, cap 4 popped half out and tilted
  const capSide = swC(SW.cap);
  for (let i = 0; i < 6; i++) {
    if (i === 2) continue;
    const x = -0.0925 + i * 0.037;
    if (i === 4) {
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.42);
      P.tube([x - 0.004, lidTop + 0.0035, -0.003], 0.0135, 0.012, 0.009, 6, q, capSide, capSide, null, 0.2);
    } else {
      P.tube([x, lidTop, -0.003], 0.0138, 0.0124, 0.0085, 6, null, capSide, capSide, null, 0.3);
    }
  }

  // terminals: tapered lead posts with clamps; positive (+x) is the fatter one
  const tz = 0.05;
  M.tube([0.088, lidTop, tz], 0.0148, 0.0115, 0.024, 6, null, swC(SW.lead), swC(SW.crust), null);
  M.tube([-0.088, lidTop, tz], 0.0122, 0.0098, 0.024, 6, null, swC(SW.lead), swC(SW.crust), null);
  // clamps (crusty white-green on the positive, dark on the negative)
  M.box(0.088, lidTop + 0.012, tz, 0.030, 0.012, 0.030, { def: swC(SW.crust), py: swC(SW.crust) });
  M.box(-0.088, lidTop + 0.012, tz, 0.026, 0.012, 0.026, { def: swC(SW.clamp), py: swC(SW.clamp) });

  M.box(0.088, lidTop + 0.012, tz + 0.02, 0.012, 0.01, 0.012, { def: swC(SW.crust) });
  M.box(-0.088, lidTop + 0.012, tz + 0.019, 0.011, 0.009, 0.01, { def: swC(SW.clamp) });

  // negative cable stub: leaves the clamp toward -x, sags over the end, ends in frayed copper
  const up = new THREE.Vector3(0, 1, 0);
  const q1 = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(-1, -0.12, 0).normalize());
  const s1 = [-0.1, lidTop + 0.012, tz];
  const d1 = new THREE.Vector3(-1, -0.12, 0).normalize().multiplyScalar(0.055);
  P.tube(s1, 0.0075, 0.0075, 0.055, 6, q1, swC(SW.cable), null, null);
  const dir2 = new THREE.Vector3(-0.55, -1, 0).normalize();
  const q2 = new THREE.Quaternion().setFromUnitVectors(up, dir2);
  const s2 = [s1[0] + d1.x, s1[1] + d1.y, s1[2]];
  P.tube(s2, 0.0075, 0.0075, 0.065, 6, q2, swC(SW.cable), swC(SW.copper), null);

  const group = new THREE.Group();
  const mp = new THREE.Mesh(P.geometry(), plastic);
  const mm = new THREE.Mesh(M.geometry(), metal);
  mp.name = "case"; mm.name = "terminals";
  group.add(mp, mm);
  group.name = "car battery";
  return group;
}
