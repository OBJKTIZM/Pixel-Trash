import * as THREE from "three";

// Ring stand, as found: cast plate, bent rod, iron ring with stuck gauze, a slumped clamp.
// One 1024 atlas, two materials sharing it (the gauze is a cutout).

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mm = 0.001;

// ---------- atlas layout (pixels) ----------
const R = {
  top:    { x: 0,   y: 0,   w: 450,  h: 690 },   // plate top, 3 px per mm
  gauze:  { x: 460, y: 0,   w: 380,  h: 380 },
  under:  { x: 850, y: 0,   w: 174,  h: 380 },
  block:  { x: 460, y: 390, w: 200,  h: 200 },
  brass:  { x: 670, y: 390, w: 150,  h: 150 },
  steel:  { x: 830, y: 390, w: 194,  h: 150 },
  rubber: { x: 460, y: 600, w: 130,  h: 90 },
  side:   { x: 0,   y: 700, w: 1024, h: 56 },    // plate edge, unrolled
  rod:    { x: 0,   y: 768, w: 1024, h: 64 },    // rod, unrolled along its length
  ring:   { x: 0,   y: 844, w: 1024, h: 56 },    // ring, unrolled
};

// ---------- painting ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  const r = rng(7131);
  const rr = (a, b) => a + (b - a) * r();
  const pick = a => a[Math.floor(r() * a.length)];
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  const within = (reg, fn) => {
    g.save(); g.beginPath(); g.rect(reg.x, reg.y, reg.w, reg.h); g.clip();
    g.translate(reg.x, reg.y); fn(reg.w, reg.h); g.restore();
  };
  const dab = (x, y, rad, c, a) => {
    g.fillStyle = rgba(c, a);
    g.beginPath(); g.ellipse(x, y, rad, rad * rr(0.6, 1.1), rr(0, 3.14), 0, 6.3); g.fill();
  };
  const blotches = (w, h, n, rad, cols, a) => {
    for (let i = 0; i < n; i++) {
      const x = rr(0, w), y = rr(0, h), s = rr(rad * 0.4, rad), c = pick(cols);
      const gr = g.createRadialGradient(x, y, 0, x, y, s);
      gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, 0));
      g.fillStyle = gr; g.fillRect(x - s, y - s, 2 * s, 2 * s);
    }
  };
  const grain = (w, h, n, light, dark, a = 0.4) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = rgba(r() < 0.5 ? light : dark, rr(a * 0.4, a));
      const s = rr(1, 2.8);
      g.fillRect(rr(0, w), rr(0, h), s, s);
    }
  };
  const UMBER = [[74, 42, 24], [96, 54, 28], [58, 34, 22], [112, 66, 34], [84, 50, 30]];
  const ORANGE = [[164, 88, 34], [182, 108, 44], [146, 72, 30]];
  // a ragged rust patch built from many small dabs
  const rust = (x, y, rx, ry, dens = 1) => {
    const n = Math.max(12, Math.floor(rx * ry * 0.16 * dens));
    for (let i = 0; i < n; i++) {
      const a = rr(0, 6.283), d = Math.pow(r(), 0.7);
      const wob = 1 + 0.35 * Math.sin(a * 3 + x) + 0.2 * Math.sin(a * 7 + y);
      const px = x + Math.cos(a) * d * rx * wob, py = y + Math.sin(a) * d * ry * wob;
      const c = d > 0.72 && r() < 0.5 ? pick(ORANGE) : pick(UMBER);
      dab(px, py, rr(0.8, 3.4) * (1.1 - d * 0.5), c, rr(0.3, 0.75));
    }
    for (let i = 0; i < n * 0.12; i++) dab(x + rr(-rx, rx) * 0.8, y + rr(-ry, ry) * 0.8, rr(0.6, 1.5), pick(ORANGE), 0.8);
    for (let i = 0; i < n * 0.1; i++) dab(x + rr(-rx, rx) * 0.6, y + rr(-ry, ry) * 0.6, rr(0.6, 1.8), [34, 20, 14], 0.75);
  };
  // chipped paint: pale lifted edge, rust inside
  const chip = (x, y, s) => {
    const pts = [];
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283, d = s * rr(0.5, 1.35);
      pts.push([x + Math.cos(a) * d * 1.2, y + Math.sin(a) * d * 0.85]);
    }
    const path = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
    path(); g.strokeStyle = "rgba(196,200,188,0.75)"; g.lineWidth = 2.2; g.stroke();
    path(); g.fillStyle = rgba(pick(UMBER), 0.92); g.fill();
    for (let i = 0; i < s * s * 0.45; i++) dab(x + rr(-s, s), y + rr(-s, s) * 0.7, rr(0.6, 2), pick(r() < 0.25 ? ORANGE : UMBER), 0.7);
  };
  const streak = (x, y, len, wid, a = 0.55) => {
    let px = x;
    const c = pick([[92, 50, 26], [118, 68, 32], [70, 42, 26]]);
    for (let t = 0; t < len; t += 1.5) {
      const k = t / len;
      px += rr(-0.5, 0.5);
      g.fillStyle = rgba(c, a * (1 - k));
      const w = Math.max(0.8, wid * (1 - k * 0.7));
      g.fillRect(px - w / 2, y + t, w, 1.8);
    }
  };
  const scratches = (w, h, n, col, a, len = 16) => {
    g.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const x = rr(0, w), y = rr(0, h), an = rr(-0.6, 0.6) + (r() < 0.3 ? 1.5 : 0), l = rr(3, len);
      g.strokeStyle = rgba(col, rr(a * 0.4, a)); g.lineWidth = rr(0.6, 1.5);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke();
    }
  };
  const fill = (w, h, c) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };

  // ----- plate top: grey hammered paint -----
  within(R.top, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#636d6c"); gr.addColorStop(1, "#7a8582");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    blotches(w, h, 80, 90, [[160, 168, 160], [78, 88, 88], [140, 136, 112]], 0.3);
    for (let i = 0; i < 900; i++) {           // hammer dimples
      const x = rr(0, w), y = rr(0, h), s = rr(2, 4.5);
      dab(x, y, s, [58, 68, 70], 0.16); dab(x - 1, y - 1.2, s * 0.6, [196, 204, 198], 0.18);
    }
    grain(w, h, 9000, [188, 192, 180], [50, 52, 50], 0.42);
    // where the burner stood: a soot ring round a cleaner patch
    const bx = 225, by = 363;
    for (let i = 0; i < 1500; i++) {
      const a = rr(0, 6.283), d = 128 + rr(-9, 9) * r() + rr(-2, 2);
      dab(bx + Math.cos(a) * d, by + Math.sin(a) * d, rr(1, 4), [40, 34, 28], rr(0.08, 0.3) * (Math.sin(a * 2 + 1) * 0.4 + 0.75));
    }
    blotches(w, h, 4, 30, [[40, 34, 28]], 0.25);
    // water tide marks from the leaking roof
    for (const [cx, cy, rad] of [[350, 170, 62], [95, 520, 48], [300, 560, 34]]) {
      for (let i = 0; i < 420; i++) {
        const a = rr(0, 6.283), d = rad * (1 + 0.16 * Math.sin(a * 3 + cx) + 0.1 * Math.sin(a * 5)) + rr(-1.5, 1.5);
        dab(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rr(0.8, 2.6), [104, 80, 48], 0.32);
      }
      const gg = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gg.addColorStop(0, "rgba(128,112,76,0.08)"); gg.addColorStop(1, "rgba(128,100,60,0.24)");
      g.fillStyle = gg; g.beginPath(); g.arc(cx, cy, rad, 0, 6.3); g.fill();
    }
    // damp dust
    blotches(w, h, 55, 45, [[170, 154, 122]], 0.28);
    grain(w, h, 2200, [200, 188, 156], [126, 112, 86], 0.5);
    // rust: round the rod's foot, the corners, the edges
    rust(225, 90, 70, 62, 1.1);
    rust(225, 90, 40, 38, 1.4);
    rust(22, 30, 70, 55); rust(430, 45, 55, 75); rust(428, 655, 80, 55); rust(16, 670, 48, 40);
    rust(405, 380, 38, 70, 1); rust(20, 270, 34, 90, 1.1); rust(170, 14, 110, 30); rust(285, 676, 95, 26);
    rust(330, 120, 75, 55, 0.7); rust(410, 560, 50, 90, 1); rust(40, 440, 44, 60, 0.9); rust(210, 560, 40, 30, 0.6);
    for (let i = 0; i < 46; i++) rust(rr(20, 430), rr(20, 670), rr(5, 17), rr(4, 14), 0.8);
    rust(388, 250, 52, 44, 1.3); rust(70, 130, 48, 58, 1.2); rust(150, 668, 60, 30, 1.2);
    for (let i = 0; i < 60; i++) chip(rr(20, 430), rr(20, 670), rr(2.5, 8));
    for (const [x, y, s] of [[360, 300, 15], [80, 380, 11], [330, 610, 13], [120, 150, 10]]) { rust(x, y, s * 2, s * 1.6, 0.5); chip(x, y, s); }
    // worn edges, broken band: bare steel and rust
    const edge = (x, y, nx, ny) => {
      const d = Math.abs(rr(0, 1) * rr(0, 1)) * 24;
      const worn = Math.sin((x + y) * 0.043) + Math.sin((x - y) * 0.021) > -0.4;
      if (!worn) return;
      dab(x + nx * d, y + ny * d, rr(1.5, 5), pick(UMBER), 0.75);
      if (r() < 0.35) dab(x + nx * rr(8, 14), y + ny * rr(8, 14), rr(0.8, 2.4), [184, 186, 180], 0.7);
    };
    for (let i = 0; i < 500; i++) { const y = rr(0, h); edge(0, y, 1, 0); edge(w, y, -1, 0); }
    for (let i = 0; i < 330; i++) { const x = rr(0, w); edge(x, 0, 0, 1); edge(x, h, 0, -1); }
    scratches(w, h, 170, [204, 208, 200], 0.7, 24);
    scratches(w, h, 50, [46, 36, 28], 0.6, 20);
    // torn, foxed inventory label
    g.save(); g.translate(132, 626); g.rotate(-0.055);
    g.beginPath();
    [[-98, -32], [-40, -34], [30, -30], [96, -33], [92, -14], [104, -2], [88, 8], [96, 32], [20, 30], [-30, 35], [-99, 31], [-95, 6]]
      .forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.closePath(); g.fillStyle = "#d3c39a"; g.fill(); g.clip();
    blotches(0, 0, 0, 0, [], 0);
    for (let i = 0; i < 260; i++) dab(rr(-100, 104), rr(-35, 35), rr(0.6, 2.6), [142, 102, 52], rr(0.1, 0.45));
    for (let i = 0; i < 90; i++) dab(pick([-92, 92]) + rr(-14, 14), rr(-35, 35), rr(2, 6), [118, 80, 40], 0.3);
    g.strokeStyle = "rgba(140,52,40,0.85)"; g.lineWidth = 3; g.strokeRect(-88, -26, 176, 52);
    g.fillStyle = "rgba(42,34,30,0.92)"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 18px sans-serif"; g.fillText("WENLOW SCHOOL", 0, -12);
    g.font = "bold 21px monospace"; g.fillText("LAB 2 · No 17", 0, 12);
    for (let i = 0; i < 260; i++) dab(rr(-88, 88), rr(-24, 24), rr(0.6, 2), [211, 195, 154], 0.75);
    for (let i = 0; i < 70; i++) dab(rr(52, 100), rr(6, 34), rr(2, 6), [130, 130, 116], 0.6);
    g.restore();
  });

  // ----- plate edge -----
  within(R.side, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#8a938f"); gr.addColorStop(1, "#535853");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    blotches(w, h, 90, 30, [[150, 156, 148], [66, 70, 68], [134, 116, 84]], 0.4);
    grain(w, h, 3800, [184, 186, 174], [40, 40, 36], 0.5);
    for (let x = 0; x < w; x += rr(5, 16)) rust(x, h - rr(0, 12), rr(5, 24), rr(6, 17), 1);
    for (let i = 0; i < 24; i++) rust(rr(0, w), rr(0, 20), rr(8, 26), rr(5, 12), 0.9);
    for (let i = 0; i < 90; i++) streak(rr(0, w), rr(2, 14), rr(14, 46), rr(1.2, 3.5), 0.75);
    for (let x = 0; x < w; x += 2.5) if (Math.sin(x * 0.05) + Math.sin(x * 0.017) > -0.5) {
      dab(x, rr(1, 7), rr(1, 3), pick(UMBER), 0.85);
      if (r() < 0.3) dab(x, rr(6, 10), rr(0.8, 2), [190, 192, 184], 0.75);
    }
    scratches(w, h, 90, [208, 210, 200], 0.65, 14);
  });

  // ----- underside and feet -----
  within(R.under, (w, h) => {
    fill(w, h, "#5a4434");
    blotches(w, h, 60, 34, [[110, 66, 36], [46, 34, 28], [110, 108, 98]], 0.5);
    grain(w, h, 2600, [164, 120, 80], [28, 20, 14], 0.55);
    for (let i = 0; i < 26; i++) rust(rr(0, w), rr(0, h), rr(8, 24), rr(8, 24), 0.7);
  });

  // ----- bosses, collar, clamp head: painted iron -----
  within(R.block, (w, h) => {
    fill(w, h, "#767f7e");
    blotches(w, h, 40, 40, [[150, 158, 152], [70, 78, 80], [140, 128, 100]], 0.4);
    grain(w, h, 2600, [190, 194, 184], [36, 38, 36], 0.5);
    for (let i = 0; i < 17; i++) rust(rr(0, w), rr(0, h), rr(8, 23), rr(7, 20), 0.9);
    for (let i = 0; i < 26; i++) chip(rr(0, w), rr(0, h), rr(2.5, 8));
    for (let i = 0; i < 34; i++) streak(rr(0, w), rr(0, h), rr(14, 50), rr(1.2, 3));
    for (let y = 30; y < h; y += 62) for (let x = 0; x < w; x += rr(9, 18)) rust(x, y + rr(-6, 6), rr(5, 13), rr(4, 9), 0.7);
    scratches(w, h, 70, [212, 214, 204], 0.7, 16);
  });

  // ----- brass thumb screws: brown, green, bright where rubbed -----
  within(R.brass, (w, h) => {
    fill(w, h, "#8a6a2e");
    blotches(w, h, 40, 30, [[96, 62, 28], [160, 126, 54], [64, 46, 26]], 0.65);
    grain(w, h, 1800, [204, 170, 90], [46, 30, 16], 0.55);
    for (let i = 0; i < 22; i++) {
      const x = rr(0, w), y = rr(0, h);
      for (let k = 0; k < 40; k++) dab(x + rr(-12, 12) * r(), y + rr(-12, 12) * r(), rr(0.8, 2.8), pick([[76, 128, 102], [104, 154, 124], [58, 96, 78]]), 0.55);
    }
    for (let i = 0; i < 14; i++) dab(rr(0, w), rr(0, h), rr(3, 7), [214, 174, 82], 0.55);
    scratches(w, h, 80, [238, 206, 122], 0.65, 14);
  });

  // ----- clamp arm and jaws: dull steel with rust freckles -----
  within(R.steel, (w, h) => {
    fill(w, h, "#8b8d88");
    blotches(w, h, 40, 34, [[170, 172, 166], [80, 80, 76], [132, 112, 84]], 0.45);
    grain(w, h, 2400, [206, 208, 200], [44, 42, 38], 0.5);
    for (let i = 0; i < 24; i++) rust(rr(0, w), rr(0, h), rr(5, 15), rr(4, 11), 0.9);
    for (let i = 0; i < 200; i++) dab(rr(0, w), rr(0, h), rr(0.8, 2.4), pick(UMBER), 0.75);
    scratches(w, h, 110, [220, 222, 214], 0.65, 20);
  });

  // ----- perished rubber sleeves -----
  within(R.rubber, (w, h) => {
    fill(w, h, "#514740");
    blotches(w, h, 30, 24, [[112, 104, 96], [44, 36, 30], [136, 128, 116]], 0.6);
    grain(w, h, 1100, [168, 146, 130], [30, 20, 16], 0.55);
    g.strokeStyle = "rgba(30,18,14,0.75)"; g.lineWidth = 1.2;
    for (let i = 0; i < 110; i++) {
      let x = rr(0, w), y = rr(0, h);
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 3; k++) { x += rr(-4, 4); y += rr(1, 5); g.lineTo(x, y); }
      g.stroke();
    }
  });

  // ----- rod: x runs up the rod (0 to 600 mm), y goes round it -----
  within(R.rod, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    ["#77787a", "#a9aaa6", "#73736f", "#999a96", "#77787a"].forEach((c, i) => gr.addColorStop(i / 4, c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    blotches(w, h, 130, 30, [[126, 100, 72], [178, 180, 172], [70, 68, 66]], 0.5);
    grain(w, h, 4200, [210, 210, 200], [46, 42, 36], 0.55);
    scratches(w, h, 220, [224, 226, 218], 0.55, 22);
    const at = m => m / 600 * w;
    for (const [m, len, d] of [[10, 75, 1.2], [128, 30, 1], [160, 16, 1], [236, 22, 1], [272, 18, 1], [478, 46, 0.9], [596, 26, 1.2]]) rust(at(m), rr(10, 54), len, 40, d);
    for (let i = 0; i < 90; i++) rust(rr(0, w), rr(0, h), rr(6, 28), rr(5, 18), 0.9);
    for (let i = 0; i < 420; i++) {             // pits
      const x = rr(0, w), y = rr(0, h), s = rr(0.8, 2.2);
      dab(x + 1, y + 1, s, [214, 208, 192], 0.45); dab(x, y, s, [40, 26, 18], 0.85);
    }
    // runs down toward the foot (toward x = 0)
    for (let i = 0; i < 70; i++) {
      const x = rr(20, w), y = rr(0, h), l = rr(14, 60);
      const s = g.createLinearGradient(x, 0, x - l, 0);
      s.addColorStop(0, "rgba(104,58,28,0.7)"); s.addColorStop(1, "rgba(104,58,28,0)");
      g.fillStyle = s; g.fillRect(x - l, y, l, rr(1, 2.8));
    }
  });

  // ----- ring: iron, mostly rust with the last of the grey paint -----
  within(R.ring, (w, h) => {
    fill(w, h, "#6a5547");
    blotches(w, h, 110, 30, [[140, 144, 136], [86, 52, 32], [52, 44, 38]], 0.6);
    grain(w, h, 4200, [176, 150, 120], [30, 22, 16], 0.55);
    for (let x = 0; x < w; x += rr(9, 24)) rust(x, rr(0, h), rr(12, 34), rr(10, 26), 1.1);
    for (let i = 0; i < 60; i++) chip(rr(0, w), rr(0, h), rr(2, 6));
    blotches(w, h, 14, 30, [[24, 20, 18]], 0.5);       // flame soot
    scratches(w, h, 120, [200, 196, 184], 0.55, 14);
  });

  // ----- wire gauze (cutout) with its ceramic centre -----
  within(R.gauze, (w, h) => {
    g.clearRect(0, 0, w, h);
    const pitch = 13, lo = 14, hi = w - 14;
    const wireCols = ["#6e5f50", "#7d7468", "#6b4a32", "#8a8478", "#5c4434", "#85603e"];
    for (let dir = 0; dir < 2; dir++) {
      for (let p = lo + 2; p <= hi - 2; p += pitch) {
        const a0 = lo - rr(0, 11), a1 = hi + rr(0, 11), col = pick(wireCols);
        let prev = p;
        for (let t = a0; t < a1; t += 26) {
          const t2 = Math.min(a1, t + 26), next = p + rr(-1.4, 1.4);
          g.strokeStyle = col; g.lineWidth = 5.6;
          g.beginPath();
          if (dir) { g.moveTo(t, prev); g.lineTo(t2, next); } else { g.moveTo(prev, t); g.lineTo(next, t2); }
          g.stroke(); prev = next;
        }
      }
    }
    // folded hem
    g.lineWidth = 8; g.strokeStyle = "#6a5848";
    g.beginPath(); g.moveTo(lo, lo); g.lineTo(hi - 70, lo + 1); g.moveTo(hi - 36, lo); g.lineTo(hi, lo);
    g.lineTo(hi - 1, hi); g.lineTo(lo, hi); g.lineTo(lo + 1, lo); g.stroke();
    g.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 5200; i++) dab(rr(0, w), rr(0, h), rr(1, 3.4), pick(r() < 0.14 ? ORANGE : UMBER), rr(0.35, 0.8));
    for (let i = 0; i < 1500; i++) dab(rr(0, w), rr(0, h), rr(0.6, 1.6), [196, 188, 168], rr(0.3, 0.75));
    blotches(w, h, 26, 46, [[28, 18, 12], [170, 160, 132]], 0.55);
    g.globalCompositeOperation = "source-over";
    // holes torn through the mesh
    g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 16; i++) dab(322 + rr(-18, 18) * r(), 318 + rr(-18, 18) * r(), rr(5, 13), [0, 0, 0], 1);
    g.globalCompositeOperation = "source-over";
    // ceramic centre, scorched
    const cx = 190, cy = 190;
    const blob = (rad, style, jit) => {
      g.beginPath();
      for (let i = 0; i < 64; i++) {
        const a = i / 64 * 6.283, d = rad * (1 + 0.035 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 7)) + rr(-jit, jit);
        i ? g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d) : g.moveTo(cx + d, cy);
      }
      g.closePath(); g.fillStyle = style; g.fill();
    };
    blob(122, "rgba(52,34,22,0.95)", 7);
    blob(108, "#a99776", 4);
    blob(98, "#cbc5b5", 3);
    g.save(); g.beginPath(); g.arc(cx, cy, 108, 0, 6.3); g.clip();
    blotches(w, h, 90, 36, [[232, 228, 216], [160, 140, 106], [112, 102, 92]], 0.6);
    for (let i = 0; i < 2600; i++) dab(cx + rr(-108, 108), cy + rr(-108, 108), rr(0.6, 1.7), r() < 0.5 ? [250, 248, 240] : [110, 100, 86], rr(0.2, 0.6));
    for (let i = 0; i < 700; i++) {              // scorch rings
      const a = rr(0, 6.283), d = 66 + rr(-10, 10) * r() + 7 * Math.sin(a * 3);
      dab(cx + 8 + Math.cos(a) * d, cy - 5 + Math.sin(a) * d, rr(1, 4.5), [116, 82, 46], rr(0.08, 0.34) * (Math.sin(a + 2) * 0.5 + 0.8));
    }
    for (let i = 0; i < 460; i++) dab(cx + 24 + rr(-48, 48) * r(), cy + 20 + rr(-44, 44) * r(), rr(1, 5.5), [40, 32, 28], 0.3);
    g.strokeStyle = "rgba(72,60,48,0.9)"; g.lineWidth = 1.6;
    for (const [a, l] of [[0.5, 104], [2.7, 80], [4.3, 62]]) {
      let x = cx + 6, y = cy - 4;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 7; k++) { x += Math.cos(a) * l / 7 + rr(-5, 5); y += Math.sin(a) * l / 7 + rr(-5, 5); g.lineTo(x, y); }
      g.stroke();
    }
    g.restore();
    for (let i = 0; i < 11; i++) rust(cx + Math.cos(i * 2.2) * 108, cy + Math.sin(i * 2.2) * 108, rr(7, 18), rr(6, 14), 0.5);
  });

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
function builder() {
  const P = [], N = [], U = [];
  let M = new THREE.Matrix4(), NM = new THREE.Matrix3();
  const b = {
    set(m) { M = m.clone(); NM.getNormalMatrix(M); },
    reset() { b.set(new THREE.Matrix4()); },
    tri(p, uv, n) {
      let ns = n;
      if (!ns) { const f = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize(); ns = [f, f, f]; }
      for (let i = 0; i < 3; i++) {
        const v = p[i].clone().applyMatrix4(M), nn = ns[i].clone().applyMatrix3(NM).normalize();
        P.push(v.x, v.y, v.z); N.push(nn.x, nn.y, nn.z);
        U.push(uv[i][0] / 1024, 1 - uv[i][1] / 1024);
      }
    },
    geometry() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
      return geo;
    },
  };
  return b;
}

// convex-ish solid from stacked rings of equal count; faces are turned outward, flat shaded
function solid(b, rings, uvFn, { capStart = true, capEnd = true } = {}) {
  const all = rings.flat();
  const mid = all.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(all.length);
  const face = (a, c, d) => {
    let p = [a, c, d];
    const n = c.clone().sub(a).cross(d.clone().sub(a));
    if (n.lengthSq() < 1e-16) return;
    const centre = a.clone().add(c).add(d).divideScalar(3);
    if (n.dot(centre.sub(mid)) < 0) { p = [a, d, c]; n.negate(); }
    n.normalize();
    b.tri(p, p.map(q => uvFn(q, n)));
  };
  const k = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < k; j++) {
      const A = rings[i][j], B = rings[i][(j + 1) % k], C = rings[i + 1][(j + 1) % k], D = rings[i + 1][j];
      face(A, B, C); face(A, C, D);
    }
  }
  if (capStart) for (let j = 1; j < k - 1; j++) face(rings[0][0], rings[0][j], rings[0][j + 1]);
  const last = rings[rings.length - 1];
  if (capEnd) for (let j = 1; j < k - 1; j++) face(last[0], last[j], last[j + 1]);
}

// box projection of small parts into a patch of the atlas
function patch(reg, ppm, ox = 0, oy = 0) {
  return (p, n) => {
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    let u, v;
    if (ay >= ax && ay >= az) { u = p.x; v = p.z; }
    else if (ax >= az) { u = p.z; v = -p.y; }
    else { u = p.x; v = -p.y; }
    const cx = reg.x + reg.w / 2 + ox, cy = reg.y + reg.h / 2 + oy;
    return [
      THREE.MathUtils.clamp(cx + u * 1000 * ppm, reg.x + 1, reg.x + reg.w - 1),
      THREE.MathUtils.clamp(cy + v * 1000 * ppm, reg.y + 1, reg.y + reg.h - 1),
    ];
  };
}

// a smooth tube along a path; radii are [across, up] per point
function sweep(b, pts, radii, sides, regs, { up = V(0, 1, 0), capStart = true, capEnd = true, u0 = 0, u1 = 1, phase = 0 } = {}) {
  const n = pts.length;
  const len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const frames = [];
  let prev = null;
  for (let i = 0; i < n; i++) {
    const t = pts[Math.min(i + 1, n - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const base = prev || up;
    const nn = base.clone().sub(t.clone().multiplyScalar(base.dot(t))).normalize();
    prev = nn;
    frames.push({ t, n: nn, s: t.clone().cross(nn) });
  }
  const vert = (i, j) => {
    const a = (j / sides) * Math.PI * 2 + phase, f = frames[i];
    const [rx, ry] = Array.isArray(radii[i]) ? radii[i] : [radii[i], radii[i]];
    const c = Math.cos(a), s = Math.sin(a);
    return {
      p: pts[i].clone().addScaledVector(f.n, c * ry).addScaledVector(f.s, s * rx),
      n: f.n.clone().multiplyScalar(c / ry).addScaledVector(f.s, s / rx).normalize(),
    };
  };
  const regOf = i => Array.isArray(regs) ? regs[i] : regs;
  const uv = (i, j, reg) => [
    reg.x + (u0 + (u1 - u0) * len[i] / len[n - 1]) * (reg.w - 2) + 1,
    reg.y + 1 + (j / sides) * (reg.h - 2),
  ];
  for (let i = 0; i < n - 1; i++) {
    const reg = regOf(i);
    for (let j = 0; j < sides; j++) {
      const A = vert(i, j), B = vert(i, j + 1), C = vert(i + 1, j + 1), D = vert(i + 1, j);
      b.tri([A.p, B.p, C.p], [uv(i, j, reg), uv(i, j + 1, reg), uv(i + 1, j + 1, reg)], [A.n, B.n, C.n]);
      b.tri([A.p, C.p, D.p], [uv(i, j, reg), uv(i + 1, j + 1, reg), uv(i + 1, j, reg)], [A.n, C.n, D.n]);
    }
  }
  const cap = (i, flip) => {
    const reg = regOf(Math.min(i, n - 2));
    const q = j => vert(i, j).p;
    const cuv = j => [reg.x + reg.w * 0.5 + Math.cos(j / sides * 6.283) * 12, reg.y + reg.h * 0.5 + Math.sin(j / sides * 6.283) * 12];
    for (let j = 1; j < sides - 1; j++) {
      if (flip) b.tri([q(0), q(j + 1), q(j)], [cuv(0), cuv(j + 1), cuv(j)]);
      else b.tri([q(0), q(j), q(j + 1)], [cuv(0), cuv(j), cuv(j + 1)]);
    }
  };
  if (capStart) cap(0, true);
  if (capEnd) cap(n - 1, false);
}

const circle = (cx, y, cz, rad, k, ph = 0) =>
  Array.from({ length: k }, (_, j) => { const a = j / k * Math.PI * 2 + ph; return V(cx + Math.cos(a) * rad, y, cz + Math.sin(a) * rad); });

// chamfered block: 8-sided plan, bevelled top and bottom
function block(b, w, h, d, c, uvFn, square = false) {
  const ring = (y, k) => {
    const x = w / 2 - k, z = d / 2 - k;
    const plan = square ? [[x, z], [-x, z], [-x, -z], [x, -z]]
      : [[x, z - c], [x - c, z], [-x + c, z], [-x, z - c], [-x, -z + c], [-x + c, -z], [x - c, -z], [x, -z + c]];
    return plan.map(p => V(p[0], y, p[1]));
  };
  const rings = [ring(-h / 2, 0), ring(h / 2 - c * 0.6, 0), ring(h / 2, c * 0.55)];
  if (square) rings.splice(0, 1, ring(-h / 2, c * 0.5), ring(-h / 2 + c * 0.6, 0));
  solid(b, rings, uvFn);
}

// thumb screw: a stem along +X with a flat brass wing
function thumbScrew(b, base, x0, stem, twist) {
  b.set(base);
  sweep(b, [V(x0, 0, 0), V(x0 + stem, 0, 0)], [3.2 * mm, 3.2 * mm], 5, R.steel, { capStart: false, capEnd: false });
  const m = base.clone().multiply(new THREE.Matrix4().makeTranslation(x0 + stem, 0, 0)).multiply(new THREE.Matrix4().makeRotationX(twist));
  b.set(m);
  const outline = [[-2, -4.5], [4, -13], [11, -11], [11, 11], [4, 13], [-2, 4.5]];
  const face = z => outline.map(p => V(p[0] * mm, p[1] * mm, z));
  solid(b, [face(-2.4 * mm), face(2.4 * mm)], patch(R.brass, 4.5));
}

export default function make() {
  const tex = paint();
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.28 });
  const mesh = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.2, alphaTest: 0.5, side: THREE.DoubleSide });
  const b = builder(), gz = builder();
  const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  const RX = a => new THREE.Matrix4().makeRotationX(a);
  const RY = a => new THREE.Matrix4().makeRotationY(a);
  const RZ = a => new THREE.Matrix4().makeRotationZ(a);

  // ----- plate -----
  const HW = 75 * mm, HD = 115 * mm, FOOT = 5 * mm, TOP = 20 * mm;
  const outline = (inset, y) => {
    const rad = 15 * mm - inset, pts = [];
    const cx = HW - 15 * mm, cz = HD - 15 * mm;
    for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
      for (let i = 0; i <= 2; i++) {
        const a = (a0 + i * 45) * Math.PI / 180;
        pts.push(V(sx * cx + Math.cos(a) * rad, y, sz * cz + Math.sin(a) * rad));
      }
    }
    return pts;
  };
  const topUV = p => [R.top.x + (p.x / mm + 75) * 3, R.top.y + (p.z / mm + 115) * 3];
  const low = outline(1 * mm, FOOT), mid = outline(0, 16 * mm), high = outline(4 * mm, TOP);
  // edge: unrolled round the outline
  const dist = [0];
  for (let j = 1; j <= low.length; j++) dist.push(dist[j - 1] + mid[j % mid.length].distanceTo(mid[j - 1]));
  const per = dist[dist.length - 1];
  const sideUV = (j, y) => [R.side.x + 1 + dist[j] / per * (R.side.w - 2), R.side.y + (TOP - y) / (TOP - FOOT) * (R.side.h - 2) + 1];
  const outward = (a, c, d) => c.clone().sub(a).cross(d.clone().sub(a));
  const quad = (A, B, C, D, ua, ub, uc, ud) => {
    const centre = A.clone().add(C).multiplyScalar(0.5);
    const flip = outward(A, B, C).dot(V(centre.x, 0, centre.z)) < 0;
    if (!flip) { b.tri([A, B, C], [ua, ub, uc]); b.tri([A, C, D], [ua, uc, ud]); }
    else { b.tri([A, C, B], [ua, uc, ub]); b.tri([A, D, C], [ua, ud, uc]); }
  };
  const k = low.length;
  for (let j = 0; j < k; j++) {
    const n = (j + 1) % k;
    quad(low[j], low[n], mid[n], mid[j], sideUV(j, FOOT), sideUV(j + 1, FOOT), sideUV(j + 1, 16 * mm), sideUV(j, 16 * mm));
    quad(mid[j], mid[n], high[n], high[j], sideUV(j, 16 * mm), sideUV(j + 1, 16 * mm), sideUV(j + 1, TOP), sideUV(j, TOP));
  }
  const underUV = p => [R.under.x + (p.x / mm + 75) * 1.1 + 4, R.under.y + (p.z / mm + 115) * 1.6 + 4];
  for (let j = 1; j < k - 1; j++) {
    const t = [high[0], high[j + 1], high[j]];
    b.tri(t, t.map(topUV));
    const u = [low[0], low[j], low[j + 1]];
    b.tri(u, u.map(underUV));
  }
  // four cast feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 57 * mm, z = sz * 96 * mm;
    solid(b, [circle(x, 0, z, 8 * mm, 4, 0.785), circle(x, FOOT, z, 11 * mm, 4, 0.785)], patch(R.under, 2), { capEnd: false });
  }

  // ----- collar that swells out of the plate into the rod -----
  const RZ0 = -86 * mm;
  solid(b, [
    circle(0, TOP - 0.3 * mm, RZ0, 18 * mm, 8),
    circle(0, TOP + 6 * mm, RZ0, 15 * mm, 8),
    circle(0, TOP + 17 * mm, RZ0, 8.5 * mm, 8),
  ], patch(R.under, 3, -20, 40), { capStart: false });

  // ----- rod: 600 long, bent near the top -----
  const rodPts = [V(0, TOP, RZ0)], lens = [0];
  let p = V(0, TOP, RZ0), s = 0;
  const step = (len, tiltX, tiltZ) => {
    const d = V(Math.sin(tiltX), Math.cos(tiltX) * Math.cos(tiltZ), Math.sin(tiltZ)).normalize();
    p = p.clone().addScaledVector(d, len * mm); s += len;
    rodPts.push(p); lens.push(s);
  };
  const deg = Math.PI / 180;
  step(225, 0, 0); step(195, 0, 0);
  step(24, 5 * deg, 1 * deg); step(22, 14 * deg, 3 * deg); step(22, 22 * deg, 5 * deg);
  step(110, 24 * deg, 6 * deg);
  step(2, 24 * deg, 6 * deg);
  const rodR = rodPts.map(() => 6 * mm);
  rodR[rodR.length - 1] = 4.2 * mm;
  b.reset();
  sweep(b, rodPts, rodR, 8, R.rod, { up: V(0, 0, 1), capStart: false });

  // ----- ring block (boss head) and its ring, one casting with a flared shank -----
  const RY0 = 262 * mm;
  b.set(T(0, RY0, RZ0 + 2 * mm));
  block(b, 27 * mm, 30 * mm, 29 * mm, 5 * mm, patch(R.block, 4.2, 30, 20));
  thumbScrew(b, T(0, RY0, RZ0), -12 * mm, -13 * mm, 0.5);

  const ringR = 45.5 * mm, wire = 5 * mm;
  const ringZ = RZ0 + 16 * mm + 30 * mm + ringR;
  b.reset();
  sweep(b,
    [V(0, RY0, RZ0 + 14 * mm), V(0, RY0, RZ0 + 24 * mm), V(0, RY0, ringZ - ringR - 9 * mm), V(0, RY0, ringZ - ringR + 1 * mm)],
    [[7 * mm, 7 * mm], [4.6 * mm, 4.6 * mm], [5.2 * mm, 4.4 * mm], [16 * mm, 3.8 * mm]],
    6, R.ring, { capStart: false, capEnd: false, u0: 0, u1: 0.14 });
  // the ring itself
  const SEG = 18, SIDES = 4;
  const tor = (i, j) => {
    const a = i / SEG * Math.PI * 2 - Math.PI / 2, q = j / SIDES * Math.PI * 2 + Math.PI / 2;
    const out = V(Math.cos(a), 0, Math.sin(a));
    const nn = out.clone().multiplyScalar(Math.cos(q)).add(V(0, Math.sin(q), 0));
    return { p: V(0, RY0, ringZ).addScaledVector(out, ringR).addScaledVector(nn, wire), n: nn };
  };
  const ruv = (i, j) => [R.ring.x + 1 + i / SEG * (R.ring.w - 2), R.ring.y + 1 + j / SIDES * (R.ring.h - 2)];
  for (let i = 0; i < SEG; i++) for (let j = 0; j < SIDES; j++) {
    const A = tor(i, j), B = tor(i, j + 1), C = tor(i + 1, j + 1), D = tor(i + 1, j);
    b.tri([A.p, B.p, C.p], [ruv(i, j), ruv(i, j + 1), ruv(i + 1, j + 1)], [A.n, B.n, C.n]);
    b.tri([A.p, C.p, D.p], [ruv(i, j), ruv(i + 1, j + 1), ruv(i + 1, j)], [A.n, C.n, D.n]);
  }

  // ----- wire gauze, rusted to the ring, a little askew and sagging -----
  {
    const G = 4, S = 96 * mm, turn = 15 * deg;
    const vert = (i, j) => {
      const u = i / G, v = j / G;
      let x = (u - 0.5) * S, z = (v - 0.5) * S;
      const rad = Math.hypot(x, z);
      let y = -5 * mm * Math.max(0, 1 - (rad / (44 * mm)) ** 2);
      if (i === G && j === G) y -= 20 * mm;                  // corner bent down
      if (i === 0 && j === G) y += 8 * mm;                   // corner curled up
      if (i === 0 && j === 0) y -= 5 * mm;
      const c = Math.cos(turn), sn = Math.sin(turn);
      return {
        p: V(x * c + z * sn - 7 * mm, RY0 + wire + 0.8 * mm + y, ringZ - x * sn + z * c - 6 * mm),
        uv: [R.gauze.x + u * R.gauze.w, R.gauze.y + v * R.gauze.h],
      };
    };
    const grid = [];
    for (let i = 0; i <= G; i++) { grid.push([]); for (let j = 0; j <= G; j++) grid[i].push(vert(i, j)); }
    const norm = (i, j) => {
      const dx = grid[Math.min(G, i + 1)][j].p.clone().sub(grid[Math.max(0, i - 1)][j].p);
      const dz = grid[i][Math.min(G, j + 1)].p.clone().sub(grid[i][Math.max(0, j - 1)].p);
      return dz.cross(dx).normalize();
    };
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
      const c = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
      const q = c.map(([a, d]) => grid[a][d]), n = c.map(([a, d]) => norm(a, d));
      for (const t of [[0, 1, 2], [0, 2, 3]]) gz.tri(t.map(x => q[x].p), t.map(x => q[x].uv), t.map(x => n[x]));
    }
  }

  // ----- loose clamp: slid down, tipped, its arm hanging and rolled over -----
  const CY = 150 * mm, yaw = 66 * deg;
  const boss = T(0, CY, RZ0).multiply(RY(yaw)).multiply(RX(17 * deg));
  b.set(boss);
  block(b, 27 * mm, 30 * mm, 29 * mm, 5 * mm, patch(R.block, 4.2, -30, 35));
  thumbScrew(b, boss.clone().multiply(RY(Math.PI)), 12 * mm, 12 * mm, -0.7);

  const arm = T(0, CY, RZ0).multiply(RY(yaw)).multiply(RX(45 * deg)).multiply(T(0, -2 * mm, 0)).multiply(RZ(62 * deg));
  b.set(arm);
  sweep(b, [V(0, 0, -24 * mm), V(0, 0, 88 * mm)], [4.8 * mm, 4.8 * mm], 7, R.steel, { capEnd: false });
  b.set(arm.clone().multiply(T(0, 0, 92 * mm)));
  block(b, 25 * mm, 14 * mm, 18 * mm, 3.5 * mm, patch(R.block, 4.5, 40, -40), true);
  thumbScrew(b, arm.clone().multiply(T(0, 0, 92 * mm)).multiply(RZ(Math.PI / 2)), 5 * mm, 10 * mm, 0.9);
  for (const side of [-1, 1]) {
    b.set(arm.clone().multiply(T(0, 0, 97 * mm)));
    const path = [[7, 0], [26, 9], [33, 27], [30, 45], [20, 58]].map(q => V(side * q[0] * mm, 0, q[1] * mm));
    sweep(b, path, [5.2 * mm, 5 * mm, 5 * mm, 7.2 * mm, 6.4 * mm], 4, [R.steel, R.steel, R.rubber, R.rubber], { capStart: false });
  }

  const group = new THREE.Group();
  group.name = "ring stand";
  const body = new THREE.Mesh(b.geometry(), metal);
  body.name = "stand";
  const gauze = new THREE.Mesh(gz.geometry(), mesh);
  gauze.name = "gauze";
  group.add(body, gauze);
  return group;
}
