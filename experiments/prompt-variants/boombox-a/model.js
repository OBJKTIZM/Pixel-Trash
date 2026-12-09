import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A junked stereo radio-cassette boombox. Body-centred coordinates while building
// (origin in the middle of the body, +Z front); lifted onto the ground at the end.
const T = 1024, INS = 5;
const R = {
  plastic: { x: 0, y: 0, w: 512, h: 400 },
  metal: { x: 512, y: 0, w: 256, h: 200 },
  rubber: { x: 768, y: 0, w: 256, h: 200 },
  cone: { x: 512, y: 200, w: 256, h: 200 },
  grille: { x: 768, y: 200, w: 256, h: 200 },
  back: { x: 560, y: 400, w: 464, h: 176 },
  knob: { x: 420, y: 410, w: 120, h: 120 },
  front: { x: 0, y: 628, w: 1024, h: 396 },
};
const BW = 0.62, BH = 0.24; // front plate size (m)

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function speckle(c, r, base, rnd, amt = 1) {
  c.fillStyle = base;
  c.fillRect(r.x, r.y, r.w, r.h);
  c.save();
  c.beginPath();
  c.rect(r.x, r.y, r.w, r.h);
  c.clip();
  const n = Math.floor((r.w * r.h) / 16 * amt);
  for (let i = 0; i < n; i++) {
    const l = rnd() < 0.5;
    c.fillStyle = l ? `rgba(255,255,255,${0.02 + rnd() * 0.06})` : `rgba(0,0,0,${0.03 + rnd() * 0.09})`;
    c.fillRect(r.x + rnd() * r.w, r.y + rnd() * r.h, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
  }
  c.restore();
}

function wear(c, r, rnd, o = {}) {
  c.save();
  c.beginPath();
  c.rect(r.x, r.y, r.w, r.h);
  c.clip();
  // scratches
  const ns = o.scratches ?? 30;
  for (let i = 0; i < ns; i++) {
    const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h, a = rnd() * Math.PI, l = 8 + rnd() * 40;
    c.strokeStyle = `rgba(${o.light ?? 200},${o.light ?? 200},${o.light ?? 200},${0.08 + rnd() * 0.18})`;
    c.lineWidth = 0.6 + rnd();
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    c.stroke();
  }
  // grime: dark brown streaks running down, heavier at the bottom
  const g = c.createLinearGradient(0, r.y, 0, r.y + r.h);
  g.addColorStop(0, "rgba(60,48,32,0)");
  g.addColorStop(1, `rgba(50,38,24,${o.grime ?? 0.35})`);
  c.fillStyle = g;
  c.fillRect(r.x, r.y, r.w, r.h);
  for (let i = 0; i < (o.streaks ?? 14); i++) {
    const x = r.x + rnd() * r.w, w = 3 + rnd() * 14, len = r.h * (0.2 + rnd() * 0.5);
    const gg = c.createLinearGradient(0, r.y + r.h - len, 0, r.y + r.h);
    gg.addColorStop(0, "rgba(70,55,35,0)");
    gg.addColorStop(1, `rgba(70,55,35,${0.12 + rnd() * 0.15})`);
    c.fillStyle = gg;
    c.fillRect(x, r.y + r.h - len, w, len);
  }
  // rust / dirt blotches
  for (let i = 0; i < (o.blots ?? 8); i++) {
    const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h, rad = 4 + rnd() * 18;
    const rg = c.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, o.rust ? `rgba(140,78,38,${0.25 + rnd() * 0.25})` : `rgba(95,80,55,${0.12 + rnd() * 0.15})`);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = rg;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  c.restore();
}

function drawAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = T;
  const c = cv.getContext("2d");
  const rnd = rng(1987);
  c.fillStyle = "#222";
  c.fillRect(0, 0, T, T);

  // ---- plain regions
  speckle(c, R.plastic, "#2d2e30", rnd);
  wear(c, R.plastic, rnd, { scratches: 70, streaks: 22, blots: 16, grime: 0.3 });
  // pale scuffs where the body was knocked
  c.save();
  c.beginPath(); c.rect(R.plastic.x, R.plastic.y, R.plastic.w, R.plastic.h); c.clip();
  for (let i = 0; i < 18; i++) {
    c.fillStyle = `rgba(150,150,145,${0.06 + rnd() * 0.1})`;
    c.fillRect(R.plastic.x + rnd() * R.plastic.w, R.plastic.y + rnd() * R.plastic.h, 10 + rnd() * 30, 2 + rnd() * 4);
  }
  c.restore();

  speckle(c, R.metal, "#9a9da0", rnd, 0.8);
  wear(c, R.metal, rnd, { scratches: 40, light: 235, rust: true, blots: 14, grime: 0.18, streaks: 4 });

  speckle(c, R.rubber, "#1c1c1d", rnd, 0.7);
  wear(c, R.rubber, rnd, { scratches: 25, light: 120, grime: 0.15, blots: 5, streaks: 3 });
  // knob tops: dark rubber with a light pointer line
  speckle(c, R.knob, "#1c1c1d", rnd, 0.5);
  c.fillStyle = "#d8d4c8";
  c.fillRect(R.knob.x + R.knob.w / 2 - 5, R.knob.y + 8, 10, R.knob.h / 2 - 8);

  // cone: v=0 (rim) is the bottom of the rect, v=1 (apex) the top
  {
    const r = R.cone;
    c.fillStyle = "#a79e86";
    c.fillRect(r.x, r.y, r.w, r.h);
    c.fillStyle = "#2c2924"; // foam / rubber surround
    c.fillRect(r.x, r.y + r.h * 0.8, r.w, r.h * 0.2);
    c.fillStyle = "#8f8774"; // dust cap
    c.fillRect(r.x, r.y, r.w, r.h * 0.38);
    c.strokeStyle = "rgba(60,50,35,0.45)";
    c.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = r.y + r.h * (0.42 + i * 0.065);
      c.beginPath(); c.moveTo(r.x, y); c.lineTo(r.x + r.w, y); c.stroke();
    }
    for (let i = 0; i < 400; i++) {
      c.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.1)";
      c.fillRect(r.x + rnd() * r.w, r.y + rnd() * r.h, 1 + rnd() * 2, 1 + rnd() * 3);
    }
    // dirt on the paper
    for (let i = 0; i < 8; i++) {
      const x = r.x + rnd() * r.w, y = r.y + r.h * (0.4 + rnd() * 0.4), rad = 8 + rnd() * 20;
      const rg = c.createRadialGradient(x, y, 0, x, y, rad);
      rg.addColorStop(0, "rgba(70,55,35,0.4)"); rg.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = rg; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }

  // grille: dark perforated metal with a bright rim; ellipses because the rect is not square
  {
    const r = R.grille;
    c.fillStyle = "#6c6f72";
    c.fillRect(r.x, r.y, r.w, r.h);
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    c.fillStyle = "#17191b";
    c.beginPath(); c.ellipse(cx, cy, r.w * 0.455, r.h * 0.455, 0, 0, Math.PI * 2); c.fill();
    c.save();
    c.beginPath(); c.ellipse(cx, cy, r.w * 0.45, r.h * 0.45, 0, 0, Math.PI * 2); c.clip();
    c.fillStyle = "#3d4144";
    for (let y = r.y; y < r.y + r.h; y += 7)
      for (let x = r.x + ((y / 7) % 2) * 3.5; x < r.x + r.w; x += 7) {
        c.beginPath(); c.arc(x, y, 1.9, 0, Math.PI * 2); c.fill();
      }
    c.restore();
    // bright rim band
    c.strokeStyle = "#8d9094"; c.lineWidth = 6;
    c.beginPath(); c.ellipse(cx, cy, r.w * 0.44, r.h * 0.44, 0, 0, Math.PI * 2); c.stroke();
    wear(c, r, rnd, { scratches: 30, light: 220, grime: 0.25, blots: 8, rust: true, streaks: 6 });
  }

  // ---- back panel
  {
    const r = R.back;
    speckle(c, r, "#2b2c2e", rnd);
    const bx = x => r.x + ((0.307 - x) / 0.614) * r.w;
    const by = y => r.y + ((0.117 - y) / 0.234) * r.h;
    const sx = m => (m / 0.614) * r.w;
    // vent slots
    c.fillStyle = "#0d0e0f";
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 9; j++) c.fillRect(bx(0.2 - j * 0.0125), by(0.095 - i * 0.015), sx(0.007), sx(0.01));
    }
    // battery door
    c.strokeStyle = "#151617"; c.lineWidth = 2.5;
    rrect(c, bx(0.04), by(0.01), sx(0.2), sx(0.1), 4); c.stroke();
    c.fillStyle = "rgba(255,255,255,0.04)";
    rrect(c, bx(0.04), by(0.01), sx(0.2), sx(0.1), 4); c.fill();
    c.fillStyle = "#101112";
    c.fillRect(bx(-0.2), by(-0.045), sx(0.012), sx(0.02));
    for (const [px, py] of [[0.2, 0.0], [-0.2, 0.0], [0.2, -0.1], [-0.2, -0.1]]) {
      c.fillStyle = "#6e7174"; c.beginPath(); c.arc(bx(px), by(py - 0.02), 3, 0, 7); c.fill();
    }
    // cord strain relief
    c.fillStyle = "#101112"; c.beginPath(); c.arc(bx(-0.19), by(-0.08), sx(0.014), 0, 7); c.fill();
    // faded sticker (invented)
    c.fillStyle = "#b9ad86";
    c.fillRect(bx(-0.17), by(0.03), sx(0.11), sx(0.06));
    c.fillStyle = "#4a4332";
    for (let i = 0; i < 5; i++) c.fillRect(bx(-0.16), by(0.025 - i * 0.01), sx(0.07 - (i % 2) * 0.02), 1.5);
    c.font = "bold 9px sans-serif"; c.fillText("KRAKA", bx(-0.16), by(0.04));
    // crack near a corner
    c.strokeStyle = "#0a0a0a"; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(bx(0.3), by(-0.04)); c.lineTo(bx(0.26), by(-0.06)); c.lineTo(bx(0.255), by(-0.09)); c.lineTo(bx(0.23), by(-0.115)); c.stroke();
    wear(c, r, rnd, { scratches: 40, streaks: 12, blots: 8, grime: 0.3 });
  }

  // ---- front plate (1 px ~ 0.6 mm)
  {
    const r = R.front;
    const fx = x => r.x + ((x + BW / 2) / BW) * r.w;
    const fy = y => r.y + ((BH / 2 - y) / BH) * r.h;
    const fs = m => (m / BW) * r.w;
    speckle(c, r, "#2f3032", rnd);

    // speaker bezels (around the real holes)
    for (const sxp of [-0.205, 0.205]) {
      c.fillStyle = "#4a4c4f";
      c.beginPath(); c.arc(fx(sxp), fy(0), fs(0.098), 0, 7); c.fill();
      c.strokeStyle = "#6f7276"; c.lineWidth = 3;
      c.beginPath(); c.arc(fx(sxp), fy(0), fs(0.09), 0, 7); c.stroke();
      c.fillStyle = "#111";
      for (const a of [0.8, 2.4, 4.0, 5.5]) {
        c.beginPath(); c.arc(fx(sxp) + Math.cos(a) * fs(0.093), fy(0) + Math.sin(a) * fs(0.093), 3, 0, 7); c.fill();
      }
    }
    // red accent stripes
    c.fillStyle = "#a83a28";
    c.fillRect(fx(-0.3), fy(-0.108), fs(0.065), fs(0.006));
    c.fillRect(fx(0.235), fy(-0.108), fs(0.065), fs(0.006));
    c.fillRect(fx(-0.3), fy(0.113), fs(0.065), fs(0.003));
    c.fillRect(fx(0.235), fy(0.113), fs(0.065), fs(0.003));

    // centre panel
    const pg = c.createLinearGradient(0, fy(0.11), 0, fy(-0.11));
    pg.addColorStop(0, "#a2a5a6"); pg.addColorStop(1, "#7f8284");
    c.fillStyle = "#1c1d1f"; rrect(c, fx(-0.121), fy(0.114), fs(0.242), fs(0.228), 8); c.fill();
    c.fillStyle = pg; rrect(c, fx(-0.117), fy(0.11), fs(0.234), fs(0.22), 6); c.fill();
    for (let i = 0; i < 160; i++) {
      c.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
      c.fillRect(fx(-0.117), fy(0.11) + rnd() * fs(0.22), fs(0.234), 1);
    }

    // tuner dial
    c.fillStyle = "#15130f"; rrect(c, fx(-0.099), fy(0.107), fs(0.198), fs(0.046), 4); c.fill();
    c.fillStyle = "#d9cfa4"; rrect(c, fx(-0.095), fy(0.103), fs(0.19), fs(0.038), 3); c.fill();
    c.strokeStyle = "#2a2417"; c.lineWidth = 1.5;
    for (let i = 0; i <= 38; i++) {
      const x = -0.088 + i * (0.176 / 38);
      c.beginPath(); c.moveTo(fx(x), fy(0.066)); c.lineTo(fx(x), fy(i % 4 === 0 ? 0.075 : 0.071)); c.stroke();
    }
    c.fillStyle = "#2a2417"; c.font = "bold 14px sans-serif";
    ["88", "92", "96", "100", "104", "108"].forEach((t, i) => c.fillText(t, fx(-0.088 + i * 0.0352) - 6, fy(0.083)));
    c.font = "bold 12px sans-serif"; c.fillText("FM STEREO", fx(-0.09), fy(0.0955));
    c.fillText("MHz", fx(0.068), fy(0.0955));
    c.fillStyle = "#c2321f"; c.fillRect(fx(0.014), fy(0.1), 3, fs(0.034));
    c.fillStyle = "rgba(255,255,255,0.14)";
    c.beginPath(); c.moveTo(fx(-0.095), fy(0.065)); c.lineTo(fx(-0.01), fy(0.065)); c.lineTo(fx(-0.04), fy(0.103)); c.lineTo(fx(-0.095), fy(0.103)); c.fill();

    // cassette door
    c.fillStyle = "#17181a"; rrect(c, fx(-0.09), fy(0.05), fs(0.18), fs(0.07), 6); c.fill();
    const wg = c.createLinearGradient(0, fy(0.042), 0, fy(-0.012));
    wg.addColorStop(0, "#232a2d"); wg.addColorStop(1, "#0d1113");
    c.fillStyle = wg; rrect(c, fx(-0.078), fy(0.043), fs(0.156), fs(0.054), 4); c.fill();
    // the cassette inside
    c.fillStyle = "#50483a"; rrect(c, fx(-0.06), fy(0.038), fs(0.12), fs(0.044), 3); c.fill();
    c.fillStyle = "#cdc19b"; c.fillRect(fx(-0.05), fy(0.036), fs(0.1), fs(0.02));
    c.fillStyle = "#6b2a1e"; c.fillRect(fx(-0.05), fy(0.0345), fs(0.1), fs(0.004));
    c.fillStyle = "#14130f";
    for (const rx of [-0.026, 0.026]) {
      c.beginPath(); c.arc(fx(rx), fy(0.01), fs(0.0105), 0, 7); c.fill();
      c.fillStyle = "#d8d2bd"; c.beginPath(); c.arc(fx(rx), fy(0.01), fs(0.005), 0, 7); c.fill();
      c.fillStyle = "#14130f";
    }
    c.fillStyle = "rgba(255,255,255,0.1)";
    c.beginPath(); c.moveTo(fx(-0.078), fy(0.0)); c.lineTo(fx(-0.02), fy(0.043)); c.lineTo(fx(0.02), fy(0.043)); c.lineTo(fx(-0.04), fy(-0.0)); c.fill();
    c.fillStyle = "#c9ccce"; c.font = "bold 10px sans-serif"; c.fillText("EJECT", fx(0.052), fy(-0.016));

    // buttons (raised boxes sit on top of these)
    const bxs = [-0.075, -0.0375, 0, 0.0375, 0.075];
    bxs.forEach((x, i) => {
      c.fillStyle = "#0e0e0f"; rrect(c, fx(x - 0.0165), fy(-0.0365), fs(0.033), fs(0.041), 2); c.fill();
      const col = i === 0 ? "#b53a2b" : i === 4 ? "#8e9296" : "#aeb1b3";
      c.fillStyle = col; rrect(c, fx(x - 0.0155), fy(-0.0375), fs(0.031), fs(0.039), 2); c.fill();
      c.fillStyle = i === 0 ? "#f1d9d2" : "#2a2b2d";
      const cx = fx(x), cy = fy(-0.0575), s = fs(0.009);
      c.beginPath();
      if (i === 0) c.arc(cx, cy, s * 0.9, 0, 7);
      else if (i === 1) { c.moveTo(cx - s * 0.7, cy - s); c.lineTo(cx + s, cy); c.lineTo(cx - s * 0.7, cy + s); }
      else if (i === 2) { c.moveTo(cx + s, cy - s); c.lineTo(cx - s * 0.1, cy); c.lineTo(cx + s, cy + s); c.moveTo(cx, cy - s); c.lineTo(cx - s * 1.1, cy); c.lineTo(cx, cy + s); }
      else if (i === 3) { c.moveTo(cx - s, cy - s); c.lineTo(cx + s * 0.1, cy); c.lineTo(cx - s, cy + s); c.moveTo(cx, cy - s); c.lineTo(cx + s * 1.1, cy); c.lineTo(cx, cy + s); }
      else c.rect(cx - s * 0.8, cy - s * 0.8, s * 1.6, s * 1.6);
      c.fill();
    });

    // printing (invented)
    c.fillStyle = "#16171a"; c.font = "bold 40px Impact, 'Arial Narrow', sans-serif";
    c.fillText("KRAKA", fx(-0.102), fy(-0.085));
    c.fillStyle = "#3a3c40"; c.font = "bold 13px sans-serif";
    c.fillText("STEREO RADIO CASSETTE", fx(-0.0325), fy(-0.0905));
    c.fillText("RC-950", fx(-0.0325), fy(-0.0995));
    c.fillStyle = "#c13a26"; c.beginPath(); c.arc(fx(0.1), fy(-0.0955), 4, 0, 7); c.fill();
    c.fillStyle = "#3d9a47"; c.beginPath(); c.arc(fx(0.088), fy(-0.0955), 4, 0, 7); c.fill();
    // tiny legends on the sides
    c.fillStyle = "#8a8d90"; c.font = "bold 11px sans-serif";
    c.fillText("VOL", fx(-0.077), fy(0.116) + 2);
    c.fillText("TUNE", fx(0.058), fy(0.116) + 2);

    wear(c, r, rnd, { scratches: 90, streaks: 24, blots: 18, grime: 0.32 });
    // crack from the dial corner and a gouge
    c.strokeStyle = "rgba(10,10,10,0.8)"; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(fx(0.093), fy(0.106)); c.lineTo(fx(0.1), fy(0.09)); c.lineTo(fx(0.097), fy(0.082)); c.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

// ---- UV assignment: everything is packed in the one atlas
function assignUV(g, kind) {
  g = g.index ? g.toNonIndexed() : g;
  g.computeBoundingBox();
  const bb = g.boundingBox;
  const p = g.attributes.position, n = g.attributes.normal, old = g.attributes.uv;
  const uv = new Float32Array(p.count * 2);
  const rng1 = (v, lo, hi) => (hi - lo < 1e-6 ? 0.5 : (v - lo) / (hi - lo));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    let px, py;
    if (kind === "front" && nz > 0.9) {
      const r = R.front;
      px = r.x + ((x + BW / 2) / BW) * r.w;
      py = r.y + ((BH / 2 - y) / BH) * r.h;
      px = Math.min(r.x + r.w - INS, Math.max(r.x + INS, px));
      py = Math.min(r.y + r.h - INS, Math.max(r.y + INS, py));
    } else if (kind === "back" && nz < -0.9) {
      const r = R.back;
      px = r.x + ((0.307 - x) / 0.614) * r.w;
      py = r.y + ((0.117 - y) / 0.234) * r.h;
      px = Math.min(r.x + r.w - INS, Math.max(r.x + INS, px));
      py = Math.min(r.y + r.h - INS, Math.max(r.y + INS, py));
    } else if (kind === "cone") {
      const r = R.cone;
      px = r.x + INS + old.getX(i) * (r.w - 2 * INS);
      py = r.y + INS + (1 - old.getY(i)) * (r.h - 2 * INS);
    } else if (kind === "grille") {
      const r = R.grille;
      px = r.x + INS + rng1(x, bb.min.x, bb.max.x) * (r.w - 2 * INS);
      py = r.y + INS + (1 - rng1(y, bb.min.y, bb.max.y)) * (r.h - 2 * INS);
    } else {
      const r = R[kind === "front" || kind === "back" ? "plastic" : kind];
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      let tu, tv;
      if (ax >= ay && ax >= az) { tu = rng1(z, bb.min.z, bb.max.z); tv = rng1(y, bb.min.y, bb.max.y); }
      else if (ay >= az) { tu = rng1(x, bb.min.x, bb.max.x); tv = rng1(z, bb.min.z, bb.max.z); }
      else { tu = rng1(x, bb.min.x, bb.max.x); tv = rng1(y, bb.min.y, bb.max.y); }
      px = r.x + INS + tu * (r.w - 2 * INS);
      py = r.y + INS + (1 - tv) * (r.h - 2 * INS);
    }
    uv[i * 2] = px / T;
    uv[i * 2 + 1] = 1 - py / T;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

function rrPts(w, h, r, n) {
  const pts = [];
  const cs = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI], [w / 2 - r, -h / 2 + r, 1.5 * Math.PI]];
  for (const c of cs) for (let i = 0; i <= n; i++) {
    const a = c[2] + (i / n) * Math.PI / 2;
    pts.push(new THREE.Vector2(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)));
  }
  return pts;
}
function circPts(cx, cy, r, n) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push(new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a))); }
  return pts;
}

export default function make() {
  const parts = [];
  const add = (g, kind) => parts.push(assignUV(g, kind));
  const box = (w, h, d, x, y, z, kind) => add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), kind);

  // front plate with two real speaker holes
  {
    const shape = new THREE.Shape(rrPts(BW, BH, 0.02, 3));
    for (const sx of [-0.205, 0.205]) shape.holes.push(new THREE.Path(circPts(sx, 0, 0.082, 18).reverse()));
    add(new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false }).translate(0, 0, 0.045), "front");
  }
  // rear shell, a hair smaller than the plate so a seam shows
  {
    const shape = new THREE.Shape(rrPts(0.614, 0.234, 0.02, 3));
    add(new THREE.ExtrudeGeometry(shape, { depth: 0.13, bevelEnabled: false }).translate(0, 0, -0.085), "back");
  }

  // left speaker: cone with a torn wedge, no grille
  const conePts = [[0.081, 0], [0.073, -0.006], [0.034, -0.032], [0.026, -0.03], [0.014, -0.023], [0, -0.021]].map(p => new THREE.Vector2(p[0], p[1]));
  add(new THREE.LatheGeometry(conePts, 12, 0.9, Math.PI * 2 * 0.72).rotateX(Math.PI / 2).translate(-0.205, 0, 0.085), "cone");

  // right speaker: domed grille, dented
  {
    const gp = [[0.082, 0], [0.078, 0.007], [0.056, 0.014], [0.028, 0.0175], [0, 0.018]].map(p => new THREE.Vector2(p[0], p[1]));
    let g = new THREE.LatheGeometry(gp, 12, 0, Math.PI * 2).rotateX(Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const dx = pos.getX(i) - 0.034, dy = pos.getY(i) - 0.024;
      const d = Math.hypot(dx, dy);
      if (d < 0.04) pos.setZ(i, pos.getZ(i) - 0.016 * (1 - d / 0.04));
    }
    g.computeVertexNormals();
    add(g.translate(0.205, 0, 0.085), "grille");
  }

  // cassette door and buttons, raised from the front
  box(0.18, 0.07, 0.008, 0, 0.015, 0.089, "front");
  [-0.075, -0.0375, 0, 0.0375, 0.075].forEach(x => box(0.031, 0.039, 0.014, x, -0.0575, 0.092, "front"));

  // top: handle pads, a snapped handle hanging off the left pad only, knobs
  box(0.044, 0.014, 0.036, -0.24, 0.127, -0.01, "plastic");
  box(0.044, 0.014, 0.036, 0.24, 0.127, -0.01, "plastic");
  box(0.014, 0.022, 0.016, 0.24, 0.145, -0.01, "plastic"); // snapped peg stub
  {
    const pts = [[0, 0], [0.004, 0.035], [0.04, 0.058], [0.14, 0.066], [0.34, 0.066], [0.44, 0.058], [0.476, 0.035], [0.48, 0]]
      .map(p => new THREE.Vector3(p[0], p[1], 0));
    const curve = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(curve, 12, 0.009, 6, false);
    g.rotateZ(0.1).translate(-0.24, 0.134, -0.01);
    add(g, "rubber");
  }
  add(new THREE.CylinderGeometry(0.013, 0.016, 0.018, 8).translate(-0.07, 0.129, 0.062), "knob"); // volume knob
  add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.01, 5).translate(0.07, 0.125, 0.062), "metal"); // tuning knob missing

  // feet
  for (const fx of [-0.25, 0.25]) for (const fz of [-0.05, 0.05]) box(0.07, 0.02, 0.04, fx, -0.13, fz, "rubber");

  // antenna, bent
  {
    const mats = [];
    const pivot = new THREE.Matrix4().makeTranslation(-0.25, 0.125, -0.06);
    const m1 = pivot.clone().multiply(new THREE.Matrix4().makeRotationZ(0.42)).multiply(new THREE.Matrix4().makeRotationX(-0.12));
    const seg = (m, len, r0, r1) => new THREE.CylinderGeometry(r1, r0, len, 6, 1).translate(0, len / 2, 0).applyMatrix4(m);
    add(seg(m1, 0.14, 0.0045, 0.004), "metal");
    const m2 = m1.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.14, 0)).multiply(new THREE.Matrix4().makeRotationZ(-0.85));
    add(seg(m2, 0.11, 0.0035, 0.003), "metal");
    const m3 = m2.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.11, 0)).multiply(new THREE.Matrix4().makeRotationZ(0.15));
    add(seg(m3, 0.08, 0.0025, 0.002), "metal");
    const m4 = m3.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.08, 0));
    add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.008, 6).translate(0, 0.004, 0).applyMatrix4(m4), "metal");
    add(new THREE.CylinderGeometry(0.009, 0.011, 0.012, 6).translate(-0.25, 0.126, -0.06), "plastic");
  }

  // cut mains cord
  {
    const pts = [[0.19, -0.08, -0.085], [0.19, -0.08, -0.12], [0.19, -0.1, -0.16], [0.21, -0.138, -0.19], [0.26, -0.138, -0.23]]
      .map(p => new THREE.Vector3(...p));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.004, 5, false), "rubber");
  }

  const merged = mergeGeometries(parts, false);
  merged.translate(0, 0.14, 0);
  merged.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({ map: drawAtlas(), roughness: 0.72, metalness: 0.08, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(merged, mat);
  mesh.name = "boombox";
  const group = new THREE.Group();
  group.name = "boombox";
  group.add(mesh);
  return group;
}
