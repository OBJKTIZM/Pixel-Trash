import * as THREE from "three";

// A 600 ml lab beaker, found standing on a bench: a bite out of the rim, a crack
// running down from it, blue crystals dried in the bottom. Units are metres.

const MM = 0.001;
const RAD = Math.PI / 180;

let seed = 7411;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a, b) => a + (b - a) * rnd();

// ---------------------------------------------------------------- shape (mm)

const R = 43.5; // outer wall
// angle from the front (+Z) toward +X, in degrees. The spout is at -90.
const COLS = [-170, -148, -128, -112, -101, -90, -79, -68, -50, -30, -10, 10, 18, 26, 36, 46, 56, 66, 84, 106, 128, 150];
const BITE = { 26: 107, 36: 91, 46: 105, 56: 99 }; // height left standing
const SPOUT = { "-90": 1, "-101": 0.36, "-79": 0.36 };

// profile rows: radius, height, texture distance up the wall, normal (out, up)
const ROWS = [
  { r: 39.5, y: 0, s: 0, n: [0.3, -0.95], spout: 0 },
  { r: 42.6, y: 1.7, s: 2.6, n: [0.75, -0.66], spout: 0 },
  { r: R, y: 6, s: 7.4, n: [1, -0.04], spout: 0 },
  { r: R, y: 117.5, s: 117.5, n: [1, 0], spout: 0.8, dip: 11 }, // wall top
  { r: 45.9, y: 121.4, s: 121.6, n: [0.97, 0.22], spout: 6.0, dip: 2 }, // bead
  { r: 45.0, y: 125, s: 125, n: [0.25, 0.97], spout: 8.6 }, // top of bead
  { r: 42.0, y: 123.8, s: 127.4, n: [-0.75, 0.66], spout: 8.0 }, // inner lip
];

const pos = (deg, r, y) => [Math.sin(deg * RAD) * r * MM, y * MM, Math.cos(deg * RAD) * r * MM];

function rowPoint(deg, i) {
  const row = ROWS[i];
  const k = SPOUT[String(deg > 180 ? deg - 360 : deg)] || 0;
  const r = row.r + row.spout * k;
  const y = row.y - (row.dip || 0) * k;
  return { r, y, s: row.s - (row.dip || 0) * k };
}

// ---------------------------------------------------------------- texture

const W = 512;
const wallX = (deg) => ((deg + 180) / 360) * W;
const wallY = (mm) => 238 - mm * 1.85;
const uv = (px, py) => [px / W, 1 - py / W];

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const g = c.getContext("2d");
  g.clearRect(0, 0, W, W);

  const rgba = (col, a) => `rgba(${col[0]},${col[1]},${col[2]},${a})`;
  const dot = (x, y, rx, ry, col, a, rot = 0) => {
    g.fillStyle = rgba(col, a);
    g.beginPath();
    g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    g.fill();
  };
  const soft = (x, y, rx, ry, col, a) => {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, rgba(col, a));
    gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  // the wall strip wraps round
  const wrap = (fn, x, ...rest) => { for (const d of [-W, 0, W]) fn(x + d, ...rest); };

  // ---- wall strip (top of the canvas)
  g.save();
  g.beginPath();
  g.rect(0, 0, W, 240);
  g.clip();

  g.fillStyle = "rgba(188,200,193,0.12)";
  g.fillRect(0, 0, W, 240);

  // a soft smear: a round fade, stretched and turned
  const smear = (ctx, x, y, rx, ry, rot, col, a) => {
    for (const d of [-W, 0, W]) {
      ctx.save();
      ctx.translate(x + d, y);
      ctx.rotate(rot);
      ctx.scale(rx, ry);
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, rgba(col, a));
      gr.addColorStop(0.55, rgba(col, a * 0.6));
      gr.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = gr;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
  };

  // the dust film, on its own sheet so wiping it leaves the glass
  const film = document.createElement("canvas");
  film.width = W;
  film.height = 240;
  const f = film.getContext("2d");
  for (let i = 0; i < 250; i++) {
    const y = 236 - Math.pow(rnd(), 1.25) * 220;
    smear(f, rnd() * W, y, between(12, 48), between(7, 24), between(-0.4, 0.4), rnd() < 0.55 ? [218, 214, 194] : [124, 110, 78], between(0.08, 0.23));
  }
  // faint smears, drawn out sideways
  for (let i = 0; i < 60; i++) {
    smear(f, rnd() * W, wallY(between(14, 112)), between(18, 46), between(1.5, 4.5), between(-0.7, 0.7), rnd() < 0.65 ? [230, 228, 212] : [112, 102, 78], between(0.13, 0.28));
  }
  // wiped streaks: a clean swipe with the dust pushed up along one side
  f.lineCap = "round";
  for (const [x, h, len, rot, w] of [[228, 100, 74, -0.5, 9], [242, 80, 60, -0.45, 6], [300, 74, 50, 0.3, 5], [396, 70, 80, 0.6, 10], [62, 88, 66, -0.3, 8], [160, 52, 44, 0.2, 6]]) {
    const y = wallY(h), dx = (Math.cos(rot) * len) / 2, dy = (Math.sin(rot) * len) / 2;
    smear(f, x - Math.sin(rot) * w, y + Math.cos(rot) * w, len * 0.55, w * 0.45, rot, [228, 224, 206], 0.36);
    f.globalCompositeOperation = "destination-out";
    for (let k = 3; k >= 1; k--) {
      f.strokeStyle = "rgba(0,0,0,0.6)";
      f.lineWidth = (w * k) / 2;
      f.beginPath();
      f.moveTo(x - dx, y - dy);
      f.quadraticCurveTo(x, y - 5, x + dx, y + dy);
      f.stroke();
    }
    f.globalCompositeOperation = "source-over";
  }
  g.drawImage(film, 0, 0);

  // stain left below the blue tide line
  const tide = (deg) => 55 + 2.2 * Math.sin(deg * RAD * 2 + 1) + 1.4 * Math.sin(deg * RAD * 5);
  for (let i = 0; i < 150; i++) {
    const x = rnd() * W;
    const h = 10 + Math.pow(rnd(), 1.5) * (tide((x / W) * 360 - 180) - 18);
    smear(g, x, wallY(h), between(8, 26), between(5, 12), between(-0.2, 0.2), [70, 138, 184], between(0.03, 0.09));
  }
  // the tide line: one ragged crust line, hard above and washed out below
  const line = (height, col, alpha, width, rough, gaps = false) => {
    let jog = 0, on = true;
    g.lineCap = "round";
    for (let x = 0; x < W; x += 4) {
      const next = (jog + between(-rough, rough)) * 0.6;
      if (gaps && rnd() < 0.09) on = !on;
      if (on || !gaps) {
        g.strokeStyle = rgba(col, alpha * between(0.7, 1));
        g.lineWidth = width * between(0.5, 1.4);
        g.beginPath();
        g.moveTo(x, wallY(height((x / W) * 360 - 180)) + jog);
        g.lineTo(x + 4, wallY(height(((x + 4) / W) * 360 - 180)) + next);
        g.stroke();
      }
      jog = next;
    }
  };
  for (let k = 1; k <= 4; k++) line((d) => tide(d) - k * 1.3, [70, 145, 190], 0.2 - k * 0.035, 3, 0.8);
  line(tide, [34, 104, 164], 0.75, 2.4, 1.8);
  line((d) => tide(d) + 0.9, [188, 212, 220], 0.45, 1.2, 1.6, true);
  // fainter older rings
  line((d) => 42 + 1.3 * Math.sin(d * RAD * 3), [58, 120, 165], 0.26, 1.6, 1.4, true);
  line((d) => 30 + 1.3 * Math.sin(d * RAD * 4 + 2), [58, 120, 165], 0.3, 2, 1.6, true);
  line((d) => 72 + 1.5 * Math.sin(d * RAD * 2 + 4), [58, 120, 165], 0.13, 1.4, 1.2, true);
  // runs
  for (let i = 0; i < 24; i++) {
    let x = rnd() * W;
    let y = wallY(tide((x / W) * 360 - 180));
    const len = between(10, 55);
    for (let t = 0; t < len; t += 4) {
      const nx = x + between(-0.7, 0.7);
      g.strokeStyle = rgba([52, 122, 172], 0.34 * (1 - t / len) + 0.04);
      g.lineWidth = 2.6 - (1.6 * t) / len;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(nx, y + 4);
      g.stroke();
      x = nx;
      y += 4;
    }
  }

  // grime, soft: low down and under the rim
  for (let i = 0; i < 90; i++) {
    const h = rnd() < 0.7 ? 6 + Math.pow(rnd(), 1.7) * 30 : 115 - Math.pow(rnd(), 2) * 12;
    smear(g, rnd() * W, wallY(h), between(8, 30), between(3, 9), between(-0.25, 0.25), rnd() < 0.5 ? [112, 100, 76] : [88, 92, 80], between(0.09, 0.22));
  }

  // thick glass, clear of dirt: the base ring and the lip, dull grey-green
  const band = (top, bottom, col, a) => {
    const y0 = wallY(top), y1 = wallY(bottom);
    g.clearRect(0, y0, W, y1 - y0);
    g.fillStyle = rgba(col, a);
    g.fillRect(0, y0, W, y1 - y0);
  };
  band(7.6, -3, [116, 138, 124], 0.44);
  band(7.6, 6.8, [200, 214, 204], 0.54);
  band(2.8, 1.6, [84, 106, 92], 0.54);
  band(116.6, 115.6, [168, 184, 174], 0.24);
  band(121.2, 116.6, [112, 136, 122], 0.46);
  band(124, 121.2, [196, 214, 204], 0.52);
  g.clearRect(0, 0, W, wallY(124));
  g.fillStyle = rgba([124, 148, 134], 0.42);
  g.fillRect(0, 0, W, wallY(124));
  // a little uneven clouding in them, very faint
  for (let i = 0; i < 40; i++) {
    const low = i % 2 === 0;
    g.globalCompositeOperation = "source-atop";
    smear(g, rnd() * W, wallY(low ? between(1, 6) : between(118, 127)), between(14, 40), between(2, 6), 0, rnd() < 0.5 ? [206, 218, 206] : [92, 112, 98], between(0.12, 0.3));
    g.globalCompositeOperation = "source-over";
  }

  // two old finger smudges in the dust
  for (const [x, y, rot] of [[282, 140, 0.4], [418, 82, -0.6]]) {
    soft(x, y, 13, 17, [220, 218, 204], 0.14);
    g.strokeStyle = "rgba(232,230,216,0.2)";
    g.lineWidth = 1;
    for (let k = 3; k < 13; k += 2.6) {
      g.beginPath();
      g.ellipse(x, y, k * 0.75, k, rot, between(0, 2), between(4, 6.2));
      g.stroke();
    }
  }

  // soft vertical glints that fade out at both ends
  const glint = (x, h0, h1, w, a) => {
    const y0 = wallY(h1), y1 = wallY(h0);
    for (let k = 3; k >= 1; k--) {
      const gr = g.createLinearGradient(0, y0, 0, y1);
      gr.addColorStop(0, "rgba(246,250,246,0)");
      gr.addColorStop(0.3, `rgba(246,250,246,${a / k})`);
      gr.addColorStop(0.65, `rgba(246,250,246,${(a / k) * 0.7})`);
      gr.addColorStop(1, "rgba(246,250,246,0)");
      g.fillStyle = gr;
      g.fillRect(x - (w * k) / 2, y0, w * k, y1 - y0);
    }
  };
  glint(wallX(-58), 14, 113, 4, 0.42);
  glint(wallX(-45), 40, 100, 1.6, 0.34);
  glint(wallX(70), 10, 108, 3, 0.32);
  glint(wallX(140), 22, 104, 4, 0.24);
  glint(wallX(-135), 30, 96, 3, 0.2);

  // fine grain: specks of dirt and dust all over
  // scratches, mostly low down
  g.lineCap = "round";
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W, y = wallY(Math.pow(rnd(), 1.8) * 100 + 8);
    const a = between(-0.5, 0.5), l = between(3, 13);
    g.strokeStyle = `rgba(236,240,234,${between(0.12, 0.32)})`;
    g.lineWidth = between(0.5, 1);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }

  // the crack: two fine branching lines from the break, pale one side, dark the other
  const crack = (pts, w) => {
    const path = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ah] = pts[i], [bx, bh] = pts[i + 1];
      for (let k = 0; k < 5; k++) {
        const t = k / 5;
        path.push([wallX(ax + (bx - ax) * t) + (k ? between(-1.8, 1.8) : 0), wallY(ah + (bh - ah) * t)]);
      }
    }
    path.push([wallX(pts.at(-1)[0]), wallY(pts.at(-1)[1])]);
    for (const [dx, col] of [[1.5, "rgba(34,46,42,0.85)"], [0, "rgba(240,250,244,0.96)"]]) {
      g.strokeStyle = col;
      for (let i = 0; i < path.length - 1; i++) {
        g.lineWidth = w * (1 - (0.65 * i) / path.length);
        g.beginPath();
        g.moveTo(path[i][0] + dx, path[i][1]);
        g.lineTo(path[i + 1][0] + dx, path[i + 1][1]);
        g.stroke();
      }
    }
  };
  crack([[36, 91], [33, 76], [38, 63], [31, 48], [32, 36], [27, 24]], 1.9);
  crack([[38, 63], [47, 54], [49, 41]], 1.3);

  // bright edge of the break, just below it on the wall
  g.strokeStyle = "rgba(214,236,222,0.85)";
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(wallX(18), wallY(124));
  for (const d of [26, 36, 46, 56]) g.lineTo(wallX(d), wallY(BITE[d] - 0.6));
  g.lineTo(wallX(66), wallY(124));
  g.stroke();
  g.restore();

  // ---- volume marks: 36.4 x 92 mm, 2.78 px per mm, y 112 mm down to 20 mm
  g.save();
  g.beginPath();
  g.rect(0, 256, 101, 256);
  g.clip();
  const my = (mm) => 256 + (112 - mm) * 2.78;
  const white = "rgba(240,242,232,0.96)";
  g.fillStyle = white;
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.font = "bold 18px Arial, sans-serif";
  g.fillText("KORVAL", 50, my(108));
  g.font = "bold 13px Arial, sans-serif";
  g.fillText("600 ml", 50, my(101.8));
  g.fillRect(24, my(98.4), 52, 1.6);
  g.font = "bold 19px Arial, sans-serif";
  g.textAlign = "right";
  for (let v = 100; v <= 500; v += 50) {
    const y = my(5 + v * 0.1722);
    const major = v % 100 === 0;
    g.fillRect(major ? 45 : 66, y - 1.7, major ? 50 : 29, 3.4);
    if (major) g.fillText(String(v), 40, y + 1);
  }
  g.fillRect(93, my(93), 3, my(22) - my(93));
  // worn half away: rubbed patches, a scrape and pinholes
  g.globalCompositeOperation = "destination-out";
  for (const [x, y, rx, ry, a] of [[88, my(76), 34, 30, 0.95], [8, my(38), 32, 28, 0.95], [80, my(30), 32, 17, 0.95], [16, my(72), 20, 12, 0.8], [70, my(107), 26, 12, 0.8], [52, my(58), 26, 9, 0.75]]) {
    soft(x, y, rx, ry, [0, 0, 0], a);
    soft(x, y, rx * 0.6, ry * 0.6, [0, 0, 0], a);
  }
  for (let i = 0; i < 850; i++) dot(rnd() * 101, 256 + rnd() * 256, between(0.5, 2.3), between(0.5, 1.8), [0, 0, 0], between(0.4, 1));
  g.globalCompositeOperation = "source-over";
  g.restore();

  // ---- the base, seen from below and through the wall
  g.save();
  g.beginPath();
  g.rect(104, 360, 128, 128);
  g.clip();
  dot(168, 424, 64, 64, [120, 142, 128], 0.3);
  g.strokeStyle = "rgba(110,132,118,0.3)";
  g.lineWidth = 12;
  g.beginPath();
  g.arc(168, 424, 56, 0, Math.PI * 2);
  g.stroke();
  soft(150, 408, 40, 30, [206, 214, 202], 0.14);
  g.restore();

  // ---- the broken edge: pale green-white
  g.fillStyle = "rgba(196,224,208,0.9)";
  g.fillRect(236, 360, 120, 60);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = rgba(rnd() < 0.5 ? [240, 250, 244] : [136, 172, 154], between(0.3, 0.7));
    g.lineWidth = between(1, 3);
    const x = 236 + rnd() * 120, y = 360 + rnd() * 60;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + between(-6, 6), y + between(8, 22));
    g.stroke();
  }

  // ---- the dried blue crust
  const DEEP = [22, 66, 134], MID = [52, 122, 176], PALE = [128, 176, 198], CHALK = [186, 208, 208];
  // an angular flake: crust is built of these, never of dots
  const flake = (x, y, r, col, a) => {
    const n = 4 + ((rnd() * 3) | 0), turn = rnd() * 6.283;
    g.fillStyle = rgba(col, a);
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const q = turn + (i / n) * 6.283, d = r * between(0.55, 1.25);
      g[i ? "lineTo" : "moveTo"](x + Math.cos(q) * d, y + Math.sin(q) * d);
    }
    g.fill();
  };
  // a flake with a lit side and a shaded side, so it stands up a little
  const nugget = (x, y, r, col) => {
    const tilt = between(-0.3, 0.3);
    const pts = [[-1, -0.8], [0.8, -1], [1, 0.8], [-0.8, 1]].map(([px, py]) => [x + r * (px * Math.cos(tilt) - py * Math.sin(tilt)), y + r * (px * Math.sin(tilt) + py * Math.cos(tilt))]);
    const face = (list, c, a) => {
      g.fillStyle = rgba(c, a);
      g.beginPath();
      list.forEach(([px, py], i) => g[i ? "lineTo" : "moveTo"](px, py));
      g.fill();
    };
    face(pts.map(([px, py]) => [px + r * 0.35, py + r * 0.5]), [12, 42, 92], 0.55);
    face(pts, col, 0.95);
    face([pts[0], pts[1], [x, y]], [200, 226, 232], 0.5);
    face([pts[2], pts[3], [x, y]], [16, 54, 108], 0.35);
  };

  // floor, seen from above: deep where it lay thick, chalky where it dried first
  g.save();
  g.beginPath();
  g.rect(360, 360, 152, 152);
  g.clip();
  const floorXY = (x, z) => [436 + x * 1.7, 436 + z * 1.7];
  g.fillStyle = rgba(PALE, 1);
  g.fillRect(360, 360, 152, 152);
  for (let i = 0; i < 260; i++) flake(360 + rnd() * 152, 360 + rnd() * 152, between(4, 11), rnd() < 0.5 ? MID : rnd() < 0.5 ? PALE : CHALK, between(0.3, 0.7));
  for (const [x, z, r] of THICK) {
    const [cx, cy] = floorXY(x, z);
    soft(cx + 3, cy + 4, r * 2.3, r * 2.1, DEEP, 0.75);
    soft(cx - 4, cy - 5, r * 1.3, r * 1.2, PALE, 0.55);
    soft(cx, cy, r * 2.1, r * 1.9, MID, 0.7);
    for (let i = 0; i < 20; i++) soft(cx + between(-r, r), cy + between(-r, r), between(5, 13), between(4, 11), DEEP, between(0.7, 1));
    for (let i = 0; i < 26; i++) flake(cx + between(-r, r) * 1.4, cy + between(-r, r) * 1.3, between(3, 8), rnd() < 0.6 ? DEEP : MID, between(0.35, 0.75));
    for (let i = 0; i < 7; i++) nugget(cx + between(-r, r) * 1.5, cy + between(-r, r) * 1.4, between(2.6, 4.6), rnd() < 0.55 ? MID : PALE);
  }
  // chalky rim where the floor meets the wall
  for (let i = 0; i < 300; i++) {
    const q = rnd() * 6.283, r = between(58, 76);
    if (Math.sin(q * 3 + 1.7) + Math.sin(q * 5) < -0.7) continue;
    flake(436 + Math.sin(q) * r, 436 + Math.cos(q) * r, between(2, 6), CHALK, between(0.35, 0.75));
  }
  for (let i = 0; i < 20; i++) nugget(360 + rnd() * 152, 360 + rnd() * 152, between(2.2, 4.4), rnd() < 0.55 ? PALE : rnd() < 0.5 ? CHALK : MID);
  for (let i = 0; i < 12; i++) soft(360 + rnd() * 152, 360 + rnd() * 152, between(10, 24), between(8, 18), [146, 132, 100], between(0.3, 0.55));
  g.restore();

  // up the wall: a ragged fringe that thins to nothing, high in two places
  g.save();
  g.beginPath();
  g.rect(104, 246, 408, 112);
  g.clip();
  const stripX = (deg) => 104 + ((deg + 170) / 360) * 408;
  const stripY = (mm) => 352 - (mm - 5) * 2.4;
  const climb = (deg) => {
    const near = (c) => Math.min(Math.abs(deg - c), 360 - Math.abs(deg - c));
    return 12.5 + 1.8 * Math.sin(deg * RAD * 3 + 1) + 1.1 * Math.sin(deg * RAD * 7)
      + 27 * Math.exp(-((near(72) / 17) ** 2)) + 22 * Math.exp(-((near(-132) / 22) ** 2));
  };
  const top = [];
  let jog = 0;
  for (let x = 104; x <= 512; x += 6) {
    jog = jog * 0.4 + between(-4, 4);
    top.push([x, stripY(climb(((x - 104) / 408) * 360 - 170)) + jog]);
  }
  const outline = (lift) => {
    g.beginPath();
    g.moveTo(104, 358);
    for (const [x, y] of top) g.lineTo(x, y - lift);
    g.lineTo(512, 358);
    g.closePath();
  };
  // below the alpha test, so unseen, but it keeps the fringe pale at a distance
  outline(7);
  g.fillStyle = rgba(CHALK, 0.3);
  g.fill();
  outline(0);
  g.fillStyle = rgba(CHALK, 1);
  g.fill();
  g.save();
  outline(0);
  g.clip();
  const up = g.createLinearGradient(0, stripY(5), 0, stripY(22));
  up.addColorStop(0, rgba(DEEP, 1));
  up.addColorStop(0.28, rgba(MID, 0.95));
  up.addColorStop(0.62, rgba(MID, 0.55));
  up.addColorStop(1, rgba(PALE, 0.65));
  g.fillStyle = up;
  g.fillRect(104, 246, 408, 112);
  for (let i = 0; i < 520; i++) {
    const x = 104 + rnd() * 408, h = 5 + Math.pow(rnd(), 1.4) * 34;
    flake(x, stripY(h), between(2, 6.5), h < 10 ? (rnd() < 0.6 ? DEEP : MID) : h < 17 ? (rnd() < 0.5 ? MID : PALE) : rnd() < 0.35 ? CHALK : rnd() < 0.6 ? PALE : MID, between(0.35, 0.8));
  }
  for (let i = 0; i < 80; i++) nugget(104 + rnd() * 408, stripY(between(5.5, 12)), between(1.4, 3), rnd() < 0.6 ? DEEP : MID);
  g.restore();
  // a few breaks in the thin upper crust
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 12; i++) {
    const [x, y] = top[(rnd() * top.length) | 0];
    flake(x + between(-3, 3), y + between(4, 11), between(2.5, 4.5), [0, 0, 0], 1);
  }
  g.globalCompositeOperation = "source-over";
  g.restore();

  // the sides of the little blocks
  g.save();
  g.beginPath();
  g.rect(236, 428, 120, 84);
  g.clip();
  const side = g.createLinearGradient(0, 430, 0, 510);
  side.addColorStop(0, rgba(CHALK, 1));
  side.addColorStop(0.22, rgba(PALE, 1));
  side.addColorStop(0.45, rgba(MID, 1));
  side.addColorStop(1, rgba(DEEP, 1));
  g.fillStyle = side;
  g.fillRect(236, 428, 120, 84);
  for (let i = 0; i < 120; i++) {
    const y = 428 + rnd() * 84;
    flake(236 + rnd() * 120, y, between(3, 8), y < 450 ? (rnd() < 0.5 ? CHALK : MID) : rnd() < 0.5 ? MID : DEEP, between(0.3, 0.7));
  }
  g.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- geometry

function builder() {
  const p = [], n = [], t = [], idx = [];
  return {
    vert(xyz, st, normal = [0, 1, 0]) {
      p.push(...xyz);
      t.push(...st);
      n.push(...normal);
      return p.length / 3 - 1;
    },
    tri(a, b, c) {
      if (a !== b && b !== c && a !== c) idx.push(a, b, c);
    },
    geometry(flat = false) {
      let g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2));
      g.setIndex(idx);
      if (flat) {
        g = g.toNonIndexed();
        g.computeVertexNormals();
      }
      return g;
    },
  };
}

function glassGeometry() {
  const b = builder();
  const cols = [...COLS, COLS[0] + 360];

  // the broken edge: the wall's thickness showing along the bite
  const edge = [
    { deg: 18, r: 42.0, y: 123.8, t: 0.8 },
    { deg: 26, r: R, y: BITE[26], t: 2.2 },
    { deg: 36, r: R, y: BITE[36], t: 2.4 },
    { deg: 46, r: R, y: BITE[46], t: 2.2 },
    { deg: 56, r: R, y: BITE[56], t: 2.3 },
    { deg: 66, r: 42.0, y: 123.8, t: 0.8 },
  ];
  const strip = edge.map((e, i) => [
    b.vert(pos(e.deg, e.r + 0.15, e.y), uv(240 + i * 22, 364), [Math.sin(e.deg * RAD) * 0.5, 0.86, Math.cos(e.deg * RAD) * 0.5]),
    b.vert(pos(e.deg, e.r - e.t, e.y - 0.5), uv(240 + i * 22, 416), [Math.sin(e.deg * RAD) * 0.5, 0.86, Math.cos(e.deg * RAD) * 0.5]),
  ]);
  for (let i = 0; i < strip.length - 1; i++) {
    b.tri(strip[i][0], strip[i + 1][0], strip[i][1]);
    b.tri(strip[i + 1][0], strip[i + 1][1], strip[i][1]);
  }
  // the wall, heel and bead, one surface
  const grid = cols.map((deg) => {
    const cut = BITE[deg];
    let broken = null;
    return ROWS.map((row, i) => {
      const q = rowPoint(deg, i);
      if (cut !== undefined && q.y >= cut) {
        // everything above the break closes up onto it
        if (broken === null) broken = b.vert(pos(deg, R, cut), uv(wallX(deg), wallY(cut)), [Math.sin(deg * RAD), 0, Math.cos(deg * RAD)]);
        return broken;
      }
      const [no, nu] = row.n;
      return b.vert(pos(deg, q.r, q.y), uv(wallX(deg), wallY(q.s)), [Math.sin(deg * RAD) * no, nu, Math.cos(deg * RAD) * no]);
    });
  });
  for (let j = 0; j < cols.length - 1; j++) {
    for (let i = 0; i < ROWS.length - 1; i++) {
      const a = grid[j][i], c = grid[j + 1][i], d = grid[j + 1][i + 1], e = grid[j][i + 1];
      b.tri(a, c, e);
      b.tri(c, d, e);
    }
  }

  // flat base
  const baseUV = (deg, r) => uv(168 + Math.sin(deg * RAD) * r * 62, 424 + Math.cos(deg * RAD) * r * 62);
  const centre = b.vert([0, 0, 0], baseUV(0, 0), [0, -1, 0]);
  const ring = cols.map((deg) => b.vert(pos(deg, ROWS[0].r, 0), baseUV(deg, 1), [0, -1, 0]));
  for (let j = 0; j < cols.length - 1; j++) b.tri(centre, ring[j + 1], ring[j]);

  return b.geometry();
}

// the volume marks: seen from outside only, so never backwards
function marksGeometry() {
  const b = builder();
  const degs = [-30, -10, 10, 18];
  const ids = degs.map((deg) => {
    const u = ((deg + 30) / 48) * 101;
    const nrm = [Math.sin(deg * RAD), 0, Math.cos(deg * RAD)];
    return [
      b.vert(pos(deg, R + 0.25, 20), uv(u, 256 + 92 * 2.78), nrm),
      b.vert(pos(deg, R + 0.25, 112), uv(u, 256), nrm),
    ];
  });
  for (let j = 0; j < degs.length - 1; j++) {
    b.tri(ids[j][0], ids[j + 1][0], ids[j][1]);
    b.tri(ids[j + 1][0], ids[j + 1][1], ids[j][1]);
  }
  return b.geometry();
}

// a low lumpy crust over the floor, a ragged skin up the wall, a few small blocks
function crustGeometry() {
  const b = builder();
  const at = (x, y, z, st, normal) => b.vert([x * MM, y * MM, z * MM], st, normal);
  const planar = (x, z) => uv(436 + x * 1.7, 436 + z * 1.7);
  const floor = (x, y, z) => at(x, y, z, planar(x, z));
  const RW = R - 0.35; // against the inside of the wall
  // the glass's own angles, so the crust sits on its facets with no gap
  const degs = [-170, -148, -128, -112, -90, -68, -50, -30, -10, 10, 26, 46, 66, 84, 106, 128, 150];
  const lift = [8.4, 10, 8, 6.4, 6.2, 7.4, 9.6, 8, 6.2, 6.4, 7, 9.8, 8, 6.6, 8.4, 11.2, 9.6];
  const xz = (deg, r) => [Math.sin(deg * RAD) * r, Math.cos(deg * RAD) * r];

  const outer = degs.map((deg, i) => {
    const [x, z] = xz(deg, RW);
    return { deg, id: floor(x, lift[i], z) };
  });
  const mid = [[-165, 28, 8], [-115, 29, 6.2], [-74, 21, 9], [-43, 27, 13.4], [0, 28, 6.4], [55, 24, 12.2], [100, 29, 6.4], [143, 22, 13.6], [176, 26, 7]].map(([deg, r, y]) => {
    const [x, z] = xz(deg, r);
    return { deg, id: floor(x, y, z) };
  });
  // stitch the two rings together, going round
  const next = (ring, i) => (i + 1 < ring.length ? ring[i + 1].deg : ring[0].deg + 360);
  let i = 0, j = 0;
  while (i < outer.length || j < mid.length) {
    const o = outer[i % outer.length].id, m = mid[j % mid.length].id;
    if (j >= mid.length || (i < outer.length && next(outer, i) <= next(mid, j))) b.tri(o, outer[++i % outer.length].id, m);
    else b.tri(o, mid[++j % mid.length].id, m);
  }
  const centre = floor(2, 7.4, -3);
  for (let k = 0; k < mid.length; k++) b.tri(mid[k].id, mid[(k + 1) % mid.length].id, centre);

  // the skin up the wall: its shape is cut by the texture's alpha
  const round = [...degs, degs[0] + 360];
  const skin = round.map((deg) => {
    const [x, z] = xz(deg, RW);
    const [nx, nz] = xz(deg, 0.9);
    const px = 104 + ((deg + 170) / 360) * 407.5;
    return [at(x, 5, z, uv(px, 352), [nx, 0.44, nz]), at(x, 43, z, uv(px, 352 - 38 * 2.4), [nx, 0.44, nz])];
  });
  for (let k = 0; k < round.length - 1; k++) {
    b.tri(skin[k][0], skin[k + 1][0], skin[k][1]);
    b.tri(skin[k + 1][0], skin[k + 1][1], skin[k][1]);
  }

  // blocks: squat, tilted, a few millimetres high, gathered where it lay thick
  const blocks = [
    // x, z, half width, half depth, top height, turn
    [-19, 19, 6.2, 5, 16.4, 0.4],
    [-11, 22, 4, 3.8, 14.4, 1.3],
    [13, -18, 6.8, 5.4, 17, 0.9],
    [21, -12, 4.2, 3.6, 14.8, 2.8],
    [19, 13, 4.8, 4.2, 15, 2.2],
  ];
  for (const [x, z, w, d, top, turn] of blocks) {
    const corner = (k, shrink, y) => {
      const u = [-1, 1, 1, -1][k] * w * shrink, v = [1, 1, -1, -1][k] * d * shrink;
      return [x + u * Math.cos(turn) + v * Math.sin(turn), y, z - u * Math.sin(turn) + v * Math.cos(turn)];
    };
    const tilt = [0.9, -0.3, -0.9, 0.4];
    const cap = [0, 1, 2, 3].map((k) => corner(k, 0.66, top + tilt[k]));
    const foot = [0, 1, 2, 3].map((k) => corner(k, 1.05, 8));
    const s0 = 242 + rnd() * 70;
    const lid = cap.map(([px, py, pz], k) => at(px, py, pz, uv(s0 + (k === 1 || k === 2 ? 36 : 0), k < 2 ? 450 : 430)));
    b.tri(lid[0], lid[1], lid[2]);
    b.tri(lid[0], lid[2], lid[3]);
    for (let k = 0; k < 4; k++) {
      const l = (k + 1) % 4, o = 240 + rnd() * 80, v = 446 + rnd() * 12;
      const a = at(...foot[k], uv(o, v + 50)), c = at(...foot[l], uv(o + 34, v + 50));
      const e = at(...cap[l], uv(o + 30, v)), f = at(...cap[k], uv(o + 4, v));
      b.tri(a, c, f);
      b.tri(c, e, f);
    }
  }
  const g = b.geometry(true);
  // flat facets on the floor and blocks; the wall skin keeps its own round normals
  return smoothSkin(g);
}

function smoothSkin(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r > (R - 0.36) * MM && Math.abs(n.getY(i)) < 0.2) {
      const l = Math.hypot(1, 0.44);
      n.setXYZ(i, x / r / l, 0.44 / l, z / r / l);
    }
  }
  return g;
}

// the crust: where its blocks stand and its colour runs deep (x, z, radius in canvas px)
const THICK = [[-17, 19, 13], [13, -17, 15], [19, 13, 10]];

export default function make() {
  seed = 7411;
  const map = makeTexture();

  const glass = new THREE.Mesh(
    glassGeometry(),
    new THREE.MeshStandardMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false, metalness: 0, roughness: 0.1 }),
  );
  glass.name = "glass";
  glass.renderOrder = 1;

  const marks = new THREE.Mesh(
    marksGeometry(),
    new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, metalness: 0, roughness: 0.65 }),
  );
  marks.name = "marks";
  marks.renderOrder = 2;

  const crust = new THREE.Mesh(
    crustGeometry(),
    new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0, roughness: 0.85 }),
  );
  crust.name = "crust";

  const group = new THREE.Group();
  group.name = "beaker";
  group.add(crust, glass, marks);
  return group;
}
