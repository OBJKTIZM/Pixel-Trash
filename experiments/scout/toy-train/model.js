import * as THREE from "three";

// Toy steam engine, wood and tin. Built in millimetres, returned in metres.
// Front faces +Z. +X is the engine's own left: that is the side that lost its rear wheel.
const LOST = 1;
const PXMM = 3.4;          // texture pixels per millimetre
const SIZE = 1024;

const C = {
  green: "#596750", greenDk: "#404b39", greenLt: "#6c7962",
  black: "#31322f", blackDk: "#20211f", blackLt: "#484943",
  red: "#72413a", redDk: "#512e2a", redLt: "#845650",
  wood: "#7b7263", woodDk: "#585043",
  rust: "#694a39", rustDk: "#4b352b", steel: "#6c6a64",
  dirt: "#4a4339", dust: "#aaa79e", cream: "#b4ad98",
};

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const span = (a, b) => a + (b - a) * rnd();

/* ---------- paint helpers (all in mm) ---------- */

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
function dab(g, x, y, r, col, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(col, a));
  gr.addColorStop(0.5, rgba(col, a * 0.7));
  gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
// slow, soft unevenness
function mottle(g, w, h, light, dark, n = 18, k = 1) {
  for (let i = 0; i < n; i++) {
    dab(g, rnd() * w, rnd() * h, span(8, 22), i % 2 ? light : dark, span(0.07, 0.15) * k);
  }
}
// ragged patch built from many small faint dabs
function patch(g, cx, cy, rx, ry, col, n = 260, a = 0.34, r = 1.8) {
  for (let i = 0; i < n; i++) {
    const t = rnd() * Math.PI * 2;
    const lobe = 1 + 0.28 * Math.sin(t * 3 + cx) + 0.18 * Math.sin(t * 5 + cy);
    const d = Math.sqrt(rnd()) * lobe;
    dab(g, cx + Math.cos(t) * rx * d, cy + Math.sin(t) * ry * d, span(0.5, 1.5) * r, col, a);
  }
}
// soft band of dabs along a line
function band(g, x0, y0, x1, y1, wid, col, a = 0.25) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  for (let i = 0; i < len * 1.6; i++) {
    const t = rnd();
    const swell = 0.6 + 0.4 * Math.sin(t * len * 0.21 + x0) * Math.sin(t * len * 0.083 + y0 + 2);
    dab(g, x0 + (x1 - x0) * t + span(-0.5, 0.5) * wid, y0 + (y1 - y0) * t + span(-0.5, 0.5) * wid,
      wid * swell * span(0.6, 1.3), col, a);
  }
}
function line(g, x0, y0, x1, y1, col, a, w) {
  g.strokeStyle = rgba(col, a);
  g.lineWidth = w;
  g.lineCap = "round";
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
}
// groove: dark line with a soft light edge below or beside it
function groove(g, x0, y0, x1, y1, lx = 0, ly = 0.7) {
  line(g, x0, y0, x1, y1, "#1f211c", 0.5, 0.8);
  line(g, x0 + lx, y0 + ly, x1 + lx, y1 + ly, "#c9c8b8", 0.22, 0.6);
}
function screw(g, x, y, base) {
  dab(g, x + 0.3, y + 0.4, 2.0, "#1c1d19", 0.5);
  g.fillStyle = base; g.beginPath(); g.arc(x, y, 1.15, 0, 7); g.fill();
  dab(g, x - 0.35, y - 0.4, 0.9, "#d8d6c4", 0.45);
}
// rubbed to bare wood, with a few short streaks of grain
function rub(g, cx, cy, rx, ry, along = "y", n = 280) {
  patch(g, cx, cy, rx * 1.12, ry * 1.12, C.greenLt, n * 0.5, 0.22, 1.9);
  patch(g, cx, cy, rx, ry, C.wood, n, 0.42, Math.min(rx, ry) * 0.2 + 0.5);
  for (let i = 0; i < 14; i++) {
    const x = cx + span(-0.6, 0.6) * rx, y = cy + span(-0.6, 0.6) * ry;
    const l = span(0.2, 0.5) * (along === "y" ? ry : rx);
    if (along === "y") line(g, x, y - l, x + span(-0.3, 0.3), y + l, C.woodDk, 0.3, 0.45);
    else line(g, x - l, y, x + l, y + span(-0.3, 0.3), C.woodDk, 0.3, 0.45);
  }
}

/* ---------- atlas ---------- */

function makeAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.fillStyle = C.black; g.fillRect(0, 0, SIZE, SIZE);
  const pad = 4;
  const regions = {}, queue = [];
  // k lowers the density of the places that are seen less
  function add(name, w, h, base, draw, k = 1) { queue.push({ name, w, h, base, draw, k }); }
  function pack(order) {
    let x = 0, y = 0, rowH = 0;
    order.forEach((name, i) => {
      const { w, h, base, draw, k } = queue.find((q) => q.name === name);
      const d = PXMM * k, pw = Math.ceil(w * d) + pad * 2, ph = Math.ceil(h * d) + pad * 2;
      if (x + pw > SIZE) { x = 0; y += rowH; rowH = 0; }
      if (y + ph > SIZE) throw new Error("texture full at " + name);
      const R = { x: x + pad, y: y + pad, d };
      seed = 101 + i * 977;
      g.save();
      g.beginPath(); g.rect(x, y, pw, ph); g.clip();
      g.fillStyle = base; g.fillRect(x, y, pw, ph);
      g.translate(R.x, R.y); g.scale(d, d);
      draw && draw(g, w, h);
      g.restore();
      x += pw; rowH = Math.max(rowH, ph);
      regions[name] = R;
    });
  }
  const uv = (name, u, v) => {
    const R = regions[name];
    return [(R.x + u * R.d) / SIZE, 1 - (R.y + v * R.d) / SIZE];
  };
  return { cv, g, add, pack, uv };
}

function paint(A) {
  const around = 2 * Math.PI * 24;
  // boiler: u = round the barrel (middle = top), v = from the front (0) to the cab
  A.add("boiler", around, 120, C.green, (g, w, h) => {
    mottle(g, w, h, C.greenLt, C.greenDk, 30);
    const top = w / 2;
    // sun-faded, dusty top
    band(g, top, 0, top, h, 16, "#98a08c", 0.035);
    // dirt along the belly and where it meets the cab
    band(g, 14, 0, 14, h, 11, C.dirt, 0.09);
    band(g, w - 14, 0, w - 14, h, 11, C.dirt, 0.09);
    band(g, 0, h - 1, w, h - 1, 3, C.dirt, 0.2);
    // tin boiler bands
    for (const v of [13, 52, 96]) {
      g.fillStyle = rgba(C.black, 0.78); g.fillRect(0, v, w, 3.6);
      line(g, 0, v + 0.3, w, v + 0.3, "#d0cfbd", 0.22, 0.6);
      line(g, 0, v + 4.3, w, v + 4.3, "#1e201b", 0.45, 0.8);
      patch(g, top + span(-4, 4), v + 1.8, 9, 1.6, C.steel, 45, 0.45, 0.8);
    }
    // the one big worn place: the top, where small hands held it
    rub(g, top - 1, 33, 16, 17, "y", 420);
    rub(g, top + 4, 45, 9, 9, "y", 130);
    rub(g, top - 2, 82, 11, 13, "y", 220);
    rub(g, top + 2, 6, 7, 5, "y", 60);
    // a hairline split in the wood, running back from the front
    g.strokeStyle = rgba("#2c2a22", 0.75);
    for (const [a, b, c, d, lw] of [[top - 8, 0, top - 7.4, 8, 0.75], [top - 7.4, 8, top - 8.6, 17, 0.55], [top - 8.6, 17, top - 8, 27, 0.3]]) {
      g.lineWidth = lw; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke();
    }
  });

  A.add("door", 48, 48, C.black, (g) => {
    mottle(g, 48, 48, C.blackLt, C.blackDk, 8);
    const ring = (r, col, a, lw, dy = 0) => {
      g.strokeStyle = rgba(col, a); g.lineWidth = lw;
      g.beginPath(); g.arc(24, 24 + dy, r, 0, 7); g.stroke();
    };
    ring(17, "#16170f", 0.6, 1.2); ring(17, "#b9b8a8", 0.3, 0.7, 1.0);
    ring(19.6, "#8b887c", 0.35, 1.0);
    for (const v of [16.5, 31.5]) { line(g, 8, v, 18, v, "#14150f", 0.55, 1.8); line(g, 8, v - 0.9, 18, v - 0.9, "#8d8b7f", 0.35, 0.6); }
    ring(5, "#12130e", 0.8, 1.7, 0.5); ring(5, "#8d8a7e", 0.85, 1.0);
    for (const [dx, dy] of [[1, 0], [0, 1]]) line(g, 24 - dx * 5, 24 - dy * 5, 24 + dx * 5, 24 + dy * 5, "#77746a", 0.8, 0.9);
    screw(g, 24, 24, C.steel);
    band(g, 8, 40, 40, 40, 4, C.dirt, 0.2);
  });

  // cab front wall, seen from ahead
  const wallDraw = (inside) => (g, w, h) => {
    mottle(g, w, h, C.greenLt, C.greenDk, 12);
    const win = (cx) => {
      const p = () => { g.beginPath(); g.moveTo(cx - 6, 31); g.lineTo(cx - 6, 20); g.arc(cx, 20, 6, Math.PI, 0); g.lineTo(cx + 6, 31); g.closePath(); };
      p(); g.fillStyle = "#2c2d27"; g.fill();
      dab(g, cx + 2, 28, 6, C.dust, 0.16);
      p(); g.strokeStyle = rgba(C.black, 0.9); g.lineWidth = 1.8; g.stroke();
      line(g, cx - 6, 32.5, cx + 6, 32.5, "#cdccba", 0.4, 0.8);
    };
    win(15); win(w - 15);
    band(g, 0, h, w, h, 4, C.dirt, 0.22);
    if (inside) {
      g.fillStyle = "rgba(40,38,30,0.22)"; g.fillRect(0, 0, w, h);
      // firebox door and two gauges
      g.fillStyle = C.blackDk; g.beginPath(); g.arc(w / 2, h - 12, 8, Math.PI, 0); g.lineTo(w / 2 + 8, h - 4); g.lineTo(w / 2 - 8, h - 4); g.fill();
      line(g, w / 2 - 5, h - 9, w / 2 + 5, h - 9, "#77746a", 0.8, 1.2);
      for (const dx of [-7, 7]) { g.fillStyle = C.cream; g.beginPath(); g.arc(w / 2 + dx, h - 27, 3, 0, 7); g.fill(); line(g, w / 2 + dx, h - 27, w / 2 + dx + 1.4, h - 29, "#2a2a22", 0.9, 0.6); }
    } else {
      groove(g, 2.5, 4, 2.5, h - 3, 0.7, 0); groove(g, w - 2.5, 4, w - 2.5, h - 3, 0.7, 0);
      // corners rubbed to wood
      rub(g, 1, 9, 5.5, 13, "y", 150);
      rub(g, w - 1, 12, 6.5, 17, "y", 220);
      rub(g, 1.5, h - 5, 5, 7, "y", 80);
    }
  };
  A.add("wallFront", 66, 72, C.green, wallDraw(false));
  A.add("wallIn", 66, 72, C.green, wallDraw(true), 0.6);

  // cab side: u runs left to right as seen from outside, v from the post top down
  A.add("side", 62, 65, C.green, (g, w, h) => {
    mottle(g, w, h, C.greenLt, C.greenDk, 14);
    band(g, 0, h, w, h, 4, C.dirt, 0.22);
    // number plate (on the lower sheet)
    const cx = 31, cy = h - 11.5;
    const oval = (rx, ry) => { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); };
    oval(14, 8); g.fillStyle = "#353630"; g.fill();
    oval(12.4, 6.5); g.strokeStyle = rgba(C.cream, 0.85); g.lineWidth = 0.9; g.stroke();
    g.fillStyle = rgba(C.cream, 0.95); g.font = "bold 9px Georgia, serif";
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("No 4", cx, cy + 0.4);
    patch(g, cx + 7, cy - 3, 4, 3, "#353630", 40, 0.3, 0.9);
    groove(g, 3, h - 2.5, w - 3, h - 2.5);
    for (const sx of [5, w - 6]) screw(g, sx, h - 17, C.greenDk);
    // corners rubbed: the post edge at each end and the sill corner
    rub(g, 0.5, 14, 4, 17, "y", 130);
    rub(g, w - 0.5, h - 18, 5, 13, "y", 130);
    rub(g, 3, h - 2, 7, 4, "x", 70);
  });

  // roof: u = across the arch, v = 0 at the back edge
  A.add("roof", 80, 78, "#53604b", (g, w, h) => {
    mottle(g, w, h, C.greenLt, C.greenDk, 16, 0.45);
    // one even haze of dust along the crown, a little thicker toward the back
    for (const [x0, y0, x1, y1, stops] of [[0, 0, w, 0, [0, 0.13, 0]], [0, 0, 0, h, [0.14, 0.02, 0]]]) {
      const gr = g.createLinearGradient(x0, y0, x1, y1);
      stops.forEach((a, i) => gr.addColorStop(i / 2, rgba(C.dust, a)));
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
    for (const u of [13, w - 13]) groove(g, u, 0, u, h, 0.8, 0);
    rub(g, 3, h - 3, 14, 12, "y", 240);
    rub(g, w - 2, h - 2, 10, 9, "y", 130);
    rub(g, w - 3, 3, 9, 11, "y", 130);
    rub(g, 2, 2, 7, 7, "y", 80);
    band(g, 1, 0, 1, h, 1.2, C.wood, 0.2);
  });
  A.add("roofUnder", 40, 40, "#47513f", (g) => mottle(g, 40, 40, C.greenDk, C.dirt, 8), 0.5);
  A.add("roofEdge", 80, 6, C.greenDk, (g, w, h) => {
    mottle(g, w, h, C.green, C.dirt, 8);
    patch(g, 2, 3, 9, 3, C.wood, 90, 0.4, 1);
    patch(g, w - 3, 3, 8, 3, C.wood, 80, 0.4, 1);
  });

  A.add("dome", 70, 22, C.green, (g, w, h) => {
    mottle(g, w, h, C.greenLt, C.greenDk, 8);
    band(g, 0, h - 2, w, h - 2, 3, C.dirt, 0.2);
    g.fillStyle = rgba(C.black, 0.75); g.fillRect(0, h - 7, w, 2.4);
    line(g, 0, h - 7, w, h - 7, "#d0cfbd", 0.25, 0.6);
    rub(g, w / 2 + 3, 5, 12, 6, "x", 140);   // crown, part of the boiler's top
  });

  for (const [name, turn] of [["wheelA", 0.3], ["wheelB", 2.4]]) {
    A.add(name, 37, 37, C.red, (g) => {
      const m = 18.5;
      mottle(g, 37, 37, C.redLt, C.redDk, 7);
      const ring = (r, col, a, lw, dx = 0, dy = 0) => {
        g.strokeStyle = rgba(col, a); g.lineWidth = lw;
        g.beginPath(); g.arc(m + dx, m + dy, r, 0, 7); g.stroke();
      };
      ring(17.6, C.redLt, 0.55, 1.4);
      ring(14.2, "#2c1b17", 0.6, 1.3); ring(14.2, "#d5bdae", 0.28, 0.7, 0.5, 0.9);
      // turned, raised hub
      dab(g, m + 0.6, m + 0.9, 8.5, "#2c1b17", 0.45);
      g.fillStyle = C.red; g.beginPath(); g.arc(m, m, 6, 0, 7); g.fill();
      ring(6, "#2c1b17", 0.55, 0.9); ring(5.1, "#d5bdae", 0.3, 0.7, -0.3, -0.4);
      screw(g, m, m, C.steel);
      band(g, m - 12, m + 14, m + 12, m + 14, 3, C.dirt, 0.14);
      // one crack in from the rim, along the grain
      line(g, m + Math.cos(turn) * 18.5, m + Math.sin(turn) * 18.5, m + Math.cos(turn + 0.08) * 12, m + Math.sin(turn + 0.08) * 12, "#2a1c17", 0.55, 0.45);
    });
  }
  A.add("wheelIn", 37, 37, C.redDk, (g) => {
    mottle(g, 37, 37, C.red, C.dirt, 8);
    dab(g, 18.5, 18.5, 8, "#1e1713", 0.6);
  }, 0.5);
  A.add("tread", 116, 12, C.red, (g, w, h) => {
    mottle(g, w, h, C.redLt, C.redDk, 14);
    band(g, 0, h / 2, w, h / 2, 2.4, C.dirt, 0.17);
    line(g, 0, 1.2, w, 1.2, C.redLt, 0.55, 1.1);
    line(g, 0, h - 1.2, w, h - 1.2, C.redLt, 0.45, 1.1);
  });

  // black paintwork: footplate and frame
  A.add("deck", 204, 72, C.black, (g, w, h) => {
    mottle(g, w, h, C.blackLt, C.blackDk, 30);
    band(g, 0, 0, w, 0, 6, C.dirt, 0.12);
    band(g, 0, h, w, h, 6, C.dirt, 0.12);
    patch(g, 14, h / 2, 16, 26, C.dust, 160, 0.035, 4);
    for (let u = 8; u < w - 4; u += 31.3) screw(g, u, 4, C.blackLt);
  }, 0.7);
  A.add("skirt", 204, 17, C.black, (g, w, h) => {
    mottle(g, w, h, C.blackLt, C.blackDk, 24);
    band(g, 0, h, w, h, 4.5, C.dirt, 0.2);
    line(g, 0, 0.8, w, 0.8, "#8d8b7f", 0.35, 1);
    for (const u of [7, 38, 80, 129, 168, 196]) screw(g, u, 4.5, C.blackLt);
  }, 0.8);

  // cow catcher face: u along the slope from nose to side, v from top to foot
  A.add("cow", 44, 34, C.black, (g, w, h) => {
    mottle(g, w, h, C.blackLt, C.blackDk, 9);
    // slats lean outward as they run down
    for (let u = -3; u < w; u += 9.2) {
      line(g, u + 3, 7, u + 13, h - 3, "#10110d", 0.92, 3.4);
      line(g, u + 6, 7, u + 16, h - 3, "#8c8a7e", 0.7, 1.0);
      line(g, u + 0.6, 7, u + 10.6, h - 3, "#10110d", 0.6, 0.7);
    }
    g.fillStyle = C.black; g.fillRect(0, 0, w, 6);
    mottle(g, w, 6, C.blackLt, C.blackDk, 4);
    line(g, 0, 0.8, w, 0.8, "#8c8a7e", 0.55, 1.2);
    line(g, 0, 6.2, w, 6.2, "#10110d", 0.7, 1.1);
    band(g, 0, h, w, h, 4, C.dirt, 0.22);
    // the nose, knocked and rubbed down to grey-brown wood
    patch(g, 0, h - 8, 6, 12, C.woodDk, 220, 0.36, 1.5);
    patch(g, 0, h - 5, 3, 6, C.wood, 60, 0.28, 1.1);
    patch(g, 0, 13, 3, 12, C.woodDk, 90, 0.34, 1.2);
    for (let i = 0; i < 8; i++) { const u = span(0.4, 4.5), v = span(h - 18, h - 4); line(g, u, v, u + 0.5, v + span(2, 5), C.woodDk, 0.4, 0.45); }
  });

  A.add("chim", 60, 20, C.black, (g, w, h) => {
    mottle(g, w, h, C.blackLt, C.blackDk, 8);
    g.fillStyle = rgba(C.blackLt, 0.8); g.fillRect(0, h - 8, w, 3);
    line(g, 0, h - 8, w, h - 8, "#a5a395", 0.35, 0.6);
    line(g, 0, h - 4.7, w, h - 4.7, "#17180f", 0.55, 0.8);
  });
  // snapped end: splintered wood under the paint, dim bore
  A.add("break", 24, 24, "#4b4339", (g) => {
    mottle(g, 24, 24, C.woodDk, C.blackDk, 12);
    for (let i = 0; i < 24; i++) {
      const u = span(2, 22), v = span(2, 20);
      line(g, u, v, u + span(-0.4, 0.4), v + span(1.5, 4), i % 2 ? "#766a59" : "#2e2720", 0.45, 0.5);
    }
  });
  A.add("bore", 16, 16, "#37322a", (g) => { dab(g, 8, 8, 8, "#191712", 0.85); dab(g, 11, 12, 4, C.dust, 0.2); });

  // rusted tin: rod and hook
  A.add("rust", 150, 8, "#6b6259", (g, w, h) => {
    mottle(g, w, h, C.steel, C.rustDk, 14);
    band(g, 0, h, w, h, 3.4, C.rust, 0.4);
    band(g, 0, h * 0.72, w, h * 0.72, 1.6, C.rust, 0.2);
    for (const [u, r] of [[4, 11], [34, 8], [62, 14], [93, 9], [114, 6], [131, 8]]) {
      patch(g, u, h * 0.6, r, h * 0.6, C.rust, 160, 0.45, 1.2);
      patch(g, u + 1, h * 0.8, r * 0.5, h * 0.3, C.rustDk, 40, 0.3, 0.8);
    }
    line(g, 0, 1, w, 1, "#a19c90", 0.45, 0.9);
    // pin heads
    g.fillStyle = "#332b25"; g.fillRect(138, 0, 12, 8);
    g.fillStyle = "#8d877b"; g.beginPath(); g.arc(144, 4, 2.7, 0, 7); g.fill();
    patch(g, 144.6, 5, 1.8, 1.4, C.rust, 30, 0.4, 0.7);
  });
}

// fine, low-contrast grain over everything
function grain(g) {
  const img = g.getImageData(0, 0, SIZE, SIZE), d = img.data;
  const cell = 2, n = SIZE / cell;
  const noise = new Float32Array(n * n);
  for (let i = 0; i < noise.length; i++) noise[i] = rnd() - 0.5;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const k = 1 + noise[((y / cell) | 0) * n + ((x / cell) | 0)] * 0.09 + (rnd() - 0.5) * 0.035;
    const i = (y * SIZE + x) * 4;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
  }
  g.putImageData(img, 0, 0);
}

/* ---------- geometry helpers ---------- */

const V = (x, y, z) => new THREE.Vector3(x, y, z);

class Part {
  constructor(A) { this.A = A; this.p = []; this.n = []; this.t = []; }
  // verts: [pos, [u,v] mm, normal?]; `out` says which way the face looks
  tri(region, a, b, c, out) {
    const fn = b[0].clone().sub(a[0]).cross(c[0].clone().sub(a[0]));
    if (fn.dot(out) < 0) { [b, c] = [c, b]; fn.negate(); }
    fn.normalize();
    for (const [pos, uv, nor] of [a, b, c]) {
      this.p.push(pos.x, pos.y, pos.z);
      const m = nor || fn;
      this.n.push(m.x, m.y, m.z);
      this.t.push(...this.A.uv(region, uv[0], uv[1]));
    }
  }
  quad(region, a, b, c, d, out) { this.tri(region, a, b, c, out); this.tri(region, a, c, d, out); }
  // flat polygon, ear clipped; pts: 3D, uvs: mm
  poly(region, pts, uvs, out) {
    const ax = Math.abs(out.x), ay = Math.abs(out.y);
    const flat = pts.map((p) => ax > 0.5 ? new THREE.Vector2(p.z, p.y) : ay > 0.5 ? new THREE.Vector2(p.x, p.z) : new THREE.Vector2(p.x, p.y));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat, []))
      this.tri(region, [pts[i], uvs[i]], [pts[j], uvs[j]], [pts[k], uvs[k]], out);
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  }
}

// a box face chosen by letter, with a window of a region laid over it
function boxFaces(P, region, x0, x1, y0, y1, z0, z1, faces, uoff = 0, voff = 0) {
  const L = z1 - z0, W = x1 - x0, H = y1 - y0;
  const f = {
    R: [[V(x1, y1, z1), V(x1, y1, z0), V(x1, y0, z0), V(x1, y0, z1)], L, H, V(1, 0, 0)],
    L: [[V(x0, y1, z0), V(x0, y1, z1), V(x0, y0, z1), V(x0, y0, z0)], L, H, V(-1, 0, 0)],
    F: [[V(x0, y1, z1), V(x1, y1, z1), V(x1, y0, z1), V(x0, y0, z1)], W, H, V(0, 0, 1)],
    B: [[V(x1, y1, z0), V(x0, y1, z0), V(x0, y0, z0), V(x1, y0, z0)], W, H, V(0, 0, -1)],
    T: [[V(x0, y1, z0), V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0)], L, W, V(0, 1, 0), true],
    U: [[V(x0, y0, z0), V(x0, y0, z1), V(x1, y0, z1), V(x1, y0, z0)], L, W, V(0, -1, 0), true],
  };
  for (const k of faces) {
    const [c, w, h, out, flat] = f[k];
    const uv = flat ? [[0, 0], [w, 0], [w, h], [0, h]] : [[0, 0], [w, 0], [w, h], [0, h]];
    const v = c.map((p, i) => [p, [uv[i][0] + uoff, uv[i][1] + voff]]);
    P.quad(region, v[0], v[1], v[2], v[3], out);
  }
}

/* ---------- the engine ---------- */

export default function make() {
  seed = 7;
  const A = makeAtlas();
  paint(A);
  A.pack(["boiler", "wallFront", "side", "roof", "door", "deck", "wallIn", "wheelA", "wheelB", "cow", "break",
    "roofUnder", "wheelIn", "bore", "skirt", "dome", "chim", "tread", "rust", "roofEdge"]);
  grain(A.g);
  const tex = new THREE.CanvasTexture(A.cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.04 });

  const group = new THREE.Group();
  group.name = "toy_train";
  const add = (part, name) => { const m = part.mesh(name, mat); group.add(m); return m; };
  const TAU = Math.PI * 2;

  // ---- chassis
  const body = new Part(A);
  boxFaces(body, "skirt", -27, 27, 21, 37, -104, 96, "RLBF");
  boxFaces(body, "deck", -27, 27, 21, 37, -104, 96, "U");
  boxFaces(body, "skirt", -35, 35, 37, 45, -106, 96, "RLFB");
  boxFaces(body, "deck", -35, 35, 37, 45, -106, 96, "TU");

  // ---- cow catcher: a bent sheet, seen from both sides
  {
    const P = new Part(A);
    const tl = V(-27, 37, 96), tr = V(27, 37, 96), tn = V(0, 37, 106);
    const bn = V(0, 8, 120);
    for (const x of [-1, 1]) {
      const top = x < 0 ? tl : tr, bl = V(32 * x, 8, 96);
      // foot of the sheet, corner to nose: three points with two shallow notches
      const at = (f, lift) => bl.clone().lerp(bn, f).lerp(top.clone().lerp(tn, f), lift);
      const uvAt = (f, lift) => [44 * (1 - f) + (33 * (1 - f) - 44 * (1 - f)) * lift, 34 * (1 - lift)];
      const foot = [[0, 0], [0.25, 0.17], [0.5, 0], [0.75, 0.17], [1, 0]];
      const pts = [tn, top, ...foot.map(([f, l]) => at(f, l))];
      const uvs = [[0, 0], [33, 0], ...foot.map(([f, l]) => uvAt(f, l))];
      P.poly("cow", pts, uvs, V(x, 0.5, 1));
    }
    P.tri("deck", [tl, [10, 10]], [tn, [42, 20]], [tr, [10, 72]], V(0, 1, 0));
    const sheet = mat.clone();
    sheet.name = "sheet";
    sheet.side = THREE.DoubleSide;
    group.add(P.mesh("cow_catcher", sheet));
  }

  // ---- boiler
  {
    const N = 16, cy = 68, R = 24;
    const ring = (r, z, nz) => Array.from({ length: N + 1 }, (_, i) => {
      const t = -Math.PI + (i / N) * TAU;
      const nor = V(Math.sin(t) * (1 - Math.abs(nz)), Math.cos(t) * (1 - Math.abs(nz)), nz).normalize();
      return { p: V(Math.sin(t) * r, cy + Math.cos(t) * r, z), u: (t + Math.PI) * R, n: nor, t };
    });
    const a = ring(R, -38, 0), b = ring(R, 78.5, 0), c = ring(R, 78.5, 0.35), d = ring(21, 82, 0.6);
    for (let i = 0; i < N; i++) {
      const out = V(a[i].p.x + a[i + 1].p.x, a[i].p.y + a[i + 1].p.y - 2 * cy, 0).normalize();
      const q = (r, j, v) => [r[j].p, [r[j].u, v], r[j].n];
      body.quad("boiler", q(a, i, 120), q(a, i + 1, 120), q(b, i + 1, 3.5), q(b, i, 3.5), out);
      body.quad("boiler", q(c, i, 3.5), q(c, i + 1, 3.5), q(d, i + 1, 0), q(d, i, 0), out.clone().setZ(0.8));
    }
    const pts = d.slice(0, N).map((s) => s.p);
    body.poly("door", pts, pts.map((p) => [24 + p.x, 24 - (p.y - cy)]), V(0, 0, 1));
  }

  // ---- dome
  {
    const N = 10, z = 2;
    const prof = [[11.5, 88.8, 0.05, 22], [11, 99, 0.3, 12], [7.6, 104.5, 0.75, 5]];
    const rings = prof.map(([r, y, ny, v]) => Array.from({ length: N + 1 }, (_, i) => {
      const t = -Math.PI + (i / N) * TAU, h = Math.sqrt(1 - ny * ny);
      return [V(Math.sin(t) * r, y, z + Math.cos(t) * r), [(i / N) * 70, v], V(Math.sin(t) * h, ny, Math.cos(t) * h)];
    }));
    for (let i = 0; i < N; i++) {
      const out = rings[0][i][2].clone().add(rings[0][i + 1][2]).setY(0.4);
      for (let k = 0; k < 2; k++) body.quad("dome", rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k + 1][i], out);
      body.tri("dome", rings[2][i], rings[2][i + 1], [V(0, 107, z), [((i + 0.5) / N) * 70, 0], V(0, 1, 0)], V(0, 1, 0));
    }
  }
  add(body, "body");

  // ---- snapped chimney
  {
    const P = new Part(A), N = 12, z = 52, r = 9.5;
    const tops = [101, 101.5, 102.5, 104, 104.5, 103.5, 102, 101, 100, 99.5, 99.5, 100];
    const at = (i, rad, y) => { const t = (i / N) * TAU; return V(Math.sin(t) * rad, y, z + Math.cos(t) * rad); };
    const nor = (i) => { const t = (i / N) * TAU; return V(Math.sin(t), 0, Math.cos(t)); };
    const floor = [];
    for (let i = 0; i < N; i++) {
      const j = i + 1, yi = tops[i], yj = tops[j % N];
      const u0 = (i / N) * 60, u1 = (j / N) * 60;
      P.quad("chim", [at(i, r, 89), [u0, 20], nor(i)], [at(j, r, 89), [u1, 20], nor(j)],
        [at(j, r, yj), [u1, 109 - yj], nor(j)], [at(i, r, yi), [u0, 109 - yi], nor(i)], nor(i + 0.5));
      // splintered wall sloping into the bore
      const flatUV = (p) => [12 + p.x * 1.1, 12 + (p.z - z) * 1.1];
      const a = at(i, r, yi), b = at(j, r, yj), c = at(j, 6, 96.5), d = at(i, 6, 96.5);
      const out = V(-nor(i + 0.5).x * 0.3, 1, -nor(i + 0.5).z * 0.3);
      P.quad("break", [a, flatUV(a)], [b, flatUV(b)], [c, flatUV(c)], [d, flatUV(d)], out);
      floor.push(d);
    }
    P.poly("bore", floor, floor.map((p) => [8 + p.x, 8 + p.z - z]), V(0, 1, 0));
    add(P, "chimney_stump");
  }

  // ---- cab
  const roofX = [-38, -22.8, -7.6, 7.6, 22.8, 38];
  const knot = (x) => 103 + 13 * (1 - (x / 38) ** 2);
  const roofY = (x) => {
    for (let i = 0; i < roofX.length - 1; i++) {
      const a = roofX[i], b = roofX[i + 1];
      if (x >= a && x <= b) return knot(a) + (knot(b) - knot(a)) * ((x - a) / (b - a));
    }
    return knot(x);
  };
  {
    const P = new Part(A);
    // front wall
    const xs = [33, 22.8, 7.6, -7.6, -22.8, -33];
    const outline = [[-33, 45], [33, 45], ...xs.map((x) => [x, roofY(x)])];
    P.poly("wallFront", outline.map(([x, y]) => V(x, y, -36)), outline.map(([x, y]) => [x + 33, 117 - y]), V(0, 0, 1));
    P.poly("wallIn", outline.map(([x, y]) => V(x, y, -41)), outline.map(([x, y]) => [33 - x, 117 - y]), V(0, 0, -1));
    for (const s of [-1, 1]) {
      const x = 33 * s, top = roofY(33);
      P.quad("side", [V(x, 45, -36), [1, 65]], [V(x, 45, -41), [6, 65]], [V(x, top, -41), [6, 4]], [V(x, top, -36), [1, 4]], V(s, 0, 0));
    }
    // side sheets with their rear posts
    for (const s of [-1, 1]) {
      const prof = (x) => [[-102, 45], [-41, 45], [-41, 74], [-52, 66], [-93, 66], [-95, roofY(x)], [-102, roofY(x)]];
      const uvOf = (z, y) => [s > 0 ? -41 + 1 - z : z + 102, 110 - y];
      for (const [x, out] of [[33 * s, s], [29 * s, -s]]) {
        const pr = prof(x);
        const inner = out !== s;
        P.poly(inner ? "roofUnder" : "side", pr.map(([z, y]) => V(x, y, z)),
          pr.map(([z, y]) => inner ? [(z + 102) * 0.62, (110 - y) * 0.6] : uvOf(z, y)), V(out, 0, 0));
      }
      const po = prof(33 * s), pi = prof(29 * s);
      for (const [i, j, o] of [[2, 3, V(0, 1, 0.4)], [3, 4, V(0, 1, 0)], [4, 5, V(0, 0, 1)], [6, 0, V(0, 0, -1)]]) {
        const a = V(33 * s, po[i][1], po[i][0]), b = V(33 * s, po[j][1], po[j][0]);
        const c = V(29 * s, pi[j][1], pi[j][0]), d = V(29 * s, pi[i][1], pi[i][0]);
        const long = a.distanceTo(b);
        P.quad("roofEdge", [a, [4, 1]], [b, [4 + long, 1]], [c, [4 + long, 5]], [d, [4, 5]], o);
      }
    }
    // low back sheet
    boxFaces(P, "wallIn", -29, 29, 45, 63, -102, -98, "F", 4, 52);
    boxFaces(P, "wallFront", -29, 29, 45, 63, -102, -98, "B", 4, 52);
    boxFaces(P, "roofEdge", -29, 29, 45, 63, -102, -98, "T", 12, 1);
    add(P, "cab");

    // curved tin roof
    const Q = new Part(A), z0 = -110, z1 = -32, th = 4;
    let arc = 0;
    for (let i = 0; i < 5; i++) {
      const a = roofX[i], b = roofX[i + 1], ya = knot(a), yb = knot(b);
      const len = Math.hypot(b - a, yb - ya);
      const nAt = (x) => V((26 * x) / (38 * 38), 1, 0).normalize();
      Q.quad("roof", [V(a, ya + th, z0), [arc, 0], nAt(a)], [V(b, yb + th, z0), [arc + len, 0], nAt(b)],
        [V(b, yb + th, z1), [arc + len, 78], nAt(b)], [V(a, ya + th, z1), [arc, 78], nAt(a)], V(0, 1, 0));
      Q.quad("roofUnder", [V(a, ya, z0), [i * 7, 0]], [V(b, yb, z0), [i * 7 + 7, 0]], [V(b, yb, z1), [i * 7 + 7, 40]], [V(a, ya, z1), [i * 7, 40]], V(0, -1, 0));
      for (const [z, o] of [[z0, -1], [z1, 1]]) {
        const ua = o > 0 ? arc : 79 - arc, ub = o > 0 ? arc + len : 79 - arc - len;
        Q.quad("roofEdge", [V(a, ya, z), [ua, 5]], [V(b, yb, z), [ub, 5]], [V(b, yb + th, z), [ub, 1]], [V(a, ya + th, z), [ua, 1]], V(0, 0, o));
      }
      arc += len;
    }
    for (const x of [-38, 38])
      Q.quad("roofEdge", [V(x, knot(x), z0), [1, 5]], [V(x, knot(x), z1), [79, 5]], [V(x, knot(x) + th, z1), [79, 1]], [V(x, knot(x) + th, z0), [1, 1]], V(x, 0, 0));
    add(Q, "roof");
  }

  // ---- wheels, stub axle, rods, pins
  const zW = { rear: -68, mid: -20, front: 56 }, WR = 18.5, pinY = 15.5;
  for (const s of [-1, 1]) {
    const side = s > 0 ? "left" : "right";
    for (const [name, z] of Object.entries(zW)) {
      if (name === "rear" && s === LOST) continue;
      const P = new Part(A), N = 12;
      const ang = (i) => (i / N) * TAU;             // a corner points straight down
      const at = (x, i, r = WR) => V(x * s, WR - Math.cos(ang(i)) * r, z + Math.sin(ang(i)) * r);
      const nr = (i) => V(0, -Math.cos(ang(i)), Math.sin(ang(i)));
      const turn = name === "mid" ? 1.9 : name === "front" ? 4.1 : 0;
      for (let i = 0; i < N; i++)
        P.quad("tread", [at(27, i), [(i / N) * 116, 12], nr(i)], [at(27, i + 1), [((i + 1) / N) * 116, 12], nr(i + 1)],
          [at(39, i + 1), [((i + 1) / N) * 116, 0], nr(i + 1)], [at(39, i), [(i / N) * 116, 0], nr(i)], nr(i + 0.5));
      for (const [x, out, reg] of [[39, s, name === "mid" ? "wheelB" : "wheelA"], [27, -s, "wheelIn"]]) {
        const pts = Array.from({ length: N }, (_, i) => at(x, i));
        const c = Math.cos(turn), sn = Math.sin(turn);
        P.poly(reg, pts, pts.map((p) => {
          const du = -(p.z - z) * out, dv = -(p.y - WR);
          return [18.5 + du * c - dv * sn, 18.5 + du * sn + dv * c];
        }), V(out, 0, 0));
      }
      add(P, `wheel_${name}_${side}`);
    }
    // side rod; on the broken side it now joins only the two wheels left
    const rod = new Part(A);
    const z0 = (s === LOST ? zW.mid : zW.rear) - 7, z1 = zW.front + 7, xa = Math.min(39 * s, 41.5 * s), xb = Math.max(39 * s, 41.5 * s);
    boxFaces(rod, "rust", xa, xb, pinY - 3, pinY + 3, z0, z1, "RLTUFB", 0, 1);
    // crank pins
    for (const [name, z] of Object.entries(zW)) {
      if (name === "rear" && s === LOST) continue;
      const tip = V(43 * s, pinY, z);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU, b = ((i + 1) / 6) * TAU;
        const pa = V(41.3 * s, pinY + Math.cos(a) * 3.9, z + Math.sin(a) * 3.9);
        const pb = V(41.3 * s, pinY + Math.cos(b) * 3.9, z + Math.sin(b) * 3.9);
        const spot = (t) => [144 + Math.sin(t) * 3.6, 4 - Math.cos(t) * 3.6];
        rod.tri("rust", [pa, spot(a)], [pb, spot(b)], [tip, [144, 4]], V(s, 0, 0));
      }
    }
    add(rod, `rod_${side}`);
  }
  {
    // the lost wheel's hub, snapped off short
    const P = new Part(A), N = 7, s = LOST, z = zW.rear, r = 10;
    const at = (x, i) => V(x * s, WR - Math.cos((i / N) * TAU) * r, z + Math.sin((i / N) * TAU) * r);
    const nr = (i) => V(0, -Math.cos((i / N) * TAU), Math.sin((i / N) * TAU));
    for (let i = 0; i < N; i++)
      P.quad("tread", [at(27, i), [i * 9, 10], nr(i)], [at(27, i + 1), [i * 9 + 9, 10], nr(i + 1)],
        [at(34, i + 1), [i * 9 + 9, 2], nr(i + 1)], [at(34, i), [i * 9, 2], nr(i)], nr(i + 0.5));
    const end = Array.from({ length: N }, (_, i) => at(34, i));
    P.poly("break", end, end.map((p) => [12 + (p.z - z), 12 - (p.y - WR)]), V(s, 0, 0));
    add(P, "axle_stub");
  }

  // ---- hook
  {
    const P = new Part(A), N = 3, r = 2.6;
    const path = [V(0, 30, -104), V(0, 29, -114), V(0, 31.5, -118), V(0, 37, -118), V(0, 40, -113.5)];
    const rings = path.map((p, k) => {
      const tan = path[Math.min(k + 1, path.length - 1)].clone().sub(path[Math.max(k - 1, 0)]).normalize();
      const e1 = V(1, 0, 0), e2 = tan.clone().cross(e1).normalize();
      return Array.from({ length: N + 1 }, (_, i) => {
        const a = (i / N) * TAU;
        const n = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
        return [p.clone().addScaledVector(n, r), [60 + k * 9, 1 + i * 2], n];
      });
    });
    for (let k = 0; k < path.length - 1; k++)
      for (let i = 0; i < N; i++)
        P.quad("rust", rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k + 1][i], rings[k][i][2].clone().add(rings[k][i + 1][2]));
    const last = rings[path.length - 1];
    P.tri("rust", [last[0][0], [90, 1]], [last[1][0], [93, 4]], [last[2][0], [90, 7]], V(0, 0.6, 1));
    add(P, "hook");
  }

  settle(group, zW);
  group.scale.setScalar(0.001);
  const out = new THREE.Group();
  out.name = "toy_train";
  out.add(group);
  return out;
}

// Let it down on to the empty corner: tip about the line from the lost side's middle
// wheel to the other side's rear wheel until the next point meets the ground.
function settle(group, zW) {
  const s = LOST;
  const p1 = V(39 * s, 0, zW.mid), p2 = V(-27 * s, 0, zW.rear);
  const axis = p1.clone().sub(p2).normalize();
  const toward = V(-axis.z, 0, axis.x);
  if (toward.dot(V(s * 40, 0, zW.rear - 10).sub(p1)) < 0) toward.negate();
  const pts = [];
  for (const m of group.children) {
    const a = m.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) pts.push(V(a.getX(i), a.getY(i), a.getZ(i)));
  }
  let angle = Infinity;
  for (const p of pts) {
    const d = p.clone().sub(p1).dot(toward);
    if (d > 0.5) angle = Math.min(angle, Math.atan2(p.y, d));
  }
  const q = new THREE.Quaternion().setFromAxisAngle(axis, angle);
  if (toward.clone().applyQuaternion(q).y > 0) q.invert();
  const box = new THREE.Box3();
  for (const p of pts) box.expandByPoint(p.sub(p1).applyQuaternion(q).add(p1));
  const shift = V(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  for (const m of group.children) {
    m.geometry.translate(-p1.x, -p1.y, -p1.z);
    m.geometry.applyQuaternion(q);
    m.geometry.translate(p1.x + shift.x, p1.y + shift.y, p1.z + shift.z);
  }
}
