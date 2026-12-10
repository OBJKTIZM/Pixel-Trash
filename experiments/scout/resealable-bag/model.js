import * as THREE from "three";

// Resealable bag, lying flat, zip half open, one corner torn off.
// 180 wide (X) by 200 long (Z), zip at the far (-Z) end. Two film layers, one mesh, one texture.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 512, H = 512;
const BW = 180, BL = 200;                       // bag size in mm (t across, s down from the zip end)
const FRONT = { y0: 0, h: 352 }, BACK = { y0: 352, h: 160 };

function makeTextures() {
  const R = rng(20261210);
  const rr = (a, b) => a + (b - a) * R();
  const mk = () => { const e = document.createElement("canvas"); e.width = W; e.height = H; return e; };
  const cC = mk(), cA = mk(), cH = mk();
  const c = cC.getContext("2d"), a = cA.getContext("2d"), h = cH.getContext("2d", { willReadFrequently: true });
  c.fillStyle = "rgb(204,213,208)"; c.fillRect(0, 0, W, H);
  a.fillStyle = "rgb(80,80,80)"; a.fillRect(0, 0, W, H);
  h.fillStyle = "rgb(128,128,128)"; h.fillRect(0, 0, W, H);

  const rgba = (v, w) => `rgba(${v[0] | 0},${v[1] | 0},${v[2] | 0},${w})`;
  const gray = (g) => [g * 255, g * 255, g * 255];

  function setBand(b) {
    for (const x of [c, a, h]) {
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath(); x.rect(0, b.y0, W, b.h); x.clip();
      x.setTransform(W / BW, 0, 0, b.h / BL, 0, b.y0);
    }
  }
  function endBand() { for (const x of [c, a, h]) x.restore(); }

  // targets: colour (col, cw), alpha (at, aw), height (hv 0..255, hw)
  function targets(o) {
    return [
      [c, o.col, o.cw || 0],
      [a, o.at == null ? null : gray(o.at), o.aw || 0],
      [h, o.hv == null ? null : [o.hv, o.hv, o.hv], o.hw || 0],
    ];
  }
  function blob(t, s, r, o = {}) {
    const hard = o.hard || 0;
    for (const [ctx, v, w] of targets(o)) {
      if (!v || w <= 0) continue;
      ctx.save(); ctx.translate(t, s); ctx.rotate(o.ang || 0); ctx.scale(1, o.asp || 1);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, rgba(v, w)); g.addColorStop(hard, rgba(v, w)); g.addColorStop(1, rgba(v, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.restore();
    }
  }
  function seg(t0, s0, t1, s1, wid, o = {}) {
    for (const [ctx, v, w] of targets(o)) {
      if (!v || w <= 0) continue;
      ctx.strokeStyle = rgba(v, w); ctx.lineWidth = wid; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(t0, s0); ctx.lineTo(t1, s1); ctx.stroke();
    }
  }
  function rect(t, s, w_, h_, o = {}) {
    for (const [ctx, v, w] of targets(o)) {
      if (!v || w <= 0) continue;
      ctx.fillStyle = rgba(v, w); ctx.fillRect(t, s, w_, h_);
    }
  }
  function ring(t, s, r, wid, o = {}) {
    for (const [ctx, v, w] of targets(o)) {
      if (!v || w <= 0) continue;
      ctx.strokeStyle = rgba(v, w); ctx.lineWidth = wid;
      ctx.beginPath(); ctx.arc(t, s, r, 0, 7); ctx.stroke();
    }
  }
  function poly(pts, o = {}) {
    for (const [ctx, v, w] of targets(o)) {
      if (!v || w <= 0) continue;
      ctx.fillStyle = rgba(v, w); ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill();
    }
  }
  function text(str, t, s, size, o = {}) {
    for (const [ctx, v, w] of targets(o)) {
      if (!v || w <= 0) continue;
      ctx.fillStyle = rgba(v, w); ctx.font = `bold ${size}px Arial, Helvetica, sans-serif`;
      ctx.textBaseline = "alphabetic"; ctx.fillText(str, t, s);
    }
  }

  const FILM = [206, 214, 210], LIGHT = [238, 242, 238], DIRT = [112, 98, 74];
  const BLUE = [112, 160, 196], OCHRE = [206, 182, 104];

  function paintBand(b, front) {
    setBand(b);

    // 1. base: faded, paler in the sun (top left), darker low down, broad soft blotches
    blob(30, 25, 100, { col: LIGHT, cw: 0.3, at: 0.46, aw: 0.25 });
    blob(95, 214, 120, { asp: 0.45, col: [122, 108, 80], cw: 0.4, at: 0.55, aw: 0.35 });
    for (let i = 0; i < 18; i++) {
      const t = rr(0, BW), s = rr(0, BL), r = rr(20, 58);
      const dirty = R() < 0.4 + (s > 120 ? 0.25 : 0) - (s < 60 ? 0.2 : 0);
      blob(t, s, r, dirty
        ? { ang: rr(0, 3), asp: rr(0.4, 1), col: [rr(138, 176), rr(124, 156), rr(88, 116)], cw: 0.4, at: 0.52, aw: 0.3 }
        : { ang: rr(0, 3), asp: rr(0.4, 1), col: [rr(226, 244), rr(232, 246), rr(226, 242)], cw: 0.3, at: 0.46, aw: 0.25 });
    }
    // faint green-white fog patches (the film's own tint)
    for (let i = 0; i < 7; i++) blob(rr(0, BW), rr(0, BL), rr(18, 40), { col: R() < 0.6 ? [176, 210, 192] : [208, 196, 142], cw: 0.34, at: 0.46, aw: 0.2 });

    // 2. fine grain: specks and fibres, 1 to 4 px
    for (let i = 0; i < 2600; i++) {
      const t = rr(0, BW), s = rr(0, BL), sz = rr(0.35, 1.3), light = R() < 0.5;
      const v = light ? [rr(226, 250), rr(230, 250), rr(224, 246)] : [rr(92, 150), rr(90, 140), rr(78, 118)];
      c.globalAlpha = 0.55; c.fillStyle = rgba(v, 1); c.fillRect(t, s, sz, sz * rr(0.5, 2));
      a.globalAlpha = 0.6; a.fillStyle = `rgb(${(light ? 0.5 : 0.62) * 255},${(light ? 0.5 : 0.62) * 255},${(light ? 0.5 : 0.62) * 255})`; a.fillRect(t, s, sz, sz);
      c.globalAlpha = 1; a.globalAlpha = 1;
    }
    for (let i = 0; i < 160; i++) {
      const t = rr(0, BW), s = rr(0, BL), an = rr(0, 6.28), l = rr(1, 4);
      seg(t, s, t + Math.cos(an) * l, s + Math.sin(an) * l, 0.25, { col: R() < 0.5 ? [110, 100, 78] : [240, 240, 232], cw: 0.5, at: 0.6, aw: 0.5 });
    }

    // 3. crinkles in the height map: many short sharp creases at every angle, plus softer long folds
    for (let i = 0; i < 260; i++) {
      const t = rr(0, BW), s = rr(0, BL), an = rr(0, 6.28), l = rr(2.5, 10);
      const an2 = an + rr(-0.9, 0.9);
      const m1t = t + Math.cos(an) * l * 0.5, m1s = s + Math.sin(an) * l * 0.5;
      const e1t = m1t + Math.cos(an2) * l * 0.5, e1s = m1s + Math.sin(an2) * l * 0.5;
      const nx = -Math.sin(an) * 0.5, ny = Math.cos(an) * 0.5;
      const lt = R() < 0.5 ? 0.2 : 0.12;
      for (const [a0, b0, a1, b1] of [[t, s, m1t, m1s], [m1t, m1s, e1t, e1s]]) {
        seg(a0, b0, a1, b1, 0.45, { hv: 236, hw: 0.85, col: [232, 236, 230], cw: lt, at: 0.6, aw: 0.3 });
        seg(a0 + nx, b0 + ny, a1 + nx, b1 + ny, 0.4, { hv: 24, hw: 0.8 });
        if (R() < 0.3) seg(a0 + nx * 1.4, b0 + ny * 1.4, a1 + nx * 1.4, b1 + ny * 1.4, 0.6, { col: DIRT, cw: 0.35, at: 0.6, aw: 0.35 });
      }
    }
    for (let i = 0; i < 16; i++) {
      const t = rr(0, BW), s = rr(20, BL), an = rr(0, 3.14), l = rr(36, 100);
      const dx = Math.cos(an) * l / 2, dy = Math.sin(an) * l / 2;
      const ox = -Math.sin(an), oy = Math.cos(an);
      for (const [wid, wt] of [[7, 0.10], [4, 0.12], [2, 0.14]]) {
        seg(t - dx, s - dy, t + dx, s + dy, wid, { hv: 210, hw: wt, col: [236, 240, 234], cw: wt * 0.6, at: 0.56, aw: wt * 0.9 });
        seg(t - dx + ox * wid * 0.9, s - dy + oy * wid * 0.9, t + dx + ox * wid * 0.9, s + dy + oy * wid * 0.9, wid, { hv: 50, hw: wt });
      }
    }
    // the big diagonal crease from the torn corner (matches the mesh dent)
    for (const [wid, wt] of [[8, 0.12], [4, 0.16], [1.6, 0.25]]) {
      seg(158, 176, 98, 96, wid, { hv: 40, hw: wt, col: [226, 232, 226], cw: wt * 0.5, at: 0.6, aw: wt });
      seg(162 - wid * 0.5, 176, 102 - wid * 0.5, 96, wid * 0.7, { hv: 225, hw: wt });
    }

    // 4. dirt where it collects: bottom edge, the side it lies on, inside the creases
    for (let i = 0; i < 30; i++) blob(rr(0, BW), rr(186, 202), rr(8, 22), { asp: 0.5, col: [rr(86, 120), rr(76, 104), rr(56, 80)], cw: 0.5, at: 0.62, aw: 0.45 });
    for (let i = 0; i < 18; i++) blob(rr(168, 182), rr(40, 200), rr(6, 16), { col: [rr(96, 126), rr(84, 108), rr(62, 84)], cw: 0.42, at: 0.6, aw: 0.4 });
    for (let i = 0; i < 12; i++) blob(rr(0, 8), rr(60, 200), rr(5, 12), { col: [rr(96, 126), rr(84, 108), rr(62, 84)], cw: 0.35, at: 0.58, aw: 0.35 });
    for (let i = 0; i < 70; i++) blob(rr(2, 178), rr(2, 198), rr(0.5, 1.5), { col: [58, 50, 38], cw: 0.9, at: 0.85, aw: 0.9 });  // grit

    // heat-sealed side and bottom edges: a little more opaque, fine lines
    rect(0, 0, 7, BL, { col: [226, 230, 224], cw: 0.4, at: 0.58, aw: 0.55 });
    rect(BW - 7, 0, 7, BL, { col: [226, 230, 224], cw: 0.4, at: 0.58, aw: 0.55 });
    rect(0, BL - 8, BW, 8, { col: [226, 230, 224], cw: 0.4, at: 0.58, aw: 0.55 });
    for (let t = 0.8; t < 7; t += 1.1) { seg(t, 0, t, BL, 0.25, { hv: 150, hw: 0.5 }); seg(BW - t, 0, BW - t, BL, 0.25, { hv: 150, hw: 0.5 }); }
    for (let s = BL - 7.2; s < BL; s += 1.1) seg(0, s, BW, s, 0.25, { hv: 150, hw: 0.5 });

    // 5. zip: two rails, faded blue and ochre, teeth painted as light and shadow
    rect(0, 9, BW, 7.5, { col: BLUE, cw: 0.85, at: 0.88, aw: 0.9 });
    rect(0, 24.5, BW, 7.5, { col: OCHRE, cw: 0.85, at: 0.88, aw: 0.9 });
    rect(0, 16.5, BW, 8, { col: [214, 222, 218], cw: 0.5, at: 0.6, aw: 0.6 });
    for (let t = 0; t < BW; t += 1.35) {
      seg(t, 9.5, t, 16, 0.55, { col: [70, 112, 150], cw: 0.45, hv: 90, hw: 0.7 });
      seg(t + 0.65, 25, t + 0.65, 31.5, 0.55, { col: [150, 128, 62], cw: 0.45, hv: 90, hw: 0.7 });
    }
    seg(0, 12.6, BW, 12.6, 0.9, { hv: 220, hw: 0.5 });
    seg(0, 28.2, BW, 28.2, 0.9, { hv: 220, hw: 0.5 });
    // zip faded and dirty, patchy
    for (let i = 0; i < 26; i++) blob(rr(0, BW), rr(9, 32), rr(4, 12), { asp: 0.5, col: R() < 0.5 ? [196, 200, 190] : [120, 104, 78], cw: 0.4, at: 0.8, aw: 0.4 });

    // 6. stains and water spots on the film, with darker rims
    for (let i = 0; i < 4; i++) {
      const t = rr(25, 155), s = rr(45, 170), r = rr(14, 26);
      blob(t, s, r, { asp: rr(0.6, 1), col: [196, 190, 160], cw: 0.28, at: 0.5, aw: 0.3 });
      ring(t, s, r * rr(0.7, 0.9), 0.6, { col: [128, 116, 88], cw: 0.22, at: 0.56, aw: 0.22 });
    }
    for (let i = 0; i < 16; i++) {
      const t = rr(6, 174), s = rr(40, 195), r = rr(1.2, 5);
      blob(t, s, r, { col: [208, 202, 176], cw: 0.35, at: 0.55, aw: 0.35 });
      ring(t, s, r, rr(0.4, 0.8), { col: [124, 112, 84], cw: 0.5, at: 0.65, aw: 0.5 });
    }

    // 7. scuffs: film scuffed milky in patches, fine scratches
    for (let i = 0; i < 9; i++) blob(rr(10, 170), rr(40, 190), rr(14, 34), { ang: rr(0, 3), asp: 0.3, col: [240, 242, 238], cw: 0.32, at: 0.62, aw: 0.45 });
    for (let i = 0; i < 60; i++) {
      const t = rr(0, BW), s = rr(30, BL), an = rr(0, 6.28), l = rr(4, 14);
      seg(t, s, t + Math.cos(an) * l, s + Math.sin(an) * l, rr(0.12, 0.26), { col: [248, 248, 244], cw: 0.35, at: 0.66, aw: 0.35, hv: 90, hw: 0.25 });
    }

    // 8. print (front only): faded, cracked, flaking
    if (front) {
      // write-on panel
      rect(16, 44, 66, 40, { col: [236, 236, 226], cw: 0.7, at: 0.8, aw: 0.75 });
      for (let s = 52; s < 84; s += 6) seg(19, s, 79, s, 0.35, { col: [112, 146, 176], cw: 0.6, at: 0.85, aw: 0.6 });
      rect(16, 44, 66, 0.7, { col: [112, 146, 176], cw: 0.7 }); rect(16, 83.3, 66, 0.7, { col: [112, 146, 176], cw: 0.7 });
      rect(16, 44, 0.7, 40, { col: [112, 146, 176], cw: 0.7 }); rect(81.3, 44, 0.7, 40, { col: [112, 146, 176], cw: 0.7 });
      text("NAME", 19, 50, 4.2, { col: [100, 138, 172], cw: 0.7, at: 0.85, aw: 0.7 });
      // big faded blue wordmark, invented
      text("STORE", 94, 74, 14, { col: [96, 148, 186], cw: 0.75, at: 0.8, aw: 0.75 });
      text("& KEEP", 94, 88, 9, { col: [96, 148, 186], cw: 0.7, at: 0.8, aw: 0.7 });
      // snowflake pictogram
      for (let k = 0; k < 3; k++) {
        const an = k * Math.PI / 3, dx = Math.cos(an) * 15, dy = Math.sin(an) * 15;
        seg(138 - dx, 128 - dy, 138 + dx, 128 + dy, 1.6, { col: [96, 148, 186], cw: 0.75, at: 0.8, aw: 0.75 });
        for (const sg of [-1, 1]) {
          const bx = 138 + dx * 0.6 * sg, by = 128 + dy * 0.6 * sg;
          seg(bx, by, bx + Math.cos(an + 0.9) * 5, by + Math.sin(an + 0.9) * 5, 1.1, { col: [96, 148, 186], cw: 0.7, at: 0.8, aw: 0.7 });
          seg(bx, by, bx + Math.cos(an - 0.9) * 5, by + Math.sin(an - 0.9) * 5, 1.1, { col: [96, 148, 186], cw: 0.7, at: 0.8, aw: 0.7 });
        }
      }
      text("FREEZER SAFE", 100, 160, 6.2, { col: [96, 148, 186], cw: 0.7, at: 0.78, aw: 0.7 });
      text("2 LITRE", 22, 164, 6.2, { col: [96, 148, 186], cw: 0.65, at: 0.78, aw: 0.65 });
      // flaking and cracking: put film back over the print in specks and thin cracks
      for (let i = 0; i < 380; i++) {
        const t = rr(10, 175), s = rr(40, 178), r = rr(0.3, 1.2);
        blob(t, s, r, { col: [214, 222, 218], cw: 0.9, at: 0.34, aw: 0.75, hard: 0.6 });
      }
      for (let i = 0; i < 40; i++) {
        const t = rr(10, 175), s = rr(40, 178), an = rr(0, 6.28), l = rr(3, 12);
        seg(t, s, t + Math.cos(an) * l, s + Math.sin(an) * l, 0.3, { col: [214, 222, 218], cw: 0.9, at: 0.4, aw: 0.85 });
      }
    }

    // 9. broken edges: sun-brittled film, ragged and shredding, edges whitened
    const edgePt = (u) => {
      const p = u * 2 * (BW + BL); let t, s;
      if (p < BW) { t = p; s = 0; } else if (p < BW + BL) { t = BW; s = p - BW; }
      else if (p < 2 * BW + BL) { t = BW - (p - BW - BL); s = BL; } else { t = 0; s = BL - (p - 2 * BW - BL); }
      return [t, s];
    };
    for (let i = 0; i < 230; i++) {
      const [t, s] = edgePt(R()); const r = rr(0.5, 2.4);
      blob(t, s, r, { at: 0, aw: 1, hard: 0.7 });
    }
    for (let i = 0; i < 60; i++) {
      const [t, s] = edgePt(R());
      blob(t + rr(-1, 1), s + rr(-1, 1), rr(2, 5), { col: [244, 244, 238], cw: 0.4, at: 0.7, aw: 0.45 });
    }
    // slits and nicks
    seg(181, 62, 173, 60, 1.1, { at: 0, aw: 1 });
    seg(-1, 132, 5, 134, 1.0, { at: 0, aw: 1 });
    seg(60, 201, 58, 195, 1.1, { at: 0, aw: 1 });
    // torn corner: ragged teeth along the cut from (t155, s200) to (t180, s150)
    const pts = [];
    for (let u = 0; u <= 1.0001; u += 0.04) {
      const t0 = 155 + 25 * u, s0 = 200 - 50 * u;
      const k = (R() < 0.35 ? rr(3, 9) : rr(-0.5, 2.5));                  // teeth bite inward (toward the bag)
      pts.push([t0 - 0.45 * k, s0 - 0.9 * k]);
    }
    pts.push([200, 130], [200, 215]);
    poly(pts, { at: 0, aw: 1 });
    for (let i = 0; i < pts.length - 3; i++) {
      seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 1.8, { col: [246, 246, 240], cw: 0.55, at: 0.78, aw: 0.55 });
    }
    // film around the tear whitened and dirty
    blob(166, 176, 20, { col: [236, 236, 228], cw: 0.35, at: 0.68, aw: 0.5 });

    // 10. dried brown smear inside, along the bottom (back layer only; it shows through the front)
    if (!front) {
      for (let i = 0; i < 70; i++) {
        const t = 18 + (i / 69) * 120 + rr(-4, 4), s = 176 + 9 * Math.sin(t / 19) + rr(-7, 7);
        blob(t, s, rr(8, 17), { ang: rr(-0.4, 0.4), asp: rr(0.35, 0.7), col: [rr(84, 112), rr(58, 78), rr(32, 46)], cw: 0.7, at: 0.86, aw: 0.8 });
      }
      for (let i = 0; i < 16; i++) {     // thin runs and splashes above the main smear
        const t = rr(24, 134), s = rr(150, 170);
        blob(t, s, rr(3, 7), { ang: rr(0, 3), asp: rr(0.4, 0.8), col: [92, 62, 36], cw: 0.6, at: 0.78, aw: 0.65 });
      }
      for (let i = 0; i < 40; i++) {     // dried cracks, a lighter tan where it flaked
        const t = rr(20, 140), s = rr(166, 192), an = rr(0, 6.28), l = rr(3, 9);
        seg(t, s, t + Math.cos(an) * l, s + Math.sin(an) * l, 0.35, { col: [172, 132, 86], cw: 0.7, at: 0.6, aw: 0.6, hv: 70, hw: 0.4 });
      }
      for (let i = 0; i < 90; i++) blob(rr(16, 142), rr(160, 195), rr(0.5, 1.4), { col: [52, 34, 20], cw: 0.8, at: 0.9, aw: 0.8 });
    }
    endBand();
  }

  paintBand(FRONT, true);
  paintBand(BACK, false);

  // Post pass: crinkles whiten the film (more opaque), valleys pack with dirt; build the normal map
  const hd = h.getImageData(0, 0, W, H).data;
  const cd = c.getImageData(0, 0, W, H).data;
  const ad = a.getImageData(0, 0, W, H).data;
  const mkc = () => { const e = document.createElement("canvas"); e.width = W; e.height = H; return e; };
  const colorCanvas = mkc(), normCanvas = mkc();
  const cctx = colorCanvas.getContext("2d"), nctx = normCanvas.getContext("2d");
  const outC = cctx.createImageData(W, H), outN = nctx.createImageData(W, H);
  const hv = (x, y) => hd[((Math.min(H - 1, Math.max(0, y)) * W) + Math.min(W - 1, Math.max(0, x))) * 4];
  const K = 2.4;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const dx = (hv(x + 1, y) - hv(x - 1, y)) / 255, dy = (hv(x, y + 1) - hv(x, y - 1)) / 255;
      const m = Math.min(1, (Math.abs(dx) + Math.abs(dy)) * 1.3);
      const val = Math.max(0, Math.min(1, (118 - hd[i]) / 80));
      let r = cd[i], g = cd[i + 1], b = cd[i + 2];
      r += (244 - r) * m * 0.32; g += (246 - g) * m * 0.32; b += (240 - b) * m * 0.32;
      r += (100 - r) * val * 0.22; g += (90 - g) * val * 0.22; b += (68 - b) * val * 0.22;
      let al = ad[i] / 255 + 0.24 * m + 0.2 * val;
      al = Math.max(0, Math.min(1, al));
      if (ad[i] < 10) al = 0;
      outC.data[i] = r; outC.data[i + 1] = g; outC.data[i + 2] = b; outC.data[i + 3] = al * 255;
      let nx = -dx * K, ny = dy * K, nz = 1; const l = Math.hypot(nx, ny, nz);
      outN.data[i] = (nx / l * 0.5 + 0.5) * 255; outN.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; outN.data[i + 2] = (nz / l * 0.5 + 0.5) * 255; outN.data[i + 3] = 255;
    }
  }
  cctx.putImageData(outC, 0, 0); nctx.putImageData(outN, 0, 0);
  const map = new THREE.CanvasTexture(colorCanvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const normalMap = new THREE.CanvasTexture(normCanvas); normalMap.colorSpace = THREE.NoColorSpace; normalMap.anisotropy = 4;
  return { map, normalMap };
}

export default function make() {
  const R = rng(777);
  const rr = (a, b) => a + (b - a) * R();

  // Rows (s, mm from the zip end) and columns (t, mm across). The zip is two ridges built into the front sheet.
  const SR = [0, 12, 20, 28, 45, 100, 150, 200];
  const TC = [0, 25, 55, 90, 125, 155, 180];
  const LIFT = { 0: 18, 12: 14, 20: 11, 28: 8, 45: 3.5 };       // the open mouth, mm
  const WT = [0, 0, 0, 0.12, 0.75, 1, 1];                      // how open, by column (right half open)
  const RIDGE = { 12: 4.5, 20: 1.5, 28: 4.5 };                  // zip ridges, mm

  const pos = [], uv = [], idx = [];
  const add = (x, y, z, t, s, band) => {
    pos.push(x, y, z);
    uv.push(t / BW, 1 - (band.y0 + (s / BL) * band.h) / H);
    return pos.length / 3 - 1;
  };
  // adjustments (mm) for the big creases and dents in the front sheet, by "row,col"
  const DENT = { "5,3": -3.5, "6,4": -4.5, "6,5": -2, "5,5": 1.5, "5,1": 2.5, "6,2": -2, "4,4": 1.5 };

  // --- back layer first (drawn first): a flat 3 x 3 sheet on the ground
  const BR = [0, 100, 150, 200], BC = [0, 90, 155, 180];
  const bi = [];
  for (let i = 0; i < 4; i++) {
    bi.push([]);
    for (let j = 0; j < 4; j++) {
      const s = BR[i], t = BC[j];
      bi[i].push(add((t - 90) / 1000, 0.0004 + (i > 0 && j > 0 && j < 3 ? rr(-0.0006, 0.0006) : 0), (s - 100) / 1000, t, s, BACK));
    }
  }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const p00 = bi[i][j], p01 = bi[i][j + 1], p10 = bi[i + 1][j], p11 = bi[i + 1][j + 1];
    if (i === 2 && j === 2) { idx.push(p00, p10, p01); continue; }      // corner torn off: one triangle left
    if ((i + j) % 2) idx.push(p00, p10, p01, p01, p10, p11); else idx.push(p00, p10, p11, p00, p11, p01);
  }

  // --- front layer
  const fi = [];
  for (let i = 0; i < SR.length; i++) {
    fi.push([]);
    for (let j = 0; j < TC.length; j++) {
      const s = SR[i], t = TC[j];
      const lift = (LIFT[s] || 0) * WT[j];
      const sp = Math.sin(Math.PI * Math.min(1, Math.max(0, (s - 28) / 172)));
      const tp = Math.sin(Math.PI * t / BW);
      let y = 1.2 + 11 * Math.pow(sp, 0.85) * Math.pow(tp, 0.6) * (s > 28 ? 1 : 0)
            + (RIDGE[s] || 0) * Math.pow(tp, 0.15) + lift;
      y += DENT[i + "," + j] || 0;
      if (i >= 4 && j > 0 && j < 6 && i < 7) y += rr(-1.2, 1.2);
      let ss = s + lift * 0.4;                                 // the opened lips draw back a little
      let tt = t;
      fi[i].push(add((tt - 90) / 1000, y / 1000, (ss - 100) / 1000, t, s, FRONT));
    }
  }
  // the torn corner's neighbours lift a little: the flap curls
  pos[fi[7][5] * 3 + 1] += 0.003; pos[fi[6][6] * 3 + 1] += 0.003;
  for (let i = 0; i < SR.length - 1; i++) for (let j = 0; j < TC.length - 1; j++) {
    const p00 = fi[i][j], p01 = fi[i][j + 1], p10 = fi[i + 1][j], p11 = fi[i + 1][j + 1];
    if (i === 6 && j === 5) { idx.push(p00, p10, p01); continue; }     // torn corner cell: one triangle
    if ((i + j) % 2) idx.push(p00, p10, p01, p01, p10, p11); else idx.push(p00, p10, p11, p00, p11, p01);
  }
  // the corner vertices that are gone (front 7,6 and back 3,3) stay in the buffers unused; drop them
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const { map, normalMap } = makeTextures();
  const mat = new THREE.MeshStandardMaterial({
    map, normalMap, normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.42, metalness: 0,
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "resealable bag";
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}
