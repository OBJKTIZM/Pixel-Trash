import * as THREE from "three";

// Late-1990s beige tower case. Metres, Y up, front +Z, left side -X.
const W = 0.092, H0 = 0.012, H1 = 0.416, ZF = 0.170, ZB = -0.215;   // steel box
const A = 0.095, IN = 0.087, YB = 0.012, YT = 0.420, BV = 0.008;    // plastic front
const ZU = 0.215, ZL = 0.209;                                       // above and below the step
const BAY = { x: 0.074, y0: 0.307, y1: 0.349 };
const TEX = 1024;

// px rect, then the millimetre range it covers. down: b grows downward on the canvas.
const R = {
  front:  { r: [0, 0, 320, 706],     a: [-96, 96],   b: [0, 424] },
  side:   { r: [322, 0, 480, 502],   a: [-175, 220], b: [0, 424] },
  panel:  { r: [322, 506, 480, 502], a: [-218, 173], b: [0, 424] },
  back:   { r: [804, 0, 220, 480],   a: [-96, 96],   b: [0, 424] },
  top:    { r: [0, 710, 150, 310],   a: [-96, 96],   b: [-218, 173], down: true },
  dark:   { r: [154, 710, 164, 70],  a: [0, 1],      b: [0, 1] },
  bare:   { r: [154, 786, 164, 72],  a: [-260, 180], b: [0, 424] },
  metal:  { r: [154, 864, 164, 156], a: [0, 120],    b: [0, 110] },
  board:  { r: [804, 484, 220, 220], a: [-210, 165], b: [30, 310] },
  card:   { r: [804, 708, 220, 60],  a: [-210, 160], b: [-62, 80] },
  ribbon: { r: [804, 772, 56, 248],  a: [0, 38],     b: [0, 1] },
  edge:   { r: [864, 772, 40, 248],  a: [168, 218],  b: [0, 424] },
  black:  { r: [908, 772, 40, 40],   a: [0, 1],      b: [0, 1] },
  psu:    { r: [908, 816, 116, 100], a: [0, 1],      b: [0, 1] },
  tray:   { r: [908, 920, 116, 80],  a: [-70, 70],   b: [-20, 45] },
};

function rng(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

// ---------------------------------------------------------------- texture
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const rand = rng(7919);
  const span = (lo, hi) => lo + (hi - lo) * rand();
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  const dab = (a, b, r, c, al) => {
    const gr = g.createRadialGradient(a, b, 0, a, b, r);
    gr.addColorStop(0, rgba(c, al)); gr.addColorStop(0.55, rgba(c, al * 0.75)); gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr; g.fillRect(a - r, b - r, 2 * r, 2 * r);
  };
  const region = (name, base, fn) => {
    const { r: [x, y, w, h], a, b, down } = R[name];
    g.save();
    g.beginPath(); g.rect(x - 2, y - 2, w + 4, h + 4); g.clip();
    g.fillStyle = rgba(base, 1); g.fillRect(x - 2, y - 2, w + 4, h + 4);
    g.translate(x, y);
    g.scale(w / (a[1] - a[0]), (down ? 1 : -1) * h / (b[1] - b[0]));
    g.translate(-a[0], down ? -b[0] : -b[1]);
    fn && fn(a, b);
    g.restore();
  };
  const uneven = (a, b, light, dark, n = 26) => {
    const s = Math.max(a[1] - a[0], b[1] - b[0]);
    for (let i = 0; i < n; i++)
      dab(span(a[0], a[1]), span(b[0], b[1]), span(s * 0.08, s * 0.24), i % 2 ? light : dark, span(0.05, 0.14));
  };
  const box = (a0, b0, a1, b1, c, al = 1, rad = 0) => {
    g.fillStyle = rgba(c, al); g.beginPath(); g.roundRect(a0, b0, a1 - a0, b1 - b0, rad); g.fill();
  };
  // a pressed or recessed edge: dark under the top lip, light on the bottom lip
  const groove = (a0, b0, a1, b1, rad = 2, w = 1.6) => {
    g.lineWidth = w;
    g.strokeStyle = "rgba(255,246,215,0.55)"; g.beginPath(); g.roundRect(a0, b0 - w, a1 - a0, b1 - b0, rad); g.stroke();
    g.strokeStyle = "rgba(55,42,20,0.6)"; g.beginPath(); g.roundRect(a0, b0, a1 - a0, b1 - b0, rad); g.stroke();
  };
  const disc = (a, b, r, c, al = 1) => { g.fillStyle = rgba(c, al); g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); };
  const screw = (a, b, r = 4.5) => {
    disc(a, b - 1, r + 1, [255, 244, 210], 0.45); disc(a, b + 0.6, r + 0.6, [60, 50, 34], 0.55);
    disc(a, b, r - 0.6, [150, 143, 122]);
    box(a - r * 0.6, b - 0.7, a + r * 0.6, b + 0.7, [50, 44, 34], 0.8);
    box(a - 0.7, b - r * 0.6, a + 0.7, b + r * 0.6, [50, 44, 34], 0.8);
  };

  const RUST = [[96, 62, 38], [116, 78, 46], [72, 46, 30], [132, 92, 52]];
  const rc = () => RUST[(rand() * 4) | 0];
  // one ragged band: along(t) gives the edge point, (nx, ny) points into the sheet
  const rust = (t0, t1, at, nx, ny, depth) => {
    let w = 0.5;
    for (let t = t0; t <= t1; t += 2.2) {
      w = Math.min(1, Math.max(0.1, w + span(-0.17, 0.17)));
      const d = depth(t) * (0.45 + 0.75 * w);
      const [ea, eb] = at(t);
      dab(ea + nx * d * 0.8, eb + ny * d * 0.8, d * 0.7 + 3, [138, 100, 58], 0.2);
      for (let i = 0; i < 9; i++) {
        const k = rand() * rand() * d * 1.15;
        dab(ea + nx * k + span(-3, 3), eb + ny * k + span(-3, 3), span(1.6, 5.2), rc(), span(0.35, 0.75));
      }
      dab(ea + nx * 2, eb + ny * 2, 5.5, [68, 43, 28], 0.6);
    }
  };
  const dust = (a, b, sa, sb, n, r = 3) => {
    for (let i = 0; i < n; i++)
      dab(a + span(-sa, sa), b + span(-sb, sb) * rand(), span(r * 0.5, r * 1.4), rand() < 0.6 ? [138, 133, 121] : [108, 103, 92], span(0.4, 0.8));
  };

  const PLASTIC = [196, 176, 126], STEEL = [163, 154, 128];

  region("front", PLASTIC, (a, b) => {
    uneven(a, b, [214, 198, 152], [178, 152, 98], 30);
    // CD drive
    box(-74, 357, 74, 401, [188, 170, 126], 1, 2); groove(-74, 357, 74, 401);
    box(-66, 379, 66, 391, [44, 38, 28], 1, 2); groove(-66, 379, 66, 391, 2, 1.2);
    box(42, 363, 62, 370, [170, 152, 112], 1, 1.5); groove(42, 363, 62, 370, 1.5, 1.2);
    box(26, 365, 31, 368, [98, 118, 66]);
    disc(-55, 367, 4.5, [62, 52, 36]); disc(-55, 367, 2.4, [28, 24, 18]);
    disc(-38, 367, 5, [140, 124, 90]); box(-39, 363, -37, 371, [80, 68, 46]);
    // lip of the empty bay
    box(-77, 305, 77, 352, [120, 100, 62], 0.45, 2); groove(-76, 306, 76, 351);
    // floppy drive
    box(-52, 262, 52, 295, [190, 171, 126], 1, 2); groove(-52, 262, 52, 295);
    box(-46, 281, 46, 287, [32, 27, 19], 1, 2); box(-13, 275, 13, 287, [44, 37, 25], 1, 4); groove(-46, 281, 46, 287, 2, 1);
    box(27, 267, 45, 275, [176, 158, 116], 1, 1.5); groove(27, 267, 45, 275, 1.5, 1.2);
    box(-42, 268, -35, 271, [70, 90, 48]);
    // power button, reset and lamps
    disc(30, 224, 19, [110, 90, 54], 0.8); disc(30, 222.6, 17.4, [255, 244, 205], 0.55);
    disc(30, 224, 16, [86, 70, 42]); disc(30, 224.5, 13.6, [202, 184, 136]);
    dab(27, 229, 12, [250, 236, 190], 0.8); dab(33, 218, 11, [132, 112, 70], 0.55);
    disc(-44, 224, 6, [90, 74, 44]); disc(-44, 224.4, 4, [190, 170, 122]);
    box(-24, 231, -14, 235, [92, 120, 62]); groove(-24, 231, -14, 235, 1, 1);
    box(-24, 214, -14, 218, [130, 92, 40]); groove(-24, 214, -14, 218, 1, 1);
    // the curved step: shade under it, light on its lip
    for (const [off, c, al, w] of [[-4, [96, 76, 42], 0.3, 7], [0, [105, 84, 46], 0.75, 3], [5.5, [255, 243, 204], 0.7, 2.4]]) {
      g.strokeStyle = rgba(c, al); g.lineWidth = w; g.beginPath();
      for (let x = -96; x <= 96; x += 6) g.lineTo(x, 190 - 24 * (1 - Math.min(1, (x / IN / 1000) ** 2)) + off);
      g.stroke();
    }
    // badge
    box(-27, 134, 27, 150, [90, 86, 74], 1, 2); groove(-27, 134, 27, 150, 2, 1.2);
    g.save(); g.translate(0, 142); g.scale(1, -1); g.fillStyle = "#d9d2b8"; g.font = "bold 10px sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("TALVEN", 0, 0.5); g.restore();
    // air slots, dust packed in them
    for (let i = 0; i < 10; i++) {
      const x = -63 + i * 14;
      box(x - 4.2, 43, x + 4.2, 113, [255, 241, 200], 0.55, 4.2);
      box(x - 4, 45, x + 4, 115, [42, 35, 23], 1, 4);
      for (let k = 0; k < 46; k++) dab(x + span(-2.2, 2.2), 47 + rand() * span(8, 30), span(1.8, 3.4), rand() < 0.6 ? [146, 141, 128] : [112, 107, 95], 0.7);
      dust(x, 76, 1.6, 30, 8, 2);
    }
    // rust creeping up from the steel's bottom edge
    rust(-96, 96, t => [t, 12], 0, 1, t => 7 + (Math.abs(t) > 62 ? (Math.abs(t) - 62) * 0.25 : 0));
  });

  region("edge", PLASTIC, (a, b) => {
    uneven(a, b, [210, 194, 148], [172, 148, 98], 14);
    rust(168, 220, t => [t, 12], 0, 1, () => 9);
  });

  region("side", STEEL, (a, b) => {
    uneven(a, b, [180, 172, 146], [142, 132, 108]);
    groove(-140, 45, 180, 385, 6, 2);
    screw(204, 385); screw(204, 225); screw(204, 62);
    // coffee run from the top
    const coffee = (a0, w0, bEnd, drift) => {
      let x = a0;
      for (let y = 420; y > bEnd; y -= 2) {
        const t = (420 - y) / (420 - bEnd);
        x += span(-1.3, 1.3) + drift;
        const w = w0 * (1 - 0.6 * t) * (t > 0.9 ? (1 - t) * 6 + 0.55 : 1);
        dab(x + span(-1, 1), y, w, [106, 68, 34], 0.24);
        dab(x - w * 0.55 + span(-1, 1), y, 2.6, [76, 45, 22], 0.3);
        dab(x + w * 0.55 + span(-1, 1), y, 2.6, [76, 45, 22], 0.3);
      }
      dab(x, bEnd + 2, w0 * 0.6, [88, 52, 24], 0.3);
    };
    for (let i = 0; i < 60; i++) dab(span(0, 75), 420 - rand() * rand() * 30, span(6, 14), [100, 63, 30], 0.3);
    coffee(30, 17, 150, 0.08); coffee(55, 9, 270, 0.1); coffee(9, 6, 330, -0.1);
    rust(-175, 220, t => [t, 12], 0, 1, t => 17 + (t > 130 ? (t - 130) * 0.4 : 0) + (t < -130 ? 8 : 0));
    rust(12, 340, t => [215, t], -1, 0, t => 44 * Math.max(0.12, 1 - t / 350));
    for (let i = 0; i < 26; i++) {
      const x = span(-165, 205), y0 = span(20, 34);
      for (let y = y0; y > 12; y -= 1.5) dab(x, y, 2.4, [110, 74, 42], 0.35);
    }
  });

  region("panel", STEEL, (a, b) => {
    uneven(a, b, [180, 172, 146], [142, 132, 108]);
    groove(-150, 45, 135, 385, 6, 2);
    screw(-199, 372); screw(-199, 62);
    box(-181, 180, -166, 250, [104, 96, 76], 0.8, 6); groove(-181, 180, -166, 250, 6, 2);
    g.strokeStyle = "rgba(255,246,215,0.5)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(165, 14); g.lineTo(165, 415); g.stroke();
    rust(-218, 173, t => [t, 14], 0, 1, t => 17 + (t < -150 ? 8 : 0));
  });

  region("back", STEEL, (a, b) => {
    uneven(a, b, [178, 170, 144], [138, 128, 104], 18);
    // power supply
    box(-84, 316, 84, 408, [140, 134, 114], 1, 2); groove(-84, 316, 84, 408, 2, 2);
    const fx = -30, fy = 362;
    disc(fx, fy, 38, [44, 40, 32]);
    g.strokeStyle = rgba([168, 160, 136], 1); g.lineWidth = 3.4;
    for (const r of [10, 19, 28, 37]) { g.beginPath(); g.arc(fx, fy, r, 0, 7); g.stroke(); }
    for (let i = 0; i < 4; i++) {
      const t = i * Math.PI / 4;
      g.beginPath(); g.moveTo(fx - 38 * Math.cos(t), fy - 38 * Math.sin(t)); g.lineTo(fx + 38 * Math.cos(t), fy + 38 * Math.sin(t)); g.stroke();
    }
    dust(fx, fy - 22, 27, 18, 220, 5); dust(fx, fy, 30, 30, 60, 3.5);
    box(32, 362, 66, 390, [30, 27, 22], 1, 5); groove(32, 362, 66, 390, 5);
    for (const x of [40, 49, 58]) box(x - 2, 370, x + 2, 380, [170, 160, 130]);
    box(38, 328, 60, 348, [42, 37, 30], 1, 3); box(41, 339, 57, 346, [96, 84, 66], 1, 2);
    screw(-76, 400, 3.5); screw(76, 400, 3.5); screw(-76, 324, 3.5); screw(76, 324, 3.5);
    // tall panel of ports
    box(-80, 150, -30, 305, [152, 148, 136], 1, 2); groove(-80, 150, -30, 305);
    for (const y of [288, 266]) { disc(-55, y, 9, [60, 90, 74]); disc(-55, y, 6, [28, 26, 22]); }
    box(-66, 244, -44, 252, [30, 28, 24], 1, 1); box(-66, 232, -44, 240, [30, 28, 24], 1, 1);
    box(-66, 184, -52, 224, [96, 58, 66], 1, 5); box(-63, 190, -55, 218, [30, 26, 22], 1, 3);
    box(-48, 184, -36, 224, [70, 100, 92], 1, 5); box(-46, 192, -39, 216, [30, 26, 22], 1, 3);
    for (const x of [-68, -55, -42]) { disc(x, 166, 5.5, [50, 46, 38]); disc(x, 166, 3, [22, 20, 16]); }
    // card slots, the third open
    for (let i = 0; i < 6; i++) {
      const y = 132 - i * 20;
      if (i === 2) { box(-76, y - 7, 36, y + 7, [20, 18, 14], 1, 2); groove(-76, y - 7, 36, y + 7, 2, 2); }
      else { box(-76, y - 7, 36, y + 7, [156, 152, 138], 1, 2); groove(-76, y - 7, 36, y + 7, 2, 1.6); }
      screw(46, y, 3.6);
    }
    rust(-96, 96, t => [t, 12], 0, 1, t => 18 + (t < -55 ? (-55 - t) * 0.5 : 0));
    rust(12, 340, t => [-93, t], 1, 0, t => 34 * Math.max(0.12, 1 - t / 350));
  });

  region("top", STEEL, (a, b) => {
    uneven(a, b, [178, 170, 144], [140, 130, 106], 16);
    const edge = t => 1 + 0.16 * Math.sin(3 * t + 1) + 0.11 * Math.sin(7 * t);
    for (let i = 0; i < 230; i++) {
      const t = rand() * 6.283, k = Math.sqrt(rand()) * edge(t);
      dab(70 + Math.cos(t) * 24 * k, -36 + Math.sin(t) * 40 * k, span(5, 11), [106, 68, 34], 0.17);
    }
    for (let i = 0; i < 170; i++) {
      const t = (i / 170) * 6.283, k = edge(t) * span(0.93, 1.07);
      dab(70 + Math.cos(t) * 25 * k, -36 + Math.sin(t) * 42 * k, span(1.6, 3.6), [78, 47, 22], 0.26);
    }
    dab(90, -38, 15, [92, 54, 26], 0.5);
    rust(-218, -135, t => [93, t], -1, 0, t => 13 * Math.max(0.15, (-135 - t) / 80));
  });

  region("dark", [38, 36, 31], (a, b) => {
    for (let i = 0; i < 30; i++) dab(rand(), rand(), span(0.08, 0.25), i % 2 ? [58, 55, 47] : [20, 19, 16], 0.3);
  });
  region("bare", [128, 126, 114], (a, b) => {
    uneven(a, b, [148, 146, 132], [106, 103, 90], 14);
    groove(-215, 40, 120, 388, 6, 3);
  });
  region("metal", [118, 117, 108], (a, b) => {
    uneven(a, b, [142, 140, 130], [92, 90, 80], 18);
    for (let y = 14; y < 110; y += 28) for (let x = 12; x < 120; x += 32) { disc(x, y - 1, 4, [190, 186, 170], 0.5); disc(x, y, 3.4, [38, 36, 30]); }
    groove(5, 5, 115, 105, 3, 1.5);
  });
  region("board", [60, 92, 66], (a, b) => {
    uneven(a, b, [76, 110, 80], [42, 66, 48], 14);
    g.strokeStyle = "rgba(140,180,120,0.5)"; g.lineWidth = 1.6;
    for (let i = 0; i < 40; i++) {
      const x = span(-205, 150), y = span(40, 290);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + span(10, 60), y); g.lineTo(x + span(60, 90), y + span(-20, 20)); g.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const x = span(-200, 140), y = span(40, 285);
      box(x, y, x + span(8, 30), y + span(6, 18), rand() < 0.7 ? [28, 30, 28] : [170, 164, 140], 1, 1);
    }
    for (const y of [70, 92, 114, 136]) box(-160, y, -40, y + 8, [196, 186, 150], 1, 1);
    for (const x of [30, 50, 70]) box(x, 150, x + 9, 280, [40, 40, 40], 1, 1);
    box(150, 30, 165, 310, [120, 166, 100], 0.7);
    for (let i = 0; i < 80; i++) dab(span(-210, 165), 30 + rand() * rand() * 80, span(5, 14), [132, 126, 112], 0.25);
  });
  region("card", [66, 104, 74], (a, b) => {
    uneven(a, b, [84, 122, 90], [46, 74, 52], 10);
    for (let x = -200; x < 160; x += 27) box(x, -40 + span(-8, 8), x + 18, -14, [28, 30, 28], 1, 1);
    for (let x = -190; x < 150; x += 16) box(x, -61, x + 6, -54, [190, 164, 90]);
    box(-210, 50, 160, 80, [128, 156, 108], 0.8);
  });
  region("ribbon", [148, 148, 143], (a, b) => {
    for (let x = 2; x < 38; x += 4) box(x, 0, x + 1.6, 1, [104, 104, 100], 0.85);
    box(0, 0, 3.4, 1, [150, 64, 52], 0.9);
    for (let i = 0; i < 20; i++) dab(span(0, 38), rand(), span(0.1, 0.2), [110, 104, 90], 0.12);
  });
  region("black", [34, 33, 31]);
  region("psu", [112, 110, 100], () => {
    for (let i = 0; i < 20; i++) dab(rand(), rand(), span(0.1, 0.3), i % 2 ? [134, 132, 122] : [88, 86, 76], 0.3);
    box(0.18, 0.25, 0.82, 0.72, [182, 174, 146]); 
    for (let y = 0.3; y < 0.68; y += 0.08) box(0.23, y, 0.23 + span(0.3, 0.54), y + 0.025, [60, 56, 46]);
  });
  region("tray", [186, 168, 124], (a, b) => {
    uneven(a, b, [204, 188, 144], [164, 142, 96], 8);
    g.strokeStyle = "rgba(70,56,32,0.6)"; g.lineWidth = 2;
    for (const r of [52, 34]) { g.beginPath(); g.arc(0, -26, r, 0, 7); g.stroke(); }
    disc(0, -26, 34, [120, 102, 68], 0.35);
    box(-70, 21, 70, 45, [190, 172, 128]); groove(-64, 25, 64, 41, 2, 1.2);
    for (let i = 0; i < 25; i++) dab(span(-70, 70), span(-20, 20), span(2, 6), [118, 100, 70], 0.3);
  });

  // fine low-contrast grain over everything
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data, gr = rng(4241);
  for (let i = 0; i < d.length; i += 4) {
    const n = (gr() - 0.5) * 11;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- mesh
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function builder() {
  const pos = [], nor = [], uv = [];
  const map = (name, p, ab) => {
    const { r: [x, y, w, h], a, b, down } = R[name];
    const [pa, pb] = ab(p);
    const u = Math.min(1, Math.max(0, (pa - a[0]) / (a[1] - a[0])));
    let v = Math.min(1, Math.max(0, (pb - b[0]) / (b[1] - b[0])));
    if (!down) v = 1 - v;
    return [(x + 0.5 + u * (w - 1)) / TEX, 1 - (y + 0.5 + v * (h - 1)) / TEX];
  };
  // out: rough outward direction, fixes the winding. ns: optional smooth normals. ts: optional uv params
  function tri(P, out, name, ab, ns) {
    const n = V(0, 0, 0).subVectors(P[1], P[0]).cross(V(0, 0, 0).subVectors(P[2], P[0]));
    const order = n.dot(out) < 0 ? [0, 2, 1] : [0, 1, 2];
    if (order[1] === 2) n.negate();
    n.normalize();
    for (const i of order) {
      pos.push(P[i].x, P[i].y, P[i].z);
      const m = ns ? ns[i] : n;
      nor.push(m.x, m.y, m.z);
      uv.push(...map(name, P[i], ab));
    }
  }
  function quad(P, out, name, ab, ns) {
    tri([P[0], P[1], P[2]], out, name, ab, ns && [ns[0], ns[1], ns[2]]);
    tri([P[0], P[2], P[3]], out, name, ab, ns && [ns[0], ns[2], ns[3]]);
  }
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  return { tri, quad, geo };
}

const PX = V(1, 0, 0), NX = V(-1, 0, 0), PY = V(0, 1, 0), NY = V(0, -1, 0), PZ = V(0, 0, 1), NZ = V(0, 0, -1);
const mm = v => v * 1000;
const uvFront = p => [mm(p.x), mm(p.y)];
const uvSide = p => [-mm(p.z), mm(p.y)];
const uvBack = p => [-mm(p.x), mm(p.y)];
const uvTop = p => [mm(p.x), mm(p.z)];
const uvEdge = p => [mm(p.z), mm(p.y)];

// a box from its 8 corners; faces: which to make, each [region, uv function]
function hexa(m, x0, x1, y0, y1, z0, z1, faces, turn = p => p) {
  const c = (x, y, z) => turn(V(x, y, z));
  const F = {
    px: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], nx: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    py: [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], ny: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
    pz: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], nz: [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]],
  };
  const mid = c((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  for (const k in faces) {
    const flat = F[k].map(q => V(...q));
    const P = F[k].map(q => c(...q));
    const centre = P.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(0.25);
    const [name, ab] = faces[k];
    // uv from the untilted corners
    m.quad(P, centre.sub(mid), name, p => ab(flat[P.indexOf(p)]));
  }
}

const flat01 = (ax, x0, x1, ay, y0, y1) => p => [(p[ax] - x0) / (x1 - x0), (p[ay] - y0) / (y1 - y0)];
const dk = ["dark", p => [(p.x + p.z + 0.35) / 0.7, p.y / 0.42]];
const metal = (i, j) => ["metal", p => [mm(p[i]) % 120 < 0 ? mm(p[i]) % 120 + 120 : mm(p[i]) % 120, mm(p[j]) - (j === "y" ? 260 : 0)]];

function front(m) {
  const xs = [-IN, -0.058, -0.029, 0, 0.029, 0.058, IN];
  const ox = xs.map((x, i) => (i === 0 ? -A : i === xs.length - 1 ? A : x));
  const step = x => 0.190 - 0.024 * (1 - (x / IN) ** 2);
  const lo = YB + BV, hi = YT - BV, last = xs.length - 1;
  const q = (P, out, ns) => m.quad(P, out, "front", uvFront, ns);
  const down = V(0, -0.8, 0.6);
  for (let i = 0; i < last; i++) {
    const a = xs[i], b = xs[i + 1], sa = step(a), sb = step(b);
    q([V(a, sa, ZL), V(b, sb, ZL), V(b, sb + 0.004, ZU), V(a, sa + 0.004, ZU)], down);
  }
  // the faces below and above the step, the upper one with the empty bay cut out
  const face = (pts, holes, z) => {
    const c = pts.map(p => new THREE.Vector2(...p)), h = holes.map(r => r.map(p => new THREE.Vector2(...p)));
    const all = c.concat(...h);
    for (const f of THREE.ShapeUtils.triangulateShape(c, h)) m.tri(f.map(i => V(all[i].x, all[i].y, z)), PZ, "front", uvFront);
  };
  face([...xs.map(x => [x, step(x)]), [IN, lo], [-IN, lo]], [], ZL);
  face([...xs.map(x => [x, step(x) + 0.004]), [IN, hi], [-IN, hi]],
    [[[-BAY.x, BAY.y0], [-BAY.x, BAY.y1], [BAY.x, BAY.y1], [BAY.x, BAY.y0]]], ZU);
  // top and bottom bevels, shaded round, and the walls behind them
  for (const [y, Y, z, up] of [[hi, YT, ZU, 1], [lo, YB, ZL, -1]]) {
    const v = V(0, up, 0);
    q([V(-IN, y, z), V(IN, y, z), V(A, Y, z - BV), V(-A, Y, z - BV)], PZ,
      [PZ, PZ, V(1, up, 0).normalize(), V(-1, up, 0).normalize()]);
    m.quad([V(-A, Y, z - BV), V(A, Y, z - BV), V(A, Y, ZF), V(-A, Y, ZF)], v, "edge", p => [mm(p.z), 200 + mm(p.x)]);
  }

  // side bevels and side walls
  for (const s of [-1, 1]) {
    const x = s * IN, X = s * A, sy = step(x), n = V(s, 0, 0);
    const ys = [[lo, ZL, YB], [sy, ZL, sy], [sy + 0.004, ZU, sy + 0.004], [hi, ZU, YT]];
    for (let k = 0; k < ys.length - 1; k++) {
      const [ya, za, Ya] = ys[k], [yb, zb, Yb] = ys[k + 1];
      const na = k === 0 ? V(s, -1, 0).normalize() : n, nb = k === 2 ? V(s, 1, 0).normalize() : n;
      m.quad([V(x, ya, za), V(X, Ya, za - BV), V(X, Yb, zb - BV), V(x, yb, zb)], V(s, 0, 1), "front", uvFront,
        k === 1 ? null : [PZ, na, nb, PZ]);
    }
    const rim = ys.map(([, z, Y]) => V(X, Y, z - BV));
    const b0 = V(X, YB, ZF), b1 = V(X, YT, ZF);
    for (const [a, b, c] of [[b0, rim[0], rim[1]], [b0, rim[1], rim[2]], [b0, rim[2], b1], [b1, rim[2], rim[3]]])
      m.tri([a, b, c], n, "edge", uvEdge);
  }
  // back ledge where the plastic overhangs the steel
  const o = [V(-A, YB, ZF), V(A, YB, ZF), V(A, YT, ZF), V(-A, YT, ZF)];
  const i = [V(-W, H0, ZF), V(W, H0, ZF), V(W, H1, ZF), V(-W, H1, ZF)];
  for (const k of [1, 2, 3]) m.quad([o[k], o[(k + 1) % 4], i[(k + 1) % 4], i[k]], NZ, "edge", p => [190 + mm(p.x) * 0.1, mm(p.y)]);

  // walls of the empty bay through the plastic
  const { x, y0, y1 } = BAY, sh = ["edge", p => [mm(p.z), mm(p.y)]];
  m.quad([V(-x, y0, ZF), V(x, y0, ZF), V(x, y0, ZU), V(-x, y0, ZU)], PY, ...sh);
  m.quad([V(-x, y1, ZF), V(x, y1, ZF), V(x, y1, ZU), V(-x, y1, ZU)], NY, ...dk);
  m.quad([V(x, y0, ZF), V(x, y1, ZF), V(x, y1, ZU), V(x, y0, ZU)], NX, ...sh);
  m.quad([V(-x, y0, ZF), V(-x, y1, ZF), V(-x, y1, ZU), V(-x, y0, ZU)], PX, ...sh);
}

function steel(m) {
  m.quad([V(W, H0, ZB), V(W, H1, ZB), V(W, H1, ZF), V(W, H0, ZF)], PX, "side", uvSide);
  m.quad([V(-W, H1, ZB), V(W, H1, ZB), V(W, H1, ZF), V(-W, H1, ZF)], PY, "top", uvTop);
  m.quad([V(-W, H0, ZB), V(W, H0, ZB), V(W, H0, ZF), V(-W, H0, ZF)], NY, "metal", p => [60 + mm(p.x) * 0.5, 55 + mm(p.z) * 0.25]);
  m.quad([V(-W, H0, ZB), V(W, H0, ZB), V(W, H1, ZB), V(-W, H1, ZB)], NZ, "back", uvBack);
  // open left side: a flange round the hole, then the dark inside
  const z0 = ZB + 0.010, z1 = ZF - 0.006, y0 = H0 + 0.010, y1 = H1 - 0.008, xi = 0.089;
  const o = [V(-W, H0, ZB), V(-W, H0, ZF), V(-W, H1, ZF), V(-W, H1, ZB)];
  const i = [V(-W, y0, z0), V(-W, y0, z1), V(-W, y1, z1), V(-W, y1, z0)];
  for (let k = 0; k < 4; k++)
    m.quad([o[k], o[(k + 1) % 4], i[(k + 1) % 4], i[k]], NX, "panel", p => [mm(p.z) * 0.98, mm(p.y)]);
  m.quad([V(xi, y0, z0), V(xi, y1, z0), V(xi, y1, z1), V(xi, y0, z1)], NX, ...dk);
  m.quad([V(-W, y1, z0), V(xi, y1, z0), V(xi, y1, z1), V(-W, y1, z1)], NY, ...dk);
  m.quad([V(-W, y0, z0), V(xi, y0, z0), V(xi, y0, z1), V(-W, y0, z1)], PY, ...dk);
  m.quad([V(-W, y0, z0), V(xi, y0, z0), V(xi, y1, z0), V(-W, y1, z0)], PZ, ...dk);
  m.quad([V(-W, y0, z1), V(xi, y0, z1), V(xi, y1, z1), V(-W, y1, z1)], NZ, ...dk);
}

function inside(m) {
  const y1 = H1 - 0.008;
  // drives in their cage: CD above the empty bay, floppy below it
  hexa(m, -0.074, 0.074, BAY.y1, y1, 0.050, ZF, { nx: metal("z", "y"), ny: ["dark", p => [p.z * 4, p.x * 4 + 0.5]], nz: metal("x", "y") });
  hexa(m, -0.074, 0.074, 0.258, BAY.y0, 0.050, ZF, { nx: metal("z", "y"), py: ["metal", p => [60 + mm(p.x) * 0.4, mm(p.z) * 0.5]], ny: dk, nz: metal("x", "y") });
  m.quad([V(0.0742, BAY.y0, 0.060), V(0.0742, BAY.y1, 0.060), V(0.0742, BAY.y1, ZF), V(0.0742, BAY.y0, ZF)], NX, ...dk);
  m.quad([V(-0.074, BAY.y0, 0.062), V(0.074, BAY.y0, 0.062), V(0.074, BAY.y1, 0.062), V(-0.074, BAY.y1, 0.062)], PZ, ...dk);
  for (const z of [0.058, 0.138])
    m.quad([V(-0.0755, 0.250, z), V(-0.0755, 0.250, z + 0.009), V(-0.0755, y1, z + 0.009), V(-0.0755, y1, z)], NX, "metal", p => [6 + (mm(p.z) - mm(z)), (mm(p.y) - 250) * 0.65]);
  // power supply
  const ps = ["psu", flat01("z", -0.205, -0.075, "y", 0.325, y1)];
  hexa(m, -0.055, 0.089, 0.325, y1, -0.205, -0.075, { nx: ps, ny: ["metal", p => [mm(p.z) + 210, mm(p.x) + 55]], pz: ["metal", p => [mm(p.x) + 58, mm(p.y) - 320]] });
  // main board and two cards
  const bd = ["board", p => [mm(p.z), mm(p.y)]];
  hexa(m, 0.075, 0.079, 0.040, 0.300, -0.205, 0.158, { nx: bd, pz: ["card", () => [0, 65]], py: ["card", () => [0, 65]] });
  const cd = ["card", p => [mm(p.z), mm(p.x)]], rim = ["card", p => [mm(p.z), 65 + (mm(p.y) - 165) * 3]];
  hexa(m, -0.060, 0.075, 0.163, 0.169, -0.205, 0.155, { py: cd, ny: cd, nx: rim, pz: ["card", () => [0, 65]] });
  hexa(m, -0.020, 0.075, 0.098, 0.103, -0.205, -0.030, { py: cd, nx: rim, pz: ["card", () => [0, 65]] });
  // loose ribbon cable, both faces, with its plug
  const path = [[-0.045, 0.258, 0.143], [-0.068, 0.240, 0.142], [-0.083, 0.212, 0.146], [-0.089, 0.178, 0.144],
    [-0.086, 0.142, 0.138], [-0.078, 0.114, 0.134], [-0.064, 0.102, 0.128]];
  const half = 0.018;
  for (let k = 0; k < path.length - 1; k++) {
    const [xa, ya, za] = path[k], [xb, yb, zb] = path[k + 1];
    const P = [V(xa, ya, za - half), V(xa, ya, za + half), V(xb, yb, zb + half), V(xb, yb, zb - half)];
    const n = V(-(ya - yb), xb < xa ? -(xa - xb) : (xb - xa), 0).normalize();
    if (n.x > 0) n.negate();
    const st = [[0, k / 6], [38, k / 6], [38, (k + 1) / 6], [0, (k + 1) / 6]];
    const ab = p => st[P.indexOf(p)];
    m.quad(P, n, "ribbon", ab);
    m.quad(P, n.clone().negate(), "ribbon", ab);
  }
  const bk = ["black", () => [0.5, 0.5]];
  hexa(m, -0.068, -0.054, 0.091, 0.106, 0.107, 0.149, { nx: bk, px: bk, py: bk, ny: bk, pz: bk, nz: bk });
}

function tray(m) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, 0, -0.11, "ZXY"));
  const turn = p => p.clone().applyQuaternion(q).add(V(0, 0.385, ZU));
  const top = ["tray", p => [mm(p.x), mm(p.z)]], sd = ["tray", p => [mm(p.x), mm(p.y)]];
  hexa(m, -0.062, 0.062, -0.003, 0.002, -0.004, 0.030, { py: top, ny: top, nx: sd, px: sd }, turn);
  const fc = ["tray", p => [mm(p.x), 33 + mm(p.y) * 1.1]];
  hexa(m, -0.069, 0.069, -0.010, 0.010, 0.030, 0.038, { pz: fc, nz: fc, px: fc, nx: fc, py: fc, ny: fc }, turn);
}

function feet(m) {
  const bk = ["black", () => [0.5, 0.5]];
  for (const x of [-0.068, 0.068]) for (const z of [-0.180, 0.160]) {
    const turn = p => { const k = p.y > 0.006 ? 1 : 0.82; return V(x + (p.x - x) * k, p.y, z + (p.z - z) * k); };
    hexa(m, x - 0.017, x + 0.017, 0, H0, z - 0.019, z + 0.019, { nx: bk, px: bk, pz: bk, nz: bk, ny: bk }, turn);
  }
}

// the left panel, slid back 40 mm and sprung open at the front
function panel(m) {
  const zs = [-0.215, -0.010, 0.170], outBot = [0, 0.006, 0.026], outTop = [0, 0.010, 0.040];
  const y0 = H0 + 0.002, y1 = H1, T = 0.003;
  const P = (i, top, inner) => V(-W - 0.0004 - (inner ? 0 : T) - (top ? outTop : outBot)[i], top ? y1 : y0, zs[i] - 0.040);
  const uvP = flat => p => [mm(p.z) + 40, mm(p.y)];
  const slope = i => V(-1, 0, -(outTop[i + 1] - outTop[i] + outBot[i + 1] - outBot[i]) / 2 / (zs[i + 1] - zs[i])).normalize();
  const bend = i => (i === 0 ? slope(0) : i === 2 ? slope(1) : slope(0).add(slope(1)).normalize());
  for (let i = 0; i < 2; i++) {
    const n0 = bend(i), n1 = bend(i + 1);
    m.quad([P(i, 0, 0), P(i + 1, 0, 0), P(i + 1, 1, 0), P(i, 1, 0)], NX, "panel", uvP(), [n0, n1, n1, n0]);
    const b0 = n0.clone().negate(), b1 = n1.clone().negate();
    m.quad([P(i, 0, 1), P(i + 1, 0, 1), P(i + 1, 1, 1), P(i, 1, 1)], PX, "bare", p => [mm(p.z), mm(p.y)], [b0, b1, b1, b0]);
    for (const top of [0, 1])
      m.quad([P(i, top, 0), P(i + 1, top, 0), P(i + 1, top, 1), P(i, top, 1)], top ? PY : NY, "panel", uvP());
  }
  for (const i of [0, 2])
    m.quad([P(i, 0, 0), P(i, 0, 1), P(i, 1, 1), P(i, 1, 0)], i ? PZ : NZ, "panel", uvP());
  // turned-in lip on the front edge
  const a = P(2, 0, 1), b = P(2, 1, 1);
  const lip = [a, a.clone().add(V(0.009, 0, -0.002)), b.clone().add(V(0.009, 0, -0.002)), b];
  for (const n of [PZ, NZ]) m.quad(lip, n, "bare", p => [mm(p.z), mm(p.y)]);
}

export default function make(step) {
  if (step === "under") return null;
  const map = paint();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0.06 });
  const group = new THREE.Group();
  const part = (name, fns) => {
    const m = builder();
    fns.forEach(f => f(m));
    const mesh = new THREE.Mesh(m.geo(), mat);
    mesh.name = name;
    group.add(mesh);
  };
  part("case", [steel, front, inside, tray, feet]);
  part("side panel", [panel]);
  return group;
}
