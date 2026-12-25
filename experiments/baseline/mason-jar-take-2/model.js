import * as THREE from "three";

// Baseline of experiments/scout/mason-jar-take-2. One 16-sided glass shell, one 16-sided band.
// The bottom, the dried film, the band's rim and the sunk lid are squares with the round cut out.

const SEG = 16;
const TEX = 512;
// atlas regions (canvas pixels)
const G = { x: 0, y: 0, w: 384, h: 224 };     // glass wrap
const B = { x: 0, y: 232, w: 256, h: 64 };    // band side wrap
const T = { x: 264, y: 232, w: 96, h: 96 };   // lid as first painted
const S = { x: 368, y: 232, w: 64, h: 64 };   // dried residue speckle
const GB = { x: 440, y: 232, w: 72, h: 72 };  // glass bottom, round
const RM = { x: 0, y: 340, w: 168, h: 168 };  // band's flat rim, from straight above
const LD = { x: 172, y: 340, w: 168, h: 168 };// sunk lid, from straight above
const FR = { x: 344, y: 340, w: 128, h: 128 };// dried film, round
const GH = 0.152;                              // glass height
// half widths of the squares, and radii (metres)
const HB = 0.039, HM = 0.040, HL = 0.0385, HF = 0.041;
const R_BAND = 0.0391, R_IN = 0.0325, R_LID = 0.0383, R_FILM = 0.0404;
const BY0 = 0.1465, BY1 = 0.1686, BT = 0.17, LY = 0.1662;

function rnd(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function uvIn(r, u, t) {
  u = Math.min(0.99, Math.max(0.01, u));
  t = Math.min(0.99, Math.max(0.01, t));
  return [(r.x + u * r.w) / TEX, 1 - (r.y + (1 - t) * r.h) / TEX];
}
function makeTexture() {
  const spots = [];
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const R = rnd(11);
  g.clearRect(0, 0, TEX, TEX);
  const yb = (y) => G.y + G.h * (1 - y / GH);
  const gx = (u) => G.x + G.w * u;

  // ---- glass: pale aqua, mostly clear
  g.fillStyle = "rgba(140,200,185,0.24)";
  g.fillRect(G.x, G.y, G.w, G.h);
  // thick glass at the base
  g.fillStyle = "rgba(150,205,190,0.55)";
  g.fillRect(G.x, yb(0.008), G.w, yb(0) - yb(0.008));
  // dusty film toward the base
  const gr = g.createLinearGradient(0, yb(0), 0, yb(0.05));
  gr.addColorStop(0, "rgba(95,80,50,0.35)");
  gr.addColorStop(1, "rgba(95,80,50,0)");
  g.fillStyle = gr;
  g.fillRect(G.x, yb(0.05), G.w, yb(0) - yb(0.05));
  // fine grime speckle
  for (let i = 0; i < 420; i++) {
    g.fillStyle = `rgba(${70 + R() * 40},${60 + R() * 30},40,${0.03 + R() * 0.09})`;
    const s = 1 + R() * 2.5;
    g.fillRect(G.x + R() * G.w, G.y + R() * G.h, s, s * (1 + R() * 3));
  }
  // old dried drips from the neck down one side
  g.fillStyle = "rgba(90,60,30,0.16)";
  for (let i = 0; i < 4; i++) g.fillRect(gx(0.62) + i * 8 + R() * 3, yb(0.13), 2.5, 40 + R() * 70);
  // thicker bands of glass: shoulder, neck ring
  g.fillStyle = "rgba(220,245,238,0.45)";
  g.fillRect(G.x, yb(0.1215), G.w, 3);
  g.fillRect(G.x, yb(0.1395), G.w, G.h * 0.006);
  g.fillStyle = "rgba(160,205,192,0.5)";
  g.fillRect(G.x, yb(0.1475), G.w, yb(0.1385) - yb(0.1475));
  // the neck's rim, seen once the band is off
  g.fillStyle = "rgba(220,245,238,0.6)";
  g.fillRect(G.x, G.y, G.w, 4);
  // mould seams at the sides
  g.fillStyle = "rgba(235,250,245,0.3)";
  g.fillRect(gx(0.25) - 0.7, G.y, 1.5, G.h);
  g.fillRect(gx(0.75) - 0.7, G.y, 1.5, G.h);
  // painted reflection strips (fake window glints), front-left
  const hl = (u, w, a, y0, y1) => {
    const gg = g.createLinearGradient(0, yb(y1), 0, yb(y0));
    gg.addColorStop(0, "rgba(255,255,255,0)");
    gg.addColorStop(0.15, `rgba(255,255,255,${a})`);
    gg.addColorStop(0.85, `rgba(255,255,255,${a})`);
    gg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gg;
    g.fillRect(gx(u), yb(y1), w, yb(y0) - yb(y1));
  };
  hl(0.40, 9, 0.42, 0.014, 0.112);
  hl(0.425, 3, 0.35, 0.016, 0.105);
  hl(0.40, 4, 0.3, 0.123, 0.135);
  hl(0.60, 2, 0.18, 0.02, 0.1);
  // a few scratches
  g.strokeStyle = "rgba(255,255,255,0.28)";
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const x = gx(0.45 + R() * 0.2), y = yb(0.03 + R() * 0.07);
    g.moveTo(x, y); g.lineTo(x + 6 + R() * 14, y + (R() - 0.5) * 8);
  }
  g.stroke();

  // ---- screw band side: ribbed zinc steel, rust at the foot
  g.fillStyle = "#a9aca6";
  g.fillRect(B.x, B.y, B.w, B.h);
  for (let i = 0; i < 72; i++) {
    g.fillStyle = i % 2 ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.26)";
    g.fillRect(B.x + (i * B.w) / 72, B.y + 8, B.w / 144 + 1, B.h - 14);
  }
  // smooth rolled bead at foot and a smooth flat at the top
  g.fillStyle = "#9b9e98";
  g.fillRect(B.x, B.y + B.h - 8, B.w, 8);
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.fillRect(B.x, B.y + B.h - 6, B.w, 2);
  g.fillStyle = "#b4b6b0";
  g.fillRect(B.x, B.y, B.w, 8);
  const rust = (reg, n, big, a) => {
    for (let i = 0; i < n; i++) {
      const x = reg.x + R() * reg.w, y = reg.y + R() * reg.h;
      const rr = big * (0.3 + R());
      if (reg === B) spots.push({ u: (x - B.x) / B.w, d: (y - B.y) / rr, rr });
      const gg = g.createRadialGradient(x, y, 0, x, y, rr);
      gg.addColorStop(0, `rgba(${125 + R() * 40},${58 + R() * 20},25,${a})`);
      gg.addColorStop(1, "rgba(120,60,25,0)");
      g.fillStyle = gg;
      g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
  };
  g.save();
  g.beginPath(); g.rect(B.x, B.y, B.w, B.h); g.clip();
  rust(B, 14, 10, 0.7);
  g.fillStyle = "rgba(95,48,22,0.4)";
  g.fillRect(B.x, B.y + B.h - 5, B.w, 5);
  g.restore();

  // ---- lid: silver, stamped rings, light rust
  g.fillStyle = "#bcbdb4";
  g.fillRect(T.x, T.y, T.w, T.h);
  const cx = T.x + T.w / 2, cy = T.y + T.h / 2, k = T.w / 0.07;
  g.strokeStyle = "rgba(70,70,64,0.65)"; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, 0.0265 * k, 0, 7); g.stroke();
  g.strokeStyle = "rgba(245,245,235,0.55)"; g.lineWidth = 1.5;
  g.beginPath(); g.arc(cx, cy, 0.0235 * k, 0, 7); g.stroke();
  g.strokeStyle = "rgba(80,80,74,0.35)"; g.lineWidth = 1;
  g.beginPath(); g.arc(cx, cy, 0.0135 * k, 0, 7); g.stroke();
  g.save();
  g.beginPath(); g.rect(T.x, T.y, T.w, T.h); g.clip();
  rust(T, 5, 9, 0.6);
  g.restore();

  // ---- dried residue
  g.fillStyle = "#3b2e1c";
  g.fillRect(S.x, S.y, S.w, S.h);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${60 + R() * 50},${45 + R() * 30},20,0.5)`;
    g.fillRect(S.x + R() * S.w, S.y + R() * S.h, 4, 4);
  }


  // ---- round pictures, painted from straight above (canvas down = +Z)
  const poly = (cx, cy, r, back) => {
    for (let i = 0; i <= SEG; i++) {
      const th = ((back ? SEG - i : i) / SEG) * Math.PI * 2 - Math.PI;
      const x = cx + r * Math.sin(th), y = cy + r * Math.cos(th);
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
  };
  const circle = (cx, cy, r) => { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, Math.PI * 2); };
  const mid = (reg) => [reg.x + reg.w / 2, reg.y + reg.h / 2];

  // glass bottom: the foot of the wrap, as the detailed floor showed it
  {
    const [x, y] = mid(GB), k = GB.w / (2 * HB);
    g.save(); g.beginPath(); poly(x, y, HB * k); g.clip();
    g.drawImage(c, G.x + G.w * 0.266, Math.floor(G.y + G.h * 0.98), G.w * 0.468, 1, GB.x, GB.y, GB.w, GB.h);
    g.restore();
  }
  // band's rim: one ring, its rust as round spots
  {
    const [x, y] = mid(RM), k = RM.w / (2 * HM);
    // painted over the whole square: the ring's own edges are mesh, so nothing is cut out here
    g.save();
    g.beginPath(); g.rect(RM.x, RM.y, RM.w, RM.h); g.clip();
    g.fillStyle = "#b4b6b0";
    g.fillRect(RM.x, RM.y, RM.w, RM.h);
    g.lineWidth = 0.0012 * k;
    g.strokeStyle = "rgba(255,255,250,0.2)"; g.beginPath(); poly(x, y, (R_BAND - 0.0008) * k); g.stroke();
    for (const s of spots) {
      if (s.d > 0.75) continue;
      // drawn out along the ring, as a patch on a narrow flat rim lies
      const th = s.u * Math.PI * 2 - Math.PI, m = 0.036;
      const along = (0.003 + s.rr * 0.0006) * k, across = (0.0026 + s.rr * 0.00015) * k;
      g.save();
      g.translate(x + m * Math.sin(th) * k, y + m * Math.cos(th) * k);
      g.rotate(-th);
      g.scale(along, across);
      const gg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gg.addColorStop(0, "rgba(145,70,28,0.75)");
      gg.addColorStop(0.5, "rgba(138,70,30,0.55)");
      gg.addColorStop(1, "rgba(120,60,25,0)");
      g.fillStyle = gg;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    g.restore();
  }
  // sunk lid; past the rim's hole it is painted as the short wall, which the rim's hole shows
  // on the far side just where a real wall would be
  {
    const [x, y] = mid(LD), k = LD.w / (2 * HL), side = 0.07 * k;
    g.save(); g.beginPath(); circle(x, y, R_LID * k); g.clip();
    g.fillStyle = "#bcbdb4";
    g.fillRect(LD.x, LD.y, LD.w, LD.h);
    g.drawImage(c, T.x, T.y, T.w, T.h, x - side / 2, y - side / 2, side, side);
    g.beginPath(); circle(x, y, R_LID * k); g.moveTo(x + R_IN * k, y); g.arc(x, y, R_IN * k, 0, Math.PI * 2, true);
    const wall = g.createLinearGradient(x, y - R_IN * k, x, y + R_IN * k);
    wall.addColorStop(0, "#90938c");
    wall.addColorStop(1, "#7e817a");
    g.fillStyle = wall;
    g.fill();
    g.strokeStyle = "rgba(60,58,50,0.4)"; g.lineWidth = 0.0009 * k;
    g.beginPath(); circle(x, y, R_IN * k); g.stroke();
    g.restore();
  }
  // dried film: the one colour the detailed disc showed
  {
    const d = g.getImageData(S.x + 31, S.y + 31, 2, 2).data;
    const avg = (n) => Math.round((d[n] + d[n + 4] + d[n + 8] + d[n + 12]) / 4);
    const [x, y] = mid(FR), k = FR.w / (2 * HF);
    g.fillStyle = `rgb(${avg(0)},${avg(1)},${avg(2)})`;
    g.beginPath(); circle(x, y, R_FILM * k); g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// geometry gathered as plain lists
const bag = () => ({ pos: [], nor: [], uv: [], idx: [] });
function vert(m, p, n, uv) {
  m.pos.push(...p); m.nor.push(...n); m.uv.push(...uv);
  return m.pos.length / 3 - 1;
}
// one band of SEG sides between two rings {r, y, n: [out, up]}
function ring(m, lo, hi, uvf) {
  const base = m.pos.length / 3;
  for (const q of [lo, hi]) {
    const l = Math.hypot(...q.n);
    for (let i = 0; i <= SEG; i++) {
      const th = (i / SEG) * Math.PI * 2 - Math.PI; // i = SEG/2 is the front (+Z)
      const s = Math.sin(th), co = Math.cos(th);
      vert(m, [q.r * s, q.y, q.r * co], [(q.n[0] / l) * s, q.n[1] / l, (q.n[0] / l) * co], uvf(q.y, i / SEG));
    }
  }
  for (let i = 0; i < SEG; i++) {
    const a = base + i, b = a + 1, c = a + SEG + 1, d = c + 1;
    m.idx.push(a, b, d, a, d, c);
  }
}
// a flat square at height y, its picture seen from straight above
function square(m, y, h, reg, up) {
  const k = [[-h, -h], [-h, h], [h, h], [h, -h]].map(([x, z]) => vert(m, [x, y, z], [0, up ? 1 : -1, 0], [
    (reg.x + (0.5 + x / (2 * h)) * reg.w) / TEX,
    1 - (reg.y + (0.5 + z / (2 * h)) * reg.h) / TEX,
  ]));
  if (up) m.idx.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  else m.idx.push(k[0], k[2], k[1], k[0], k[3], k[2]);
}
function mesh(name, m, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(m.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(m.nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(m.uv, 2));
  g.setIndex(m.idx);
  const o = new THREE.Mesh(g, mat);
  o.name = name;
  return o;
}

export default function make(step) {
  if (step === "under") return null;
  const tex = makeTexture();
  const group = new THREE.Group();
  group.name = "mason jar";

  // ---- glass: heel, straight wall, round shoulder, neck, lip and rim. Open mouth.
  const gm = bag();
  const gUV = (y, u) => uvIn(G, u, y / GH);
  // normals as the detailed profile had them
  const at = (r, y, a, b) => ({ r, y, n: [a, b] });
  const c106 = at(0.045, 0.106, 0.99, 0.14), c121 = at(0.0405, 0.1215, 0.91, 0.42),
    c132 = at(0.0345, 0.132, 0.98, 0.19), c138 = at(0.0366, 0.1385, 0.98, -0.16), top = at(0.0366, GH, 1, 0);
  ring(gm, at(0.039, 0, 0.67, -0.74), at(0.0447, 0.0055, 0.85, -0.52), gUV);
  ring(gm, at(0.0447, 0.0055, 1, -0.04), c106, gUV);
  ring(gm, c106, c121, gUV);
  ring(gm, c121, c132, gUV);
  ring(gm, c132, c138, gUV);
  ring(gm, c138, top, gUV);
  square(gm, 0, HB, GB, false);
  const glass = mesh("glass", gm, new THREE.MeshStandardMaterial({
    map: tex, transparent: true, roughness: 0.1, metalness: 0,
    side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.03,
  }));
  glass.renderOrder = 2;

  // ---- dried film on the floor
  const fm = bag();
  square(fm, 0.0068, HF, FR, true);
  const residue = mesh("residue", fm, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0, alphaTest: 0.5 }));
  residue.renderOrder = 1;

  // ---- screw band with its lid, one piece; two-sided, so it is whole when lifted off
  const bm = bag();
  const sUV = (y, u) => uvIn(B, u, (y - BY0) / (BY1 - BY0));
  ring(bm, at(R_BAND, BY0, 1, 0), at(R_BAND, BY1, 1, 0), sUV);
  // the rim is a real ring, rising a little to the hole: cut out, its edges were jagged
  {
    const b = bm.pos.length / 3;
    for (const [q, y] of [[R_BAND, BY1], [R_IN, BT]]) for (let i = 0; i < SEG; i++) {
      const th = (i / SEG) * Math.PI * 2 - Math.PI, s = Math.sin(th), co = Math.cos(th);
      vert(bm, [q * s, y, q * co], [0.2 * s, 0.98, 0.2 * co], [
        (RM.x + (0.5 + (q * s) / (2 * HM)) * RM.w) / TEX,
        1 - (RM.y + (0.5 + (q * co) / (2 * HM)) * RM.h) / TEX,
      ]);
    }
    for (let i = 0; i < SEG; i++) {
      const j = (i + 1) % SEG;
      bm.idx.push(b + i, b + j, b + SEG + j, b + i, b + SEG + j, b + SEG + i);
    }
  }
  square(bm, LY, HL, LD, true);
  const band = mesh("band and lid", bm, new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.55, metalness: 0.6, side: THREE.DoubleSide, alphaTest: 0.5,
  }));

  group.add(glass, residue, band);
  return group;
}
