import * as THREE from "three";

// A 3.5" desktop hard drive, built in millimetres and scaled to metres.
// X = length (sockets at +X), Y = up, Z = width, front long side at +Z.
export default function make() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d", { willReadFrequently: true });

  let seed = 7319;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // smooth value noise
  const hash = (x, y) => {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + vnoise(x * 5.1 + 3, y * 5.1 + 29) * 0.15;
  const smooth = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  // soft, ragged patch: an ellipse whose edge is pushed about by noise
  function stain(clip, cx, cy, rx, ry, rgb, alpha, { freq = 0.09, rough = 0.9, soft = 0.55, grain = 0.35 } = {}) {
    const [X, Y, W, H] = clip;
    const x0 = Math.max(X, Math.floor(cx - rx * 1.8)), x1 = Math.min(X + W, Math.ceil(cx + rx * 1.8));
    const y0 = Math.max(Y, Math.floor(cy - ry * 1.8)), y1 = Math.min(Y + H, Math.ceil(cy + ry * 1.8));
    if (x1 <= x0 || y1 <= y0) return;
    const im = g.getImageData(x0, y0, x1 - x0, y1 - y0);
    const ox = rnd() * 400, oy = rnd() * 400;
    for (let j = 0; j < im.height; j++) {
      for (let i = 0; i < im.width; i++) {
        const px = x0 + i, py = y0 + j;
        const d = Math.hypot((px - cx) / rx, (py - cy) / ry) + (fbm(px * freq + ox, py * freq + oy) - 0.5) * 2 * rough;
        let a = (1 - smooth(1 - soft, 1.1, d)) * alpha;
        if (a <= 0) continue;
        a *= 1 - grain + grain * 2 * vnoise(px * 0.45 + oy, py * 0.45 + ox);
        a = Math.min(1, a);
        const k = (j * im.width + i) * 4;
        for (let c = 0; c < 3; c++) im.data[k + c] += (rgb[c] - im.data[k + c]) * a;
      }
    }
    g.putImageData(im, x0, y0);
  }

  // ---------- atlas regions ----------
  const TOP = [0, 0, 368, 256];
  const FRONT = [0, 260, 368, 54];
  const BACK = [0, 316, 368, 54];
  const ENDR = [0, 372, 256, 54];
  const ENDL = [256, 372, 256, 54];
  const BOTTOM = [372, 0, 140, 98];
  const DISC = [372, 102, 140, 110];
  const DIM = [372, 214, 140, 40];
  const UNDER = [372, 256, 140, 44];
  const FLAP = [372, 304, 140, 40];
  const RIM = [372, 346, 140, 22];
  const SOCK = [0, 430, 256, 34];
  const PCB = [262, 430, 100, 40];

  const LID = "#8f9190", CAST = "#83837d";
  rect(0, 0, S, S, CAST);

  // ---------- lid top (2.5 px per mm) ----------
  const tx = (x) => (x + 73.5) * 2.5, tz = (z) => (z + 51) * 2.5;
  rect(...TOP, LID);
  const poly = (pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(tx(p[0]), tz(p[1])) : g.moveTo(tx(p[0]), tz(p[1])))); g.closePath(); };

  // plateau outline (base of the pressed step)
  const B = [
    [-54, 23], [-32, 37], [-4, 40.5], [6, 37], [19, 41.5], [64, 36],
    [64, -36], [19, -41.5], [6, -37], [-6, -42], [-35, -41], [-57, -26], [-65, 0],
  ];
  // shadow line round the foot of the step, pale line on its crest
  g.lineJoin = "round";
  poly(B); g.strokeStyle = "rgba(45,46,44,0.45)"; g.lineWidth = 3; g.stroke();
  // pressed ring over the platter, partly hidden by the label
  const emboss = (cx, cz, r, a0, a1, w = 2) => {
    g.lineWidth = w;
    g.strokeStyle = "rgba(230,232,228,0.42)";
    g.beginPath(); g.arc(tx(cx), tz(cz) - 1.2, r * 2.5, a0, a1); g.stroke();
    g.strokeStyle = "rgba(40,41,39,0.42)";
    g.beginPath(); g.arc(tx(cx), tz(cz) + 1.2, r * 2.5, a0, a1); g.stroke();
  };
  emboss(-20, 0, 36, 0, Math.PI * 2);
  // actuator pivot boss and its screw, at the socket end
  emboss(52, -17, 7, 0, Math.PI * 2);
  g.fillStyle = "#5c5d5a"; g.beginPath(); g.arc(tx(52), tz(-17), 6, 0, 7); g.fill();
  g.fillStyle = "#a6a8a5"; g.beginPath(); g.arc(tx(52), tz(-17), 3.6, 0, 7); g.fill();
  // breather hole
  g.fillStyle = "#33332f"; g.beginPath(); g.arc(tx(53), tz(14), 3.4, 0, 7); g.fill();
  g.strokeStyle = "rgba(235,235,228,0.5)"; g.lineWidth = 1.2; g.beginPath(); g.arc(tx(53), tz(14) + 0.6, 4.4, 0.2, 2.9); g.stroke();

  // screws
  const screws = [[-66.5, 44.5, true], [-66.5, -44.5], [66.5, 44], [66.5, -44], [6, 44.2], [6, -44.2]];
  const teas = [104, 78, 50];
  screws.forEach(([x, z, gone], i) => {
    const cx = tx(x), cy = tz(z);
    const inward = z > 0 ? -1 : 1;
    stain(TOP, cx, cy, 19, 15, teas, 0.62, { freq: 0.11, rough: 0.8 });
    stain(TOP, cx + (rnd() - 0.5) * 12, cy + inward * 9, 12, 17, teas, 0.4, { freq: 0.13, rough: 1 });
    stain(TOP, cx, cy, 11, 11, [78, 56, 36], 0.55, { freq: 0.2, rough: 0.6 });
    if (gone) {
      g.fillStyle = "#6b675c"; g.beginPath(); g.arc(cx, cy, 8.5, 0, 7); g.fill();
      g.fillStyle = "#171613"; g.beginPath(); g.arc(cx, cy, 5.6, 0, 7); g.fill();
      g.strokeStyle = "rgba(214,212,200,0.75)"; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, cy, 6.4, 0.1, 3.0); g.stroke();
      return;
    }
    g.fillStyle = "rgba(34,30,24,0.8)"; g.beginPath(); g.arc(cx, cy + 1.2, 8.6, 0, 7); g.fill();
    const gr = g.createLinearGradient(cx, cy - 8, cx, cy + 8);
    gr.addColorStop(0, "#c2c2ba"); gr.addColorStop(1, "#66655d");
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 7.6, 0, 7); g.fill();
    // star socket
    const turn = rnd() * 1.05;
    g.fillStyle = "#2d2b25"; g.beginPath();
    for (let k = 0; k < 12; k++) {
      const a = turn + (k * Math.PI) / 6, r = k % 2 ? 2.6 : 4.3;
      k ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    g.closePath(); g.fill();
    stain(TOP, cx + 3, cy + 2, 6, 5, [96, 70, 44], 0.45, { freq: 0.25 });
  });

  // ---------- label ----------
  const lx = tx(-46), ly = tz(-29), lw = 88 * 2.5, lh = 59 * 2.5;
  g.fillStyle = "rgba(30,30,26,0.35)"; g.fillRect(lx + 1, ly + 2, lw, lh);
  g.fillStyle = "#cbc4ad"; g.beginPath(); g.roundRect(lx, ly, lw, lh, 5); g.fill();
  const ink = "#48463d";
  g.fillStyle = ink; g.textBaseline = "alphabetic"; g.textAlign = "left";
  g.font = "bold 23px Helvetica, Arial, sans-serif"; g.fillText("ORDEN", lx + 10, ly + 30);
  g.font = "bold 11px Helvetica, Arial, sans-serif"; g.fillText("DESKTOP DRIVE", lx + 122, ly + 29);
  g.fillRect(lx + 9, ly + 38, lw - 18, 2);
  g.font = "bold 29px Helvetica, Arial, sans-serif"; g.fillText("500 GB", lx + 10, ly + 72);
  g.font = "bold 10px Helvetica, Arial, sans-serif";
  ["7200 RPM", "CACHE 16 MB", "5V  0.72A", "12V 0.52A"].forEach((s, i) => g.fillText(s, lx + 156, ly + 53 + i * 11.5));
  // barcodes
  const bars = (x, y, w, h) => { let p = x; while (p < x + w - 3) { const b = 1 + Math.floor(rnd() * 3); g.fillRect(p, y, b, h); p += b + 1 + Math.floor(rnd() * 2); } };
  bars(lx + 10, ly + 89, 136, 20);
  g.font = "9px Courier New, monospace"; g.fillText("S/N 4KD2-80317-Q", lx + 12, ly + 119);
  g.fillRect(lx + 9, ly + 125, lw - 18, 1);
  g.font = "bold 9px Helvetica, Arial, sans-serif";
  g.fillText("DO NOT COVER VENT HOLE", lx + 10, ly + 137);
  g.font = "8px Helvetica, Arial, sans-serif"; g.fillText("MODEL OD-500  REV C", lx + 144, ly + 137);
  g.strokeStyle = ink; g.lineWidth = 1.5; g.strokeRect(lx + 160, ly + 96, 20, 20); g.strokeRect(lx + 186, ly + 96, 20, 20);
  g.font = "bold 10px Helvetica, Arial, sans-serif"; g.textAlign = "center";
  g.fillText("CE", lx + 170, ly + 110); g.fillText("R", lx + 196, ly + 110); g.textAlign = "left";

  // yellowing and water stains, gathered on the left and lower parts
  const lclip = [lx, ly, lw, lh];
  stain(lclip, lx + 66, ly + 66, 34, 16, [203, 196, 173], 0.45, { freq: 0.12, grain: 0.6 }); // rubbed print
  stain(lclip, lx + 8, ly + lh - 14, 72, 48, [150, 118, 72], 0.55, { freq: 0.05, rough: 0.7 });
  stain(lclip, lx - 4, ly + lh - 30, 40, 52, [112, 82, 48], 0.42, { freq: 0.09, rough: 0.9 });
  stain(lclip, lx + lw - 30, ly + 6, 46, 20, [142, 112, 70], 0.34, { freq: 0.08 });
  stain(lclip, lx + 118, ly + lh + 2, 40, 13, [120, 92, 56], 0.3, { freq: 0.1 });

  // peeled front-right corner: glue and bare steel where the paper has lifted
  const peel = [[42, 14], [23, 30]];
  g.save();
  g.beginPath(); g.moveTo(tx(peel[0][0]), tz(peel[0][1])); g.lineTo(tx(43), tz(31)); g.lineTo(tx(peel[1][0]), tz(peel[1][1])); g.closePath(); g.clip();
  rect(tx(20), tz(12), 66, 56, LID);
  stain(TOP, tx(36), tz(25), 24, 18, [128, 106, 70], 0.6, { freq: 0.16, rough: 0.9 });
  stain(TOP, tx(31), tz(29), 12, 8, [168, 156, 126], 0.6, { freq: 0.22 });
  g.restore();

  // ---------- cast sides ----------
  const sideBase = (r, y0) => {
    const [x, , w] = r;
    rect(...r, CAST);
    // y0 = canvas row of the top edge (y = 20 mm)
    rect(x, y0, w, 2, "#a5a6a0");            // lip under the lid
    rect(x, y0 + 2, w, 2, "#55554f");        // gasket seam
    rect(x, y0 + 33, w, 1.5, "#adada5");     // step of the lower rail
    rect(x, y0 + 34.5, w, 2, "#5b5b55");
    rect(x, y0 + 48.5, w, 1.5, "#66665f");
  };
  const hole = (cx, cy) => {
    g.fillStyle = "#a9aaa2"; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill();
    g.fillStyle = "#4b4b45"; g.beginPath(); g.arc(cx, cy - 1, 6.6, 0, 7); g.fill();
    g.fillStyle = "#1e1d19"; g.beginPath(); g.arc(cx, cy, 4.6, 0, 7); g.fill();
    g.strokeStyle = "rgba(200,200,190,0.7)"; g.lineWidth = 1.3; g.beginPath(); g.arc(cx, cy, 5.4, 0.3, 2.8); g.stroke();
  };
  const bloom = (r, cx, cy, rx, ry, a = 0.72) => {
    stain(r, cx, cy, rx, ry, [190, 192, 184], a, { freq: 0.1, rough: 1, soft: 0.6, grain: 0.55 });
    stain(r, cx + rx * 0.15, cy + 3, rx * 0.55, ry * 0.6, [214, 214, 204], a * 0.8, { freq: 0.22, rough: 1.1, grain: 0.7 });
  };
  for (const [r, flip] of [[FRONT, false], [BACK, true]]) {
    const y0 = r[1] + 2;
    sideBase([r[0], r[1], r[2], r[3]], y0);
    // shallow cast pocket between the screw bosses
    const px = (x) => ((flip ? -x : x) + 73.5) * 2.5;
    const a = Math.min(px(-42), px(-12)), b = Math.min(px(13), px(34));
    for (const [s, w] of [[a, 75], [b, 52]]) {
      rect(s, y0 + 10, w, 18, "rgba(40,40,36,0.16)");
      rect(s, y0 + 9, w, 2, "rgba(40,40,36,0.45)");
      rect(s, y0 + 28, w, 1.6, "rgba(220,221,212,0.5)");
    }
    for (const x of [-56.5, 3.5, 45]) hole(px(x), y0 + (20 - 8) * 2.5);
  }
  // chalky bloom: low on the sides, thickest at the corners
  bloom(FRONT, 30, 309, 80, 24);
  bloom(FRONT, 96, 316, 54, 15, 0.55);
  bloom(FRONT, 340, 303, 48, 26);
  bloom(FRONT, 262, 315, 62, 12, 0.5);
  bloom(BACK, 345, 362, 75, 26);
  bloom(BACK, 70, 367, 66, 17, 0.62);

  // +X end (socket end)
  sideBase(ENDR, ENDR[1] + 2);
  const ex = (z) => (51 - z) * 2.5, ey = (y) => ENDR[1] + 2 + (20 - y) * 2.5;
  rect(ENDR[0], ey(8.5) - 2, 256, 2, "rgba(40,40,36,0.0)");
  rect(ex(34) - 2, ey(8.5) - 2, 54 * 2.5 + 4, 2, "#56564f");
  rect(ex(34) - 2, ey(1.6), 54 * 2.5 + 4, 4, "#3e5a43");   // edge of the green board
  rect(ex(34) - 2, ey(1.6), 54 * 2.5 + 4, 1, "#7f9a7c");
  bloom(ENDR, 24, 416, 40, 22);
  bloom(ENDR, 232, 420, 40, 14, 0.55);
  // -X end
  sideBase(ENDL, ENDL[1] + 2);
  const e2 = ENDL[0];
  rect(e2 + 70, ENDL[1] + 12, 116, 17, "rgba(40,40,36,0.14)");
  rect(e2 + 70, ENDL[1] + 11, 116, 2, "rgba(40,40,36,0.4)");
  rect(e2 + 70, ENDL[1] + 29, 116, 1.6, "rgba(220,221,212,0.5)");
  g.font = "bold 11px Helvetica, Arial, sans-serif";
  g.fillStyle = "rgba(225,226,218,0.55)"; g.fillText("AL-7  2C  04", e2 + 94, ENDL[1] + 24);
  g.fillStyle = "rgba(40,40,36,0.55)"; g.fillText("AL-7  2C  04", e2 + 94, ENDL[1] + 23);
  bloom(ENDL, e2 + 40, 416, 64, 24);
  bloom(ENDL, e2 + 224, 422, 50, 15, 0.55);

  // ---------- underside: cast rim and the green board ----------
  const [bx, by] = BOTTOM;
  rect(...BOTTOM, CAST);
  rect(bx + 46, by + 7, 90, 84, "#33332e");
  rect(bx + 48, by + 9, 87, 80, "#42604a");
  g.strokeStyle = "rgba(150,180,140,0.55)"; g.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const y = by + 16 + i * 8;
    g.beginPath(); g.moveTo(bx + 54, y); g.lineTo(bx + 78 + (i % 3) * 8, y); g.lineTo(bx + 86 + (i % 3) * 8, y + 6); g.lineTo(bx + 126, y + 6); g.stroke();
  }
  for (const [x, y, w, h] of [[66, 22, 22, 22], [96, 50, 18, 24], [104, 18, 16, 12], [62, 60, 14, 14]]) {
    rect(bx + x, by + y + 1, w, h, "rgba(0,0,0,0.35)"); rect(bx + x, by + y, w, h, "#24241f"); rect(bx + x + 2, by + y + 2, w - 4, 1, "#55554c");
  }
  for (const [x, y] of [[52, 13], [52, 85], [130, 13], [130, 85], [92, 38], [10, 9], [10, 89], [36, 9], [36, 89]]) {
    g.fillStyle = "#b4b3a6"; g.beginPath(); g.arc(bx + x, by + y, 3.4, 0, 7); g.fill();
    g.fillStyle = "#2a2a25"; g.beginPath(); g.arc(bx + x, by + y, 1.6, 0, 7); g.fill();
  }
  bloom(BOTTOM, bx + 14, by + 60, 24, 30, 0.45);

  // ---------- platter, seen under the lifted corner ----------
  const RIM_OF_DISC = [[-15.5, 49], [-44, 47.8], [-63, 43], [-70.6, 30], [-71.2, 13]];
  const [dx, dy] = DISC;
  const du = (x) => dx + 2 + (x + 72) * 2.3, dv = (z) => dy + 2 + z * 2.2;
  const dg = g.createLinearGradient(du(-60), dv(40), du(-20), dv(5));
  dg.addColorStop(0, "#a9c2d6"); dg.addColorStop(0.45, "#5f7488"); dg.addColorStop(0.75, "#93aabd"); dg.addColorStop(1, "#4d5d6c");
  g.fillStyle = dg; g.fillRect(...DISC);
  g.save(); g.beginPath(); g.rect(...DISC); g.clip();
  // bright ground edge, then the dark gap and the faint tracks inside it
  const edge = (k, c, w) => {
    g.strokeStyle = c; g.lineWidth = w; g.lineJoin = "round"; g.beginPath();
    RIM_OF_DISC.forEach(([x, z], i) => {
      const X = du(-24 + (x + 24) * k), Z = dv(z * k);
      i ? g.lineTo(X, Z) : g.moveTo(X, Z);
    });
    g.stroke();
  };
  edge(0.985, "#d6ecfb", 6);
  edge(0.94, "rgba(24,34,46,0.7)", 4);
  edge(0.82, "rgba(235,240,242,0.4)", 7);
  g.restore();
  stain(DISC, du(-58), dv(20), 34, 26, [132, 128, 112], 0.4, { freq: 0.07 });

  // dim dusty inside of the casting
  rect(...DIM, "#4d4b44");
  rect(DIM[0], DIM[1], DIM[2], 3, "#77756b");
  stain(DIM, DIM[0] + 60, DIM[1] + 38, 90, 14, [128, 122, 104], 0.45, { freq: 0.12 });
  // lid underside
  rect(...UNDER, "#55564f");
  stain(UNDER, UNDER[0] + 40, UNDER[1] + 10, 46, 22, [110, 90, 62], 0.45);
  // machined top of the casting wall, with the black seal
  rect(...RIM, "#a9a99f");
  rect(RIM[0], RIM[1] + 10, RIM[2], 7, "#3b3a34");
  stain(RIM, RIM[0] + 30, RIM[1] + 8, 30, 10, [190, 190, 180], 0.6);
  // the lifted label corner, sticky side and paper edge
  rect(...FLAP, "#b5a780");
  rect(FLAP[0], FLAP[1], FLAP[2], 6, "#d8d1b8");
  stain(FLAP, FLAP[0] + 70, FLAP[1] + 36, 70, 22, [138, 108, 66], 0.65, { freq: 0.1 });
  stain(FLAP, FLAP[0] + 110, FLAP[1] + 8, 30, 14, [150, 122, 78], 0.4);

  // sockets: black tongues with gold contacts at the back of the recess
  const su = (z) => (34 - z) * 4, sv = (y) => SOCK[1] + 2 + (8.5 - y) * 4;
  rect(...SOCK, "#2b2a25");
  const tongue = (z1, w, pins) => {
    const x = su(z1), y = sv(7), ww = w * 4;
    rect(x - 4, y - 4, ww + 8, 24, "#55544c");
    rect(x - 2, y - 2, ww + 4, 20, "#121210");
    rect(x, y + 4, ww, 9, "#3a3a34");
    rect(x, y + 4, 4, 14, "#3a3a34");
    for (let i = 0; i < pins; i++) rect(x + 7 + (i * (ww - 12)) / pins, y + 5, Math.max(1.5, (ww - 12) / pins - 1.6), 7, "#b39a56");
  };
  tongue(31, 22, 15);
  tongue(3, 11, 7);
  for (let i = 0; i < 4; i++) { rect(su(-12 - i * 1.9), sv(6), 3, 10, "#b39a56"); }
  // green board, floor of the recess
  rect(...PCB, "#46664c");
  for (let i = 0; i < 9; i++) rect(PCB[0] + 6 + i * 10, PCB[1] + 4, 1.5, 12 + (i % 4) * 6, "#6d8766");
  for (const [x, y] of [[20, 8], [58, 22], [78, 10]]) rect(PCB[0] + x, PCB[1] + y, 9, 7, "#262722");

  // ---------- grain and slow unevenness everywhere ----------
  const im = g.getImageData(0, 0, S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const k = (y * S + x) * 4;
      const n = (vnoise(x / 1.5, y / 1.5) - 0.5) * 0.11 + (hash(x, y) - 0.5) * 0.045 + (fbm(x / 46, y / 46) - 0.5) * 0.17;
      const warm = (fbm(x / 70 + 9, y / 70 + 4) - 0.5) * 6;
      im.data[k] = im.data[k] * (1 + n) + warm;
      im.data[k + 1] *= 1 + n;
      im.data[k + 2] = im.data[k + 2] * (1 + n) - warm;
    }
  }
  g.putImageData(im, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const mat = (name, o) => Object.assign(new THREE.MeshStandardMaterial({ map: tex, ...o }), { name });
  const metal = mat("metal", { roughness: 0.56, metalness: 0.34 });
  const disc = mat("platter", { roughness: 0.24, metalness: 0.55 });
  const paper = mat("paper", { roughness: 0.85, metalness: 0, side: THREE.DoubleSide });

  // ---------- geometry ----------
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const builder = () => {
    const pos = [], uv = [], nor = [];
    const api = {
      // out = rough outward direction, used to set the winding; ns = optional smooth normals
      tri(p, map, out, ns) {
        const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
        let order = [0, 1, 2];
        if (n.dot(out) < 0) { order = [0, 2, 1]; n.negate(); }
        for (const i of order) {
          pos.push(p[i].x / 1000, p[i].y / 1000, p[i].z / 1000);
          const [u, v] = map(p[i], i);
          uv.push(u / S, 1 - v / S);
          const m = ns ? ns[i] : n;
          nor.push(m.x, m.y, m.z);
        }
      },
      quad(a, b, c, d, map, out, ns) {
        api.tri([a, b, c], map, out, ns && [ns[0], ns[1], ns[2]]);
        const m2 = (p, i) => map(p, [0, 2, 3][i]);
        api.tri([a, c, d], m2, out, ns && [ns[0], ns[2], ns[3]]);
      },
      mesh(name, material) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        const m = new THREE.Mesh(geo, material);
        m.name = name;
        return m;
      },
    };
    return api;
  };

  const mTop = (p) => [tx(p.x), tz(p.z)];
  const mFront = (p) => [tx(p.x), FRONT[1] + 2 + (20 - p.y) * 2.5];
  const mBack = (p) => [(73.5 - p.x) * 2.5, BACK[1] + 2 + (20 - p.y) * 2.5];
  const mEndR = (p) => [ex(p.z), ey(p.y)];
  const mEndL = (p) => [ENDL[0] + (p.z + 51) * 2.5, ENDL[1] + 2 + (20 - p.y) * 2.5];
  const mBottom = (p) => [bx + 2 + (p.x + 73.5) * 0.92, by + 2 + (51 - p.z) * 0.92];
  const mDisc = (p) => [du(p.x), dv(p.z)];
  const strip = (r) => (_, i) => [[r[0] + 2, r[1] + r[3] - 1], [r[0] + r[2] - 2, r[1] + r[3] - 1], [r[0] + r[2] - 2, r[1] + 1], [r[0] + 2, r[1] + 1]][i];

  // the pried corner: everything past the fold line L-F is bent up
  const L = [-73.5, 12], F = [-14, 51];
  const fl = Math.hypot(F[0] - L[0], F[1] - L[1]);
  const nx = -(F[1] - L[1]) / fl, nz = (F[0] - L[0]) / fl;
  const past = (x, z) => Math.max(0, (x - L[0]) * nx + (z - L[1]) * nz);
  const lift = (x, z) => past(x, z) * (7 / past(-68.5, 51));

  // --- casing ---
  const c = builder();
  const P = [[-68.5, 51], [68.5, 51], [73.5, 46], [73.5, -46], [68.5, -51], [-68.5, -51], [-73.5, -46], [-73.5, 46]];
  const sides = [
    [0, 1, mFront, V(0, 0, 1)], [1, 2, mFront, V(1, 0, 1)], [3, 4, mBack, V(1, 0, -1)],
    [4, 5, mBack, V(0, 0, -1)], [5, 6, mBack, V(-1, 0, -1)], [6, 7, mEndL, V(-1, 0, 0)], [7, 0, mFront, V(-1, 0, 1)],
  ];
  const H = 20;
  for (const [i, j, map, out] of sides) {
    c.quad(V(P[i][0], 0, P[i][1]), V(P[j][0], 0, P[j][1]), V(P[j][0], H, P[j][1]), V(P[i][0], H, P[i][1]), map, out);
  }
  // socket end with its recess
  const E = (y, z, x = 73.5) => V(x, y, z);
  const O = [E(0, -46), E(0, 46), E(H, 46), E(H, -46)];
  const h = [E(1.6, -20), E(1.6, 34), E(8.5, 34), E(8.5, -20)];
  const back = h.map((p) => V(69, p.y, p.z));
  const px = V(1, 0, 0);
  for (let i = 0; i < 4; i++) c.quad(O[i], O[(i + 1) % 4], h[(i + 1) % 4], h[i], mEndR, px);
  const dimWall = strip(DIM);
  c.quad(h[0], h[1], back[1], back[0], strip(PCB), V(0, 1, 0));
  c.quad(h[1], h[2], back[2], back[1], dimWall, V(0, 0, -1));
  c.quad(h[2], h[3], back[3], back[2], dimWall, V(0, -1, 0));
  c.quad(h[3], h[0], back[0], back[3], dimWall, V(0, 0, 1));
  c.quad(back[0], back[1], back[2], back[3], (p) => [su(p.z), sv(p.y)], px);
  // underside
  const Pb = P.map((p) => V(p[0], 0, p[1]));
  for (let i = 1; i < 7; i++) c.tri([Pb[0], Pb[i], Pb[i + 1]], mBottom, V(0, -1, 0));

  // inside, under the lifted corner
  const out4 = [V(L[0], H, L[1]), V(-73.5, H, 46), V(-68.5, H, 51), V(F[0], H, F[1])];
  const in4 = [V(-70.5, H, 14), V(-70.5, H, 44.8), V(-67.3, H, 48), V(-18.6, H, 48)];
  const low = in4.map((p) => V(p.x, 12, p.z));
  const up = V(0, 1, 0);
  for (let i = 0; i < 3; i++) c.quad(out4[i], out4[i + 1], in4[i + 1], in4[i], strip(RIM), up);
  const mid = V(-55, 15, 36);
  for (let i = 0; i < 3; i++) {
    const out = mid.clone().sub(low[i]).add(mid.clone().sub(low[i + 1])).setY(0);
    c.quad(low[i], low[i + 1], in4[i + 1], in4[i], dimWall, out);
  }
  c.quad(low[3], low[0], in4[0], in4[3], dimWall, V(-nx * -1, 0, -nz * -1));
  c.quad(low[0], low[1], low[2], low[3], strip(DIM), up);
  const casing = c.mesh("casing", metal);

  // --- platter edge ---
  const d = builder();
  const arc = RIM_OF_DISC.map(([x, z]) => V(x, 20.12, z));
  for (let i = 1; i < arc.length - 1; i++) d.tri([arc[0], arc[i], arc[i + 1]], mDisc, up);
  const platter = d.mesh("platter", disc);

  // --- lid ---
  const l = builder();
  const lo = (p) => V(p[0], H + lift(p[0], p[1]), p[1]);
  const hi = (p) => V(p[0], 22 + lift(p[0], p[1]), p[1]);
  const lower = [L, P[7], P[0], F, P[1], P[2], P[3], P[4], P[5], P[6]];
  const upper = [[-72.3, 12], [-72.3, 45.3], [-67.8, 49.8], [-14, 49.8], [67.8, 49.8], [72.3, 45.3], [72.3, -45.3], [67.8, -49.8], [-67.8, -49.8], [-72.3, -45.3]];
  for (let i = 0; i < lower.length; i++) {
    const j = (i + 1) % lower.length;
    const out = V(lower[i][0] + lower[j][0], 40, lower[i][1] + lower[j][1]);
    out.x = Math.abs(lower[i][0] - lower[j][0]) < 0.1 ? lower[i][0] : out.x;
    out.z = Math.abs(lower[i][1] - lower[j][1]) < 0.1 ? lower[i][1] : out.z;
    l.quad(lo(lower[i]), lo(lower[j]), hi(upper[j]), hi(upper[i]), mTop, out);
  }
  // flat margin between the lid edge and the foot of the step
  const [Lq, Q7, Q0, Fq, Q1, Q2, Q3, Q4, Q5, Q6] = upper.map(hi);
  const b = B.map(hi);
  const [B2, B1, B0, B12, B11, B10, B9, B8, B7, B6, B5, B4, B3] = b;
  for (const t of [
    [Lq, Q7, Q0], [Lq, Q0, Fq], [Lq, Fq, B1], [Lq, B1, B2], [Fq, Q1, B11], [Fq, B11, B12], [Fq, B12, B0], [Fq, B0, B1],
    [Q1, B10, B11], [Q1, Q2, B10], [Q2, Q3, B10], [Q3, B9, B10], [Q3, Q4, B9], [Q4, B8, B9], [Q4, Q5, B8],
    [Q5, B7, B8], [Q5, B6, B7], [Q5, B5, B6], [Q5, Q6, B5], [Q6, B4, B5], [Q6, B3, B4], [Q6, Lq, B3], [Lq, B2, B3],
  ]) l.tri(t, mTop, up);
  // the pressed step: sloped wall and flat crown
  const area = B.reduce((s, p, i) => { const q = B[(i + 1) % B.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const sg = area > 0 ? 1 : -1;
  const en = B.map((p, i) => {
    const q = B[(i + 1) % B.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(sg * (q[1] - p[1])) / len, (-sg * (q[0] - p[0])) / len]; // outward
  });
  const T = B.map((p, i) => {
    const a = en[(i + B.length - 1) % B.length], e = en[i];
    const k = 3 / (1 + a[0] * e[0] + a[1] * e[1]);
    return [p[0] - (a[0] + e[0]) * k, p[1] - (a[1] + e[1]) * k];
  });
  const crown = T.map((p) => V(p[0], 25.8 + lift(p[0], p[1]), p[1]));
  const slopeN = (i) => V(en[i][0] * 3.8, 3, en[i][1] * 3.8).normalize();
  const round = new Set([9, 10, 11, 12, 0, 1]); // edges that follow the platter
  for (let i = 0; i < B.length; i++) {
    const j = (i + 1) % B.length;
    const prev = (i + B.length - 1) % B.length;
    let ni = slopeN(i), nj = slopeN(i);
    if (round.has(i)) {
      if (round.has(prev)) ni = slopeN(i).add(slopeN(prev)).normalize();
      if (round.has(j)) nj = slopeN(i).add(slopeN(j)).normalize();
    }
    l.quad(b[i], b[j], crown[j], crown[i], mTop, slopeN(i), [ni, nj, nj, ni]);
  }
  for (const t of THREE.ShapeUtils.triangulateShape(T.map((p) => new THREE.Vector2(p[0], p[1])), [])) {
    l.tri(t.map((i) => crown[i]), mTop, up);
  }
  // underside of the bent corner
  l.quad(lo(L), lo(P[7]), lo(P[0]), lo(F), strip(UNDER), V(0, -1, 0));
  const lid = l.mesh("lid", metal);

  // --- curled corner of the label ---
  const f = builder();
  const fa = V(peel[0][0], 25.9, peel[0][1]), fb = V(peel[1][0], 25.9, peel[1][1]), tip = V(30.5, 28.8, 17);
  f.tri([fa, fb, tip], (_, i) => [[FLAP[0] + 4, FLAP[1] + 36], [FLAP[0] + 136, FLAP[1] + 36], [FLAP[0] + 72, FLAP[1] + 3]][i], V(0, 1, 0.4));
  lid.add(f.mesh("label corner", paper));

  const group = new THREE.Group();
  group.name = "hard drive";
  group.add(casing, platter, lid);
  return group;
}
