import * as THREE from "three";
import { weather } from "/experiments/textures/kit/wear.js";

// The wine bottle (experiments/scout/wine-bottle) with its shape and texture layout untouched, painted by the kit.
export const steps = ["lowest"], ages = [0, 0.5, 1];

const H = 300; // mm
const SEG = 12;
const BORE = 17; // profile points from here on are the bore: they sample a plain dark strip
const WMM = 233; // perimeter of the 12-sided body in mm (texture width)

// Profile (radius, height) in mm, bottom centre going up.
const PROFILE = [
  [0, 13], [20, 8], [30, 0], [35, 1.5], [37.5, 6],      // punt, resting ring, heel
  [37.5, 160], [36.6, 180], [32, 200], [24, 218], [16, 232], [12.6, 244], // body, round shoulder
  [12.0, 266],                                           // neck
  [13.2, 266], [13.2, 287],                              // foil capsule step
  [15.6, 288], [15.6, 297], [13, 300],                   // lip bead
  [10.5, 300], [10, 290], [0, 288],                      // bore
];

function buildGeometry() {
  const pos = [], nor = [], uv = [], idx = [];
  const nSeg = PROFILE.length - 1;
  const segN = [];
  for (let j = 0; j < nSeg; j++) {
    const dr = PROFILE[j + 1][0] - PROFILE[j][0];
    const dy = PROFILE[j + 1][1] - PROFILE[j][1];
    const l = Math.hypot(dr, dy);
    segN.push([dy / l, -dr / l]);
  }
  const cosT = Math.cos((40 * Math.PI) / 180);
  const nAt = (j, end) => {
    const own = segN[j];
    const nb = segN[end === 0 ? j - 1 : j + 1];
    if (!nb) return own;
    if (own[0] * nb[0] + own[1] * nb[1] < cosT) return own;
    const r = own[0] + nb[0], y = own[1] + nb[1], l = Math.hypot(r, y);
    return [r / l, y / l];
  };
  const base = (j, k, end) => (j * (SEG + 1) + k) * 2 + end;
  for (let j = 0; j < nSeg; j++) {
    for (let k = 0; k <= SEG; k++) {
      const phi = Math.PI + (k / SEG) * Math.PI * 2; // front (+Z) lands at u = 0.5
      for (let e = 0; e < 2; e++) {
        const [r, y] = PROFILE[j + e];
        const [nr, ny] = nAt(j, e);
        pos.push((r * Math.sin(phi)) / 1000, y / 1000, (r * Math.cos(phi)) / 1000);
        nor.push(nr * Math.sin(phi), ny, nr * Math.cos(phi));
        uv.push(k / SEG, (j + e >= BORE ? 298.5 : y) / H);
      }
    }
    for (let k = 0; k < SEG; k++) {
      const a = base(j, k, 0), b = base(j, k, 1), c = base(j, k + 1, 0), d = base(j, k + 1, 1);
      if (PROFILE[j][0] > 0) idx.push(a, c, b);
      if (PROFILE[j + 1][0] > 0) idx.push(c, d, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

// ---------- The maker's marks, as the original draws them ----------
const N = 512, FRONT = WMM / 2, LW = 92, LH = 106, BW = 56, BH = 58, FOIL = 34, K = 6;   // K: dots a mm on the label art
function art(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w * K; c.height = h * K; const g = c.getContext("2d", { willReadFrequently: true }); g.scale(K, K); draw(g);
  const D = g.getImageData(0, 0, c.width, c.height).data, dot = 0.25;   // averaged over about one dot of the texture
  return (c0, x, y) => { let r = 0, gg = 0, b = 0, a = 0; for (const u of [-dot, 0, dot]) for (const v of [-dot, 0, dot]) { const i = 4 * (Math.min(h * K - 1, Math.max(0, Math.floor((y + v) * K))) * w * K + Math.min(w * K - 1, Math.max(0, Math.floor((x + u) * K)))), q = D[i + 3] / 255; r += D[i] * q; gg += D[i + 1] * q; b += D[i + 2] * q; a += q; }
    return [r, gg, b].map((v, n) => v / 9 + c0[n] * (1 - a / 9)); };
}
const front = () => art(LW, LH, (g) => {
  const txt = (s, y, size, colour, weight) => { g.fillStyle = colour; g.textAlign = "center"; g.font = `${weight} ${size}px Georgia, serif`; g.fillText(s, LW / 2, y); };
  g.fillStyle = "#5b1d24"; g.fillRect(4, 6.8, LW - 8, 1.2); g.fillRect(4, LH - 8.2, LW - 8, 1.2);
  txt("VALE DE MARLO", 22, 9, "#4a1a20", "bold"); g.strokeStyle = "#5b1d24"; g.lineWidth = 1;
  for (const r of [12, 9]) { g.beginPath(); g.arc(LW / 2, 46, r, 0, 7); g.stroke(); }
  g.fillStyle = "#7a5a22"; g.beginPath(); g.moveTo(LW / 2, 56); g.lineTo(LW / 2 + 6, 40); g.lineTo(LW / 2 - 6, 40); g.fill();
  txt("RESERVA", LH - 24, 6.5, "#4a1a20", "bold"); txt("2009", LH - 15, 6, "#5b1d24", "normal"); txt("750 ml", LH - 3.5, 3.4, "#5b1d24", "normal");
});
const back = () => art(BW, BH, (g) => {
  g.fillStyle = "#5b1d24"; for (let i = 0; i < 7; i++) g.fillRect(6, BH - 9.1 - i * 6, 14 + ((i * 7) % 5) * 6, 1.1);
  g.fillStyle = "#222"; for (let i = 0; i < 20; i++) g.fillRect(6 + i * 1.8, 5 + ((i * 5) % 3), 0.9, 7);
});
// The shine is part of the original's clean glass: soft pale streaks up the bottle.
const shine = (c, x, y) => {
  const h = H - y; let a = h > 200 && h < 264 && x > 100 && x < 104 ? 0.12 : 0;
  if (h > 30 && h < 160) for (const [x0, w, s] of [[40, 5, 0.22], [47, 2, 0.14], [194, 4, 0.16], [215, 2, 0.1]]) a += s * Math.max(0, 1 - Math.abs(x - x0) / w);
  return [170, 230, 190].map((v, n) => c[n] + (v - c[n]) * a);
};
// The foil was torn when the bottle was opened, so the tear is there at every age.
const foilTop = (x) => 284 + 3 * Math.sin(x / 9) + 2 * Math.sin(x / 3.7 + 1) - (x > 130 && x < 185 ? 15 * Math.sin(((x - 130) / 55) * Math.PI) : 0) + (x > 20 && x < 60 ? 9 * Math.sin(((x - 20) / 40) * Math.PI) : 0);

// ---------- The kit's patches, in mm: the glass unrolled with its join at the back, two paper labels and the foil ----------
const box = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]], LX = FRONT - LW / 2, LY = H - 148, BY = H - 128;
const patches = () => ({
  glass: { outline: box(WMM, H), wraps: true, material: "glass", colour: "#1f4a2e", coarse: 1, paint: shine, features: {
    foot: { line: [[0, H], [WMM, H]] }, shoulder: { line: [[60, 100], [175, 100]], r: 12 }, collar: { line: [[0, 34], [WMM, 34]] },
    label: { line: [[LX, LY + LH], [LX + LW, LY + LH]] }, body: { area: [[4, 160], [66, 160], [66, 285], [4, 285]] } } },
  front: { outline: box(LW, LH), material: "paper", colour: "#cfc3a0", coarse: 0.9, paint: front(), features: {
    low: { line: [[0, LH], [LW, LH]] }, right: { line: [[LW, 30], [LW, 78]] }, peel: { area: [[-9, LH + 9], [38, LH + 9], [24, LH - 9], [14, LH - 20], [5, LH - 31], [-9, LH - 46]] } } },
  back: { outline: box(BW, BH), material: "paper", colour: "#cfc3a0", coarse: 0.9, paint: back(), features: { corner: { at: [BW, BH] } } },
  foil: { outline: box(WMM, FOIL), material: "aluminium", colour: "#6a2222", coarse: 0.7, features: { rim: { line: [[0, FOIL], [WMM, FOIL]] }, torn: { line: Array.from({ length: 40 }, (_, i) => [(i / 39) * WMM, H - foilTop((i / 39) * WMM)]) } } },
});
// It lived outdoors: an empty bottle left standing in wet dirt. Mud took the foot, damp crept up the label and loosened its
// low corner, dust settled on the shoulder, and hands had already worn the foil.
const TIDE = ["#b5a279", "#a28d62", "#94805a", "#7d6846", "#6f5a3b"], DUST = ["#34462f", "#454c36", "#3b4531", "#51523c", "#5a5842"];
const story = [
  { cause: "outdoors", patch: "glass", from: "shoulder", reach: 30, colour: "#3a5640" },
  { cause: "aged", patch: ["front", "back"], from: "outline", share: 0.4 },
  { cause: "dried", patch: "glass", from: "foot", reach: 26, stuff: "mud" },
  { cause: "stood", patch: "front", from: "low", deep: 34, colour: TIDE },
  { cause: "stood", patch: "back", from: "corner", deep: 26, colour: TIDE },
  { cause: "crevice", patch: "glass", from: "label", reach: 6, as: "dirt", colour: DUST },
  { cause: "crevice", patch: "glass", from: "collar", reach: 6, as: "dirt", colour: DUST },
  { cause: "rubbed", patch: "front", on: "right", wide: 5, colour: "#3b4a2b" },
  { cause: "rubbed", patch: "foil", on: "torn", wide: 2, colour: "#a08a78" },
  { cause: "dragged", patch: "glass", on: "body", count: 10, long: 30 },
  { cause: "own", patch: "front", begins: 0.35, paint: (c, q, t) => {   // the damp corner let go: bare glass, with a rim of old glue
      const d = -t.far("peel")[0] - (1 - t.g) * 34 + (t.noise(q.x, q.y, 7) - 0.5) * 5, glue = t.mix(t.rgb("#44512f"), t.rgb("#57603c"), t.noise(q.x, q.y, 3));
      return t.mix(t.mix(c, glue, t.crisp(d)), t.rgb("#1d4129"), t.crisp(d - 7 - 4 * t.noise(q.x + 40, q.y, 9)));
    } },
];

const made = new Map();
function paintBottle(age) {
  if (made.has(age)) return made.get(age);
  const kit = weather(patches(), { age, seed: 11, lived: "outdoors", aged: 0.05, marks: story }, H / N);
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = N; const g = canvas.getContext("2d"), image = g.createImageData(N, N), P = image.data;
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const x = ((px + 0.5) / N) * WMM, y = ((py + 0.5) / N) * H, bx = x < WMM / 2 ? x + BW / 2 : x - WMM + BW / 2; let c;
    if (H - y > 297.5) c = [16, 40, 26];
    else if (y < FOIL && H - y < foilTop(x)) c = kit.at("foil", x, y);
    else if (x > LX && x < LX + LW && y > LY && y < LY + LH) c = kit.at("front", x - LX, y - LY);
    else if (bx > 0 && bx < BW && y > BY && y < BY + BH) c = kit.at("back", bx, y - BY);
    else c = kit.at("glass", x, y);
    const i = 4 * (py * N + px); P[i] = c[0]; P[i + 1] = c[1]; P[i + 2] = c[2]; P[i + 3] = 255;
  }
  g.putImageData(image, 0, 0);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0 });
  mat.userData = { asked: kit.asked, shrink: kit.shrink }; made.set(age, mat); return mat;
}

export default function make(step = "lowest", { age = 1, clean = false } = {}) {
  const group = new THREE.Group(); group.name = "wine bottle";
  const mesh = new THREE.Mesh(buildGeometry(), paintBottle(clean ? 0 : age)); mesh.name = "bottle"; group.add(mesh); return group;
}
