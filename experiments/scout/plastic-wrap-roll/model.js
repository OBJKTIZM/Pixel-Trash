import * as THREE from "three";

// Plastic wrap roll, found junk: a card box 300 x 50 x 50 mm lying along X, lid hinged along the
// back top edge, half torn off, one end crushed, a rusted cutting strip, a nearly used-up roll
// showing in the box, and a crumpled tail of film hung over the front rim.

const S = 512;
// atlas rectangles (px)
const R = {
  front: { x: 0, y: 0, w: 512, h: 80 },
  back: { x: 0, y: 84, w: 512, h: 80 },
  inner: { x: 0, y: 168, w: 512, h: 80 },
  lidOut: { x: 0, y: 252, w: 512, h: 80 },
  lidIn: { x: 0, y: 336, w: 512, h: 80 },
  endA: { x: 0, y: 420, w: 80, h: 80 },
  endB: { x: 84, y: 420, w: 80, h: 80 },
  endIn: { x: 168, y: 420, w: 80, h: 80 },
  strip: { x: 252, y: 420, w: 260, h: 22 },
  roll: { x: 252, y: 446, w: 128, h: 62 },
  tail: { x: 384, y: 446, w: 128, h: 62 },
};

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261210);
const rr = (a, b) => a + (b - a) * rand();
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

function inRect(ctx, r, fn) {
  ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); fn(); ctx.restore();
}
function fillR(ctx, r, c) { ctx.fillStyle = c; ctx.fillRect(r.x, r.y, r.w, r.h); }
function blotches(ctx, r, n, col, rmin, rmax, amin, amax) {
  inRect(ctx, r, () => {
    for (let i = 0; i < n; i++) {
      const x = r.x + rand() * r.w, y = r.y + rand() * r.h, rad = rr(rmin, rmax);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, rgba(col, rr(amin, amax))); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  });
}
function grain(ctx, r, dens) {
  inRect(ctx, r, () => {
    const n = (r.w * r.h * dens) | 0;
    for (let i = 0; i < n; i++) {
      const light = rand() < 0.5;
      ctx.fillStyle = light ? `rgba(255,250,235,${rr(0.04, 0.14)})` : `rgba(30,22,12,${rr(0.04, 0.16)})`;
      const s = rr(1, 2.4);
      ctx.fillRect(r.x + rand() * r.w, r.y + rand() * r.h, s, rand() < 0.4 ? s * 2.5 : s);
    }
  });
}
function fibres(ctx, r, n, col, a) {
  inRect(ctx, r, () => {
    ctx.lineWidth = 0.8;
    for (let i = 0; i < n; i++) {
      const x = r.x + rand() * r.w, y = r.y + rand() * r.h, an = rand() * 6.283, l = rr(3, 9);
      ctx.strokeStyle = rgba(col, rr(a * 0.5, a));
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); ctx.stroke();
    }
  });
}
function blobPath(ctx, cx, cy, rx, ry, k) {
  const n = 24, ph = rand() * 6.28;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 6.283;
    const rad = (1 + 0.22 * Math.sin(a * 3 + ph) + 0.12 * Math.sin(a * 5 + ph * 2) + rr(-0.05, 0.05)) * k;
    const px = cx + Math.cos(a) * rx * rad, py = cy + Math.sin(a) * ry * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
// water tide mark: wash, dark rim, a paler second ring
function tide(ctx, r, cx, cy, rx, ry, col, str = 1) {
  inRect(ctx, r, () => {
    blobPath(ctx, cx, cy, rx, ry, 1); ctx.fillStyle = rgba(col, 0.2 * str); ctx.fill();
    ctx.lineWidth = 1.8; ctx.strokeStyle = rgba([col[0] * 0.6, col[1] * 0.55, col[2] * 0.5], 0.5 * str); ctx.stroke();
    blobPath(ctx, cx, cy, rx, ry, 0.72); ctx.lineWidth = 1; ctx.strokeStyle = rgba(col, 0.28 * str); ctx.stroke();
  });
}
function flakes(ctx, r, n, card, maxs) {
  inRect(ctx, r, () => {
    for (let i = 0; i < n; i++) {
      const cx = r.x + rand() * r.w, cy = r.y + rand() * r.h, s = rr(1.5, maxs), k = (rand() * 4 + 4) | 0;
      ctx.beginPath();
      for (let j = 0; j < k; j++) {
        const a = (j / k) * 6.283 + rand() * 0.5, rad = s * rr(0.5, 1.2);
        const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad * 0.8;
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fillStyle = rgba(card, rr(0.3, 0.7)); ctx.fill();
      ctx.strokeStyle = "rgba(40,30,18,0.18)"; ctx.lineWidth = 0.6; ctx.stroke();
    }
    // cracked print
    ctx.lineWidth = 0.7;
    for (let i = 0; i < n * 0.5; i++) {
      let x = r.x + rand() * r.w, y = r.y + rand() * r.h;
      ctx.strokeStyle = "rgba(40,30,20,0.25)"; ctx.beginPath(); ctx.moveTo(x, y);
      for (let j = 0; j < 4; j++) { x += rr(-7, 7); y += rr(-5, 5); ctx.lineTo(x, y); }
      ctx.stroke();
    }
  });
}
function scuffs(ctx, r, n, col, a, len) {
  inRect(ctx, r, () => {
    for (let i = 0; i < n; i++) {
      const x = r.x + rand() * r.w, y = r.y + rand() * r.h, l = rr(len * 0.3, len), an = rr(-0.5, 0.5);
      ctx.strokeStyle = rgba(col, rr(a * 0.4, a)); ctx.lineWidth = rr(0.6, 1.8);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l * 0.4); ctx.stroke();
    }
  });
}
function vgrad(ctx, r, stops) {
  inRect(ctx, r, () => {
    const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    for (const [p, c] of stops) g.addColorStop(p, c);
    ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
  });
}

const TEAL = [58, 138, 132], TEAL_D = [26, 84, 84], CREAM = [226, 214, 182], CARD = [176, 160, 128];

// the printed outside of a box wall
function printBand(ctx, r, kind) {
  // base: print colour, sun-faded to pale at the top
  fillR(ctx, r, rgba(TEAL, 1));
  vgrad(ctx, r, [[0, "rgba(190,205,190,0.45)"], [0.5, "rgba(190,205,190,0.12)"], [1, "rgba(30,40,30,0.25)"]]);
  inRect(ctx, r, () => {
    // wave stripes
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = `rgba(150,205,195,${0.5 - k * 0.12})`; ctx.lineWidth = 5;
      ctx.beginPath();
      for (let x = 0; x <= r.w; x += 6) {
        const y = r.y + 58 + k * 8 + Math.sin(x * 0.045 + k) * 4;
        if (x === 0) ctx.moveTo(r.x + x, y); else ctx.lineTo(r.x + x, y);
      }
      ctx.stroke();
    }
    // cream label panel
    const lx = r.x + (kind === "lid" ? 120 : 150), lw = kind === "lid" ? 290 : 220;
    ctx.fillStyle = rgba(CREAM, 0.93); ctx.fillRect(lx, r.y + 10, lw, 44);
    ctx.strokeStyle = rgba(TEAL_D, 0.9); ctx.lineWidth = 2; ctx.strokeRect(lx + 3, r.y + 13, lw - 6, 38);
    ctx.fillStyle = rgba(TEAL_D, 0.95);
    if (kind === "lid") {
      ctx.font = "bold 30px sans-serif"; ctx.fillText("CLINGFILM", lx + 14, r.y + 39);
      ctx.font = "bold 9px sans-serif"; ctx.fillText("KITCHEN WRAP  30 m x 300 mm", lx + 18, r.y + 49);
      ctx.font = "bold 10px sans-serif"; ctx.fillText("FRESH", r.x + 28, r.y + 30);
      ctx.fillText("SEAL", r.x + 28, r.y + 42);
      ctx.font = "bold 12px sans-serif"; ctx.fillText("TEAR ▶", r.x + 430, r.y + 36);
    } else if (kind === "front") {
      ctx.font = "bold 18px sans-serif"; ctx.fillText("CLINGFILM", lx + 12, r.y + 31);
      ctx.font = "9px sans-serif"; ctx.fillText("30 m x 300 mm", lx + 14, r.y + 45);
      ctx.fillText("clear fresh wrap", lx + 110, r.y + 45);
    } else {
      ctx.font = "bold 12px sans-serif"; ctx.fillText("CLINGFILM", lx + 12, r.y + 26);
      ctx.font = "8px sans-serif"; ctx.fillText("keep in a cool dry place", lx + 12, r.y + 38);
      for (let i = 0; i < 44; i++) ctx.fillRect(lx + 12 + i * 4, r.y + 41, (i % 3) + 1, 9);
    }
    // little roll icon
    ctx.fillStyle = rgba(CREAM, 0.9); ctx.beginPath(); ctx.arc(r.x + 70, r.y + 32, 18, 0, 6.28); ctx.fill();
    ctx.fillStyle = rgba(TEAL, 1); ctx.beginPath(); ctx.arc(r.x + 70, r.y + 32, 7, 0, 6.28); ctx.fill();
  });
}

function wearOuter(ctx, r, o = {}) {
  // 1 fade + dirt gradient, broad blotches
  vgrad(ctx, r, [[0, "rgba(235,228,205,0.18)"], [0.35, "rgba(235,228,205,0)"], [0.8, "rgba(50,38,22,0.14)"], [1, "rgba(35,26,14,0.5)"]]);
  blotches(ctx, r, 22, [235, 228, 205], 12, 45, 0.08, 0.2);
  blotches(ctx, r, 22, [55, 45, 28], 10, 40, 0.07, 0.2);
  // 7 print flaking + cracks over all the face
  flakes(ctx, r, o.flakes || 90, CARD, 7);
  // 3 dirt in the creases and at ends
  blotches(ctx, r, 10, [40, 30, 18], 6, 18, 0.15, 0.35);
  // 5 stains
  if (o.tides) for (const t of o.tides) tide(ctx, r, t[0], t[1], t[2], t[3], t[4] || [120, 84, 44], t[5] || 1);
  // 6 scuffs, pale card corners
  scuffs(ctx, r, 60, [240, 235, 215], 0.3, 40);
  scuffs(ctx, r, 40, [30, 22, 12], 0.3, 30);
  // 2 grain
  grain(ctx, r, 0.07); fibres(ctx, r, 90, [30, 24, 14], 0.22);
}

function paintAtlas() {
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#6b6252"; ctx.fillRect(0, 0, S, S);

  // FRONT wall. A rim band (light card edge) along the top 3 px.
  printBand(ctx, R.front, "front");
  wearOuter(ctx, R.front, { tides: [[430, 52, 70, 34, [110, 80, 44]], [470, 20, 50, 26, [120, 90, 50], 0.8], [140, 74, 80, 14, [70, 55, 30], 0.7]] });
  fillR(ctx, { x: 0, y: 0, w: 512, h: 3 }, "#b7a98a");
  grain(ctx, { x: 0, y: 0, w: 512, h: 3 }, 0.4);

  printBand(ctx, R.back, "back");
  wearOuter(ctx, R.back, { tides: [[60, 40, 60, 34, [110, 80, 44]], [250, 60, 90, 16, [80, 62, 36], 0.8]], flakes: 110 });
  fillR(ctx, { x: 0, y: 84, w: 512, h: 3 }, "#b7a98a");
  grain(ctx, { x: 0, y: 84, w: 512, h: 3 }, 0.4);

  // INNER walls and floor: dark, grimy card, pale film residue streaks
  fillR(ctx, R.inner, rgba([118, 104, 82], 1));
  vgrad(ctx, R.inner, [[0, "rgba(190,175,145,0.4)"], [0.3, "rgba(120,105,80,0)"], [1, "rgba(15,10,5,0.75)"]]);
  blotches(ctx, R.inner, 30, [30, 22, 12], 10, 35, 0.15, 0.4);
  blotches(ctx, R.inner, 16, [150, 130, 95], 10, 30, 0.1, 0.22);
  tide(ctx, R.inner, 90, 40, 70, 26, [90, 60, 30], 1.3);
  tide(ctx, R.inner, 360, 50, 80, 24, [80, 58, 30], 1.2);
  scuffs(ctx, R.inner, 40, [210, 215, 205], 0.25, 50);
  grain(ctx, R.inner, 0.07); fibres(ctx, R.inner, 100, [20, 14, 8], 0.3);

  // LID outside (viewed from behind when open: drawn plain, UV is reversed)
  printBand(ctx, R.lidOut, "lid");
  wearOuter(ctx, R.lidOut, { tides: [[330, 50, 90, 30, [120, 88, 46]], [140, 25, 60, 22, [120, 90, 50], 0.8]], flakes: 130 });

  // LID inside: plain pale card, faded instruction, dirt
  fillR(ctx, R.lidIn, rgba([206, 198, 178], 1));
  inRect(ctx, R.lidIn, () => {
    ctx.fillStyle = "rgba(40,90,85,0.5)"; ctx.font = "bold 14px sans-serif";
    ctx.fillText("PULL FILM OVER THE CUTTING EDGE AND TEAR", 20, 360);
    ctx.font = "bold 11px sans-serif"; ctx.fillText("PRESS LID SHUT TO KEEP THE ROLL FRESH", 20, 376);
    ctx.fillStyle = "rgba(80,110,105,0.4)";
    ctx.beginPath(); ctx.moveTo(380, 352); ctx.lineTo(410, 366); ctx.lineTo(380, 380); ctx.closePath(); ctx.fill();
    ctx.fillRect(330, 362, 52, 8);
  });
  vgrad(ctx, R.lidIn, [[0, "rgba(235,228,205,0.2)"], [0.6, "rgba(60,45,25,0.05)"], [1, "rgba(40,30,15,0.35)"]]);
  blotches(ctx, R.lidIn, 26, [60, 48, 30], 10, 38, 0.08, 0.22);
  blotches(ctx, R.lidIn, 16, [240, 232, 210], 10, 35, 0.1, 0.2);
  tide(ctx, R.lidIn, 120, 392, 90, 20, [120, 88, 48], 0.9);
  tide(ctx, R.lidIn, 420, 372, 70, 30, [110, 80, 44], 1.1);
  flakes(ctx, R.lidIn, 30, [150, 136, 108], 5);
  scuffs(ctx, R.lidIn, 50, [250, 245, 225], 0.3, 40);
  grain(ctx, R.lidIn, 0.06); fibres(ctx, R.lidIn, 90, [30, 24, 14], 0.22);

  // torn edges on the lid halves (alpha cutouts), A ends before the gap, B starts after it
  const bA = (v) => 260 + 47 * v;                // v: 0 far edge .. 1 hinge
  const bB = (v) => (v > 0.5 ? 341 - (v - 0.5) * 2 * 8 : 372 - v * 2 * 31);
  for (const r of [R.lidOut, R.lidIn]) {
    const rev = r === R.lidOut;
    for (let row = 0; row < r.h; row++) {
      const v = 1 - row / r.h;
      let a = bA(v) - rr(0, 9), b = bB(v) + rr(0, 9);
      if (rev) { const t = 512 - b; b = 512 - a; a = t; }
      ctx.clearRect(r.x + a, r.y + row, b - a, 1);
    }
  }

  // END caps
  for (const [r, crushed] of [[R.endA, false], [R.endB, true]]) {
    fillR(ctx, r, rgba(TEAL, 1));
    vgrad(ctx, r, [[0, "rgba(190,205,190,0.4)"], [1, "rgba(30,40,30,0.3)"]]);
    inRect(ctx, r, () => {
      ctx.fillStyle = rgba(CREAM, 0.92); ctx.beginPath(); ctx.arc(r.x + 40, r.y + 38, 26, 0, 6.28); ctx.fill();
      ctx.fillStyle = rgba(TEAL_D, 0.9); ctx.font = "bold 10px sans-serif"; ctx.fillText("CLING", r.x + 23, r.y + 37);
      ctx.fillText("FILM", r.x + 27, r.y + 48);
    });
    wearOuter(ctx, r, { flakes: 22, tides: crushed ? [[40, 55, 40, 30, [110, 78, 40], 1.3]] : [[30, 60, 35, 20, [110, 80, 44]]] });
    if (crushed) {
      inRect(ctx, r, () => {
        ctx.strokeStyle = "rgba(25,18,10,0.6)"; ctx.lineWidth = 1.6;
        for (const [x1, y1, x2, y2] of [[0, 0, 40, 36], [80, 0, 40, 36], [0, 80, 40, 36], [80, 80, 40, 36]]) {
          ctx.beginPath(); ctx.moveTo(r.x + x1, r.y + y1); ctx.lineTo(r.x + x2, r.y + y2); ctx.stroke();
        }
      });
      blotches(ctx, r, 6, [20, 14, 8], 8, 16, 0.25, 0.45);
    }
  }
  fillR(ctx, R.endIn, rgba([108, 94, 72], 1));
  vgrad(ctx, R.endIn, [[0, "rgba(180,165,135,0.3)"], [1, "rgba(10,6,3,0.7)"]]);
  blotches(ctx, R.endIn, 8, [25, 18, 10], 8, 22, 0.2, 0.4);
  tide(ctx, R.endIn, 40, 50, 30, 22, [85, 60, 30], 1.2);
  grain(ctx, R.endIn, 0.14); fibres(ctx, R.endIn, 30, [20, 14, 8], 0.3);

  // CUTTING STRIP on the lid's folded lip: card above, steel with teeth below, rust from the teeth
  fillR(ctx, R.strip, rgba([200, 190, 168], 1));
  const st = R.strip;
  inRect(ctx, st, () => {
    const g = ctx.createLinearGradient(0, st.y + 6, 0, st.y + 22);
    g.addColorStop(0, "#9b9a92"); g.addColorStop(0.5, "#7f7d76"); g.addColorStop(1, "#6a5a48");
    ctx.fillStyle = g; ctx.fillRect(st.x, st.y + 6, st.w, 16);
    ctx.fillStyle = "rgba(25,20,15,0.5)"; ctx.fillRect(st.x, st.y + 5, st.w, 1.5);
  });
  blotches(ctx, { x: st.x, y: st.y + 8, w: st.w, h: 14 }, 60, [140, 70, 28], 4, 11, 0.35, 0.75);
  blotches(ctx, { x: st.x, y: st.y + 12, w: st.w, h: 10 }, 50, [90, 42, 18], 3, 9, 0.4, 0.8);
  blotches(ctx, { x: st.x, y: st.y + 6, w: st.w, h: 8 }, 24, [200, 205, 195], 3, 8, 0.2, 0.4);
  grain(ctx, st, 0.35);
  scuffs(ctx, { x: st.x, y: st.y + 6, w: st.w, h: 14 }, 25, [220, 225, 215], 0.4, 14);
  // card above: dirt
  blotches(ctx, { x: st.x, y: st.y, w: st.w, h: 6 }, 14, [60, 45, 25], 4, 9, 0.2, 0.4);
  // teeth: cut triangular notches along the bottom edge, some worn and missing
  for (let x = 0; x < st.w; x += 5) {
    ctx.save(); ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath(); ctx.moveTo(st.x + x, st.y + 22.5); ctx.lineTo(st.x + x + 5, st.y + 22.5);
    ctx.lineTo(st.x + x + 2.5 + (rand() < 0.15 ? 0 : 0), st.y + (rand() < 0.2 ? 19 : 16.5)); ctx.closePath(); ctx.fill(); ctx.restore();
  }

  // ROLL: milky nearly-spent film over the brown tube
  const rl = R.roll;
  fillR(ctx, rl, rgba([160, 164, 152], 1));
  vgrad(ctx, rl, [[0, "rgba(235,238,230,0.35)"], [0.5, "rgba(190,195,185,0.1)"], [1, "rgba(60,48,30,0.5)"]]);
  inRect(ctx, rl, () => {
    ctx.fillStyle = "rgba(150,115,70,0.3)"; ctx.fillRect(rl.x, rl.y + 20, rl.w, 24);   // tube showing through
    for (let i = 0; i < 40; i++) {
      const y = rl.y + rand() * rl.h; ctx.strokeStyle = rand() < 0.5 ? "rgba(255,255,255,0.35)" : "rgba(60,55,40,0.35)";
      ctx.lineWidth = rr(0.6, 1.4); ctx.beginPath(); ctx.moveTo(rl.x, y); ctx.lineTo(rl.x + rl.w, y + rr(-2, 2)); ctx.stroke();
    }
  });
  blotches(ctx, rl, 14, [70, 55, 35], 6, 18, 0.15, 0.35);
  blotches(ctx, rl, 8, [235, 240, 232], 5, 14, 0.15, 0.3);
  tide(ctx, rl, 100, 40, 30, 14, [110, 80, 44], 1.2);
  scuffs(ctx, rl, 20, [250, 250, 245], 0.3, 20);
  grain(ctx, rl, 0.08); fibres(ctx, rl, 30, [30, 24, 14], 0.3);

  // TAIL: crumpled milky film, ragged edges as cutouts
  const tl = R.tail;
  fillR(ctx, tl, rgba([142, 154, 144], 1));
  vgrad(ctx, tl, [[0, "rgba(225,232,222,0.3)"], [0.5, "rgba(200,205,190,0)"], [1, "rgba(60,50,32,0.45)"]]);
  blotches(ctx, tl, 14, [95, 85, 60], 5, 16, 0.15, 0.35);
  blotches(ctx, tl, 10, [165, 190, 175], 5, 16, 0.12, 0.25);
  tide(ctx, tl, 40, 40, 22, 14, [120, 95, 55], 1.2);
  tide(ctx, tl, 100, 18, 14, 9, [120, 95, 55], 1.1);
  inRect(ctx, tl, () => {
    for (let i = 0; i < 46; i++) {   // crinkle creases at every angle
      const x = tl.x + rand() * tl.w, y = tl.y + rand() * tl.h, an = rand() * 6.283, l = rr(5, 15);
      ctx.strokeStyle = rand() < 0.5 ? "rgba(235,240,232,0.45)" : "rgba(40,38,28,0.55)";
      ctx.lineWidth = rr(0.8, 1.6); ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(an) * l * 0.5 + rr(-2, 2), y + Math.sin(an) * l * 0.5); ctx.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); ctx.stroke();
    }
  });
  scuffs(ctx, tl, 14, [255, 255, 250], 0.3, 20);
  grain(ctx, tl, 0.08); fibres(ctx, tl, 30, [30, 24, 14], 0.3);
  // ragged torn edges: left, right and the free end
  for (let row = 0; row < tl.h; row++) {
    const a = rand() * 9 * (row % 7 < 3 ? 1.6 : 0.6), b = rand() * 9 * (row % 5 < 2 ? 1.6 : 0.5);
    ctx.clearRect(tl.x, tl.y + row, a, 1); ctx.clearRect(tl.x + tl.w - b, tl.y + row, b, 1);
  }
  for (let col = 0; col < tl.w; col++) {
    const h = 2 + rand() * 12 * (0.5 + 0.5 * Math.sin(col * 0.2) * Math.sin(col * 0.2)) + (col > 90 ? 6 : 0);
    ctx.clearRect(tl.x + col, tl.y + tl.h - h, 1, h);
  }
  return cv;
}

export default function make() {
  const tex = new THREE.CanvasTexture(paintAtlas());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const P = [], U = [], C = [], N = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const uv = (r, u, v) => [(r.x + u * r.w) / S, 1 - (r.y + v * r.h) / S];
  function tri(a, b, c, ua, ub, uc, w = [0, 0, 0], nrm) {
    let n = nrm;
    if (!n) {
      const cr = cross(sub(b, a), sub(c, a)); const l = Math.hypot(cr[0], cr[1], cr[2]) || 1;
      const f = [cr[0] / l, cr[1] / l, cr[2] / l]; n = [f, f, f];
    }
    [a, b, c].forEach((p, i) => { P.push(...p); N.push(...n[i]); C.push(w[i], 0, 0); });
    U.push(...ua, ...ub, ...uc);
  }
  function quad(a, b, c, d, ua, ub, uc, ud, w = [0, 0, 0, 0]) {
    tri(a, b, c, ua, ub, uc, [w[0], w[1], w[2]]);
    tri(a, c, d, ua, uc, ud, [w[0], w[2], w[3]]);
  }

  // ---- the box ----
  const T = 0.0015, L = 0.15, H = 0.05, W = 0.025;
  const sec = [
    { FT: [-L, H, W], FB: [-L, 0, W], BB: [-L, 0, -W], BT: [-L, H, -W] },
    { FT: [0.07, 0.0462, 0.0245], FB: [0.07, 0, W], BB: [0.07, 0, -W], BT: [0.07, 0.0468, -0.0245] },
    { FT: [0.127, 0.035, 0.0205], FB: [L, 0, W], BB: [L, 0, -W], BT: [0.133, 0.03, -0.0175] },   // crushed end
  ];
  const capC = [0.139, 0.016, 0.002];
  const ux = (x) => (x + L) / (2 * L);
  const vy = (y) => 0.05 + Math.min(1, Math.max(0, 1 - y / H)) * 0.95;
  const inn = (p, i) => {
    let [x, y, z] = p; z = z > 0 ? z - T : z + T; if (y < T * 0.5) y = T;
    if (i === 0) x += T; if (i === 2) x -= T; return [x, y, z];
  };

  for (let i = 0; i < 2; i++) {
    const a = sec[i], b = sec[i + 1];
    // outer front, back, bottom
    quad(a.FT, a.FB, b.FB, b.FT, uv(R.front, ux(a.FT[0]), vy(a.FT[1])), uv(R.front, ux(a.FB[0]), vy(0)), uv(R.front, ux(b.FB[0]), vy(0)), uv(R.front, ux(b.FT[0]), vy(b.FT[1])));
    quad(a.BT, a.BB, b.BB, b.BT, uv(R.back, 1 - ux(a.BT[0]), vy(a.BT[1])), uv(R.back, 1 - ux(a.BB[0]), vy(0)), uv(R.back, 1 - ux(b.BB[0]), vy(0)), uv(R.back, 1 - ux(b.BT[0]), vy(b.BT[1])));
    quad(a.FB, a.BB, b.BB, b.FB, uv(R.inner, ux(a.FB[0]), 0.1), uv(R.inner, ux(a.BB[0]), 0.9), uv(R.inner, ux(b.BB[0]), 0.9), uv(R.inner, ux(b.FB[0]), 0.1));
    // inner faces
    const ia = {}, ib = {};
    for (const k of ["FT", "FB", "BB", "BT"]) { ia[k] = inn(a[k], i); ib[k] = inn(b[k], i + 1); }
    quad(ia.FT, ia.FB, ib.FB, ib.FT, uv(R.inner, ux(a.FT[0]), 0), uv(R.inner, ux(a.FB[0]), 1), uv(R.inner, ux(b.FB[0]), 1), uv(R.inner, ux(b.FT[0]), 0));
    quad(ia.BT, ia.BB, ib.BB, ib.BT, uv(R.inner, 1 - ux(a.BT[0]), 0), uv(R.inner, 1 - ux(a.BB[0]), 1), uv(R.inner, 1 - ux(b.BB[0]), 1), uv(R.inner, 1 - ux(b.BT[0]), 0));
    quad(ia.FB, ia.BB, ib.BB, ib.FB, uv(R.inner, ux(a.FB[0]), 0.45), uv(R.inner, ux(a.BB[0]), 0.95), uv(R.inner, ux(b.BB[0]), 0.95), uv(R.inner, ux(b.FB[0]), 0.45));
    // rim: the card's thickness along the open top edge
    quad(a.FT, b.FT, ib.FT, ia.FT, uv(R.front, ux(a.FT[0]), 0.01), uv(R.front, ux(b.FT[0]), 0.01), uv(R.front, ux(b.FT[0]), 0.03), uv(R.front, ux(a.FT[0]), 0.03));
    quad(a.BT, b.BT, ib.BT, ia.BT, uv(R.back, 1 - ux(a.BT[0]), 0.01), uv(R.back, 1 - ux(b.BT[0]), 0.01), uv(R.back, 1 - ux(b.BT[0]), 0.03), uv(R.back, 1 - ux(a.BT[0]), 0.03));
  }
  // intact end, outside and in
  {
    const s = sec[0], e = (r, p) => uv(r, (p[2] + W) / (2 * W), p[1] / H);
    const ev = (r, p) => uv(r, 1 - (p[2] + W) / (2 * W), 1 - p[1] / H);
    quad(s.FT, s.FB, s.BB, s.BT, ev(R.endA, s.FT), ev(R.endA, s.FB), ev(R.endA, s.BB), ev(R.endA, s.BT));
    const i0 = ["FT", "FB", "BB", "BT"].map((k) => inn(s[k], 0));
    quad(i0[0], i0[1], i0[2], i0[3], ev(R.endIn, s.FT), ev(R.endIn, s.FB), ev(R.endIn, s.BB), ev(R.endIn, s.BT));
  }
  // crushed end: a fan of four flat facets round a pushed-in point
  {
    const s = sec[2];
    const uvc = { FT: [0, 0], FB: [0, 1], BB: [1, 1], BT: [1, 0] };
    const ring = ["FT", "FB", "BB", "BT"];
    for (let k = 0; k < 4; k++) {
      const p = ring[k], q = ring[(k + 1) % 4];
      tri(capC, s[p], s[q], uv(R.endB, 0.5, 0.5), uv(R.endB, ...uvc[p]), uv(R.endB, ...uvc[q]));
      const ci = [capC[0] - T, capC[1], capC[2]];
      tri(ci, inn(s[p], 2), inn(s[q], 2), uv(R.endIn, 0.5, 0.5), uv(R.endIn, ...uvc[p]), uv(R.endIn, ...uvc[q]));
    }
  }

  // ---- the lid, hinged along the back top edge, torn in two ----
  const hingeY = H, hingeZ = -W;
  const dir = (deg) => { const t = (deg * Math.PI) / 180; return [0, Math.sin(t), Math.cos(t)]; };
  const nin = (deg) => { const t = (deg * Math.PI) / 180; return [0, -Math.cos(t), Math.sin(t)]; };
  const at = (x, base, d, len) => [x, base[1] + d[1] * len, base[2] + d[2] * len];
  const hb = [0, hingeY, hingeZ];
  const lu = (x) => (x + L) / (2 * L);
  const lidUVin = (x, v) => uv(R.lidIn, lu(x), v);
  const lidUVout = (x, v) => uv(R.lidOut, 1 - lu(x), v);
  // half A: stands open about 105 degrees
  {
    const th = 105, d = dir(th), n = nin(th), len = 0.05;
    const h0 = [-L, hingeY, hingeZ], h1 = [0.03, hingeY, hingeZ];
    const f0 = at(-L, hb, d, len), f1 = at(0.002, hb, d, len);
    quad(h0, h1, f1, f0, lidUVin(-L, 1), lidUVin(0.03, 1), lidUVin(0.002, 0), lidUVin(-L, 0), [0, 0, 0.2, 0.2]);
    const o = 0.0013, off = (p) => [p[0], p[1] - n[1] * o, p[2] - n[2] * o];
    quad(off(h0), off(h1), off(f1), off(f0), lidUVout(-L, 1), lidUVout(0.03, 1), lidUVout(0.002, 0), lidUVout(-L, 0), [0, 0, 0.2, 0.2]);
    // folded lip with the cutting strip
    const lip = 0.0145;
    const q0 = [f0[0], f0[1] + n[1] * lip, f0[2] + n[2] * lip], q1 = [f1[0], f1[1] + n[1] * lip, f1[2] + n[2] * lip];
    quad(f0, f1, q1, q0, uv(R.strip, lu(-L), 0), uv(R.strip, lu(0.002), 0), uv(R.strip, lu(0.002), 1), uv(R.strip, lu(-L), 1), [0.2, 0.2, 0.25, 0.25]);
  }
  // half B: torn loose, flopped back and down over the back wall, with a crease
  {
    const d1 = dir(205), d2 = dir(250);
    const b0 = [0.045, hingeY, hingeZ], b1 = [L, hingeY, hingeZ];
    const m0 = at(0.052, b0, d1, 0.026), m1 = at(L, b1, d1, 0.026);
    const g0 = at(0.07, m0, d2, 0.024), g1 = at(L, m1, d2, 0.02);
    quad(b0, b1, m1, m0, lidUVin(0.045, 1), lidUVin(L, 1), lidUVin(L, 0.5), lidUVin(0.052, 0.5), [0, 0, 0.18, 0.18]);
    quad(m0, m1, g1, g0, lidUVin(0.052, 0.5), lidUVin(L, 0.5), lidUVin(L, 0), lidUVin(0.07, 0), [0.18, 0.18, 0.4, 0.4]);
  }

  // ---- the roll: top half of a short tube, smooth-lit, nearly used up ----
  {
    const r = 0.0155, cy = T + r, x0 = -L + 0.004, x1 = 0.128, seg = 4;
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI, a1 = ((k + 1) / seg) * Math.PI;
      const p = (x, a) => [x, cy + r * Math.sin(a), r * Math.cos(a)];
      const nn = (a) => [0, Math.sin(a), Math.cos(a)];
      const v0 = k / seg, v1 = (k + 1) / seg;
      tri(p(x0, a0), p(x1, a0), p(x1, a1), uv(R.roll, 0, v0), uv(R.roll, 1, v0), uv(R.roll, 1, v1), [0, 0, 0], [nn(a0), nn(a0), nn(a1)]);
      tri(p(x0, a0), p(x1, a1), p(x0, a1), uv(R.roll, 0, v0), uv(R.roll, 1, v1), uv(R.roll, 0, v1), [0, 0, 0], [nn(a0), nn(a1), nn(a1)]);
    }
  }

  // ---- the tail: a short wrinkled strip of film from the roll, over the front rim, hanging ----
  {
    const path = [[0.0335, 0.004], [0.0455, 0.019], [0.0525, 0.0262], [0.0395, 0.0345], [0.0225, 0.038], [0.0115, 0.0335]];
    const wmask = [0, 0.1, 0.3, 0.6, 0.85, 1];
    const cx = [-0.13, -0.103, -0.076];
    const zig = [[0, 0.0015, 0], [0.002, -0.003, 0.0015], [0, 0.0035, -0.001], [-0.0015, -0.0035, 0.002], [0.001, 0.004, -0.002], [0, -0.003, 0.0015]];
    const dx = [[0, 0.004, 0], [-0.003, 0.002, 0.003], [0.004, 0, -0.003], [0, -0.004, 0.002], [0.003, 0.003, -0.004], [-0.002, 0, 0.004]];
    const rows = path.map((p, i) => cx.map((x, j) => [x + dx[i][j], p[0] + (j === 1 ? 0.0018 : 0), p[1] + zig[i][j]]));
    for (let i = 0; i < path.length - 1; i++) {
      for (let j = 0; j < 2; j++) {
        const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j + 1], d = rows[i + 1][j];
        const t = R.tail, vv = (k) => k / (path.length - 1);
        quad(a, b, c, d, uv(t, j / 2, vv(i)), uv(t, (j + 1) / 2, vv(i)), uv(t, (j + 1) / 2, vv(i + 1)), uv(t, j / 2, vv(i + 1)), [wmask[i], wmask[i], wmask[i + 1], wmask[i + 1]]);
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));   // wind mask in red, material ignores it

  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.85, metalness: 0.0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = "plastic-wrap-roll";
  const grp = new THREE.Group();
  grp.name = "plastic-wrap-roll";
  grp.add(mesh);
  return grp;
}
