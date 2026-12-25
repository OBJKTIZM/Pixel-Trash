import * as THREE from "three";

// An old office laptop, standing open, one hinge broken. Sizes in metres.
const MM = 0.001;
const W = 0.330, D = 0.240, H = 0.016;          // base
const LID_T = 0.009, LID_U0 = 0.002, LID_U1 = 0.228;
const AXIS = { y: 0.0195, z: -0.108 };          // hinge line
const LEAN = THREE.MathUtils.degToRad(20);
const ROLL = THREE.MathUtils.degToRad(3.6);     // broken side rides up
const TWIST = THREE.MathUtils.degToRad(2.4);    // and sags back

// atlas regions, px
const R = {
  top:    { x: 0,   y: 0,   w: 792, h: 576 },
  front:  { x: 0,   y: 576, w: 594, h: 407 },
  back:   { x: 594, y: 576, w: 429, h: 294 },
  bottom: { x: 594, y: 888, w: 176, h: 128 },
  sideL:  { x: 796, y: 0, w: 36, h: 576 },
  sideR:  { x: 834, y: 0, w: 36, h: 576 },
  sideF:  { x: 872, y: 0, w: 36, h: 576 },
  sideB:  { x: 910, y: 0, w: 36, h: 576 },
  plain:  { x: 950, y: 0, w: 72, h: 576 },
  steel:  { x: 774, y: 892, w: 80, h: 120 },
  inner:  { x: 858, y: 892, w: 80, h: 120 },
  edge:   { x: 942, y: 892, w: 78, h: 120 },
};

/* ---------------------------------------------------------------- texture */
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  let seed = 7331;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const between = (a, b) => a + (b - a) * rnd();
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;

  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // soft irregular patch made of many faint dabs
  const patch = (cx, cy, rx, ry, n, size, rgb, a) => {
    for (let i = 0; i < n; i++)
      dab(cx + gauss() * rx, cy + gauss() * ry, size * between(0.4, 1.4), rgb, a * between(0.5, 1));
  };
  const lattice = new Float32Array(4096).map(() => rnd());
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const at = (i, j) => lattice[((i & 63) << 6) | (j & 63)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * sx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * sx;
    return a + (b - a) * sy;
  };
  const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.3 + 9, y * 2.3 + 4) * 0.3 + vnoise(x * 5.1 + 3, y * 5.1 + 7) * 0.15;
  const smooth = (e0, e1, v) => { const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  // ellipse with a ragged edge; rim = a darker tide line just inside it
  const stain = (cx, cz, rx, rz, rgb, alpha, { wob = 0.7, soft = 0.45, mottle = 1.1, rim = null, rimA = 0 } = {}) => {
    const q = 3, mx = rx * 1.5 + 2, mz = rz * 1.5 + 2;
    const c = document.createElement("canvas");
    c.width = Math.ceil(mx * 2 * q); c.height = Math.ceil(mz * 2 * q);
    const cg = c.getContext("2d"), im = cg.createImageData(c.width, c.height);
    for (let j = 0; j < c.height; j++)
      for (let i = 0; i < c.width; i++) {
        const x = cx - mx + i / q, z = cz - mz + j / q;
        const d = Math.hypot((x - cx) / rx, (z - cz) / rz) + (fbm(x / 11, z / 11) - 0.5) * wob * 1.6;
        let a = alpha * smooth(1.02, 1.02 - soft, d) * (1 + (fbm(x / 6 + 20, z / 6 + 31) - 0.5) * mottle);
        let col = rgb;
        if (rim) {
          const e = smooth(0.74, 0.92, d) * smooth(1.04, 0.95, d) * rimA * (0.3 + 1.4 * fbm(x / 8 + 50, z / 8));
          if (e > 0) { const t = e / (e + a + 1e-6); col = rgb.map((v, k) => v + (rim[k] - v) * t); a = a + e * (1 - a); }
        }
        const o = (j * c.width + i) * 4;
        im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = Math.min(1, a) * 255;
      }
    cg.putImageData(im, 0, 0);
    g.drawImage(c, cx - mx, cz - mz, c.width / q, c.height / q);
  };
  const rr = (x, y, w, h, r, fill) => {
    g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill();
  };
  // recessed seam: dark line with a light lip below
  const seam = (x, y, w, h, r, lw = 0.7) => {
    g.lineWidth = lw;
    g.strokeStyle = "rgba(175,175,170,0.30)";
    g.beginPath(); g.roundRect(x + 0.1, y + lw, w, h, r); g.stroke();
    g.strokeStyle = "rgba(12,12,13,0.75)";
    g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke();
  };
  const text = (s, x, y, size, color, weight = 600, spacing = 0) => {
    g.save();
    g.fillStyle = color;
    g.font = `${weight} ${size}px Helvetica, Arial, sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.letterSpacing = spacing + "px";
    g.fillText(s, x + spacing / 2, y);
    g.restore();
  };
  const inRegion = (reg, sx, sy, fn) => {
    g.save();
    g.beginPath(); g.rect(reg.x, reg.y, reg.w, reg.h); g.clip();
    g.translate(reg.x, reg.y); g.scale(sx, sy);
    fn();
    g.restore();
  };

  // body plastic everywhere, with slow soft unevenness
  g.fillStyle = "#4a4b4d"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) {
    const warm = rnd() < 0.5;
    dab(rnd() * 1024, rnd() * 1024, between(40, 130), warm ? "112,106,90" : "30,32,36", between(0.03, 0.065));
  }

  /* --- base top: mm, origin at the back left corner --- */
  inRegion(R.top, 2.4, 2.4, () => {
    // yellowed toward the back
    const y = g.createLinearGradient(0, 0, 0, 240);
    y.addColorStop(0, "rgba(140,118,70,0.17)");
    y.addColorStop(0.7, "rgba(140,118,70,0.02)");
    g.fillStyle = y; g.fillRect(0, 0, 330, 240);

    // speaker slots between the hinges
    for (let i = 0; i < 26; i++) {
      const x = 98 + i * 4.4;
      rr(x, 9.4, 1.9, 10, 0.9, "rgba(190,190,184,0.28)");
      rr(x, 8.6, 1.9, 10, 0.9, "#141516");
    }
    // power button
    g.fillStyle = "#1b1c1d"; g.beginPath(); g.arc(232, 14, 6.4, 0, 7); g.fill();
    g.fillStyle = "#63646a"; g.beginPath(); g.arc(232, 13.6, 4.8, 0, 7); g.fill();
    g.fillStyle = "#47484c"; g.beginPath(); g.arc(232, 14.2, 3.9, 0, 7); g.fill();
    text("POWER", 232, 25, 4.4, "rgba(198,196,184,0.75)", 600, 0.5);

    // torn open deck under the broken hinge cover
    rr(253, 4.5, 36, 17, 2.5, "#8d8b82");
    rr(254.2, 6, 33.6, 14.4, 2, "#1c1b19");
    patch(268, 15, 10, 3, 40, 3.5, "128,113,90", 0.22);
    rr(256, 9, 7, 8, 1, "#4a3d30");

    // keyboard well
    rr(18.5, 29, 293, 112.5, 3, "#232425");
    seam(18.5, 29, 293, 112.5, 3, 0.9);
    // dust settled in the well before the keys go on
    for (let i = 0; i < 900; i++)
      dab(between(19, 311), between(30, 141), between(0.8, 2.6), "150,136,108", between(0.12, 0.34));
    patch(28, 136, 14, 5, 60, 4, "152,138,110", 0.2);
    patch(300, 134, 14, 6, 70, 4, "152,138,110", 0.22);
    patch(300, 38, 18, 4, 50, 4, "152,138,110", 0.2);
    patch(160, 139, 70, 2, 90, 3, "150,136,108", 0.2);

    const U = 19;
    const rows = [
      { z: 32, h: 10.5, keys: [["ESC", 1.5], ..."1,2,3,4,5,6,7,8,9,10,11,12".split(",").map(n => ["F" + n, 1]), ["INS", 0.75], ["DEL", 0.75]] },
      { z: 45.5, h: 17, keys: [..."`1234567890-=".split("").map(c => [c, 1]), ["\u2190 BKSP", 2]] },
      { z: 64.3, h: 17, keys: [["TAB", 1.5], ..."QWERTYUIOP[]".split("").map(c => [c, 1]), ["\\", 1.5]] },
      { z: 83.1, h: 17, keys: [["CAPS", 1.75], ..."ASDFGHJKL;'".split("").map(c => [c, 1]), ["ENTER", 2.25]] },
      { z: 101.9, h: 17, keys: [["SHIFT", 2.25], ..."ZXCVBNM,./".split("").map(c => [c, 1]), ["SHIFT", 2.75]] },
      { z: 120.7, h: 17, keys: [["CTRL", 1.25], ["FN", 1], ["ALT", 1.25], ["", 5.75], ["ALT", 1.25], ["CTRL", 1.5], ["\u25C2", 1], ["\u25BE", 1], ["\u25B8", 1]] },
    ];
    const missing = new Set(["1:9", "3:D", "4:N"]);
    rows.forEach((row, ri) => {
      let x = 22.5;
      for (const [label, units] of row.keys) {
        const x0 = x + 1.1, w = units * U - 2.2, z = row.z, h = row.h;
        x += units * U;
        if (missing.has(ri + ":" + label)) {
          // empty well, the dull rubber dome left in it
          rr(x0 - 0.3, z + 0.6, w + 0.6, h + 0.8, 1.8, "rgba(150,150,145,0.45)");
          rr(x0 - 0.3, z - 0.2, w + 0.6, h + 0.6, 1.8, "#0d0d0e");
          g.fillStyle = "#4c4c48"; g.beginPath(); g.arc(x0 + w / 2, z + h / 2 + 0.7, 4.3, 0, 7); g.fill();
          g.fillStyle = "#77766f"; g.beginPath(); g.arc(x0 + w / 2, z + h / 2, 3.8, 0, 7); g.fill();
          g.fillStyle = "#66655f"; g.beginPath(); g.arc(x0 + w / 2, z + h / 2 + 0.2, 1.8, 0, 7); g.fill();
          dab(x0 + w * 0.3, z + h * 0.75, 4, "140,122,94", 0.3);
          continue;
        }
        rr(x0, z + 1.1, w, h, 1.8, "rgba(5,5,6,0.75)");      // shadow below
        rr(x0, z, w, h, 1.8, "#6c6d6f");                     // lit top edge
        rr(x0 + 0.3, z + 1, w - 0.6, h - 1, 1.6, "#38393b"); // face
        if (rnd() < 0.5) dab(x0 + w / 2, z + h / 2, w * 0.6, "118,108,88", between(0.04, 0.13));
        const small = label.length > 1;
        const size = ri === 0 ? 3.7 : small ? 4 : 6.8;
        text(label, small ? x0 + w / 2 : x0 + w * 0.4, small ? z + h / 2 + 0.4 : z + h * 0.45, size,
          `rgba(208,206,194,${between(0.6, 0.92)})`);
      }
    });
    // grey fluff caught along the key gaps
    for (let i = 0; i < 260; i++) {
      const row = rows[1 + Math.floor(rnd() * 5)];
      dab(between(22, 308), row.z - 0.7 + gauss() * 0.5, between(0.7, 1.8), "168,155,126", between(0.2, 0.5));
    }

    // palm rests: a broad, flat rubbed patch, a little paler and warmer, running off the front edge
    const rubbed = [91, 89, 83];
    for (const [cx, rx] of [[68, 46], [263, 50]]) {
      stain(cx, 199, rx, 42, rubbed, 0.85, { wob: 0.32, soft: 0.5, mottle: 0.15 });
      stain(cx + 3, 233, rx * 0.82, 19, rubbed, 0.75, { wob: 0.7, soft: 0.6, mottle: 0.4 });
      stain(cx - 8, 193, rx * 0.4, 15, [68, 65, 56], 0.11, { wob: 0.8, soft: 0.75 });
    }

    // touchpad and its two buttons
    rr(131, 148, 68, 68, 3, "#424346");
    seam(131, 148, 68, 68, 3, 1.1);
    stain(167, 186, 30, 29, [79, 78, 75], 0.6, { wob: 0.6, soft: 0.6, mottle: 0.35 });
    for (const bx of [131, 165.6]) {
      rr(bx, 220.6, 33.4, 11, 2, "rgba(8,8,9,0.8)");
      rr(bx, 219.6, 33.4, 11, 2, "#6e6f70");
      rr(bx + 0.3, 220.6, 32.8, 10, 1.8, "#434446");
    }
    stain(148, 225, 13, 6, [80, 77, 70], 0.6, { soft: 0.7, mottle: 0.35 });
    text("ORVANE  450", 282, 151, 5, "rgba(196,194,184,0.6)", 700, 0.8);

    // dried brown splash, left side of the keyboard
    const tide = { rim: [38, 24, 13], rimA: 0.55, wob: 0.75, soft: 0.14, mottle: 0.8 };
    stain(40, 100, 27, 34, [86, 61, 39], 0.5, tide);
    stain(52, 131, 26, 17, [86, 61, 39], 0.46, tide);
    stain(28, 146, 13, 17, [86, 61, 39], 0.42, tide);
    // where it flew: drops, drawn out away from the pool
    for (const [x, z, rx, rz] of [[77, 112, 5, 4], [87, 122, 2.8, 2.3], [70, 74, 3.8, 3], [80, 66, 2, 1.7], [20, 60, 3.6, 4.4], [56, 160, 4.6, 3.8], [69, 171, 2.4, 2], [95, 104, 1.8, 1.6]])
      stain(x, z, rx, rz, [82, 57, 36], 0.72, { rim: [38, 24, 13], rimA: 0.35, wob: 0.4 });

    // latch slot at the front
    rr(152, 235, 26, 2.4, 1.2, "#161718");
  });

  /* --- lid, screen side: mm, origin at its top left --- */
  inRegion(R.front, 1.8, 1.8, () => {
    const y = g.createLinearGradient(0, 0, 0, 226);
    y.addColorStop(0, "rgba(140,118,70,0.15)");
    y.addColorStop(0.5, "rgba(140,118,70,0.02)");
    g.fillStyle = y; g.fillRect(0, 0, 330, 226);
    // the glass sits down inside a wide frame
    rr(17.5, 15.5, 295, 183, 3, "#202122");
    g.fillStyle = "rgba(180,180,174,0.45)"; g.fillRect(19, 197, 292, 1.6);
    rr(20.5, 18.5, 289, 177, 1.5, "#2a3534");
    g.save();
    g.beginPath(); g.rect(20.5, 18.5, 289, 177); g.clip();
    const sheen = g.createLinearGradient(20, 18, 200, 196);
    sheen.addColorStop(0, "rgba(120,140,138,0.11)");
    sheen.addColorStop(1, "rgba(0,0,0,0.10)");
    g.fillStyle = sheen; g.fillRect(20, 18, 290, 178);
    const haze = g.createLinearGradient(0, 18, 0, 196);
    haze.addColorStop(0, "rgba(146,138,116,0.04)");
    haze.addColorStop(0.6, "rgba(146,138,116,0.09)");
    haze.addColorStop(0.85, "rgba(148,139,115,0.20)");
    haze.addColorStop(1, "rgba(152,141,115,0.46)");
    g.fillStyle = haze; g.fillRect(20, 18, 290, 178);
    g.restore();

    // cracked lower right corner: hairlines thinning to nothing
    const crack = (pts, w0) => {
      const all = [];
      for (let i = 0; i < pts.length - 1; i++)
        for (let k = 0; k < 8; k++) {
          const t = k / 8;
          all.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t + between(-0.35, 0.35),
                    pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t + between(-0.35, 0.35)]);
        }
      all.push(pts[pts.length - 1]);
      g.lineCap = "round";
      for (let i = 0; i < all.length - 1; i++) {
        const f = 1 - i / (all.length - 1);
        const [a, b] = all[i], [c, d] = all[i + 1];
        g.lineWidth = w0 * (0.2 + 0.8 * f);
        g.strokeStyle = `rgba(6,9,9,${0.8 * Math.sqrt(f)})`;
        g.beginPath(); g.moveTo(a + 0.6, b + 0.7); g.lineTo(c + 0.6, d + 0.7); g.stroke();
        g.strokeStyle = `rgba(196,210,206,${0.95 * Math.sqrt(f)})`;
        g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke();
      }
    };
    crack([[309, 195], [284, 176], [262, 169], [233, 148], [214, 143], [188, 126]], 1.7);
    crack([[309, 195], [293, 168], [290, 147], [276, 120], [277, 96]], 1.5);
    crack([[309, 195], [272, 191], [248, 193], [216, 188]], 1.3);
    crack([[309, 195], [303, 162], [308, 138]], 1.0);
    crack([[262, 169], [252, 150], [251, 136]], 0.9);
    crack([[284, 176], [272, 182], [258, 181]], 0.8);
    patch(303, 191, 4, 3, 26, 3, "190,204,200", 0.2);

    // latch hooks, frame screws, maker's name
    for (const x of [132, 190]) { rr(x, 5.5, 8, 3, 1, "#151617"); }
    for (const [x, z] of [[9, 9], [321, 9], [9, 213], [321, 213]]) {
      g.fillStyle = "#2b2c2d"; g.beginPath(); g.arc(x, z, 3.2, 0, 7); g.fill();
      g.fillStyle = "#515254"; g.beginPath(); g.arc(x, z - 0.3, 2.3, 0, 7); g.fill();
    }
    text("ORVANE", 165, 212, 10, "rgba(200,198,188,0.72)", 700, 2.4);
  });

  /* --- lid back: mm, origin top left as seen from behind --- */
  inRegion(R.back, 1.3, 1.3, () => {
    const y = g.createLinearGradient(0, 0, 70, 226);
    y.addColorStop(0, "rgba(150,126,74,0.22)");
    y.addColorStop(0.65, "rgba(150,126,74,0.04)");
    g.fillStyle = y; g.fillRect(0, 0, 330, 226);
    seam(13, 12, 304, 190, 9, 1.4);
    seam(0, 209, 330, 0.1, 0, 1.2);
    text("ORVANE", 165, 92, 19, "rgba(20,20,21,0.6)", 700, 5);
    text("ORVANE", 165, 91, 19, "rgba(178,177,170,0.75)", 700, 5);
    // office inventory tag
    g.save(); g.translate(208, 158); g.rotate(-0.025);
    rr(0, 0, 78, 30, 2, "#b5ad93");
    text("OFFICE ASSET", 39, 6.5, 7, "#34312b", 700, 0.3);
    let bx = 9;
    while (bx < 69) { const w = between(0.9, 2.6); g.fillStyle = "#2e2c28"; g.fillRect(bx, 12, w, 9); bx += w + between(0.9, 2); }
    text("No. 0417", 39, 25.5, 6, "#34312b", 600, 0.4);
    patch(66, 24, 8, 5, 30, 5, "118,96,62", 0.16);
    g.restore();
  });

  /* --- underside --- */
  inRegion(R.bottom, 176 / 330, 128 / 240, () => {
    seam(70, 30, 190, 80, 6, 2.4);
    for (let i = 0; i < 14; i++) rr(30 + i * 8, 150, 3.5, 40, 1.5, "#1a1b1c");
    seam(190, 140, 110, 75, 6, 2.4);
    for (const [x, z] of [[18, 18], [312, 18], [18, 222], [312, 222]]) rr(x - 11, z - 7, 22, 14, 7, "#232425");
    rr(92, 46, 74, 36, 3, "#a8a18a");
    for (let i = 0; i < 4; i++) rr(98, 52 + i * 7, between(30, 62), 2.6, 0, "#45423a");
  });

  /* --- the four edges of the base: across = down from the top, along = y --- */
  const strip = (reg, len, fn) => inRegion(reg, 36 / 12.5, 576 / len, () => {
    g.fillStyle = "rgba(10,10,11,0.55)"; g.fillRect(6.6, 0, 0.8, len);
    g.fillStyle = "rgba(180,180,174,0.22)"; g.fillRect(7.4, 0, 0.6, len);
    fn();
  });
  const port = (a, len, t = 3.4, h = 6) => {
    rr(t - 0.6, a - 0.8, h + 1.6, len + 1.6, 1, "#8a8a86");
    rr(t, a, h, len, 0.6, "#121314");
  };
  strip(R.sideL, 240, () => {   // s runs back -> front
    for (let i = 0; i < 9; i++) rr(3, 24 + i * 4.6, 7, 2.2, 1, "#161718");
    port(80, 13); port(100, 13); port(126, 8, 3.5, 7);
  });
  strip(R.sideR, 240, () => {   // s runs front -> back
    rr(4.5, 40, 3, 86, 1, "#141516");
    rr(3, 130, 7, 8, 3, "#232425");
    port(165, 30, 3.6, 5.6); port(204, 9, 3.2, 7);
  });
  strip(R.sideF, 330, () => {
    rr(2.5, 150, 6, 30, 1.5, "#2b2c2e");
    for (const a of [52, 61, 70]) rr(5, a, 2.6, 4, 1.3, "#1c2420");
  });
  strip(R.sideB, 330, () => {
    port(92, 36, 4, 5.5); port(142, 24, 4, 5.5); port(186, 14, 4, 5.5); port(216, 10, 3.5, 6.5);
  });

  // inside of the broken hinge: steel, dusty hollow, pale broken wall
  inRegion(R.steel, 1, 1, () => {
    g.fillStyle = "#77736a"; g.fillRect(0, 0, 80, 120);
    patch(20, 100, 26, 22, 150, 8, "104,66,40", 0.3);
    patch(60, 20, 14, 14, 50, 7, "104,66,40", 0.24);
    for (let i = 0; i < 100; i++) dab(rnd() * 80, rnd() * 120, between(2, 6), rnd() < 0.5 ? "40,36,32" : "180,178,170", 0.16);
  });
  inRegion(R.inner, 1, 1, () => {
    g.fillStyle = "#2b2823"; g.fillRect(0, 0, 80, 120);
    for (let i = 0; i < 160; i++) dab(rnd() * 80, rnd() * 120, between(3, 11), "128,112,88", between(0.05, 0.18));
  });
  inRegion(R.edge, 1, 1, () => {
    g.fillStyle = "#a4a296"; g.fillRect(0, 0, 78, 120);
    for (let i = 0; i < 90; i++) dab(rnd() * 78, rnd() * 120, between(3, 10), "90,82,66", 0.14);
  });

  // fine grain over all of it
  const img = g.getImageData(0, 0, 1024, 1024), d = img.data;
  const grain = (cell, amp) => {
    const n = Math.ceil(1024 / cell) + 1, v = new Float32Array(n * n);
    for (let i = 0; i < v.length; i++) v[i] = rnd() - 0.5;
    for (let y = 0; y < 1024; y++)
      for (let x = 0; x < 1024; x++) {
        const rest = Math.min(Math.hypot(x - 163, y - 480), Math.hypot(x - 631, y - 480)); // palm rests, atlas px
        const k = 1 + v[((y / cell) | 0) * n + ((x / cell) | 0)] * amp * (0.45 + 0.55 * smooth(60, 120, rest)), o = (y * 1024 + x) * 4;
        d[o] *= k; d[o + 1] *= k; d[o + 2] *= k;
      }
  };
  grain(1, 0.07); grain(3, 0.07);
  g.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------------------------------------------------------------- shapes */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvAt = (reg, s, t) => [ // s,t 0..1 inside a region, t downward
  (reg.x + 0.5 + s * (reg.w - 1)) / 1024,
  1 - (reg.y + 0.5 + t * (reg.h - 1)) / 1024,
];

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // v: [position, normal, uv]; winding is set to agree with the normals
  tri(a, b, c) {
    const face = b[0].clone().sub(a[0]).cross(c[0].clone().sub(a[0]));
    const want = a[1].clone().add(b[1]).add(c[1]);
    for (const v of face.dot(want) >= 0 ? [a, b, c] : [a, c, b]) {
      this.p.push(v[0].x, v[0].y, v[0].z);
      const n = v[1].clone().normalize();
      this.n.push(n.x, n.y, n.z);
      this.u.push(v[2][0], v[2][1]);
    }
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  fan(vs) { for (let i = 1; i < vs.length - 1; i++) this.tri(vs[0], vs[i], vs[i + 1]); }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// rounded rectangle in (a, b); corners: [radius, segments] for +a+b, -a+b, -a-b, +a-b
function outline(a0, a1, b0, b1, corners, inset = 0) {
  const out = [];
  const c = [[a1, b1, -1, -1], [a0, b1, 1, -1], [a0, b0, 1, 1], [a1, b0, -1, 1]];
  c.forEach(([a, b, da, db], i) => {
    const [r, seg] = corners[i];
    const ri = Math.max(r - inset, 0.001);
    const ca = a + da * (inset + ri), cb = b + db * (inset + ri);
    for (let k = 0; k <= seg; k++) {
      const t = (i + k / seg) * Math.PI / 2;
      out.push({ a: ca + Math.cos(t) * ri, b: cb + Math.sin(t) * ri, na: Math.cos(t), nb: Math.sin(t) });
    }
  });
  return out;
}

export default function make() {
  const map = paint();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.02 });
  const group = new THREE.Group();
  group.name = "laptop";
  const UP = V(0, 1, 0), DOWN = V(0, -1, 0);

  /* --- base --- */
  const base = new Builder();
  {
    const cs = [[0.014, 2], [0.014, 2], [0.008, 1], [0.008, 1]];
    const big = outline(-W / 2, W / 2, -D / 2, D / 2, cs);
    const small = outline(-W / 2, W / 2, -D / 2, D / 2, cs, 0.0036);
    const topUV = p => uvAt(R.top, (p.a + W / 2) / W, (p.b + D / 2) / D);
    const botUV = p => uvAt(R.bottom, (p.a + W / 2) / W, (D / 2 - p.b) / D);
    base.fan(small.map(p => [V(p.a, H, p.b), UP, topUV(p)]));
    base.fan(big.map(p => [V(p.a, 0, p.b), DOWN, botUV(p)]));
    const y1 = H - 0.0036;
    for (let i = 0; i < big.length; i++) {
      const j = (i + 1) % big.length;
      const p = big[i], q = big[j], s = small[i], t = small[j];
      const np = V(p.na, 0, p.nb), nq = V(q.na, 0, q.nb);
      // rounded top edge
      base.quad([V(p.a, y1, p.b), np, topUV(p)], [V(q.a, y1, q.b), nq, topUV(q)],
                [V(t.a, H, t.b), UP, topUV(t)], [V(s.a, H, s.b), UP, topUV(s)]);
      // wall, with the right strip of ports for its side
      const ex = Math.abs(p.a - q.a), ez = Math.abs(p.b - q.b);
      let uv;
      if (ez < 1e-6 && ex > 0.1) {
        const front = p.b > 0;
        uv = (v, h) => uvAt(front ? R.sideF : R.sideB, 1 - h, front ? (v.a + W / 2) / W : (W / 2 - v.a) / W);
      } else if (ex < 1e-6 && ez > 0.1) {
        const left = p.a < 0;
        uv = (v, h) => uvAt(left ? R.sideL : R.sideR, 1 - h, left ? (v.b + D / 2) / D : (D / 2 - v.b) / D);
      } else {
        const len = Math.hypot(ex, ez);
        uv = (v, h) => uvAt(R.plain, 1 - h * 0.45, v === p ? 0.3 : 0.3 + len / 0.24);
      }
      base.quad([V(p.a, 0, p.b), np, uv(p, 0)], [V(q.a, 0, q.b), nq, uv(q, 0)],
                [V(q.a, y1, q.b), nq, uv(q, 1)], [V(p.a, y1, p.b), np, uv(p, 1)]);
    }
  }
  group.add(base.mesh(mat, "base"));

  /* --- lid: x across, u up the screen, w out of the screen --- */
  const lidM = new THREE.Matrix4().makeTranslation(0, AXIS.y, AXIS.z)
    .multiply(new THREE.Matrix4().makeRotationX(-LEAN))
    .multiply(new THREE.Matrix4().makeTranslation(-0.1125, 0, 0))
    .multiply(new THREE.Matrix4().makeRotationY(TWIST))
    .multiply(new THREE.Matrix4().makeRotationZ(ROLL))
    .multiply(new THREE.Matrix4().makeTranslation(0.1125, 0, 0));
  const lid = new Builder();
  {
    const P = (a, u, w) => V(a, u, w).applyMatrix4(lidM);
    const N = (x, y, z) => V(x, y, z).transformDirection(lidM);
    const cs = [[0.013, 2], [0.013, 2], [0.006, 1], [0.006, 1]];
    const big = outline(-W / 2, W / 2, LID_U0, LID_U1, cs);
    const small = outline(-W / 2, W / 2, LID_U0, LID_U1, cs, 0.0038);
    const L = LID_U1 - LID_U0, f = LID_T / 2, k = -LID_T / 2, k1 = k + 0.0042;
    const fUV = p => uvAt(R.front, (p.a + W / 2) / W, (LID_U1 - p.b) / L);
    const bUV = p => uvAt(R.back, (W / 2 - p.a) / W, (LID_U1 - p.b) / L);
    lid.fan(big.map(p => [P(p.a, p.b, f), N(0, 0, 1), fUV(p)]));
    lid.fan(small.map(p => [P(p.a, p.b, k), N(0, 0, -1), bUV(p)]));
    let run = 0.02;
    for (let i = 0; i < big.length; i++) {
      const j = (i + 1) % big.length;
      const p = big[i], q = big[j], s = small[i], t = small[j];
      const np = N(p.na, p.nb, 0), nq = N(q.na, q.nb, 0);
      const len = Math.hypot(p.a - q.a, p.b - q.b);
      const s0 = (run % 0.2) / 0.55, s1 = s0 + len / 0.55;
      run += 0.07;
      const uv = (s_, h) => uvAt(R.plain, 0.15 + h * 0.3, s_);
      lid.quad([P(p.a, p.b, f), np, uv(s0, 0)], [P(q.a, q.b, f), nq, uv(s1, 0)],
               [P(q.a, q.b, k1), nq, uv(s1, 1)], [P(p.a, p.b, k1), np, uv(p === q ? s1 : s0, 1)]);
      lid.quad([P(p.a, p.b, k1), np, bUV(p)], [P(q.a, q.b, k1), nq, bUV(q)],
               [P(t.a, t.b, k), N(0, 0, -1), bUV(t)], [P(s.a, s.b, k), N(0, 0, -1), bUV(s)]);
    }
  }
  group.add(lid.mesh(mat, "lid"));

  /* --- hinge covers --- */
  const r = 0.0098, ri = 0.0076;
  const a0 = Math.asin((AXIS.y - H) / r);
  const arc = (a, rad, x) => V(x, AXIS.y + Math.sin(a) * rad, AXIS.z - Math.cos(a) * rad);
  const nrm = a => V(0, Math.sin(a), -Math.cos(a));
  const angles = n => Array.from({ length: n + 1 }, (_, i) => -a0 + (Math.PI + 2 * a0) * i / n);
  const capUV = (reg, a) => uvAt(reg, 0.5 - 0.3 * Math.cos(a), 0.55 - 0.12 * Math.sin(a));

  const hinge = new Builder();
  {
    const x0 = -0.139, x1 = -0.086, as = angles(7);
    const uv = (i, s) => uvAt(R.plain, 0.08 + 0.84 * i / 7, 0.62 + s * 0.092);
    for (let i = 0; i < 7; i++)
      hinge.quad([arc(as[i], r, x0), nrm(as[i]), uv(i, 0)], [arc(as[i], r, x1), nrm(as[i]), uv(i, 1)],
                 [arc(as[i + 1], r, x1), nrm(as[i + 1]), uv(i + 1, 1)], [arc(as[i + 1], r, x0), nrm(as[i + 1]), uv(i + 1, 0)]);
    hinge.fan(as.map(a => [arc(a, r, x0), V(-1, 0, 0), capUV(R.plain, a)]));
    hinge.fan(as.map(a => [arc(a, r, x1), V(1, 0, 0), capUV(R.plain, a)]));
  }
  group.add(hinge.mesh(mat, "hinge"));

  // the other cover is snapped off, only its outer end is left
  const broken = new Builder();
  {
    const x1 = 0.139, xi = x1 - 0.0024, n = 5, as = angles(n);
    const jag = [0.119, 0.126, 0.112, 0.123, 0.117, 0.128];
    const uv = (reg, i, x) => uvAt(reg, 0.08 + 0.84 * i / n, (x - 0.108) / 0.035);
    for (let i = 0; i < n; i++) {
      const a = as[i], b = as[i + 1], j = jag[i], k = jag[i + 1];
      broken.quad([arc(a, r, j), nrm(a), uv(R.plain, i, j)], [arc(a, r, x1), nrm(a), uv(R.plain, i, x1)],
                  [arc(b, r, x1), nrm(b), uv(R.plain, i + 1, x1)], [arc(b, r, k), nrm(b), uv(R.plain, i + 1, k)]);
      // pale broken wall
      const out = V(-1, 0, 0);
      broken.quad([arc(a, r, j), out, uvAt(R.edge, i / n, 0.1)], [arc(b, r, k), out, uvAt(R.edge, (i + 1) / n, 0.1)],
                  [arc(b, ri, k), out, uvAt(R.edge, (i + 1) / n, 0.4)], [arc(a, ri, j), out, uvAt(R.edge, i / n, 0.4)]);
      // dusty inside
      const na = nrm(a).negate(), nb = nrm(b).negate();
      broken.quad([arc(a, ri, j), na, uv(R.inner, i, j)], [arc(a, ri, xi), na, uv(R.inner, i, xi)],
                  [arc(b, ri, xi), nb, uv(R.inner, i + 1, xi)], [arc(b, ri, k), nb, uv(R.inner, i + 1, k)]);
    }
    broken.fan(as.map(a => [arc(a, r, x1), V(1, 0, 0), capUV(R.plain, a)]));
    broken.fan(as.map(a => [arc(a, ri, xi), V(-1, 0, 0), capUV(R.inner, a)]));
  }
  group.add(broken.mesh(mat, "hinge cover broken"));

  // bare steel: the pin, and the leaf still holding the crooked lid
  const steel = new Builder();
  {
    const x0 = 0.088, x1 = 0.128, rp = 0.0033;
    const as = [0, 1, 2, 3].map(i => Math.PI / 4 + i * Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const a = as[i], b = as[(i + 1) % 4];
      steel.quad([arc(a, rp, x0), nrm(a), uvAt(R.steel, i / 4, 0)], [arc(a, rp, x1), nrm(a), uvAt(R.steel, i / 4, 1)],
                 [arc(b, rp, x1), nrm(b), uvAt(R.steel, (i + 1) / 4, 1)], [arc(b, rp, x0), nrm(b), uvAt(R.steel, (i + 1) / 4, 0)]);
    }
    steel.fan(as.map(a => [arc(a, rp, x0), V(-1, 0, 0), capUV(R.steel, a)]));

    const xa = 0.096, xb = 0.110, th = 0.0011;
    const lo = x => V(x, H - 0.0005, AXIS.z);
    const hi = x => V(x, LID_U0 + 0.004, 0).applyMatrix4(lidM);
    const ring = x => {
      const l = lo(x), h = hi(x);
      return [l.clone().add(V(0, 0, th)), h.clone().add(V(0, 0, th)), h.clone().add(V(0, 0, -th)), l.clone().add(V(0, 0, -th))];
    };
    const A = ring(xa), B = ring(xb);
    const faces = [[0, 1, V(0, 0, 1)], [2, 3, V(0, 0, -1)]];
    for (const [i, j, n] of faces)
      steel.quad([A[i], n, uvAt(R.steel, 0, 0)], [B[i], n, uvAt(R.steel, 1, 0)], [B[j], n, uvAt(R.steel, 1, 0.3)], [A[j], n, uvAt(R.steel, 0, 0.3)]);
    for (const [S, n] of [[A, V(-1, 0, 0)], [B, V(1, 0, 0)]])
      steel.fan(S.map((p, i) => [p, n, uvAt(R.steel, i < 2 ? 0.1 : 0.25, i === 1 || i === 2 ? 0.5 : 0.8)]));
  }
  group.add(steel.mesh(mat, "hinge steel"));

  // stand it on the origin
  const box = new THREE.Box3().setFromObject(group);
  const c = box.getCenter(new THREE.Vector3());
  for (const m of group.children) m.geometry.translate(-c.x, -box.min.y, -c.z);
  return group;
}
