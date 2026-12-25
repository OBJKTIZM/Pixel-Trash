import * as THREE from "three";

// Bicycle, built at four steps from one description. Metres, Y up, front +Z, the drive on its right (-X).
// It stands on its kickstand, leaning to its left, with the bars a little turned.
//
// Bars are "gutters": a 3-sided tube with one side left out and two-sided faces, 4 triangles with a whole tube's outline.
// Flat things (spokes, chain, rear stays, wire panels) are cut-outs on flat faces.

const V = THREE.Vector3, P = (x, y, z) => new V(x, y, z);
export const steps = ["far", "lowest", "one up", "two up"];
const LEVEL = { far: -1, lowest: 0, "one up": 1, "two up": 2 };

// ================================================================ the one description
const LEAN = -0.2, STEER = 0.3;
const TIRE = 0.345, HALF = 0.019;                         // tire radius, half its width
const BB = P(0, 0.285, -0.03), RA = P(0, TIRE, -0.51), FA = P(0, TIRE, 0.6);   // bottom bracket, rear and front axle
const seatDir = P(0, Math.sin(1.274), -Math.cos(1.274)), headDir = P(0, Math.sin(1.239), -Math.cos(1.239));
const along = (p, d, t) => p.clone().addScaledVector(d, t);
const SEAT = along(BB, seatDir, 0.54), STAY = along(BB, seatDir, 0.47), POST = along(BB, seatDir, 0.75);
const HEAD0 = P(0, 0.7, 0.44), HEAD1 = along(HEAD0, headDir, 0.152), QUILL = along(HEAD0, headDir, 0.225), CLAMP = QUILL.clone().add(P(0, 0.012, 0.035));
const CRANK = { a: -0.35, r: 0.17, tilt: 0.022 };
const crankEnd = (s) => P(s * 0.092, BB.y - s * Math.sin(CRANK.a) * CRANK.r, BB.z - s * Math.cos(CRANK.a) * CRANK.r);   // s -1: the right one, forward
const BAR = (s) => ({ bend: P(s * 0.16, CLAMP.y, CLAMP.z), grip: P(s * 0.29, CLAMP.y + 0.012, CLAMP.z - 0.105), end: P(s * 0.315, CLAMP.y - 0.022, CLAMP.z - 0.22) });
// Half outlines of the saddle, nose to tail: x, z, underside height. The waist (second) is left out at the lowest step.
const SADDLE = [[0.021, 0.15, 0.022], [0.04, 0.045, 0.016], [0.09, -0.055, 0.0], [0.056, -0.142, 0.002]];
const BASKET = { y0: 0.775, y1: 0.955, z0: 0.45, z1: 0.7, x: 0.17 };
const RACK = { y: 0.752, z0: -0.71, z1: -0.27, x: 0.06 };

// ================================================================ texture
const S = 1024;
const R = {
  wheel: [0, 0, 512, 512], tread: [0, 512, 512, 48], top: [0, 564, 512, 40], down: [0, 606, 512, 40], seat: [0, 648, 512, 40],
  head: [0, 690, 256, 40], fork: [256, 690, 256, 40], stay: [0, 732, 256, 40], steel: [256, 732, 256, 40], bars: [0, 774, 512, 40],
  black: [0, 816, 128, 64], chrome: [128, 816, 128, 64], crank: [256, 816, 200, 52], drive: [512, 0, 512, 164], tri: [512, 166, 280, 264],
  wall: [800, 166, 224, 110], floor: [800, 278, 224, 170], rack: [512, 432, 256, 76], vee: [800, 450, 200, 190], mud: [512, 512, 272, 52],
  saddle: [512, 568, 272, 176], skirt: [512, 746, 272, 44], red: [512, 792, 64, 48], wire: [580, 792, 200, 40], rim: [512, 842, 128, 40],
  farBody: [800, 644, 224, 180], farFront: [800, 828, 124, 164],   // the far step's two side pictures, 160 px a metre
};
const WHEEL_PX = 256 / 0.36, DRIVE_PX = 512 / 0.75, TRI_PX = 530, CRANK_PX = 800;
const driveAt = (z, y) => [(z + 0.56) * DRIVE_PX, (0.4 - y) * DRIVE_PX];
const triAt = (z, y) => [(z + 0.55) * TRI_PX, (0.765 - y) * TRI_PX];
const FAR_PX = 160, FAR = { farBody: [-0.87, 1.075], farFront: [0.235, 0.98] };   // z of the left edge, y of the top one
const farAt = (k, z, y) => [4 + (z - FAR[k][0]) * FAR_PX, 4 + (FAR[k][1] - y) * FAR_PX];

const hash = (x, y, s) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const noise = (x, y, s) => {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), e = hash(x0 + 1, y0 + 1, s);
  return (a + (b - a) * sx) * (1 - sy) + (c + (e - c) * sx) * sy;
};
const fbm = (x, y, s, sc) => noise(x / sc, y / sc, s) * 0.55 + noise((x / sc) * 2.3, (y / sc) * 2.3, s + 11) * 0.3 + noise((x / sc) * 5, (y / sc) * 5, s + 23) * 0.15;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const INK = { teal: "#128f80", rubber: "#25262a", chrome: "#a9afb3", steel: "#8d9296", leather: "#b56a2c", black: "#1d1e21", wire: "#9aa1a5", red: "#d3161c" };

// Pass one: each part's colour as it left the shop. `col` holds colour everywhere, gaps included; `cut` is white where there is something.
function cleanColours(col, cut, worn) {
  const fill = (k, ink, solid = true) => { col.fillStyle = ink; col.fillRect(...R[k]); if (solid) { cut.fillStyle = "#fff"; cut.fillRect(...R[k]); } };
  const both = (k, fn, ink) => { for (const c of [col, cut]) { c.save(); c.beginPath(); c.rect(...R[k]); c.clip(); c.translate(R[k][0], R[k][1]); c.strokeStyle = c.fillStyle = c === cut ? "#fff" : ink; fn(c); c.restore(); } };
  const line = (k, ink, w, ...pts) => both(k, (c) => { c.lineWidth = w; c.lineJoin = "round"; c.lineCap = "butt"; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); }, ink);
  const ring = (k, ink, x, y, r0, r1) => both(k, (c) => { c.beginPath(); c.arc(x, y, r1, 0, 7); if (r0) c.arc(x, y, r0, 0, 7, true); c.fill(); }, ink);
  const band = (k, a, b, ink) => { const [x, y, w, h] = R[k]; col.fillStyle = ink; col.fillRect(x + a * w, y, (b - a) * w, h); };
  // Tubes: a soft light along the ridge, dark at the two edges
  const tube = (k, ink) => {
    fill(k, ink);
    const [x, y, w, h] = R[k], g = col.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "rgba(0,0,0,.28)"); g.addColorStop(0.38, "rgba(255,255,255,.12)"); g.addColorStop(0.5, "rgba(255,255,255,.2)"); g.addColorStop(0.62, "rgba(255,255,255,.12)"); g.addColorStop(1, "rgba(0,0,0,.28)");
    return () => { col.fillStyle = g; col.fillRect(x, y, w, h); };
  };
  const dark = "rgba(10,14,14,.6)";

  // Wheel: tire, bead line, rim, spokes, hub
  col.fillStyle = INK.rubber; col.fillRect(...R.wheel);
  col.fillStyle = INK.chrome; col.beginPath(); col.arc(256, 256, 0.3 * WHEEL_PX, 0, 7); col.fill();
  ring("wheel", INK.rubber, 256, 256, 0.3 * WHEEL_PX, TIRE * WHEEL_PX);
  ring("wheel", "#3d3f44", 256, 256, 0.32 * WHEEL_PX, 0.332 * WHEEL_PX);
  ring("wheel", "#141416", 256, 256, 0.298 * WHEEL_PX, 0.303 * WHEEL_PX);
  ring("wheel", INK.chrome, 256, 256, 0.279 * WHEEL_PX, 0.298 * WHEEL_PX);
  ring("wheel", "#d5dadd", 256, 256, 0.287 * WHEEL_PX, 0.291 * WHEEL_PX);
  for (let i = 0; i < 10; i++) {
    if (worn && i === 7) continue;
    const a = (i / 10) * 2 * Math.PI, t = a + (i % 2 ? 0.42 : -0.42), at = (r, q) => [256 + Math.cos(q) * r * WHEEL_PX, 256 + Math.sin(q) * r * WHEEL_PX];
    line("wheel", "#bcc2c5", 4, at(0.026, a), at(0.284, t));
  }
  ring("wheel", INK.chrome, 256, 256, 0, 0.033 * WHEEL_PX); ring("wheel", INK.steel, 256, 256, 0, 0.017 * WHEEL_PX); ring("wheel", "#303236", 256, 256, 0, 0.007 * WHEEL_PX);
  // Tread: one piece is 128 px long; blocks in two rows
  fill("tread", INK.rubber); col.fillStyle = "#131315";
  for (let x = 0; x < 512; x += 16) { col.fillRect(x, 512, 5, 20); col.fillRect(x + 8, 540, 5, 20); }
  col.fillRect(0, 534, 512, 3);

  // Bars
  let shade = tube("top", INK.teal); band("top", 0.3, 0.7, "#0f7d70"); band("top", 0.3, 0.31, "#e9dfc2"); band("top", 0.69, 0.7, "#e9dfc2"); shade();
  shade = tube("down", INK.teal); band("down", 0.42, 0.74, "#e9dfc2"); shade();
  shade = tube("seat", INK.teal); band("seat", 0.727, 1, INK.chrome); band("seat", 0.7, 0.727, INK.steel); band("seat", 0.695, 0.7, dark); band("seat", 0.727, 0.732, dark); shade();
  shade = tube("head", INK.teal); band("head", 0.6, 1, INK.chrome); band("head", 0, 0.08, INK.steel); band("head", 0.52, 0.62, INK.steel); for (const t of [0.08, 0.51, 0.62]) band("head", t, t + 0.012, dark); shade();
  shade = tube("fork", INK.teal); band("fork", 0, 0.06, INK.chrome); shade();
  tube("stay", INK.teal)(); tube("steel", INK.steel)(); tube("wire", INK.wire)(); fill("rim", "#7d8488");
  shade = tube("bars", INK.chrome); for (const s of [0, 1]) { band("bars", s ? 0.86 : 0, s ? 1 : 0.14, INK.black); for (let i = 0; i < 8; i++) { const t = 0.012 + i * 0.016; band("bars", s ? 1 - t - 0.005 : t, s ? 1 - t : t + 0.005, "#3a3b40"); } } shade();
  fill("black", INK.black); col.strokeStyle = "#3c3e43"; col.lineWidth = 6; col.strokeRect(10, 826, 108, 44);
  fill("chrome", INK.chrome); fill("red", INK.red); col.strokeStyle = "#ff5a52"; col.lineWidth = 2; for (let i = 0; i < 4; i++) col.strokeRect(516 + i * 15, 797, 12, 38);

  // Crank and pedal, seen from the side
  fill("crank", INK.steel, false); const ck = 0.03 * CRANK_PX, ce = ck + CRANK.r * CRANK_PX;
  line("crank", INK.steel, 17, [ck - 10, 26], [ce + 6, 26]); line("crank", "#b9bec1", 4, [ck, 23], [ce, 23]);
  both("crank", (c) => { c.translate(ce, 26); c.rotate(CRANK.a); c.fillRect(-36, -10, 72, 20); }, INK.black);
  col.save(); col.translate(256 + ce, 842); col.rotate(CRANK.a); col.fillStyle = "#44464b"; col.fillRect(-30, -5, 60, 3); col.fillRect(-30, 3, 60, 3); col.restore();
  // Drive: chainring with five windows, cog, chain
  fill("drive", INK.steel, false);
  const [bx, by] = driveAt(BB.z, BB.y), [rx, ry] = driveAt(RA.z, RA.y), rr = 0.088 * DRIVE_PX, rc = 0.039 * DRIVE_PX;
  ring("drive", "#a9aeb1", bx, by, rr * 0.72, rr); ring("drive", "#a9aeb1", bx, by, 0, rr * 0.34);
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3; line("drive", "#a9aeb1", 12, [bx, by], [bx + Math.cos(a) * rr * 0.8, by + Math.sin(a) * rr * 0.8]); }
  ring("drive", "#a9aeb1", rx, ry, 0, rc);
  const chain = [[bx, by - rr - 1], [rx, ry - rc - 1]], slack = [[bx, by + rr + 1], [(bx + rx) / 2, by + rr * 0.93], [rx, ry + rc + 1]];
  for (const run of [chain, slack]) { line("drive", "#5d6266", 9, ...run); col.setLineDash([4, 5]); col.save(); col.translate(512, 0); col.strokeStyle = "#a5abaf"; col.lineWidth = 4; col.beginPath(); run.forEach((p, i) => (i ? col.lineTo(...p) : col.moveTo(...p))); col.stroke(); col.restore(); col.setLineDash([]); }
  // Rear stays, both in one plane
  fill("tri", INK.teal, false);
  const tb = triAt(BB.z, BB.y), ts = triAt(STAY.z, STAY.y), tr = triAt(RA.z, RA.y);
  line("tri", INK.teal, 10, tb, tr); line("tri", INK.teal, 9, ts, tr); line("tri", "#3fb3a4", 3, [tb[0], tb[1] - 2], [tr[0], tr[1] - 2]); line("tri", "#3fb3a4", 2.5, ts, tr); ring("tri", INK.steel, ...tr, 0, 11);
  // Wire panels
  const grid = (k, nx, ny, edge) => {
    fill(k, INK.wire, false); const [, , w, h] = R[k];
    for (let i = 1; i < nx; i++) line(k, INK.wire, 4, [(i / nx) * w, 0], [(i / nx) * w, h]);
    for (let i = 1; i < ny; i++) line(k, INK.wire, 4, [0, (i / ny) * h], [w, (i / ny) * h]);
    for (const [a, b] of [[[0, 0], [w, 0]], [[w, 0], [w, h]], [[w, h], [0, h]], [[0, h], [0, 0]]]) line(k, "#aeb4b7", edge * 2, a, b);
  };
  grid("wall", 7, 3, 5); grid("floor", 7, 5, 4); grid("rack", 6, 3, 5);
  fill("vee", INK.wire, false); line("vee", INK.wire, 7, [6, 0], [104, 190]); line("vee", INK.wire, 7, [194, 0], [106, 190]);
  // Mudguard, tail at the left
  fill("mud", INK.teal); band("mud", 0, 0.012, dark); col.fillStyle = "rgba(255,255,255,.16)"; col.fillRect(512, 532, 272, 12);
  col.fillStyle = INK.red; col.fillRect(536, 526, 30, 24); col.strokeStyle = INK.chrome; col.lineWidth = 3; col.strokeRect(536, 526, 30, 24);
  // Saddle: top (nose at the left) and side, with a stitched line and rivets
  fill("saddle", INK.leather); fill("skirt", "#9a5522"); col.fillStyle = "#c98142"; col.fillRect(512, 746, 272, 5); col.fillStyle = "#5e3213"; col.fillRect(512, 780, 272, 10);
  const g = col.createRadialGradient(700, 656, 10, 700, 656, 130); g.addColorStop(0, "rgba(255,190,120,.35)"); g.addColorStop(1, "rgba(80,35,5,.12)"); col.fillStyle = g; col.fillRect(...R.saddle);
  col.fillStyle = INK.chrome; for (const y of [625, 647, 665, 687]) { col.beginPath(); col.arc(770, y, 4, 0, 7); col.fill(); }

  // The far step's side pictures, drawn simpler and not shrunk: no spokes, no chain links, and nothing under 24 mm (about a pixel at 30 m).
  // Each line's colour is laid down three times as wide first, so the gaps beside it don't tint it from far away.
  const stroke = (k, ink, mm, ...pts) => {
    const q = pts.map((p) => farAt(k, p.z, p.y)), w = (mm / 1000) * FAR_PX;
    col.save(); col.beginPath(); col.rect(...R[k]); col.clip(); col.strokeStyle = ink; col.lineWidth = w * 3; col.beginPath(); q.forEach(([x, y], i) => col[i ? "lineTo" : "moveTo"](x + R[k][0], y + R[k][1])); col.stroke(); col.restore();
    return () => line(k, ink, w, ...q);
  };
  const hoop = (k, ink, [x, y], r0, r1) => both(k, (c) => { c.lineWidth = (r1 - r0) * FAR_PX; c.beginPath(); c.arc(x, y, ((r0 + r1) / 2) * FAR_PX, 0, 7); c.stroke(); }, ink);
  const farWheel = (k, a) => { const c = farAt(k, a.z, a.y); hoop(k, INK.chrome, c, 0.272, 0.3); hoop(k, INK.rubber, c, 0.297, TIRE); ring(k, INK.chrome, ...c, 0, 0.036 * FAR_PX); };
  fill("farBody", INK.rubber, false); fill("farFront", INK.rubber, false);
  const teal = "#17a190";   // lighter than the tubes, which catch light along their tops where a flat picture can't
  const low = BB.clone().add(P(0, 0.03, 0)), pedal = (s) => crankEnd(s).setX(0), tail = P(0, POST.y + 0.03, POST.z - 0.15), nose = P(0, POST.y + 0.035, POST.z + 0.135);
  const lines = [["farBody", INK.steel, 26, RA, BB], ["farBody", teal, 27, BB, RA, STAY], ["farBody", teal, 40, low, along(HEAD0, headDir, 0.03)], ["farBody", teal, 34, SEAT, along(HEAD0, headDir, 0.125)],
    ["farBody", teal, 36, BB, SEAT], ["farBody", INK.chrome, 30, SEAT, POST], ["farBody", INK.steel, 26, pedal(-1), pedal(1)], ["farBody", INK.leather, 48, tail, nose],
    ["farFront", teal, 34, FA, HEAD0], ["farFront", teal, 46, HEAD0, HEAD1], ["farFront", INK.chrome, 34, HEAD1, CLAMP]].map((l) => stroke(...l));
  farWheel("farBody", RA); farWheel("farFront", FA); lines.forEach((f) => f());
  ring("farBody", INK.steel, ...farAt("farBody", BB.z, BB.y), 0, 0.075 * FAR_PX);
  for (const s of [-1, 1]) { const e = pedal(s); line("farBody", INK.black, 6, farAt("farBody", e.z - 0.05, e.y), farAt("farBody", e.z + 0.05, e.y)); }
}

// Pass two: age. Each patch: region, its middle and half size (0 to 1 of the region), what it is, how heavy.
function wear(col) {
  const patches = [
    ["top", 0, 0.5, 0.16, 1, "rust"], ["top", 1, 0.5, 0.12, 1, "rust"], ["down", 0, 0.5, 0.26, 1.2, "rust"], ["down", 0.99, 0.5, 0.12, 1, "rust"],
    ["seat", 0, 0.5, 0.2, 1.2, "rust"], ["seat", 0.7, 0.5, 0.1, 1, "rust"], ["head", 0.04, 0.5, 0.22, 1.2, "rust"], ["head", 0.56, 0.5, 0.12, 0.8, "rust"],
    ["fork", 0, 0.5, 0.28, 1.2, "rust"], ["fork", 0.95, 0.5, 0.2, 1, "rust"], ["stay", 0.95, 0.5, 0.35, 1, "rust"], ["tri", 0.08, 0.86, 0.3, 0.32, "rust"], ["tri", 0.95, 0.95, 0.2, 0.25, "rust"],
    ["steel", 0.5, 0.5, 0.6, 1, "rust"], ["crank", 0.25, 0.5, 0.45, 1, "rust"], ["drive", 0.7, 0.45, 0.25, 0.8, "rust"], ["drive", 0.05, 0.3, 0.2, 0.5, "rust"], ["drive", 0.35, 0.6, 0.4, 0.5, "rust"],
    ["bars", 0.2, 0.5, 0.06, 0.8, "rust"], ["bars", 0.5, 0.5, 0.05, 0.9, "rust"], ["wall", 0.4, 1.05, 0.9, 0.75, "rust"], ["wall", 0.95, 0.1, 0.25, 0.4, "rust"], ["floor", 0.5, 0.5, 0.8, 0.9, "rust"],
    ["rack", 0, 0.5, 0.5, 1, "rust"], ["rack", 1, 0.6, 0.2, 0.7, "rust"], ["vee", 0.5, 1, 0.5, 0.5, "rust"], ["wire", 0, 0.5, 0.6, 1, "rust"],
    ["mud", 0.02, 0.5, 0.2, 1.2, "mud"], ["mud", 0.75, 0.2, 0.14, 0.6, "rust"], ["saddle", 0.2, 0.42, 0.2, 0.3, "split"], ["saddle", 0.8, 0.28, 0.12, 0.2, "split"], 
    ["wheel", 0.6, 0.97, 0.34, 0.13, "mud"], ["wheel", 0.5, 0.5, 0.045, 0.045, "rust"], ["wheel", 0.8, 0.27, 0.14, 0.14, "rust"], ["wheel", 0.13, 0.62, 0.1, 0.14, "rust"], ["tread", 0.3, 0.5, 0.22, 0.8, "mud"],
    ["farBody", 0.63, 0.72, 0.13, 0.17, "rust"], ["farBody", 0.62, 0.22, 0.06, 0.16, "rust"], ["farBody", 0.95, 0.27, 0.09, 0.14, "rust"], ["farBody", 0.27, 0.7, 0.1, 0.12, "rust"], ["farFront", 0.33, 0.3, 0.16, 0.13, "rust"], ["farFront", 0.51, 0.63, 0.09, 0.08, "rust"],
  ];
  for (const [k, cx, cy, rx, ry, what] of patches) {
    const [x0, y0, w, h] = R[k], img = col.getImageData(x0, y0, w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const q = Math.hypot((x / w - cx) / rx, (y / h - cy) / ry); if (q > 1.4) continue;
      const X = x + x0, Y = y + y0, t = smooth(0.46, 0.56, (1 - q) * 0.62 + fbm(X, Y, 5, 22) * 0.62 - 0.02); if (!t || (k === "wheel" && what === "rust" && Math.hypot(x - 256, y - 256) > 0.298 * WHEEL_PX)) continue;
      const n = fbm(X, Y, 9, 9), i = (y * w + x) * 4;
      const to = what === "rust" ? [120 + n * 70, 48 + n * 48, 14 + n * 26] : what === "mud" ? [112 + n * 36, 88 + n * 30, 58 + n * 22] : n > 0.56 ? [168, 128, 78] : [66, 34, 16];
      const a = t * (what === "mud" ? 0.62 : 0.94);
      for (let c = 0; c < 3; c++) d[i + c] += (to[c] - d[i + c]) * a;
    }
    col.putImageData(img, x0, y0);
  }
}

function makeTexture(clean) {
  const canvas = () => { const c = document.createElement("canvas"); c.width = c.height = S; return c; };
  const a = canvas(), b = canvas(), col = a.getContext("2d", { willReadFrequently: true }), cut = b.getContext("2d");
  col.fillStyle = INK.steel; col.fillRect(0, 0, S, S);
  cleanColours(col, cut, !clean);
  if (!clean) wear(col);
  // Gaps keep a little alpha, so their colour survives in the canvas and no dark fringe grows round the wires
  const img = col.getImageData(0, 0, S, S), m = cut.getImageData(0, 0, S, S).data;
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = 48 + (207 * m[i]) / 255;
  col.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(a);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

// ================================================================ building
const pix = (k, x, y) => [(R[k][0] + x) / S, 1 - (R[k][1] + y) / S];                                   // pixels inside a region
const at = (k, u, v) => pix(k, 1.5 + u * (R[k][2] - 3), 1.5 + (1 - v) * (R[k][3] - 3));               // 0 to 1, v upward

class Build {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  vert(p, n, uv) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.t.push(...uv); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  fan(v) { for (let k = 2; k < v.length; k++) this.tri(v[0], v[k - 1], v[k]); }
  face(pts, uvs, normal) {
    const n = normal || pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    this.fan(pts.map((p, k) => this.vert(p, n, uvs[k])));
  }
  geometry(matrix) {   // every triangle's front is the side its shading faces
    const get = (l, i) => P(l[3 * i], l[3 * i + 1], l[3 * i + 2]);
    for (let k = 0; k < this.i.length; k += 3) {
      const [a, c, d] = this.i.slice(k, k + 3), o = get(this.p, a), n = get(this.n, a).add(get(this.n, c)).add(get(this.n, d));
      if (get(this.p, c).sub(o).cross(get(this.p, d).sub(o)).dot(n) < 0) { this.i[k + 1] = d; this.i[k + 2] = c; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    return matrix ? g.applyMatrix4(matrix) : g;
  }
}

// A bar through `pts`, `wide[k]` across. Its open side faces away from `ridge`. Its paint runs along region `k` from u0 to u1.
function bar(b, k, pts, wide, ridge, { u = [0, 1], sides = 3, closed = false, capA = false, capB = false } = {}) {
  const dirs = pts.slice(1).map((p, i) => p.clone().sub(pts[i]).normalize()), step = (2 * Math.PI) / sides, grow = Math.PI / (2 * sides * Math.sin(Math.PI / sides));
  let out = ridge.clone().addScaledVector(dirs[0], -ridge.dot(dirs[0])).normalize();
  const outs = dirs.map((d, i) => (i ? (out = out.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(dirs[i - 1], d))) : out));
  const round = (i, a) => outs[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(dirs[i].clone().cross(outs[i]), Math.sin(a));
  const faces = closed ? sides : sides - 1, angle = (j) => (closed ? -step / 2 : -step) + j * step;
  const rings = pts.map((p, i) => {
    const s = Math.min(i, dirs.length - 1), d = dirs[s], cut = i && i < dirs.length ? dirs[i - 1].clone().add(d).normalize() : d;
    return [...Array(sides)].map((_, j) => { const o = round(s, angle(j)).multiplyScalar(wide[i] * grow); return p.clone().add(o.addScaledVector(d, -o.dot(cut) / d.dot(cut))); });
  });
  const run = [0]; pts.slice(1).forEach((p, i) => run.push(run[i] + p.distanceTo(pts[i])));
  const U = (i) => u[0] + ((u[1] - u[0]) * run[i]) / run.at(-1);
  dirs.forEach((_, i) => {
    for (let f = 0; f < faces; f++) {
      const mid = round(i, angle(f + 0.5)), n = [f, f + 1].map((j) => mid.clone().lerp(round(i, angle(j)), 0.55).normalize());
      b.fan([[i, f, 0], [i, f + 1, 1], [i + 1, f + 1, 1], [i + 1, f, 0]].map(([r, j, e]) => b.vert(rings[r][j % sides], n[e], at(k, U(r), j / faces))));
    }
  });
  for (const [on, r, d] of [[capA, 0, dirs[0].clone().negate()], [capB, pts.length - 1, dirs.at(-1)]]) if (on) b.face(rings[r], rings[r].map((_, j) => at(k, U(r) * 0.98 + 0.01, (j % 2) * 0.3 + 0.35)), d);
}

const up = P(0, 1, 0), down = P(0, -1, 0), ahead = P(0, 0, 1), side = (s) => P(s, 0, 0);

export default function make(step = "lowest", { clean = false } = {}) {
  const L = LEVEL[step], tex = makeTexture(clean);
  const solid = new THREE.MeshStandardMaterial({ name: "bicycle", map: tex, roughness: 0.62, metalness: 0.08, side: THREE.DoubleSide });
  const open = new THREE.MeshStandardMaterial({ name: "bicycle cut-out", map: tex, roughness: 0.7, metalness: 0.08, side: THREE.DoubleSide, alphaTest: 0.45 });
  const lean = new THREE.Matrix4().makeTranslation(-0.15, L === 2 ? -0.0025 : HALF * Math.sin(-LEAN), -0.03).multiply(new THREE.Matrix4().makeRotationZ(LEAN));
  const steer = lean.clone().multiply(new THREE.Matrix4().makeTranslation(...HEAD0)).multiply(new THREE.Matrix4().makeRotationAxis(headDir, STEER)).multiply(new THREE.Matrix4().makeTranslation(-HEAD0.x, -HEAD0.y, -HEAD0.z));
  const group = new THREE.Group(); group.name = `bicycle, ${step}`;
  const part = (name, mat, matrix, fill) => {
    const b = new Build(); fill(b);
    const m = new THREE.Mesh(b.geometry(matrix), mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m;
  };

  // ---------------------------------------------------------------- the far step: two upright pictures and three bare triangles
  // One mesh, one material. The front picture turns with the steering, so the two cross at the head tube and are never both edge-on.
  if (L < 0) {
    const b = new Build(), b2 = new Build();
    for (const [k, to, z1] of [["farBody", b, 0.475], ["farFront", b2, 0.96]]) {
      const [z0, y1] = FAR[k];
      to.face([[z0, 0], [z1, 0], [z1, y1], [z0, y1]].map(([z, y]) => P(0, y, z)), [[z0, 0], [z1, 0], [z1, y1], [z0, y1]].map(([z, y]) => pix(k, ...farAt(k, z, y))), side(-1));
    }
    // Saddle: one triangle, its tail raised so that it shows from the front as well as from above
    b.face([P(0, POST.y + 0.01, POST.z + 0.15), P(-0.105, POST.y + 0.07, POST.z - 0.16), P(0.105, POST.y + 0.07, POST.z - 0.16)], [[0, 0.5], [1, 0], [1, 1]].map((q) => at("saddle", ...q)), up);
    // Handlebars: one triangle a side, wide at the grip and set aslant, so it has thickness from the front, above and the side
    for (const s of [-1, 1]) { const e = P(s * 0.315, CLAMP.y - 0.01, CLAMP.z - 0.19), w = P(0, 0.023, 0.023); b2.face([P(-s * 0.1, CLAMP.y, CLAMP.z + 0.02), along(e, w, 1), along(e, w, -1)], [[0.5, 0.5], [s < 0 ? 0 : 1, 0.8], [s < 0 ? 0 : 1, 0.2]].map((q) => at("bars", ...q)), P(0, 0.7, -0.7)); }
    const n = b.p.length / 3, A = b.geometry(lean), B = b2.geometry(steer), g = new THREE.BufferGeometry();
    for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute([...A.attributes[name].array, ...B.attributes[name].array], size));
    g.setIndex([...A.index.array, ...[...B.index.array].map((i) => i + n)]);
    const m = new THREE.Mesh(g, open); m.name = "bicycle"; m.castShadow = m.receiveShadow = true; group.add(m);
    return group;
  }

  // ---------------------------------------------------------------- 1. wheels, with the spokes cut out of their two sides
  // Each side is a flat face a little bigger than the tire, and the texture cuts it round. The tread runs between them.
  function wheel(which, axle, matrix) {
    const N = L === 2 ? 20 : 14, c = Math.cos(Math.PI / N), shoulder = L === 2 ? 0.965 : 1, r0 = TIRE * shoulder, turn = Math.PI / N;
    const p = (x, r, a) => P(x, -Math.cos(a) * r, Math.sin(a) * r), ang = (i, n = N) => (i / n) * 2 * Math.PI + (n === N ? turn : 0);
    const m = part(`${which} wheel`, open, null, (b) => {
      for (const s of [-1, 1]) {
        const spin = s > 0 ? Math.PI / 10 : 0;   // so the two sides' spokes don't line up
        b.fan([...Array(N)].map((_, i) => {
          const a = ang(i), r = r0 / c, q = (r / shoulder) * WHEEL_PX * 0.9999;
          return b.vert(p(s * HALF, r, a), P(s, -Math.cos(a) * 0.55, Math.sin(a) * 0.55).normalize(), pix("wheel", 256 + Math.sin(a + spin) * q, 256 + Math.cos(a + spin) * q));
        }));
      }
      const lines = L === 2 ? [[-HALF, r0, 0], [0, TIRE, 0.5], [HALF, r0, 1]] : [[-HALF, r0, 0], [HALF, r0, 1]];
      for (let i = 0; i < N; i++) for (let k = 1; k < lines.length; k++)
        b.fan([[k - 1, 0], [k, 0], [k, 1], [k - 1, 1]].map(([l, e]) => { const [x, r, v] = lines[l], a = ang(i + e); return b.vert(p(x, r / Math.sqrt(c), a), P(x * 25, -Math.cos(a), Math.sin(a)).normalize(), at("tread", ((i % 4) + e) / 4, v)); }));
      if (L === 2) for (let i = 0; i < 14; i++)   // the rim's inner side
        b.fan([[-HALF, 0], [HALF, 0], [HALF, 1], [-HALF, 1]].map(([x, e]) => { const a = ang(i + e, 14); return b.vert(p(x, 0.283 * shoulder, a), P(0, Math.cos(a), -Math.sin(a)), at("rim", e, x > 0 ? 1 : 0)); }));
      bar(b, "chrome", [P(-0.052, 0, 0), P(0.052, 0, 0)], [0.036, 0.036], up);
    });
    matrix.clone().multiply(new THREE.Matrix4().makeTranslation(...axle)).decompose(m.position, m.quaternion, m.scale);
  }
  wheel("rear", RA, lean); wheel("front", FA, steer);

  // ---------------------------------------------------------------- 2. frame and fork
  part("frame", solid, lean, (b) => {
    bar(b, "top", [SEAT, along(HEAD0, headDir, 0.125)], [0.03, 0.03], up);
    bar(b, "down", [BB, along(HEAD0, headDir, 0.03)], [0.037, 0.036], up);
    bar(b, "seat", [along(BB, seatDir, -0.02), POST], [0.033, 0.025], ahead);
    if (L) bar(b, "head", [along(HEAD0, headDir, -0.012), along(HEAD1, headDir, 0.01)], [0.045, 0.045], ahead, { u: [0, 0.62], capB: true });
    if (L === 2) for (const s of [-1, 1]) {
      bar(b, "stay", [P(s * 0.03, BB.y, BB.z), P(s * 0.062, RA.y, RA.z)], [0.02, 0.016], side(s));
      bar(b, "stay", [P(s * 0.018, STAY.y, STAY.z), P(s * 0.062, RA.y, RA.z)], [0.017, 0.014], side(s));
    }
  });
  if (L < 2) part("rear stays", open, lean, (b) => {   // three points make a plane, so one triangle a side holds both stays
    const A = [BB.z, BB.y], B = [STAY.z, STAY.y], C = [RA.z, RA.y], w = 0.0105;
    const off = ([a, c], [d, e]) => { const l = Math.hypot(d - a, e - c), n = [(e - c) / l, -(d - a) / l]; return [[a + n[0] * w, c + n[1] * w], [d + n[0] * w, e + n[1] * w]]; };
    const meet = ([p, q], [r, s]) => { const d1 = [q[0] - p[0], q[1] - p[1]], d2 = [s[0] - r[0], s[1] - r[1]], t = ((r[0] - p[0]) * d2[1] - (r[1] - p[1]) * d2[0]) / (d1[0] * d2[1] - d1[1] * d2[0]); return [p[0] + d1[0] * t, p[1] + d1[1] * t]; };
    // the corners run A, B, C; each moved line sits outside its edge
    const lower = off(C, A).map((p) => p), upper = off(B, C), seat = [A, B];
    const flip = lower[0][1] > C[1];   // the lower line has to lie under the stay
    const lo = flip ? off(A, C).reverse() : lower, hi = upper[0][1] < B[1] ? off(C, B).reverse() : upper;
    const pts = [meet(lo, seat), meet(hi, seat), meet(lo, hi)];
    const det = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    const x = ([z, y]) => { const u = ((z - A[0]) * (C[1] - A[1]) - (y - A[1]) * (C[0] - A[0])) / det, v = ((B[0] - A[0]) * (y - A[1]) - (B[1] - A[1]) * (z - A[0])) / det; return 0.03 + u * (0.018 - 0.03) + v * (0.062 - 0.03); };
    for (const s of [-1, 1]) b.face(pts.map((q) => P(s * x(q), q[1], q[0])), pts.map((q) => pix("tri", ...triAt(...q))), side(s));
  });
  part("fork", solid, steer, (b) => {
    // At the lowest step the head tube and the stem are one straight bar, painted as two
    if (!L) bar(b, "head", [along(HEAD0, headDir, -0.012), CLAMP], [0.045, 0.03], ahead);
    const crown = along(HEAD0, headDir, -0.02), leg = (s) => { const t = P(s * 0.05, crown.y, crown.z), e = P(s * 0.05, FA.y - 0.012, FA.z + 0.003); return L === 2 ? [e, t.clone().lerp(e, 0.7).add(P(0, 0.004, -0.014)), t] : [e, t]; };
    const l = leg(-1), r = leg(1);
    bar(b, "fork", l, L === 2 ? [0.016, 0.021, 0.025] : [0.018, 0.025], side(-1)); bar(b, "fork", r, L === 2 ? [0.016, 0.021, 0.025] : [0.018, 0.025], side(1));
    bar(b, "fork", [P(-0.058, crown.y, crown.z), P(0.058, crown.y, crown.z)], [0.032, 0.032], up, { u: [0.3, 0.7] });
    if (L) bar(b, "head", L === 2 ? [HEAD1, QUILL, CLAMP.clone().add(P(0, 0, 0.012))] : [HEAD1, CLAMP], L === 2 ? [0.022, 0.026, 0.034] : [0.022, 0.032], ahead, { u: [0.66, 1] });
  });

  // ---------------------------------------------------------------- 3. handlebars
  part("handlebars", solid, steer, (b) => {
    const l = BAR(-1), r = BAR(1), w = 0.0225;
    if (!L) bar(b, "bars", [l.end, l.bend, r.bend, r.end], [0.03, w, w, 0.03], up, { capA: true, capB: true });
    if (L === 1) bar(b, "bars", [l.end, l.grip, l.bend, r.bend, r.grip, r.end], [0.03, 0.027, w, w, 0.027, 0.03], up, { capA: true, capB: true });
    if (L === 2) {
      bar(b, "bars", [l.grip, l.bend, r.bend, r.grip], [w, w, w, w], up, { u: [0.14, 0.86] });
      for (const [s, e] of [[-1, l], [1, r]]) bar(b, "bars", [e.grip.clone().lerp(e.end, -0.04), e.end], [0.032, 0.032], up, { u: s < 0 ? [0.138, 0] : [0.862, 1], sides: 4, closed: true, capB: true });
    }
  });

  // ---------------------------------------------------------------- 4. saddle
  part("saddle", solid, lean, (b) => {
    const half = L ? SADDLE : SADDLE.filter((_, i) => i !== 1), n = half.length;
    const place = new THREE.Matrix4().makeTranslation(POST.x, POST.y + 0.004, POST.z - 0.012).multiply(new THREE.Matrix4().makeRotationX(-0.08));
    const len = [0]; half.slice(1).forEach(([x, z], i) => len.push(len[i] + Math.hypot(x - half[i][0], z - half[i][1])));
    const loop = [...half.map((h, i) => [h[0], h[1], h[2], i]), ...half.map((h, i) => [-h[0], h[1], h[2], i]).reverse()], N = loop.length;
    const ring = (y, scale, lift, skirt) => loop.map(([x, z, low, i], j) => {
      const [xa, za] = loop[(j + N - 1) % N], [xb, zb] = loop[(j + 1) % N], e1 = P(z - za, 0, xa - x).normalize(), e2 = P(zb - z, 0, x - xb).normalize(), o = e1.add(e2).normalize();
      if (o.x * x + o.z * z < 0) o.negate();
      const q = P(x, y === null ? low : y, z).addScaledVector(o, scale).applyMatrix4(place), nn = o.clone().multiplyScalar(Math.cos(lift)).add(P(0, Math.sin(lift), 0)).transformDirection(place);
      return b.vert(q, nn, skirt === undefined ? at("saddle", (0.152 - z) / 0.3, 0.5 + x / 0.2) : at("skirt", len[i] / len.at(-1), skirt));
    });
    const join = (A, B) => A.forEach((_, j) => b.fan([A[j], A[(j + 1) % N], B[(j + 1) % N], B[j]]));
    b.fan(ring(0.05, L === 2 ? -0.013 : -0.004, 1.1));
    if (L === 2) { join(ring(0.05, -0.013, 1.0, 1), ring(0.036, 0.001, 0.35, 0.72)); join(ring(0.036, 0.001, 0.35, 0.72), ring(null, -0.002, -0.1, 0)); }
    else join(ring(0.05, -0.004, 0.75, 1), ring(null, 0, 0, 0));
    b.fan(ring(null, 0, -1.4, 0.05));
    if (L === 2) bar(b, "steel", [P(-0.045, POST.y - 0.004, POST.z), P(0.045, POST.y - 0.004, POST.z)], [0.02, 0.02], down);
  });

  // ---------------------------------------------------------------- 6. drive
  part("chainring and chain", open, lean, (b) => {
    const z0 = -0.556, z1 = 0.064, y0 = 0.19, y1 = 0.391, q = [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];
    b.face(q.map(([z, y]) => P(-0.074, y, z)), q.map(([z, y]) => pix("drive", ...driveAt(z, y))), side(-1));
  });
  if (!L) part("cranks and pedals", open, lean, (b) => {   // one upright card a side, leaning out to where the pedal is
    for (const s of [-1, 1]) {
      const e = crankEnd(s), d = P(0, e.y - BB.y, e.z - BB.z).normalize(), w = P(0, d.z, -d.y);
      const c = [[0, 0], [200, 0], [200, 52], [0, 52]];
      b.face(c.map(([x, y]) => { const t = x / CRANK_PX - 0.03; return BB.clone().addScaledVector(d, t).addScaledVector(w, (26 - y) / CRANK_PX).setX(s * (0.08 + 0.12 * t)); }), c.map(([x, y]) => pix("crank", x, y)), side(s));
    }
  });
  else {
    part("cranks", solid, lean, (b) => bar(b, "steel", [crankEnd(-1), P(-0.09, BB.y, BB.z), P(0.08, BB.y, BB.z), crankEnd(1)], [0.02, 0.027, 0.027, 0.02], P(-1, 0, 0)));
    part("pedals", solid, lean, (b) => {
      for (const s of [-1, 1]) {
        const e = crankEnd(s), x0 = e.x + s * 0.004, x1 = e.x + s * 0.104, c = (x, i) => P(x, e.y + (i < 2 ? -0.011 : 0.011), e.z + (i % 3 ? 0.045 : -0.045));
        const A = [0, 1, 2, 3].map((i) => c(x0, i)), B = [0, 1, 2, 3].map((i) => c(x1, i)), uv = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => at("black", u, v)), n = [down, ahead, up, P(0, 0, -1)];
        for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.face([A[i], B[i], B[j], A[j]], i % 2 ? uv.map((_, k) => at("black", k === 1 || k === 2 ? 1 : 0, k > 1 ? 0.6 : 0.4)) : uv, n[i]); }
        for (const [F, d] of [[A, -s], [B, s]]) b.face(F, F.map((_, k) => at("black", k === 1 || k === 2 ? 1 : 0, k > 1 ? 0.6 : 0.4)), side(d));
      }
    });
  }

  // ---------------------------------------------------------------- 7. basket
  if (L) part("basket", open, steer, (b) => {
    const { y0, y1, z0, z1, x } = BASKET;
    const C = (sx, top, fr) => (sx < 0 && top && fr ? P(-x - 0.012, y1 - 0.04, z1 + 0.022) : P(sx * x, top ? y1 : y0, fr ? z1 : z0));   // its front right corner is bent down
    const wall = (p, q, n) => b.face([C(...p(0)), C(...q(0)), C(...q(1)), C(...p(1))], [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => at("wall", u, v)), n);
    wall((h) => [-1, h, 1], (h) => [1, h, 1], ahead); wall((h) => [1, h, 0], (h) => [-1, h, 0], P(0, 0, -1));
    for (const s of [-1, 1]) wall((h) => [s, h, 0], (h) => [s, h, 1], side(s));
    b.face([C(-1, 0, 0), C(1, 0, 0), C(1, 0, 1), C(-1, 0, 1)], [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => at("floor", u, v)), up);
    if (L === 2) for (const [p, q, d] of [[C(-1, 1, 1), C(1, 1, 1), ahead], [C(-1, 1, 0), C(1, 1, 0), P(0, 0, -1)], [C(-1, 1, 0), C(-1, 1, 1), side(-1)], [C(1, 1, 0), C(1, 1, 1), side(1)]]) bar(b, "wire", [p, q], [0.009, 0.009], d);
  });

  // ---------------------------------------------------------------- 8. mudguard and rack
  if (L) {
    part("mudguard", solid, lean, (b) => {   // one sheet; its two edges' corners alternate, so it still shows from the side
      const n = L === 2 ? 8 : 6, a0 = 0.15, a1 = 2.15, r = 0.372;
      const edge = [[...Array(n + 1).keys()], [0, ...[...Array(n)].map((_, k) => k + 0.5), n]].map((list, e) => list.map((k) => {
        const s = e ? 1 : -1, a = a0 + ((a1 - a0) * k) / n;
        return [k, b.vert(P(s * 0.034, RA.y + r * Math.sin(a), RA.z - r * Math.cos(a)), P(s * 0.3, Math.sin(a), -Math.cos(a)).normalize(), at("mud", k / n, e ? 1 : 0))];
      }));
      const [A, B] = edge; let i = 0, j = 0;
      while (i < A.length - 1 || j < B.length - 1) { if (j >= B.length - 1 || (i < A.length - 1 && A[i + 1][0] <= B[j + 1][0])) { b.tri(A[i][1], A[i + 1][1], B[j][1]); i++; } else { b.tri(A[i][1], B[j + 1][1], B[j][1]); j++; } }
    });
    part("rack", open, lean, (b) => {
      const { y, z0, z1, x } = RACK, foot = (s) => P(s * 0.072, RA.y, RA.z), za = z0 + 0.03, zb = z1 - 0.03;
      b.face([P(-x, y, z0), P(-x, y, z1), P(x, y, z1), P(x, y, z0)], [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => at("rack", u, v)), up);
      for (const s of [-1, 1]) {
        bar(b, "wire", [P(s * x, y, z0), P(s * x, y, z1)], [0.009, 0.009], up);
        if (L === 1) { b.face([P(s * x, y, za), P(s * x, y, zb), foot(s)], [pix("vee", 1, 1), pix("vee", 199, 1), pix("vee", 105, 189)], side(s)); continue; }
        bar(b, "wire", [foot(s), P(s * x, y, za)], [0.008, 0.008], side(s)); bar(b, "wire", [foot(s), P(s * x, y, zb)], [0.008, 0.008], side(s));
      }
    });
  }

  // ---------------------------------------------------------------- 9. fittings
  if (L === 2) {
    part("brake levers", solid, steer, (b) => { for (const s of [-1, 1]) { const g = BAR(s), a = g.grip.clone().lerp(g.end, 0.1).add(P(0, -0.008, 0.008)); bar(b, "steel", [a, g.grip.clone().lerp(g.end, 0.95).add(P(-s * 0.004, -0.045, 0.045))], [0.014, 0.011], down); } });
    part("brake cable", solid, steer, (b) => {
      const g = BAR(-1), pts = [g.grip.clone().add(P(0, -0.012, 0)), P(-0.12, CLAMP.y - 0.1, CLAMP.z + 0.03), P(-0.02, HEAD0.y + 0.03, HEAD0.z + 0.035)];
      for (let k = 0; k < 2; k++) { const w = P(0, 0.0028, 0.0022); b.face([along(pts[k], w, -1), along(pts[k + 1], w, -1), along(pts[k + 1], w, 1), along(pts[k], w, 1)], [0, 1, 2, 3].map(() => at("black", 0.5, 0.5)), P(-0.5, 0.5, 0.7).normalize()); }
    });
    part("bell", solid, steer, (b) => {
      const c = P(0.085, CLAMP.y + 0.008, CLAMP.z), v = (r, y, k) => { const a = (k / 5) * 2 * Math.PI, n = P(Math.sin(a) * r, y, Math.cos(a) * r); return b.vert(n.clone().add(c), n.clone().normalize(), at("chrome", 0.5 + n.x * 12, 0.5 + n.z * 12)); };
      const lo = [0, 1, 2, 3, 4].map((k) => v(0.029, 0, k)), hi = [0, 1, 2, 3, 4].map((k) => v(0.017, 0.027, k));
      lo.forEach((_, k) => b.fan([lo[k], lo[(k + 1) % 5], hi[(k + 1) % 5], hi[k]])); b.fan(hi);
    });
    part("reflector", solid, lean, (b) => {   // stands over its own print on the mudguard's tail
      const a = 0.42, o = P(0, Math.sin(a), -Math.cos(a)), t = P(0, Math.cos(a), Math.sin(a)), m = P(0, RA.y, RA.z), q = (x, h, r) => m.clone().addScaledVector(o, r).addScaledVector(t, h).setX(x);
      const uv = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => at("red", u, v));
      b.face([q(-0.028, -0.04, 0.392), q(0.028, -0.04, 0.392), q(0.028, 0.04, 0.392), q(-0.028, 0.04, 0.392)], uv, o);
      b.face([q(-0.028, 0.04, 0.392), q(0.028, 0.04, 0.392), q(0.028, 0.04, 0.366), q(-0.028, 0.04, 0.366)], uv, t);
      for (const s of [-1, 1]) b.face([q(s * 0.028, -0.04, 0.392), q(s * 0.028, 0.04, 0.392), q(s * 0.028, 0.04, 0.366), q(s * 0.028, -0.04, 0.366)], uv, side(s));
    });
  }

  // ---------------------------------------------------------------- the kickstand: not a feature, but it holds the bicycle up
  part("kickstand", solid, null, (b) => {
    const A = P(0.047, 0.316, -0.27).applyMatrix4(lean);
    bar(b, "steel", [A, P(A.x + 0.13, 0.004, A.z - 0.03)], [0.022, 0.017], P(1, 0, 0.3));
  });
  return group;
}
