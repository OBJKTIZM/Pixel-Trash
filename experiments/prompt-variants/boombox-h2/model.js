import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Boombox, worn red shell, twin speakers, central cassette deck.
// World: metres, Y up, front +Z, origin on the ground under the middle.
const W = 0.64, H = 0.27, D = 0.19;
const Y0 = 0.025, Y1 = Y0 + H; // body bottom / top
const PPM = 1600; // texture pixels per metre on front and top

// ---- atlas regions (pixels, from top-left) ----
const R_BODY = [0, 736, 256, 1024];
const R_METAL = [256, 736, 512, 880];
const R_TAPE = [256, 880, 512, 1024];
const R_RUBBER = [512, 736, 768, 1024];
const R_DARK = [768, 736, 1024, 1024];

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas() {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = 1024;
    return c;
  }
  return new OffscreenCanvas(1024, 1024);
}

function grunge(g, x, y, w, h, rnd, amt = 1) {
  const k = ((w * h) / (1024 * 432)) * amt;
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < 30 * k; i++) {
    const cx = x + rnd() * w, cy = y + rnd() * h, rad = 25 + rnd() * 90;
    const light = rnd() < 0.45;
    const c = light ? "255,225,205" : "25,18,12";
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
    gr.addColorStop(0, `rgba(${c},${0.1 + rnd() * 0.13})`);
    gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 24 * k; i++) {
    const x1 = x + rnd() * w, y1 = y + rnd() * h * 0.6, len = 20 + rnd() * h * 0.5;
    g.strokeStyle = `rgba(30,22,15,${0.05 + rnd() * 0.1})`;
    g.lineWidth = 1 + rnd() * 3;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + (rnd() - 0.5) * 4, y1 + len); g.stroke();
  }
  for (let i = 0; i < 700 * k; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,0.25)" : "rgba(255,240,220,0.2)";
    g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  for (let i = 0; i < 34 * k; i++) {
    const x1 = x + rnd() * w, y1 = y + rnd() * h, a = rnd() * 6.28, l = 8 + rnd() * 40;
    g.strokeStyle = "rgba(235,225,210,0.3)"; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + Math.cos(a) * l, y1 + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 7 * k; i++) {
    const cx = x + rnd() * w, cy = y + rnd() * h, rad = 6 + rnd() * 16;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
    gr.addColorStop(0, "rgba(150,70,25,0.45)"); gr.addColorStop(1, "rgba(150,70,25,0)");
    g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  g.restore();
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}

function circ(g, cx, cy, r) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); }

function swatchFill(g, reg, c0, c1, rnd, amt, speck) {
  const [x0, y0, x1, y1] = reg;
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (amt > 0) grunge(g, x0, y0, x1 - x0, y1 - y0, rnd, amt);
  if (speck) {
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(${speck},${0.1 + rnd() * 0.25})`;
      g.fillRect(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 1 + rnd() * 2, 1 + rnd() * 2);
    }
    g.restore();
  }
}

function paint() {
  const cv = makeCanvas();
  const g = cv.getContext("2d");
  const rnd = mulberry(11);
  g.fillStyle = "#222"; g.fillRect(0, 0, 1024, 1024);

  // ---------- swatches ----------
  swatchFill(g, R_BODY, "#a3402f", "#872e22", rnd, 2.2);
  swatchFill(g, R_METAL, "#b8bcc0", "#7f858a", rnd, 0, "255,255,255");
  g.save(); g.beginPath(); g.rect(R_METAL[0], R_METAL[1], 256, 144); g.clip();
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(60,60,60,${0.1 + rnd() * 0.15})`; g.lineWidth = 1;
    const y = R_METAL[1] + rnd() * 144; g.beginPath(); g.moveTo(R_METAL[0], y); g.lineTo(R_METAL[2], y + rnd() * 6); g.stroke();
  }
  g.restore();
  swatchFill(g, R_TAPE, "#3a2a1e", "#241a12", rnd, 0, "200,160,110");
  swatchFill(g, R_RUBBER, "#232425", "#16171a", rnd, 0.3, "120,120,125");
  swatchFill(g, R_DARK, "#121213", "#0a0a0b", rnd, 0.2, "70,70,75");

  // ---------- front (0,0)-(1024,432) ----------
  {
    const gr = g.createLinearGradient(0, 0, 0, 432);
    gr.addColorStop(0, "#b04633"); gr.addColorStop(1, "#8c3226");
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 432);
    grunge(g, 0, 0, 1024, 432, rnd, 1.3);
    // panel lines
    g.strokeStyle = "rgba(40,12,8,0.5)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 400); g.lineTo(1024, 400); g.stroke();
    g.strokeStyle = "rgba(255,200,180,0.18)";
    g.beginPath(); g.moveTo(0, 402); g.lineTo(1024, 402); g.stroke();

    // centre panel
    rr(g, 328, 8, 368, 394, 16);
    g.fillStyle = "#1c1d1f"; g.fill();
    const pg = g.createLinearGradient(0, 14, 0, 396);
    pg.addColorStop(0, "#82868a"); pg.addColorStop(1, "#5d6165");
    rr(g, 336, 14, 352, 382, 12); g.fillStyle = pg; g.fill();
    grunge(g, 336, 14, 352, 382, rnd, 0.8);

    // display
    g.fillStyle = "#16181a"; g.fillRect(386, 19, 252, 68);
    g.fillStyle = "#44604f"; g.fillRect(392, 25, 240, 56);
    g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(392, 25, 240, 16);
    g.fillStyle = "#16241b"; g.font = "bold 11px sans-serif";
    ["FM", "88", "92", "96", "100", "104", "108"].forEach((t, i) => g.fillText(t, 402 + i * 32, 46));
    g.strokeStyle = "#16241b"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(400, 56); g.lineTo(624, 56); g.stroke();
    for (let i = 0; i < 29; i++) { g.beginPath(); g.moveTo(402 + i * 7.6, 56); g.lineTo(402 + i * 7.6, i % 4 ? 61 : 67); g.stroke(); }
    g.strokeStyle = "#a02418"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(540, 48); g.lineTo(540, 74); g.stroke();
    // cracked corner
    g.strokeStyle = "rgba(230,240,230,0.7)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(632, 30); g.lineTo(600, 48); g.lineTo(586, 74); g.moveTo(600, 48); g.lineTo(560, 44); g.stroke();
    // LED
    g.fillStyle = "#511"; circ(g, 360, 50, 5);

    // cassette door
    g.fillStyle = "#212325"; rr(g, 380, 114, 264, 146, 8); g.fill();
    g.fillStyle = "#16171a"; rr(g, 404, 130, 216, 90, 6); g.fill();
    g.fillStyle = "#2f2923"; g.fillRect(410, 135, 204, 80);
    // cassette
    g.fillStyle = "#cbbf9d"; g.fillRect(428, 140, 168, 34);
    g.fillStyle = "#2a2a2a"; g.font = "bold 12px sans-serif"; g.fillText("C-60  SIDE A", 440, 160);
    g.fillStyle = "#a33"; g.fillRect(428, 140, 168, 6);
    g.fillStyle = "#1a1613"; g.fillRect(432, 178, 160, 34);
    [[466, 196], [558, 196]].forEach(([x, y]) => {
      g.fillStyle = "#5a4430"; circ(g, x, y, 17);
      g.fillStyle = "#d8d2c0"; circ(g, x, y, 9);
      g.fillStyle = "#1a1613"; circ(g, x, y, 4);
    });
    g.fillStyle = "rgba(255,255,255,0.07)"; g.fillRect(404, 130, 216, 20);
    // crack across the door
    g.strokeStyle = "rgba(235,235,230,0.8)"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(590, 124); g.lineTo(560, 160); g.lineTo(574, 190); g.lineTo(536, 232); g.lineTo(540, 256);
    g.moveTo(560, 160); g.lineTo(520, 168); g.moveTo(574, 190); g.lineTo(612, 204); g.stroke();
    // eject lip
    g.fillStyle = "#34373a"; g.fillRect(394, 232, 236, 20);
    g.fillStyle = "#8a8e92"; g.font = "bold 11px sans-serif"; g.fillText("PUSH", 502, 246);

    // plaque
    g.fillStyle = "#222426"; rr(g, 400, 270, 224, 26, 4); g.fill();
    g.fillStyle = "#c9ccc8"; g.font = "bold 17px sans-serif"; g.textAlign = "center";
    g.fillText("RUMBLE-8  STEREO", 512, 289);
    // knob legends
    g.fillStyle = "#1d1f21"; g.font = "bold 12px sans-serif";
    g.fillText("VOL", 432, 316); g.fillText("BASS", 512, 316); g.fillText("TUNE", 592, 316);
    g.textAlign = "start";
    [432, 512, 592].forEach((x) => {
      g.fillStyle = "#26282a"; circ(g, x, 352, 36);
      g.fillStyle = "#4a4d50"; circ(g, x, 352, 33);
      g.strokeStyle = "#111"; g.lineWidth = 1.5;
      for (let a = -2.4; a <= 2.4; a += 0.6) {
        g.beginPath(); g.moveTo(x + Math.sin(a) * 36, 352 - Math.cos(a) * 36); g.lineTo(x + Math.sin(a) * 41, 352 - Math.cos(a) * 41); g.stroke();
      }
    });
    // corner screws
    g.fillStyle = "#3a1812";
    [[22, 22], [1002, 22], [22, 380], [1002, 380]].forEach(([x, y]) => circ(g, x, y, 7));
    g.strokeStyle = "#1c0a07"; g.lineWidth = 1.5;
    [[22, 22], [1002, 22], [22, 380], [1002, 380]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x - 5, y - 2); g.lineTo(x + 5, y + 2); g.stroke(); });

    // speakers
    const speaker = (cx, cy, kind) => {
      g.fillStyle = "#141516"; circ(g, cx, cy, 172);
      g.fillStyle = "#2c2d30"; circ(g, cx, cy, 160);
      const gr = g.createRadialGradient(cx - 40, cy - 50, 10, cx, cy, 150);
      gr.addColorStop(0, "#74787d"); gr.addColorStop(1, "#464a4f");
      g.fillStyle = gr; circ(g, cx, cy, 148);
      g.fillStyle = "#0d0e0f";
      for (let yy = -150; yy <= 150; yy += 13) {
        for (let xx = -150; xx <= 150; xx += 13) {
          const px = xx + (Math.round(yy / 13) % 2 ? 6.5 : 0), d = px * px + yy * yy;
          if (d < 142 * 142 && d > 50 * 50) { g.beginPath(); g.arc(cx + px, cy + yy, 3.7, 0, 6.3); g.fill(); }
        }
      }
      const cg = g.createRadialGradient(cx - 12, cy - 14, 2, cx, cy, 48);
      cg.addColorStop(0, "#3c3f43"); cg.addColorStop(1, "#18191b");
      g.fillStyle = cg; circ(g, cx, cy, 48);
      g.strokeStyle = "#6a6e73"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 48, 0, 6.3); g.stroke();
      g.save(); g.beginPath(); g.arc(cx, cy, 148, 0, 6.3); g.clip();
      if (kind === "torn") {
        g.beginPath();
        g.moveTo(cx + 20, cy + 30); g.lineTo(cx + 70, cy - 5); g.lineTo(cx + 105, cy + 22); g.lineTo(cx + 150, cy - 10);
        g.lineTo(cx + 150, cy + 150); g.lineTo(cx + 30, cy + 150); g.lineTo(cx + 55, cy + 100); g.lineTo(cx + 12, cy + 78); g.closePath();
        g.fillStyle = "#5b4635"; g.fill();
        g.strokeStyle = "rgba(30,20,12,0.6)"; g.lineWidth = 3;
        for (let r = 60; r < 170; r += 18) { g.beginPath(); g.arc(cx, cy, r, 0, 6.3); g.stroke(); }
        g.strokeStyle = "#9da1a6"; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(cx + 20, cy + 30); g.lineTo(cx + 70, cy - 5); g.lineTo(cx + 105, cy + 22); g.lineTo(cx + 150, cy - 10);
        g.moveTo(cx + 30, cy + 150); g.lineTo(cx + 55, cy + 100); g.lineTo(cx + 12, cy + 78); g.lineTo(cx + 20, cy + 30); g.stroke();
      } else {
        const dg = g.createLinearGradient(cx - 100, cy + 40, cx - 20, cy + 120);
        dg.addColorStop(0, "rgba(0,0,0,0)"); dg.addColorStop(0.5, "rgba(10,10,10,0.55)"); dg.addColorStop(1, "rgba(255,255,255,0.28)");
        g.fillStyle = dg; g.beginPath(); g.moveTo(cx - 120, cy + 20); g.lineTo(cx - 10, cy + 70); g.lineTo(cx - 70, cy + 140); g.lineTo(cx - 150, cy + 90); g.closePath(); g.fill();
        g.strokeStyle = "rgba(220,220,220,0.5)"; g.lineWidth = 2;
        g.beginPath(); g.moveTo(cx - 118, cy + 22); g.lineTo(cx - 12, cy + 70); g.stroke();
        for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(150,75,30,${0.15 + rnd() * 0.25})`; circ(g, cx - 140 + rnd() * 120, cy + 30 + rnd() * 100, 3 + rnd() * 6); }
      }
      g.restore();
    };
    speaker(184, 232, "dent");
    speaker(840, 232, "torn");
    grunge(g, 0, 0, 1024, 432, rnd, 0.35);
  }

  // ---------- top (0,432)-(1024,736) ----------
  {
    const gr = g.createLinearGradient(0, 432, 0, 736);
    gr.addColorStop(0, "#b34a37"); gr.addColorStop(1, "#8a3125");
    g.fillStyle = gr; g.fillRect(0, 432, 1024, 304);
    grunge(g, 0, 432, 1024, 304, rnd, 1.6);
    // vent slots at back
    g.fillStyle = "#2a0f0b";
    for (let i = 0; i < 5; i++) g.fillRect(280, 660 + i * 12, 464, 5);
    // button recess
    g.fillStyle = "#17181a"; rr(g, 270, 458, 484, 92, 8); g.fill();
    // handle sockets
    g.fillStyle = "#18191a";
    g.fillRect(120, 552, 64, 64); g.fillRect(840, 552, 64, 64);
    // antenna socket
    g.fillStyle = "#18191a"; circ(g, 944, 680, 14);
    // buttons (x, color)
    const cols = ["#b9bcbe", "#b9bcbe", "#b9bcbe", null, "#c8372b", "#d2b43a"];
    cols.forEach((c, i) => {
      const x = (-0.1125 + i * 0.045 + 0.32) * PPM, y = 432 + (0.095 - 0.05) * PPM;
      if (!c) { g.fillStyle = "#050505"; g.fillRect(x - 29, y - 24, 58, 48); return; }
      g.fillStyle = c; g.fillRect(x - 29, y - 24, 58, 48);
      g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x - 29, y + 14, 58, 10);
      g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(x - 29, y - 24, 58, 3);
    });
    // button legends
    g.fillStyle = "#e8dcc8"; g.font = "bold 10px sans-serif"; g.textAlign = "center";
    ["REW", "FF", "PLAY", "", "REC", "PAUSE"].forEach((t, i) => g.fillText(t, (-0.1125 + i * 0.045 + 0.32) * PPM, 470));
    g.textAlign = "start";
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry helpers ----------
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function mapFront(p) {
  return [clamp((p.x + W / 2) * PPM, 2, 1022), clamp((Y1 - p.y) * PPM, 2, 429)];
}
function mapTop(p) {
  return [clamp((p.x + W / 2) * PPM, 2, 1022), clamp(432 + (D / 2 - p.z) * PPM, 434, 733)];
}
function swatch(reg) {
  return (p, n, bb) => {
    const sx = Math.max(bb.max.x - bb.min.x, 1e-6), sy = Math.max(bb.max.y - bb.min.y, 1e-6);
    const u = (p.x - bb.min.x) / sx, v = (p.y - bb.min.y) / sy;
    return [reg[0] + 10 + u * (reg[2] - reg[0] - 20), reg[1] + 10 + v * (reg[3] - reg[1] - 20)];
  };
}
const mapShell = (() => {
  const sw = swatch(R_BODY);
  return (p, n, bb) => {
    if (n.z > 0.5) return mapFront(p);
    if (n.y > 0.7) return mapTop(p);
    const reg = R_BODY;
    let u;
    if (Math.abs(n.x) > 0.5) u = (p.z + D / 2) / D; else u = (p.x + W / 2) / W;
    const v = (p.y - Y0) / H;
    return [reg[0] + 10 + clamp(u, 0, 1) * 236, reg[1] + 10 + clamp(v, 0, 1) * 268];
  };
})();

function finish(geo, mapper) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute("uv");
  g.computeBoundingBox();
  const bb = g.boundingBox;
  const pos = g.attributes.position, nor = g.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i);
    const [px, py] = mapper(p, n, bb);
    uv[i * 2] = px / 1024; uv[i * 2 + 1] = 1 - py / 1024;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

function limb(a, b, rt, rb, seg) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(rt, rb, len, seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  const m = a.clone().add(b).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  return g;
}

function box(w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

export default function make() {
  const tex = paint();
  const plastic = [], metal = [];
  const P = (geo, mapper) => plastic.push(finish(geo, mapper));
  const M = (geo, mapper) => metal.push(finish(geo, mapper));
  const sRubber = swatch(R_RUBBER), sMetal = swatch(R_METAL), sTape = swatch(R_TAPE), sDark = swatch(R_DARK), sBody = swatch(R_BODY);

  // ---- main shell ----
  {
    const b = 0.007, rc = 0.022;
    const w = W - 2 * b, h = H - 2 * b, x = -w / 2, y = -h / 2;
    const s = new THREE.Shape();
    s.moveTo(x + rc, y); s.lineTo(x + w - rc, y); s.quadraticCurveTo(x + w, y, x + w, y + rc);
    s.lineTo(x + w, y + h - rc); s.quadraticCurveTo(x + w, y + h, x + w - rc, y + h);
    s.lineTo(x + rc, y + h); s.quadraticCurveTo(x, y + h, x, y + h - rc);
    s.lineTo(x, y + rc); s.quadraticCurveTo(x, y, x + rc, y);
    const depth = D - 2 * b;
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 2 });
    g.translate(0, (Y0 + Y1) / 2, -depth / 2);
    P(g, mapShell);
  }

  // ---- feet ----
  for (const fx of [-0.25, 0.25]) for (const fz of [-0.055, 0.055]) {
    const g = new THREE.CylinderGeometry(0.022, 0.024, Y0, 6);
    g.translate(fx, Y0 / 2, fz);
    P(g, sRubber);
  }

  // ---- speakers (lathe) ----
  for (const sx of [-0.205, 0.205]) {
    const prof = [[0.106, 0], [0.106, 0.010], [0.093, 0.011], [0.092, 0.003], [0.03, 0.003], [0.0, 0.012]].map(([r, hh]) => new THREE.Vector2(r, hh));
    const g = new THREE.LatheGeometry(prof, 14);
    g.rotateX(Math.PI / 2);
    g.translate(sx, 0.15, D / 2 - 0.001);
    P(g, mapFront);
  }

  // ---- centre deck ----
  P(box(0.15, 0.035, 0.008, 0, 0.262, D / 2 + 0.003), mapFront); // display
  P(box(0.165, 0.09, 0.012, 0, 0.178, D / 2 + 0.005), mapFront); // cassette door
  // knobs
  [[-0.05, true], [0, false], [0.05, true]].forEach(([kx, ok]) => {
    if (ok) {
      const g = new THREE.CylinderGeometry(0.014, 0.017, 0.022, 8);
      g.rotateX(Math.PI / 2); g.translate(kx, 0.075, D / 2 + 0.01);
      P(g, sRubber);
    } else {
      const g = new THREE.CylinderGeometry(0.005, 0.005, 0.012, 5);
      g.rotateX(Math.PI / 2); g.translate(kx, 0.075, D / 2 + 0.005);
      M(g, sMetal);
    }
  });

  // ---- top buttons and sockets ----
  for (let i = 0; i < 6; i++) {
    if (i === 3) continue;
    P(box(0.036, 0.014, 0.03, -0.1125 + i * 0.045, Y1 + 0.006, 0.05), mapTop);
  }
  P(box(0.04, 0.012, 0.04, -0.225, Y1 + 0.004, 0), mapTop);
  P(box(0.04, 0.012, 0.04, 0.225, Y1 + 0.004, 0), mapTop);

  // ---- handle, tipped back ----
  {
    const pts = [[-0.225, 0.004], [-0.225, 0.06], [-0.205, 0.1], [-0.15, 0.113], [-0.08, 0.116], [0.08, 0.116], [0.15, 0.113], [0.205, 0.1], [0.225, 0.06], [0.225, 0.004]]
      .map(([x, y]) => new THREE.Vector3(x, Y1 + y, 0));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const g = new THREE.TubeGeometry(curve, 12, 0.0105, 5, false);
    g.translate(0, -Y1, 0); g.rotateX(-0.5); g.translate(0, Y1, 0);
    P(g, sRubber);
  }

  // ---- antenna, bent ----
  {
    const a0 = new THREE.Vector3(0.27, Y1, -0.06);
    const d1 = new THREE.Vector3(0.2, 0.93, -0.2).normalize();
    const a1 = a0.clone().addScaledVector(d1, 0.16);
    const d2 = new THREE.Vector3(0.45, 0.8, -0.35).normalize();
    const a2 = a1.clone().addScaledVector(d2, 0.14);
    const d3 = new THREE.Vector3(0.7, 0.65, -0.25).normalize();
    const a3 = a2.clone().addScaledVector(d3, 0.1);
    M(limb(a0, a1, 0.0045, 0.0045, 5), sMetal);
    M(limb(a1, a2, 0.0033, 0.0033, 5), sMetal);
    M(limb(a2, a3, 0.0024, 0.0024, 5), sMetal);
    const tip = new THREE.SphereGeometry(0.0065, 5, 3);
    tip.translate(a3.x, a3.y, a3.z);
    M(tip, sMetal);
  }

  // ---- battery door ajar on the back ----
  P(box(0.26, 0.09, 0.004, 0, 0.105, -D / 2 - 0.0005), sDark);
  {
    const g = new THREE.BoxGeometry(0.27, 0.095, 0.007);
    g.translate(0, 0.0475, 0);
    g.rotateX(-0.6);
    g.translate(0, 0.058, -D / 2 - 0.004);
    P(g, sBody);
  }

  // ---- power cord ----
  {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.2, 0.05, -D / 2), new THREE.Vector3(-0.2, 0.04, -0.14),
      new THREE.Vector3(-0.225, 0.012, -0.19), new THREE.Vector3(-0.15, 0.006, -0.24),
      new THREE.Vector3(-0.06, 0.006, -0.235), new THREE.Vector3(-0.02, 0.006, -0.19),
    ]);
    P(new THREE.TubeGeometry(c, 12, 0.006, 4, false), sRubber);
    const tipG = new THREE.CylinderGeometry(0.004, 0.004, 0.02, 4);
    tipG.rotateZ(Math.PI / 2); tipG.rotateY(0.9); tipG.translate(-0.012, 0.006, -0.18);
    M(tipG, sMetal);
  }

  // ---- spilled tape ----
  {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.07, 0.125, D / 2 + 0.01), new THREE.Vector3(0.095, 0.09, 0.125),
      new THREE.Vector3(0.11, 0.03, 0.165), new THREE.Vector3(0.12, 0.004, 0.21),
      new THREE.Vector3(0.06, 0.004, 0.27), new THREE.Vector3(-0.04, 0.004, 0.25),
      new THREE.Vector3(-0.08, 0.004, 0.19),
    ]);
    P(new THREE.TubeGeometry(c, 12, 0.0065, 3, false), sTape);
  }

  // ---- assemble ----
  const group = new THREE.Group();
  const mats = [
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.0 }),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.75 }),
  ];
  [plastic, metal].forEach((list, i) => {
    if (!list.length) return;
    const mesh = new THREE.Mesh(mergeGeometries(list, false), mats[i]);
    mesh.name = i ? "boombox-metal" : "boombox-body";
    group.add(mesh);
  });
  group.name = "boombox";
  return group;
}
