// A stoppered test tube, found as junk: lying along X, closed end at -X, mouth at +X.
import * as THREE from "three";

const MM = 0.001, TAU = Math.PI * 2, SIDES = 10;
const TEX = 512, GLASS_H = 224, CRUST_Y = 224, CRUST_H = 144, RUB_Y = 368, RUB_H = 144, RUB_W = 368;

// The tube, in mm, axis along X. CX is the centre of the half-ball end.
const R = 9, CX = -62, MOUTH = 72;
const CHIP = 1; // the lip vertex (36 degrees from the top, toward the front) with a bite out of it

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Glass profile, closed end to mouth: x, radius, normal along x, normal outward
const PROFILE = [];
for (const deg of [0, 30, 60, 90]) {
  const a = (deg * Math.PI) / 180;
  PROFILE.push({ x: CX - R * Math.cos(a), r: R * Math.sin(a), nx: -Math.cos(a), nr: Math.sin(a) });
}
PROFILE.push({ x: MOUTH - 4.5, r: R, nx: 0, nr: 1 });
PROFILE.push({ x: MOUTH, r: 10.1, nx: 0.25, nr: 0.97 });
PROFILE.push({ x: MOUTH + 0.2, r: 8.3, nx: 1, nr: 0 });
let total = 0;
PROFILE.forEach((p, i) => {
  if (i) total += Math.hypot(p.x - PROFILE[i - 1].x, p.r - PROFILE[i - 1].r);
  p.s = total;
});
const sx = (mm) => (mm / total) * 512; // mm along the profile to texture px

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const rnd = random(31);
  const between = (a, b) => a + (b - a) * rnd();
  g.clearRect(0, 0, TEX, TEX);

  // soft smear; wraps round the tube (top seam) when h is given
  const soft = (x, y, rx, ry, rgb, a, h = 0, angle = 0) => {
    for (const dy of h ? [-h, 0, h] : [0]) {
      g.save();
      g.translate(x, y + dy);
      g.rotate(angle);
      g.scale(rx, ry);
      const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      f.addColorStop(0, `rgba(${rgb},${a})`);
      f.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
      f.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = f;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
  };
  const line = (pts, style, width) => {
    g.strokeStyle = style;
    g.lineWidth = width;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };

  // ---- glass: u closed end to mouth, v round the tube (0 top, middle = bottom) ----
  const H = GLASS_H;
  g.save();
  g.beginPath();
  g.rect(0, 0, 512, H);
  g.clip();
  g.fillStyle = "rgba(188,200,190,0.13)";
  g.fillRect(0, 0, 512, H);

  // thick glass at the round end
  let f = g.createLinearGradient(0, 0, sx(20), 0);
  f.addColorStop(0, "rgba(116,136,122,0.52)");
  f.addColorStop(0.5, "rgba(140,158,144,0.22)");
  f.addColorStop(1, "rgba(150,166,152,0)");
  g.fillStyle = f;
  g.fillRect(0, 0, sx(20), H);

  // cloud: uneven milky patches
  for (let i = 0; i < 90; i++)
    soft(between(0, 480), between(0, H), between(14, 60), between(7, 30), "206,204,188", between(0.025, 0.085), H);
  // damp dust lying on top
  for (let i = 0; i < 150; i++) {
    const y = (between(-1, 1) * rnd() * 56 + H) % H;
    soft(between(5, 488), y, between(6, 28), between(3, 11), "142,128,104", between(0.04, 0.13), H);
  }
  for (let i = 0; i < 46; i++)
    soft(between(250, 462), (between(-90, 90) + H) % H, between(8, 34), between(5, 17), rnd() < 0.5 ? "150,138,112" : "210,208,194", between(0.07, 0.15), H);
  // wiped streaks through the dust
  for (let i = 0; i < 3; i++) {
    const x = between(150, 400), y = between(20, 80);
    g.save();
    g.globalCompositeOperation = "destination-out";
    soft(x, y, between(30, 55), between(4, 7), "0,0,0", 0.55, 0, between(0.15, 0.5));
    g.restore();
  }
  // two fingerprints, part ridges
  for (const [x, y, turn] of [[262, 48, 0.5], [352, 74, -0.4]]) {
    soft(x, y, 17, 13, "216,212,196", 0.14);
    for (let k = 2; k < 14; k += 2.4) {
      g.strokeStyle = "rgba(224,220,204,0.2)";
      g.lineWidth = 1;
      g.beginPath();
      g.ellipse(x, y, k * 1.25, k * 0.9, turn, between(0, 1), between(3.8, 5.8));
      g.stroke();
    }
  }
  // old water runs down both sides
  for (let i = 0; i < 7; i++) {
    let x = between(30, 455), y = rnd() < 0.5 ? between(8, 40) : H - between(8, 40);
    const down = y < H / 2 ? 1 : -1, pts = [[x, y]];
    for (let k = 0; k < 6; k++) pts.push([(x += between(-2.5, 2.5)), (y += down * between(5, 12))]);
    line(pts, `rgba(150,126,98,${between(0.05, 0.1)})`, between(5, 10));
  }

  // rust-red film along the low side: ragged, heavy at the round end, thinning to the mouth
  const reach = (x) => Math.max(5, 66 * Math.pow(Math.max(0, 1 - x / 455), 0.75) + 10 + 2.2 * Math.sin(x * 0.031) + 1.2 * Math.sin(x * 0.11));
  for (let i = 0; i < 1500; i++) {
    const x = Math.pow(rnd(), 1.35) * 425;
    const y = H / 2 + between(-1, 1) * reach(x) * between(0.5, 1);
    soft(x, y, between(3, 13), between(2, 7), rnd() < 0.35 ? "82,32,20" : "132,58,34", between(0.06, 0.17) * (1 - x / 600));
  }
  for (let i = 0; i < 150; i++) soft(rnd() * rnd() * 90, between(8, H - 8), between(4, 14), between(4, 12), "104,40,24", between(0.08, 0.2));
  // tide lines where the liquid stood and dried
  for (const [off, a] of [[1, 0.5], [1.22, 0.24]]) {
    for (const side of [-1, 1]) {
      const pts = [];
      for (let x = 6; x <= 410 * Math.min(1, off); x += 12) pts.push([x, H / 2 + side * (reach(x) * off + between(-1.1, 1.1))]);
      line(pts, `rgba(112,46,26,${a * 0.75})`, 3.2);
      line(pts.map(([x, y]) => [x, y + side * 2.6]), `rgba(204,160,124,${a * 0.4})`, 2);
      for (let i = 0; i < 120; i++) {
        const [x, y] = pts[(rnd() * pts.length) | 0];
        soft(x + between(-7, 7), y - side * between(0, 9), between(2, 8), between(2, 5), "122,52,30", between(0.08, 0.26) * a * 2);
      }
    }
  }

  for (let i = 0; i < 170; i++)
    soft(rnd() * sx(17), between(0, H), between(3, 9), between(5, 15), rnd() < 0.4 ? "84,34,20" : "134,60,36", between(0.08, 0.24), H);

  // glints, fading out at both ends
  for (const [y, x0, x1, w, a] of [[34, 40, 420, 7, 0.55], [52, 110, 300, 2.5, 0.45], [184, 60, 330, 5, 0.3]]) {
    soft((x0 + x1) / 2, y, (x1 - x0) / 2, w, "250,252,246", a);
  }

  // the lip: thick, darker, nearly clean
  const lip = sx(PROFILE[4].s);
  f = g.createLinearGradient(lip - 22, 0, lip + 4, 0);
  f.addColorStop(0, "rgba(130,150,136,0)");
  f.addColorStop(1, "rgba(112,132,118,0.46)");
  g.fillStyle = f;
  g.fillRect(lip - 22, 0, 26, H);
  g.clearRect(lip + 4, 0, 512, H);
  g.fillStyle = "rgba(114,136,122,0.55)";
  g.fillRect(lip + 4, 0, 512, H);
  g.fillStyle = "rgba(228,238,230,0.6)";
  g.fillRect(sx(PROFILE[5].s) - 2, 0, 3, H);

  // the broken edge of the bite, and cracks running back from it
  const chipY = (CHIP / SIDES) * H, lipX = sx(PROFILE[5].s);
  const chipX = lipX - sx(3.6);
  line([[lipX + 3, chipY - H / SIDES], [chipX, chipY], [lipX + 3, chipY + H / SIDES]], "rgba(214,236,220,0.92)", 3.2);
  const crack = (pts, a) => {
    line(pts.map(([x, y]) => [x + 0.4, y + 1.3]), `rgba(36,44,36,${a * 0.8})`, 1.2);
    line(pts, `rgba(232,242,232,${a * 0.72})`, 0.9);
  };
  crack([[chipX, chipY], [chipX - 22, chipY + 7], [chipX - 41, chipY + 4], [chipX - 66, chipY + 16], [chipX - 92, chipY + 15],
    [chipX - 116, chipY + 27], [chipX - 150, chipY + 30], [chipX - 172, chipY + 40]], 0.95);
  crack([[chipX - 66, chipY + 16], [chipX - 80, chipY + 31], [chipX - 101, chipY + 38], [chipX - 112, chipY + 50]], 0.75);
  crack([[chipX - 22, chipY + 7], [chipX - 36, chipY - 8], [chipX - 58, chipY - 10]], 0.6);
  g.restore();

  // ---- dried crust: u round end to thin end, v across ----
  g.save();
  g.beginPath();
  g.rect(0, CRUST_Y, 512, CRUST_H);
  g.clip();
  const mid = CRUST_Y + CRUST_H / 2;
  g.fillStyle = "rgb(112,48,30)";
  g.fillRect(0, CRUST_Y, 512, CRUST_H);
  for (let i = 0; i < 520; i++) {
    const c = ["70,28,18", "138,60,34", "52,24,16", "154,78,46", "96,40,28"][(rnd() * 5) | 0];
    soft(between(0, 512), CRUST_Y + between(0, CRUST_H), between(5, 26), between(4, 18), c, between(0.2, 0.55));
  }
  // lumps, lit from one side
  for (let i = 0; i < 230; i++) {
    const x = between(0, 500), y = CRUST_Y + between(4, CRUST_H - 4), s = between(2, 6);
    soft(x + 2, y + 2, s * 1.3, s, "30,12,8", 0.6);
    soft(x, y, s, s * 0.75, "170,90,54", 0.55);
  }
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = [`rgba(180,100,52,0.8)`, "rgba(40,16,10,0.7)", "rgba(196,148,112,0.55)"][(rnd() * 3) | 0];
    g.fillRect(between(0, 512), CRUST_Y + between(0, CRUST_H), between(1, 3), between(1, 2.5));
  }
  // cracked like dried mud
  for (let i = 0; i < 46; i++) {
    let x = between(0, 480), y = CRUST_Y + between(10, CRUST_H - 10);
    const pts = [[x, y]];
    for (let k = 0; k < 4; k++) pts.push([(x += between(-9, 11)), (y += between(-10, 10))]);
    line(pts, "rgba(34,12,8,0.75)", 1.4);
  }
  // ragged outline: cut everything beyond it
  const half = (x) => {
    const u = x / 512;
    return (CRUST_H / 2) * Math.max(0.06, u < 0.12 ? 0.98 : 0.98 - (u - 0.12) * 0.92) + 6 * Math.sin(x * 0.063) + 3.5 * Math.sin(x * 0.19);
  };
  const edges = [-1, 1].map((side) => {
    const pts = [];
    for (let x = 0; x <= 488; x += 8) pts.push([x, mid + side * (half(x) + between(-5, 5))]);
    return pts;
  });
  g.save();
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = "#000";
  g.beginPath();
  g.moveTo(0, edges[0][0][1]);
  for (const [x, y] of [...edges[0], [506, mid], ...edges[1].slice().reverse()]) g.lineTo(x, y);
  g.closePath();
  g.fill();
  g.restore();
  for (const pts of edges) line(pts, "rgba(186,128,92,0.85)", 3);
  // islands and holes toward the thin end
  for (let i = 0; i < 70; i++) {
    const x = between(300, 510), y = mid + between(-1, 1) * (half(x) + 14);
    g.fillStyle = "rgb(124,56,34)";
    g.beginPath();
    g.ellipse(x, y, between(2, 8), between(1.5, 4), between(-0.5, 0.5), 0, TAU);
    g.fill();
  }
  g.restore();

  // ---- rubber stopper side: u round, v inner end (top of strip) to outer face ----
  g.save();
  g.beginPath();
  g.rect(0, RUB_Y, RUB_W, RUB_H);
  g.clip();
  g.fillStyle = "rgb(43,41,40)";
  g.fillRect(0, RUB_Y, RUB_W, RUB_H);
  const anyX = () => between(0, RUB_W), anyY = () => RUB_Y + between(0, RUB_H);
  for (let i = 0; i < 160; i++)
    soft(anyX(), anyY(), between(8, 36), between(6, 24), rnd() < 0.5 ? "22,20,20" : "76,72,68", between(0.2, 0.45));
  // ashy bloom and dust on top (the strip's two sides)
  for (let i = 0; i < 110; i++) {
    const x = (between(-1, 1) * rnd() * 90 + RUB_W) % RUB_W;
    for (const dx of [-RUB_W, 0, RUB_W]) soft(x + dx, anyY(), between(6, 22), between(4, 14), "146,136,118", between(0.1, 0.24));
  }
  for (let i = 0; i < 1900; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(12,12,12,0.5)" : "rgba(130,124,114,0.34)";
    g.fillRect(anyX(), anyY(), between(1, 3), between(1, 3));
  }
  // perished: short crazing, running with the taper
  for (let i = 0; i < 190; i++) {
    let x = anyX(), y = RUB_Y + between(50, RUB_H);
    const pts = [[x, y]];
    for (let k = 0; k < 3; k++) pts.push([(x += between(-3, 3)), (y += between(2, 6))]);
    line(pts.map(([a, b]) => [a + 1.8, b]), "rgba(132,126,118,0.4)", 1.2);
    line(pts, "rgba(8,6,6,0.9)", 1.6);
  }
  // grime ring where it sits in the lip, red stain below it inside
  for (let i = 0; i < 90; i++) soft(anyX(), RUB_Y + 66 + between(-5, 7), between(6, 18), between(3, 7), "126,104,78", between(0.2, 0.4));
  for (let i = 0; i < 80; i++) soft(RUB_W / 2 + between(-70, 70), RUB_Y + between(0, 62), between(6, 18), between(5, 14), "128,52,30", between(0.2, 0.45));
  // worn pale edge at the chamfer
  for (let x = 0; x < RUB_W; x += 5) soft(x, RUB_Y + RUB_H - 15 + between(-4, 3), between(4, 11), between(2, 5), "150,144,132", between(0.25, 0.75));
  g.restore();

  // ---- stopper end face ----
  const dx = 440, dy = RUB_Y + 72;
  g.save();
  g.beginPath();
  g.rect(RUB_W, RUB_Y, 512 - RUB_W, RUB_H);
  g.clip();
  g.fillStyle = "rgb(47,45,43)";
  g.fillRect(RUB_W, RUB_Y, 512 - RUB_W, RUB_H);
  for (let i = 0; i < 70; i++)
    soft(dx + between(-65, 65), dy + between(-65, 65), between(8, 30), between(6, 22), rnd() < 0.5 ? "20,18,18" : "90,85,77", between(0.2, 0.45));
  for (let i = 0; i < 700; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(12,12,12,0.6)" : "rgba(160,152,138,0.5)";
    g.fillRect(dx + between(-70, 70), dy + between(-70, 70), between(1, 3), between(1, 3));
  }
  // moulded ring and an invented size number, half worn
  g.lineWidth = 6;
  g.strokeStyle = "rgba(14,12,12,0.8)";
  g.beginPath();
  g.arc(dx, dy, 41, 0, TAU);
  g.stroke();
  g.lineWidth = 2.5;
  g.strokeStyle = "rgba(152,146,134,0.7)";
  g.beginPath();
  g.arc(dx - 2, dy - 2, 41, 0.3, 4.9);
  g.stroke();
  g.font = "bold 40px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "rgba(14,12,12,0.9)";
  g.fillText("17", dx + 2, dy + 2);
  g.fillStyle = "rgba(146,140,128,0.85)";
  g.fillText("17", dx, dy);
  for (let i = 0; i < 16; i++) soft(dx + between(-30, 30), dy + between(-25, 25), between(4, 12), between(3, 9), "47,45,43", 0.5);
  for (const [a, len] of [[0.7, 34], [2.6, 24], [4.1, 40], [5.4, 18]]) {
    let r = 66, t = a;
    const pts = [[dx + Math.cos(t) * r, dy + Math.sin(t) * r]];
    for (let k = 0; k < 3; k++) pts.push([dx + Math.cos((t += between(-0.14, 0.14))) * (r -= len / 3), dy + Math.sin(t) * r]);
    line(pts, "rgba(8,6,6,0.95)", 2.6);
  }
  // dust settled on the upper half
  for (let i = 0; i < 40; i++) soft(dx + between(-55, 55), dy - between(5, 62), between(8, 22), between(5, 12), "150,138,118", between(0.1, 0.25));
  g.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// triangle soup: each corner is { p: [x,y,z], n?: [x,y,z], t: [px, py] }
function geometry(tris) {
  const pos = [], nor = [], uv = [];
  for (const tri of tris)
    for (const v of tri) {
      pos.push(v.p[0] * MM, v.p[1] * MM, v.p[2] * MM);
      if (v.n) nor.push(...v.n);
      uv.push(v.t[0] / TEX, 1 - v.t[1] / TEX);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  if (nor.length) geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  else geo.computeVertexNormals();
  return geo;
}

// join two rings (lists of corners, going round from the top toward +Z), facing out
function band(tris, a, b) {
  for (let j = 0; j + 1 < a.length; j++) {
    tris.push([a[j], a[j + 1], b[j]]);
    tris.push([a[j + 1], b[j + 1], b[j]]);
  }
}

const around = (x, r, a) => [x, r * Math.cos(a), r * Math.sin(a)];

function glass() {
  const ring = (i) => {
    const q = PROFILE[i], out = [];
    for (let j = 0; j <= SIDES; j++) {
      const a = (j / SIDES) * TAU;
      let x = q.x, r = q.r, px = sx(q.s);
      // the bite: one point of the lip broken back
      if (i >= 5 && j === CHIP) {
        x -= 3.6;
        r = i === 5 ? 9.7 : 8.4;
      }
      out.push({ p: around(x, r, a), n: [q.nx, q.nr * Math.cos(a), q.nr * Math.sin(a)], t: [px, (j / SIDES) * GLASS_H] });
    }
    return out;
  };
  const tris = [];
  const first = ring(1), pole = ring(0);
  for (let j = 0; j < SIDES; j++) tris.push([pole[j], first[j + 1], first[j]]);
  for (let i = 1; i < PROFILE.length - 1; i++) band(tris, ring(i), ring(i + 1));
  return geometry(tris);
}

// the rust-red crust lying inside the low side, thick in the round end
function crust() {
  const rnd = random(7);
  const stations = [
    // x, half arc (degrees), radius at the arc's edges, radius at the bottom
    [CX - 5, 115, 7.2, 6.3],
    [CX + 2.5, 90, 8.3, 5.9],
    [CX + 36, 72, 8.4, 7.3],
    [CX + 94, 72, 8.45, 8.0],
  ];
  const tipX = CX - 8.2, endX = CX + 94;
  const u = (x) => ((x - tipX) / (endX - tipX)) * 511;
  const rings = stations.map(([x, halfArc, edge, low], i) => {
    const out = [];
    for (let k = 0; k <= 4; k++) {
      const a = Math.PI + (((k - 2) / 2) * halfArc * Math.PI) / 180;
      const lump = k === 0 || k === 4 ? 0 : (rnd() - 0.5) * (i < 3 ? 1.1 : 0.4);
      const r = (k === 0 || k === 4 ? edge : k === 2 ? low : (edge + low) / 2) + lump;
      out.push({ p: around(x, r, a), t: [u(x), CRUST_Y + 2 + (k / 4) * (CRUST_H - 4)] });
    }
    return out;
  });
  const tip = { p: [tipX, -1.6, 0.4], t: [1, CRUST_Y + CRUST_H / 2] };
  const tris = [];
  for (let k = 0; k < 4; k++) tris.push([tip, rings[0][k + 1], rings[0][k]]);
  for (let i = 0; i < rings.length - 1; i++) band(tris, rings[i], rings[i + 1]);
  return geometry(tris);
}

// tapered rubber plug, half in, jammed askew, a piece gone from its outer rim
function stopper() {
  // x from the mouth, radius, v on the strip (0 inner end, 1 outer face)
  const rows = [
    [-11, 6.7, 0],
    [9.6, 9.6, 0.9],
    [11.4, 8.5, 1],
  ];
  const rings = rows.map(([x, r, v], i) => {
    const out = [];
    for (let j = 0; j <= SIDES; j++) {
      const a = (j / SIDES) * TAU;
      let px = x, pr = r;
      if (i > 0 && j % SIDES === 2) { px -= i === 2 ? 2.6 : 0.9; pr -= i === 2 ? 1.6 : 0.7; }
      if (i > 0 && j % SIDES === 7) pr -= 0.5;
      const nx = i === 2 ? 0.75 : i === 1 ? 0.2 : -0.15, nr = Math.sqrt(1 - nx * nx);
      out.push({ p: around(px, pr, a), n: [nx, nr * Math.cos(a), nr * Math.sin(a)], t: [(j / SIDES) * RUB_W, RUB_Y + 1 + v * (RUB_H - 2)] });
    }
    return out;
  });
  const tris = [];
  band(tris, rings[0], rings[1]);
  band(tris, rings[1], rings[2]);
  const cap = (ring, dir) => {
    const face = ring.slice(0, SIDES).map((c, j) => {
      const a = (j / SIDES) * TAU;
      // seen from +X: +Z is to the left
      return { p: c.p, n: [dir, 0, 0], t: [440 - Math.sin(a) * 66, RUB_Y + 72 - Math.cos(a) * 66] };
    });
    for (let j = 1; j + 1 < SIDES; j++) tris.push(dir > 0 ? [face[0], face[j], face[j + 1]] : [face[0], face[j + 1], face[j]]);
  };
  cap(rings[2], 1);
  cap(rings[0], -1);
  const geo = geometry(tris);
  geo.rotateX(-0.25);
  geo.rotateZ(0.085);
  geo.rotateY(-0.06);
  geo.translate((MOUTH - 0.4) * MM, 0.25 * MM, 0);
  return geo;
}

export default function make() {
  const map = paint();
  const glassMat = new THREE.MeshStandardMaterial({
    map, transparent: true, side: THREE.DoubleSide, depthWrite: false, metalness: 0, roughness: 0.1,
  });
  // rubber and crust: opaque, the crust's ragged edge cut out of the same texture
  const solidMat = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0, roughness: 0.9 });

  const group = new THREE.Group();
  group.name = "test tube";
  const parts = [
    [crust(), solidMat, "residue"],
    [stopper(), solidMat, "stopper"],
    [glass(), glassMat, "glass"],
  ];

  // lay it down so it rests on the lip and the round end, origin on the ground under the middle
  const tilt = Math.atan((10.1 - R) / (MOUTH - CX));
  const box = new THREE.Box3();
  for (const [geo] of parts) {
    geo.rotateZ(tilt);
    geo.computeBoundingBox();
    box.union(geo.boundingBox);
  }
  const c = box.getCenter(new THREE.Vector3());
  for (const [geo, mat, name] of parts) {
    geo.translate(-c.x, -box.min.y, -c.z);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
