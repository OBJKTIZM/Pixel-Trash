import * as THREE from "three";

// Instant noodle cup, half-eaten-then-abandoned: paper lid peeled back, dried noodles showing.
// One 512 px atlas: cup wrap (top), lid print, noodle top, then small plain swatches.

const N = 14;               // sides around the cup
const H = 0.0925;           // rim top height
const R_LID = 0.0505;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

function drawBowl(g, cx, cy, s) {
  // steam
  g.strokeStyle = "#f6ead0"; g.lineWidth = 3 * s; g.lineCap = "round";
  for (let k = -1; k <= 1; k++) {
    g.beginPath();
    g.moveTo(cx + k * 14 * s, cy - 10 * s);
    g.bezierCurveTo(cx + k * 14 * s - 6 * s, cy - 22 * s, cx + k * 14 * s + 6 * s, cy - 30 * s, cx + k * 14 * s, cy - 40 * s);
    g.stroke();
  }
  // noodle heap
  g.strokeStyle = "#ffd75a"; g.lineWidth = 3.2 * s;
  for (let k = 0; k < 5; k++) {
    g.beginPath();
    g.moveTo(cx - 26 * s, cy + (k * 3 - 2) * s);
    g.bezierCurveTo(cx - 10 * s, cy - 14 * s + k * 2 * s, cx + 8 * s, cy + 6 * s, cx + 26 * s, cy + (k * 3 - 6) * s);
    g.stroke();
  }
  // bowl
  g.fillStyle = "#2a1410";
  g.beginPath();
  g.moveTo(cx - 32 * s, cy + 4 * s);
  g.lineTo(cx + 32 * s, cy + 4 * s);
  g.quadraticCurveTo(cx + 28 * s, cy + 28 * s, cx, cy + 30 * s);
  g.quadraticCurveTo(cx - 28 * s, cy + 28 * s, cx - 32 * s, cy + 4 * s);
  g.fill();
  g.fillStyle = "#e8a020";
  g.fillRect(cx - 26 * s, cy + 11 * s, 52 * s, 3 * s);
}

function drawTexture() {
  const cv = makeCanvas(512, 512);
  const g = cv.getContext("2d");
  const rand = rng(7);
  g.fillStyle = "#777"; g.fillRect(0, 0, 512, 512);

  // ---------- cup wrap: 512 x 200 ----------
  let grad = g.createLinearGradient(0, 0, 0, 200);
  grad.addColorStop(0, "#b8271a");
  grad.addColorStop(0.6, "#cf3a1c");
  grad.addColorStop(1, "#d9531c");
  g.fillStyle = grad; g.fillRect(0, 0, 512, 200);

  // diagonal stripes on the sides
  g.save();
  g.beginPath(); g.rect(0, 12, 512, 170); g.clip();
  g.fillStyle = "rgba(90,14,10,0.35)";
  for (let x = -200; x < 600; x += 26) {
    g.beginPath(); g.moveTo(x, 190); g.lineTo(x + 12, 190); g.lineTo(x + 112, 12); g.lineTo(x + 100, 12); g.fill();
  }
  g.restore();

  // cream rim
  g.fillStyle = "#e9dcbb"; g.fillRect(0, 0, 512, 13);
  g.fillStyle = "#7d1a10"; g.fillRect(0, 13, 512, 3);
  // dark foot
  g.fillStyle = "#3a2018"; g.fillRect(0, 184, 512, 16);
  g.fillStyle = "#f0c040"; g.fillRect(0, 180, 512, 4);

  // front panel (centered at u = 0.5, x = 256)
  g.fillStyle = "#f2b422";
  g.beginPath(); g.ellipse(256, 108, 74, 62, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#e88a1c";
  g.beginPath(); g.ellipse(256, 108, 64, 52, 0, 0, Math.PI * 2); g.fill();
  drawBowl(g, 256, 112, 1.25);
  g.font = "bold 46px Impact, 'Arial Black', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.lineWidth = 9; g.strokeStyle = "#3a0e08";
  g.strokeText("SLURP", 256, 40);
  g.fillStyle = "#fff0c8"; g.fillText("SLURP", 256, 40);
  g.font = "bold 14px 'Arial Black', sans-serif";
  g.fillStyle = "#ffe9a8"; g.fillText("HOT & SPICY NOODLES", 256, 168);

  // back panel: cream nutrition box (straddles the wrap seam)
  g.fillStyle = "#efe4c8";
  g.fillRect(-60, 44, 130, 112); g.fillRect(452, 44, 130, 112);
  g.fillStyle = "#4a2a20";
  for (let y = 54; y < 150; y += 9) {
    const w = 30 + rand() * 30;
    g.fillRect(-48, y, w, 3); g.fillRect(462, y, w, 3);
  }
  // barcode
  g.fillStyle = "#222";
  for (let x = 20; x < 62; x += 3) { if (rand() > 0.35) g.fillRect(x, 126, 2, 22); }

  // little chevrons between
  g.fillStyle = "rgba(255,230,160,0.55)";
  for (const cx0 of [130, 382]) {
    for (let k = 0; k < 3; k++) {
      g.beginPath(); g.moveTo(cx0 - 14, 60 + k * 30); g.lineTo(cx0, 76 + k * 30); g.lineTo(cx0 + 14, 60 + k * 30);
      g.lineTo(cx0 + 14, 68 + k * 30); g.lineTo(cx0, 84 + k * 30); g.lineTo(cx0 - 14, 68 + k * 30); g.fill();
    }
  }

  // wear on the cup: scuffed paper, grime, creases, a fill-line ring
  for (let k = 0; k < 26; k++) {
    g.fillStyle = `rgba(235,220,190,${0.12 + rand() * 0.25})`;
    g.beginPath();
    g.ellipse(rand() * 512, 14 + rand() * 170, 4 + rand() * 14, 1.5 + rand() * 4, rand() * 3, 0, 6.3); g.fill();
  }
  for (let k = 0; k < 16; k++) {
    g.fillStyle = `rgba(50,30,15,${0.10 + rand() * 0.2})`;
    g.beginPath();
    g.ellipse(rand() * 512, 40 + rand() * 160, 8 + rand() * 24, 5 + rand() * 12, rand() * 3, 0, 6.3); g.fill();
  }
  grad = g.createLinearGradient(0, 100, 0, 200);
  grad.addColorStop(0, "rgba(40,25,12,0)"); grad.addColorStop(1, "rgba(40,25,12,0.5)");
  g.fillStyle = grad; g.fillRect(0, 100, 512, 100);
  // sauce splash and crease
  g.fillStyle = "rgba(90,40,10,0.55)";
  g.beginPath(); g.ellipse(344, 30, 22, 9, 0.3, 0, 6.3); g.fill();
  g.beginPath(); g.ellipse(352, 60, 4, 14, 0.1, 0, 6.3); g.fill();
  g.strokeStyle = "rgba(255,235,200,0.5)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(440, 20); g.lineTo(450, 90); g.lineTo(438, 170); g.stroke();

  // ---------- lid print: square 0..256 x 200..456, disc centre (128,328) r 124 ----------
  const LX = 128, LY = 328, LR = 124;
  g.fillStyle = "#dcc9a0"; g.fillRect(0, 200, 256, 256);
  g.fillStyle = "#efe3c4";
  g.beginPath(); g.arc(LX, LY, LR, 0, 6.3); g.fill();
  g.strokeStyle = "#b8271a"; g.lineWidth = 14;
  g.beginPath(); g.arc(LX, LY, LR - 9, 0, 6.3); g.stroke();
  g.strokeStyle = "#f2b422"; g.lineWidth = 3;
  g.beginPath(); g.arc(LX, LY, LR - 22, 0, 6.3); g.stroke();
  // attached half (back, y < 298): red band with text
  g.fillStyle = "#b8271a"; g.fillRect(60, 252, 136, 34);
  g.font = "bold 22px 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#fff0c8"; g.fillText("SPICY BEEF", 128, 270);
  g.fillStyle = "#4a2a20"; g.font = "bold 11px Arial, sans-serif";
  g.fillText("ADD HOT WATER  3 MIN", 128, 232);
  // flap half (front, y > 298): bowl + peel arrow
  g.fillStyle = "#f2b422";
  g.beginPath(); g.ellipse(128, 366, 54, 36, 0, 0, 6.3); g.fill();
  drawBowl(g, 128, 368, 1.0);
  g.fillStyle = "#b8271a";
  g.beginPath(); g.moveTo(128, 446); g.lineTo(106, 418); g.lineTo(150, 418); g.fill();
  g.font = "bold 12px Arial, sans-serif"; g.fillStyle = "#4a2a20"; g.fillText("PEEL", 128, 406);
  // fill line + hole row
  g.strokeStyle = "rgba(60,40,30,0.5)"; g.lineWidth = 1.5; g.setLineDash([5, 4]);
  g.beginPath(); g.moveTo(14, 328); g.lineTo(242, 328); g.stroke(); g.setLineDash([]);
  // lid grime
  for (let k = 0; k < 22; k++) {
    g.fillStyle = `rgba(90,60,25,${0.08 + rand() * 0.2})`;
    g.beginPath(); g.ellipse(LX + (rand() - 0.5) * 220, LY + (rand() - 0.5) * 220, 4 + rand() * 18, 3 + rand() * 12, rand() * 3, 0, 6.3); g.fill();
  }
  g.fillStyle = "rgba(100,40,10,0.5)";
  g.beginPath(); g.ellipse(170, 360, 20, 14, 0.4, 0, 6.3); g.fill();
  g.strokeStyle = "rgba(255,255,255,0.4)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(40, 340); g.lineTo(90, 330); g.lineTo(110, 380); g.stroke();

  // ---------- noodles: square 256..512 x 200..456, disc centre (384,328) ----------
  const NX = 384, NY = 328;
  g.fillStyle = "#c9953a"; g.fillRect(256, 200, 256, 256);
  g.save();
  g.beginPath(); g.rect(256, 200, 256, 256); g.clip();
  const cols = ["#e8c46a", "#d9a94a", "#f0d88a", "#b8832c", "#e2b858", "#a9742a"];
  for (let k = 0; k < 150; k++) {
    g.strokeStyle = cols[(rand() * cols.length) | 0];
    g.lineWidth = 3 + rand() * 4;
    g.lineCap = "round";
    const rr = 20 + rand() * 100, a0 = rand() * 6.3, da = 0.8 + rand() * 1.8;
    g.beginPath();
    for (let t = 0; t <= 1.001; t += 0.1) {
      const a = a0 + da * t, r2 = rr + Math.sin(t * 12 + k) * 7;
      const x = NX + Math.cos(a) * r2, y = NY + Math.sin(a) * r2;
      if (t === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  // dark gaps
  g.fillStyle = "rgba(60,30,10,0.35)";
  for (let k = 0; k < 40; k++) { g.beginPath(); g.ellipse(NX + (rand() - 0.5) * 200, NY + (rand() - 0.5) * 200, 3 + rand() * 6, 2 + rand() * 4, rand() * 3, 0, 6.3); g.fill(); }
  // flecks: onion, carrot, egg, seasoning powder
  const fleck = ["#4f8a3a", "#d8601c", "#f3ecd0", "#7a2a14"];
  for (let k = 0; k < 90; k++) {
    g.fillStyle = fleck[(rand() * 4) | 0];
    const a = rand() * 6.3, r2 = rand() * 108;
    g.fillRect(NX + Math.cos(a) * r2, NY + Math.sin(a) * r2, 3 + rand() * 4, 3 + rand() * 4);
  }
  g.fillStyle = "rgba(150,40,12,0.3)";
  for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(NX + (rand() - 0.5) * 150, NY + (rand() - 0.5) * 150, 8 + rand() * 12, 5 + rand() * 8, rand() * 3, 0, 6.3); g.fill(); }
  // dust on top, dark rim
  g.fillStyle = "rgba(190,175,150,0.25)"; g.fillRect(256, 200, 256, 256);
  const rg = g.createRadialGradient(NX, NY, 70, NX, NY, 126);
  rg.addColorStop(0, "rgba(40,20,5,0)"); rg.addColorStop(1, "rgba(40,20,5,0.75)");
  g.fillStyle = rg; g.fillRect(256, 200, 256, 256);
  g.restore();

  // ---------- plain swatches: y 456..512 ----------
  // 0..128 foil/paper underside of the lid
  g.fillStyle = "#c4c2b8"; g.fillRect(0, 456, 128, 56);
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${rand() > 0.5 ? "255,255,255" : "80,70,50"},${0.1 + rand() * 0.2})`; g.fillRect(rand() * 128, 456 + rand() * 56, 2 + rand() * 16, 1 + rand() * 2); }
  g.fillStyle = "rgba(110,70,30,0.35)"; g.beginPath(); g.ellipse(64, 484, 30, 14, 0.3, 0, 6.3); g.fill();
  // 128..256 cup inside, rim top
  g.fillStyle = "#e4d8bc"; g.fillRect(128, 456, 128, 56);
  g.fillStyle = "rgba(120,80,30,0.3)"; g.beginPath(); g.ellipse(192, 484, 40, 16, 0, 0, 6.3); g.fill();
  // 256..384 cup bottom card
  g.fillStyle = "#8f7048"; g.fillRect(256, 456, 128, 56);
  for (let k = 0; k < 50; k++) { g.fillStyle = `rgba(40,25,10,${0.1 + rand() * 0.2})`; g.fillRect(256 + rand() * 128, 456 + rand() * 56, 2 + rand() * 8, 2 + rand() * 4); }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// swatch UVs (centre of each plain patch)
const SW = {
  foil: [64, 484],
  inner: [192, 484],
  bottom: [320, 484],
};
const uvPx = (x, y) => [x / 512, 1 - y / 512];

export default function make() {
  const pos = [], uv = [], idx = [];
  const seamPairs = [];

  const push = (p, t) => { pos.push(p[0], p[1], p[2]); uv.push(t[0], t[1]); return pos.length / 3 - 1; };

  // small crush on the cup: a dent on the right-front, slight oval
  function disp(i, y, r) {
    if (r === 0) return 0;
    const k = y / H;
    const di = ((i % N) - 9);
    const dent = -0.0042 * Math.exp(-(di * di) / 1.6) * Math.min(1, Math.max(0, (k - 0.35) / 0.5));
    const phi = -Math.PI + (2 * Math.PI * (i % N)) / N;
    const oval = 0.0012 * Math.cos(2 * phi + 0.6) * k;
    return dent + oval;
  }

  // a ring band around the axis
  function band(a, b, o = {}) {
    const rows = [a, b].map((p) => {
      const row = [];
      for (let i = 0; i <= N; i++) {
        const phi = -Math.PI + (2 * Math.PI * i) / N;
        const yj = o.yj ? o.yj(i, p) : 0;
        const y = p[1] + yj;
        const r = p[0] === 0 ? 0 : p[0] + disp(i, y, p[0]) + (o.rj ? o.rj(i, p) : 0);
        const x = r * Math.sin(phi), z = r * Math.cos(phi);
        row.push(push([x, y, z], o.uv(i, x, y, z)));
      }
      return row;
    });
    const [A, B] = rows;
    seamPairs.push([A[0], A[N]], [B[0], B[N]]);
    const center = b[0] === 0;
    for (let i = 0; i < N; i++) {
      let t;
      if (center) t = [[A[i], A[i + 1], B[i]]];
      else t = [[A[i], A[i + 1], B[i]], [A[i + 1], B[i + 1], B[i]]];
      for (const tri of t) o.flip ? idx.push(tri[0], tri[2], tri[1]) : idx.push(...tri);
    }
  }

  const wallV = (y) => 1 - Math.max(0, ((H - y) / H) * 196) / 512;
  const wallUV = (i, x, y) => [i / N, wallV(y)];
  const swatch = (s) => () => uvPx(s[0], s[1]);

  // ---------- cup ----------
  band([0.031, 0], [0, 0], { flip: true, uv: swatch(SW.bottom) });                 // bottom
  band([0.031, 0], [0.0465, 0.088], { uv: wallUV });                               // body
  band([0.0465, 0.088], [0.0500, H], { uv: wallUV });                             // rolled lip
  band([0.0500, H], [0.0455, H], { uv: swatch(SW.inner) });                        // rim top
  band([0.0455, H], [0.0430, 0.0735], { uv: swatch(SW.inner) });                  // inner wall

  // ---------- noodle surface ----------
  const nUV = (i, x, y, z) => uvPx(384 + (x / 0.0435) * 124, 328 + (z / 0.0435) * 124);
  const lump = (i, p) => (p[1] > 0.075 ? Math.sin(i * 2.3 + p[1] * 400) * 0.0025 + (i % 3) * 0.0007 : 0);
  band([0.0430, 0.0735], [0.0270, 0.0795], { uv: nUV, yj: lump });
  band([0.0270, 0.0795], [0, 0.0830], { uv: nUV, yj: (i, p) => (p[0] === 0 ? 0.0010 : lump(i, p)) });

  // ---------- lid ----------
  const YL = H + 0.001;
  const lidUV = (x, z) => uvPx(128 + (x / R_LID) * 124, 328 + (z / R_LID) * 124);
  const wAt = (z) => Math.sqrt(Math.max(0, R_LID * R_LID - z * z));

  // build a strip of rows [{L:[x,y,z], R:[...], uvL, uvR}], top faces up, optional reverse
  function strip(rows, reverse) {
    const ids = rows.map((r) => {
      const l = push(r.L, r.uvL);
      const rr = (r.L[0] === r.R[0] && r.L[2] === r.R[2]) ? l : push(r.R, r.uvR);
      return [l, rr];
    });
    for (let k = 0; k < ids.length - 1; k++) {
      const [l0, r0] = ids[k], [l1, r1] = ids[k + 1];
      let tris;
      if (l0 === r0) tris = [[l0, l1, r1]];
      else if (l1 === r1) tris = [[l0, l1, r0]];
      else tris = [[l0, l1, r0], [r0, l1, r1]];
      for (const t of tris) reverse ? idx.push(t[0], t[2], t[1]) : idx.push(...t);
    }
  }

  // attached half, stuck to the rim (back)
  {
    const zs = [-R_LID, -0.041, -0.022, 0.0];
    strip(zs.map((z) => {
      const w = wAt(z);
      return { L: [-w, YL, z], R: [w, YL, z], uvL: lidUV(-w, z), uvR: lidUV(w, z) };
    }), false);
  }

  // peeled flap: curls up and back from the tear line
  {
    const zs = [0.0, 0.018, 0.034, 0.045, R_LID];
    const hinge = 0.0;
    const total = R_LID - hinge;
    let pz = hinge, py = YL, prevS = 0;
    const rowsTop = [], rowsUnder = [];
    zs.forEach((z, k) => {
      const s = z - hinge;
      const thMid = ((55 + 105 * ((s + prevS) / 2 / total)) * Math.PI) / 180;
      const th = ((55 + 105 * (s / total)) * Math.PI) / 180;
      pz += (s - prevS) * Math.cos(thMid);
      py += (s - prevS) * Math.sin(thMid);
      prevS = s;
      let w = wAt(z);
      if (k === 2) w *= 0.93;                       // torn, uneven edge
      if (k === 3) w *= 0.86;
      const nz = -Math.sin(th), ny = Math.cos(th);  // print side normal
      const roll = 0.17 * w;
      const L = [-w, py - ny * roll * 0 + ny * (-roll), pz + nz * (-roll)];
      const Rr = [w, py + ny * roll, pz + nz * roll];
      rowsTop.push({ L, R: Rr, uvL: lidUV(-wAt(z), z), uvR: lidUV(wAt(z), z) });
      rowsUnder.push({ L, R: Rr, uvL: uvPx(...SW.foil), uvR: uvPx(...SW.foil) });
    });
    strip(rowsTop, false);
    strip(rowsUnder, true);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // weld normals across the wrap seam
  const nrm = geo.getAttribute("normal");
  for (const [p, q] of seamPairs) {
    const x = nrm.getX(p) + nrm.getX(q), y = nrm.getY(p) + nrm.getY(q), z = nrm.getZ(p) + nrm.getZ(q);
    const l = Math.hypot(x, y, z) || 1;
    nrm.setXYZ(p, x / l, y / l, z / l);
    nrm.setXYZ(q, x / l, y / l, z / l);
  }

  const mat = new THREE.MeshStandardMaterial({ map: drawTexture(), roughness: 0.85, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "instant-noodle-cup";
  const group = new THREE.Group();
  group.name = "instant-noodle-cup";
  group.add(mesh);
  return group;
}
