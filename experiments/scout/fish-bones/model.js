import * as THREE from "three";

// A cooked fish's frame, as found: head and tail, spine and ribs bare, dried and yellowed.
// Lies along X (head at -X), resting upright on its head, rib tips and tail, like a little tent.
export default function make() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext("2d");

  // ---------- random ----------
  let seed = 90210;
  const rnd = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const R1 = (a, b) => a + (b - a) * rnd();
  const gs = () => (rnd() + rnd() + rnd() - 1.5) * 0.9;
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  // ---------- palette ----------
  const BONE = [176, 150, 98];
  const BONE_L = [208, 186, 128];
  const BONE_D = [124, 96, 54];
  const GREY = [158, 152, 138];
  const BROWN = [112, 66, 34];
  const MEAT = [92, 40, 26];
  const MEAT2 = [134, 68, 38];
  const SKIN = [138, 102, 60];
  const DIRT = [78, 56, 34];
  const WET = [28, 22, 18];
  const MW = [196, 198, 182];
  const MG = [126, 142, 112];
  const MB = [104, 134, 124];
  const MK = [26, 26, 22];
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  // ---------- atlas regions (px) ----------
  const R = {
    spine: { x: 0, y: 0, w: 512, h: 44 },
    head: { x: 0, y: 44, w: 250, h: 260 },
    panN: { x: 254, y: 44, w: 258, h: 128 },
    panF: { x: 254, y: 176, w: 258, h: 128 },
    tail: { x: 0, y: 308, w: 140, h: 200 },
    dors: { x: 144, y: 308, w: 368, h: 40 },
    rib: { x: 144, y: 352, w: 368, h: 24 },
    flap: { x: 144, y: 380, w: 200, h: 128 },
  };
  const uvR = (r, fu, fv) => {
    const px = r.x + Math.min(Math.max(fu, 0.006), 0.994) * r.w;
    const py = r.y + Math.min(Math.max(fv, 0.012), 0.988) * r.h;
    return [px / S, 1 - py / S];
  };
  const H = R.head;
  const hx = (x) => H.x + 3 + (x + 118) * 3.85;
  const hy = (y) => H.y + 3 + (70 - y) * 3.55;
  const hUV = (x, y) => [hx(x) / S, 1 - hy(y) / S];
  const T = R.tail;
  const tx = (u) => T.x + 4 + u * 3.6;
  const ty = (v) => T.y + 100 - v * 3.6;
  const tUV = (u, v) => [tx(u) / S, 1 - ty(v) / S];

  // ---------- paint helpers ----------
  function inRect(r, base, over) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    base();
    ctx.globalCompositeOperation = "source-atop";
    over();
    ctx.restore();
  }
  function dab(x, y, r, c, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(c, a));
    g.addColorStop(0.55, rgba(c, a * 0.55));
    g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function blotches(r, n, cols, r0, r1, a) {
    for (let i = 0; i < n; i++) dab(r.x + rnd() * r.w, r.y + rnd() * r.h, R1(r0, r1), pick(cols), R1(a * 0.5, a));
  }
  function specks(r, n, cols, s0, s1, a) {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = rgba(pick(cols), R1(a * 0.4, a));
      const s = R1(s0, s1);
      ctx.fillRect(r.x + rnd() * r.w, r.y + rnd() * r.h, s, s * R1(0.6, 1.5));
    }
  }
  function fibres(r, n, len, cols, a, vertical) {
    ctx.lineWidth = 0.7;
    for (let i = 0; i < n; i++) {
      const x = r.x + rnd() * r.w;
      const y = r.y + rnd() * r.h;
      const l = len * R1(0.4, 1);
      ctx.strokeStyle = rgba(pick(cols), R1(a * 0.5, a));
      ctx.beginPath();
      ctx.moveTo(x, y);
      if (vertical) ctx.lineTo(x + R1(-1.5, 1.5), y + l);
      else ctx.lineTo(x + l, y + R1(-1.5, 1.5));
      ctx.stroke();
    }
  }
  // a clump of fuzzy mould: grey-green bed, blue-green and white tufts, black specks
  function fuzz(x, y, rad, k) {
    k = k || 1;
    // a damp dark halo, then a grey-green bed
    dab(x, y, rad * 1.6, WET, 0.3 * k);
    dab(x, y, rad * 1.2, pick([MG, MB]), 0.42 * k);
    const n = Math.round(24 + rad * 3);
    for (let i = 0; i < n; i++) {
      dab(x + gs() * rad * 0.9, y + gs() * rad * 0.9, R1(1.0, 2.8), pick([MW, MG, MB, MG, MW]), R1(0.2, 0.55) * k);
    }
    for (let i = 0; i < 7; i++) dab(x + gs() * rad * 0.8, y + gs() * rad * 0.8, R1(0.9, 2.0), MK, 0.65 * k);
    for (let i = 0; i < 6; i++) dab(x + gs() * rad * 0.35, y + gs() * rad * 0.35, R1(1.2, 2.4), MW, 0.5 * k);
  }
  // tooth scratches: sets of short parallel lines, light with dark pits
  function gnaw(x, y, ang, n, len) {
    for (let i = 0; i < n; i++) {
      const ox = Math.cos(ang + Math.PI / 2) * i * 2.6;
      const oy = Math.sin(ang + Math.PI / 2) * i * 2.6;
      ctx.strokeStyle = rgba(BONE_L, 0.8);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x + ox, y + oy);
      ctx.lineTo(x + ox + Math.cos(ang) * len, y + oy + Math.sin(ang) * len);
      ctx.stroke();
      ctx.strokeStyle = rgba(BROWN, 0.7);
      ctx.beginPath();
      ctx.moveTo(x + ox + 1, y + oy + 1);
      ctx.lineTo(x + ox + 1 + Math.cos(ang) * len, y + oy + 1 + Math.sin(ang) * len);
      ctx.stroke();
    }
    dab(x, y, 2.2, MEAT, 0.8);
    dab(x + Math.cos(ang) * len, y + Math.sin(ang) * len, 2.2, MEAT, 0.8);
  }
  function poly(pts) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  }

  // opaque ground colour so nothing in the atlas is clear but the cutouts
  ctx.fillStyle = rgba(BONE, 1);
  ctx.fillRect(0, 0, S, S);

  // ---------- SPINE ----------
  {
    const r = R.spine;
    inRect(
      r,
      () => {
        ctx.fillStyle = rgba(BONE, 1);
        ctx.fillRect(r.x, r.y, r.w, r.h);
      },
      () => {
        blotches(r, 70, [BONE_L, BONE_D, BROWN, BONE, BONE_L], 8, 34, 0.3);
        for (let i = 0; i < 21; i++) {
          const x = r.x + 6 + i * 24.4;
          ctx.fillStyle = rgba(BONE_D, 0.75);
          ctx.fillRect(x, r.y, 2.6, r.h);
          ctx.fillStyle = rgba(BONE_L, 0.5);
          ctx.fillRect(x + 2.6, r.y, 2, r.h);
          ctx.fillStyle = rgba(BROWN, 0.5);
          ctx.fillRect(x - 1.5, r.y, 1.2, r.h);
          for (let j = 0; j < 4; j++) dab(x + 12.5 + R1(-2, 2), r.y + 5.5 + j * 11, R1(3.4, 5), [58, 44, 30], 0.55);
        }
        fibres(r, 240, 40, [BONE_D, BROWN, BONE_L], 0.35, false);
        specks(r, 1900, [BONE_L, BONE_D, GREY, [60, 48, 34]], 1, 3, 0.6);
        // dried flesh stuck along the underside
        for (let i = 0; i < 16; i++) dab(r.x + rnd() * r.w, r.y + 29 + rnd() * 14, R1(8, 20), MEAT, 0.55);
        for (let i = 0; i < 10; i++) dab(r.x + rnd() * r.w, r.y + rnd() * 44, R1(6, 14), SKIN, 0.35);
        // damp ends, head end worst
        [[40, 34, 14], [96, 12, 9], [150, 36, 12], [252, 32, 10], [330, 38, 13], [420, 30, 11], [488, 36, 12]].forEach(([x, y, rd]) => fuzz(r.x + x, r.y + y, rd, 1));
        // grit and a dark wet line on the underside
        const g = ctx.createLinearGradient(0, r.y + 28, 0, r.y + 44);
        g.addColorStop(0, rgba(WET, 0));
        g.addColorStop(1, rgba(WET, 0.55));
        ctx.fillStyle = g;
        ctx.fillRect(r.x, r.y + 28, r.w, 16);
        specks({ x: r.x, y: r.y + 24, w: r.w, h: 20 }, 600, [DIRT, [110, 96, 78], [150, 140, 120]], 1, 2.6, 0.9);
        // gnaw
        for (let i = 0; i < 6; i++) gnaw(r.x + R1(20, 490), r.y + R1(6, 32), R1(-0.5, 0.5), 3, R1(6, 10));
      }
    );
  }

  // ---------- RIB ribbons ----------
  {
    const r = R.rib;
    inRect(
      r,
      () => {
        ctx.fillStyle = rgba(BONE, 1);
        ctx.fillRect(r.x, r.y, r.w, r.h);
      },
      () => {
        blotches(r, 36, [BONE_L, BONE_D, GREY, BROWN], 6, 22, 0.34);
        fibres(r, 160, 36, [BONE_D, BROWN, BONE_L], 0.4, false);
        specks(r, 800, [BONE_L, BONE_D, GREY, [60, 48, 34]], 1, 2.6, 0.65);
        for (let i = 0; i < 16; i++) {
          ctx.fillStyle = rgba(BROWN, 0.55);
          ctx.fillRect(r.x + rnd() * r.w, r.y, 1.1, r.h * R1(0.5, 1));
        }
        // tips: browned, dried, grimy
        const g = ctx.createLinearGradient(r.x + r.w * 0.62, 0, r.x + r.w, 0);
        g.addColorStop(0, rgba(WET, 0));
        g.addColorStop(1, rgba(WET, 0.6));
        ctx.fillStyle = g;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        for (let i = 0; i < 6; i++) dab(r.x + R1(0, r.w), r.y + R1(2, 22), R1(5, 10), MEAT, 0.4);
        [[60, 12, 7], [180, 9, 6], [300, 14, 8]].forEach(([x, y, rd]) => fuzz(r.x + x, r.y + y, rd, 0.9));
        specks({ x: r.x + r.w * 0.6, y: r.y, w: r.w * 0.4, h: r.h }, 260, [DIRT, [110, 96, 78]], 1, 2.4, 0.9);
        for (let i = 0; i < 6; i++) gnaw(r.x + R1(10, 340), r.y + R1(3, 16), R1(-0.3, 0.3), 2, R1(4, 7));
      }
    );
  }

  // ---------- PANELS: ribs painted where thin, cut out of the card ----------
  function paintPanel(r, lens, dark) {
    inRect(
      r,
      () => {
        ctx.clearRect(r.x, r.y, r.w, r.h);
        // the ribs, each a taper with a wobble
        for (let k = 0; k < 10; k++) {
          const len = lens[k];
          if (len <= 0) continue;
          const x0 = r.x + (k / 9) * r.w;
          const yb = r.y + r.h * len;
          const wob = R1(-1.6, 1.6);
          const w0 = 4.2 + R1(-0.4, 0.6);
          ctx.fillStyle = rgba(BONE, 1);
          ctx.beginPath();
          ctx.moveTo(x0 - w0, r.y);
          ctx.quadraticCurveTo(x0 - 2.8 + wob, r.y + (yb - r.y) * 0.5, x0 - 1.3 + wob * 0.5, yb);
          ctx.lineTo(x0 + 1.3 + wob * 0.5, yb);
          ctx.quadraticCurveTo(x0 + 2.8 + wob, r.y + (yb - r.y) * 0.5, x0 + w0, r.y);
          ctx.closePath();
          ctx.fill();
          // snapped ends are blunt and a little wider
          if (len < 0.9) {
            ctx.fillStyle = rgba(BONE_D, 1);
            ctx.fillRect(x0 - 1.8 + wob * 0.5, yb - 3, 3.6, 3);
          }
        }
        // dark flesh clinging along the spine, ragged lower edge, a few strings hanging down
        ctx.fillStyle = rgba(MEAT, 1);
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x + r.w, r.y);
        for (let i = 24; i >= 0; i--) {
          ctx.lineTo(r.x + (i / 24) * r.w, r.y + r.h * (0.1 + 0.12 * rnd() + (i % 5 === 0 ? 0.18 * rnd() : 0)));
        }
        ctx.closePath();
        ctx.fill();
      },
      () => {
        blotches(r, 60, [BONE_L, BONE_D, GREY, BROWN, MEAT2, SKIN], 5, 20, 0.34);
        fibres(r, 400, 14, [BONE_D, BROWN, BONE_L, MEAT2], 0.4, true);
        specks(r, 1500, [BONE_L, BONE_D, GREY, [60, 48, 34]], 1, 2.8, 0.6);
        // flesh near the spine: gloss spots and dark creases
        for (let i = 0; i < 40; i++) dab(r.x + rnd() * r.w, r.y + R1(1, 0.2 * r.h), R1(2, 6), MEAT2, 0.4);
        for (let i = 0; i < 14; i++) dab(r.x + rnd() * r.w, r.y + R1(2, 0.2 * r.h), R1(1.5, 3.5), [150, 118, 88], 0.25);
        for (let i = 0; i < 30; i++) {
          ctx.strokeStyle = rgba(WET, 0.55);
          ctx.lineWidth = 0.9;
          const x = r.x + rnd() * r.w;
          ctx.beginPath();
          ctx.moveTo(x, r.y + 1);
          ctx.lineTo(x + R1(-6, 6), r.y + R1(8, 0.22 * r.h));
          ctx.stroke();
        }
        // mould, from the flesh down onto the ribs
        for (let i = 0; i < 7; i++) fuzz(r.x + R1(0.04, 0.96) * r.w, r.y + R1(0.08, 0.3) * r.h, R1(7, 13), 1);
        for (let i = 0; i < 4; i++) fuzz(r.x + R1(0.04, 0.96) * r.w, r.y + R1(0.4, 0.9) * r.h, R1(4, 7), 0.9);
        // tips: dark, wet and gritty
        const g = ctx.createLinearGradient(0, r.y + r.h * 0.55, 0, r.y + r.h);
        g.addColorStop(0, rgba(WET, 0));
        g.addColorStop(1, rgba(WET, dark));
        ctx.fillStyle = g;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        specks({ x: r.x, y: r.y + r.h * 0.6, w: r.w, h: r.h * 0.4 }, 700, [DIRT, [110, 96, 78], [150, 140, 120]], 1, 2.6, 0.9);
        for (let i = 0; i < 8; i++) gnaw(r.x + R1(8, r.w - 24), r.y + R1(18, 95), Math.PI / 2 + R1(-0.2, 0.2), 2, R1(4, 8));
      }
    );
  }
  paintPanel(R.panN, [1, 0.98, 0.99, 1, 0.62, 0.97, 1, 0.5, 0, 1], 0.5);
  paintPanel(R.panF, [1, 0.95, 0.6, 1, 0.97, 0.4, 0.55, 0, 0.3, 0], 0.65);

  // ---------- DORSAL pins ----------
  {
    const r = R.dors;
    inRect(
      r,
      () => {
        ctx.clearRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = rgba(BONE, 1);
        ctx.fillRect(r.x, r.y + r.h * 0.76, r.w, r.h * 0.24);
        for (let i = 0; i < 46; i++) {
          const x = r.x + 4 + i * 7.9;
          const top = r.y + r.h * (rnd() < 0.2 ? R1(0.3, 0.6) : R1(0.04, 0.2));
          ctx.beginPath();
          ctx.moveTo(x - 1.5, r.y + r.h * 0.8);
          ctx.lineTo(x + R1(-1.5, 1.5), top);
          ctx.lineTo(x + 1.5, r.y + r.h * 0.8);
          ctx.closePath();
          ctx.fill();
        }
      },
      () => {
        blotches(r, 30, [BONE_L, BONE_D, GREY, BROWN], 5, 16, 0.4);
        specks(r, 700, [BONE_L, BONE_D, GREY, [60, 48, 34]], 1, 2.4, 0.6);
        fibres(r, 90, 12, [BONE_D, BROWN], 0.4, true);
        for (let i = 0; i < 5; i++) fuzz(r.x + R1(10, r.w - 10), r.y + r.h * 0.84, R1(5, 9), 0.9);
        specks({ x: r.x, y: r.y + r.h * 0.75, w: r.w, h: r.h * 0.25 }, 160, [DIRT, MEAT], 1, 2.2, 0.9);
      }
    );
  }

  // ---------- TAIL ----------
  const tailLoop = [[0, 2.5], [13, 9], [27, 24], [21, 6], [18, 0], [21, -6], [28, -26], [13, -9], [0, -2.5]];
  {
    inRect(
      T,
      () => {
        ctx.clearRect(T.x, T.y, T.w, T.h);
        // dried skin membrane
        ctx.fillStyle = rgba(SKIN, 1);
        poly(tailLoop.map(([u, v]) => [tx(u), ty(v)]));
        ctx.fill();
        // tears between the rays, from the outer edge in
        const ring = [[13, 9], [27, 24], [21, 6], [18, 0], [21, -6], [28, -26], [13, -9]];
        const targets = [];
        for (let s = 0; s < ring.length - 1; s++) {
          const n = s === 1 || s === 4 ? 2 : 3;
          for (let q = 0; q < n; q++) {
            const t = q / n;
            targets.push([ring[s][0] + (ring[s + 1][0] - ring[s][0]) * t, ring[s][1] + (ring[s + 1][1] - ring[s][1]) * t]);
          }
        }
        targets.push(ring[ring.length - 1]);
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "#000";
        for (let i = 0; i < targets.length - 1; i++) {
          if (rnd() < 0.18) continue;
          const A = targets[i];
          const B = targets[i + 1];
          const d = R1(0.5, 0.82);
          const mid = [(A[0] + B[0]) * 0.5 * d, (A[1] + B[1]) * 0.5 * d];
          poly([mid, [tx(A[0] * 1.2 - 0.6), ty(A[1] * 1.2)], [tx(B[0] * 1.2 - 0.6), ty(B[1] * 1.2)]].map((p, j) => (j ? p : [tx(p[0]), ty(p[1])])));
          ctx.fill();
        }
        // the gnawed bite out of the upper lobe
        [[25, 19, 5], [27, 24, 4.5], [22, 14, 2.6]].forEach(([u, v, rr]) => {
          ctx.beginPath();
          ctx.arc(tx(u), ty(v), rr * 3.6, 0, 7);
          ctx.fill();
        });
        // pepper holes
        for (let i = 0; i < 18; i++) {
          ctx.beginPath();
          ctx.arc(tx(R1(6, 22)), ty(R1(-14, 12)), R1(0.8, 2.2), 0, 7);
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";
        // the rays, bare bone
        ctx.lineCap = "round";
        for (let i = 0; i < targets.length; i++) {
          const A = targets[i];
          if (i === 3) continue;
          const e = rnd() < 0.2 ? R1(0.7, 0.9) : 1.0;
          ctx.strokeStyle = rgba(BONE_L, 1);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(tx(0.5), ty(A[1] * 0.1));
          ctx.lineTo(tx(A[0] * e), ty(A[1] * e));
          ctx.stroke();
        }
        // the peduncle: a solid block
        ctx.fillStyle = rgba(BONE, 1);
        poly([[0, 2.5], [10, 7.5], [13, 9], [13, -9], [10, -7.5], [0, -2.5]].map(([u, v]) => [tx(u), ty(v)]));
        ctx.fill();
      },
      () => {
        blotches(T, 50, [BONE_L, BONE_D, GREY, BROWN, MEAT2, SKIN], 5, 20, 0.36);
        specks(T, 1500, [BONE_L, BONE_D, GREY, [60, 48, 34]], 1, 2.6, 0.6);
        fibres(T, 300, 18, [BONE_D, BROWN, BONE_L], 0.4, false);
        // ray tips darken and dry
        const g = ctx.createLinearGradient(tx(14), 0, tx(29), 0);
        g.addColorStop(0, rgba(WET, 0));
        g.addColorStop(1, rgba(WET, 0.5));
        ctx.fillStyle = g;
        ctx.fillRect(T.x, T.y, T.w, T.h);
        // dirt and the wet line on the lower lobe, which lies on the ground
        const g2 = ctx.createLinearGradient(0, ty(-8), 0, ty(-27));
        g2.addColorStop(0, rgba(WET, 0));
        g2.addColorStop(1, rgba(WET, 0.7));
        ctx.fillStyle = g2;
        ctx.fillRect(T.x, ty(-8), T.w, ty(-27) - ty(-8));
        specks({ x: T.x, y: ty(-6), w: T.w, h: ty(-27) - ty(-6) }, 500, [DIRT, [110, 96, 78], [150, 140, 120]], 1, 2.6, 0.9);
        fuzz(tx(8), ty(-3), 9, 1);
        fuzz(tx(15), ty(5), 6, 0.9);
        fuzz(tx(24), ty(-17), 7, 0.9);
        gnaw(tx(20), ty(10), -0.8, 4, 8);
        gnaw(tx(24), ty(-20), 0.7, 3, 7);
      }
    );
  }

  // ---------- FLAP of dried flesh ----------
  {
    const r = R.flap;
    inRect(
      r,
      () => {
        ctx.fillStyle = rgba(MEAT, 1);
        ctx.fillRect(r.x, r.y, r.w, r.h);
      },
      () => {
        blotches(r, 60, [MEAT2, SKIN, [60, 28, 18], [168, 96, 56], MEAT], 6, 22, 0.45);
        for (let i = 0; i < 60; i++) {
          ctx.strokeStyle = rgba(pick([WET, [160, 104, 62]]), R1(0.3, 0.6));
          ctx.lineWidth = R1(0.7, 1.6);
          const x = r.x + rnd() * r.w;
          const y = r.y + rnd() * r.h;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + R1(-10, 10), y + R1(4, 12), x + R1(-14, 14), y + R1(10, 26));
          ctx.stroke();
        }
        specks(r, 1400, [MEAT2, [44, 30, 22], [140, 110, 80], SKIN], 1, 3, 0.7);
        for (let i = 0; i < 16; i++) dab(r.x + rnd() * r.w, r.y + rnd() * r.h, R1(2, 5), [160, 128, 96], 0.28);
        for (let i = 0; i < 6; i++) fuzz(r.x + R1(10, r.w - 10), r.y + R1(10, r.h - 10), R1(6, 11), 0.95);
      }
    );
  }

  // ---------- HEAD (side view, drawn in millimetres) ----------
  {
    const r = H;
    const hp = (x, y) => [hx(x), hy(y)];
    inRect(
      r,
      () => {
        ctx.fillStyle = rgba([170, 146, 98], 1);
        ctx.fillRect(r.x, r.y, r.w, r.h);
      },
      () => {
        blotches(r, 110, [BONE_L, BONE_D, BROWN, BONE, BONE_L, GREY], 8, 38, 0.3);
        fibres(r, 260, 26, [BONE_D, BROWN, BONE_L], 0.3, false);
        // skin and dark flesh stuck over the back of the head and the cheek
        const skinPatch = (pts, base, cols) => {
          ctx.save();
          poly(pts.map(([x, y]) => hp(x, y)));
          ctx.clip();
          ctx.fillStyle = rgba(base, 0.96);
          ctx.fillRect(r.x, r.y, r.w, r.h);
          blotches(r, 70, cols, 5, 18, 0.5);
          for (let i = 0; i < 60; i++) {
            ctx.strokeStyle = rgba(WET, R1(0.25, 0.55));
            ctx.lineWidth = R1(0.7, 1.5);
            const x = r.x + rnd() * r.w;
            const y = r.y + rnd() * r.h;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + R1(-9, 9), y + R1(-9, 9));
            ctx.stroke();
          }
          for (let i = 0; i < 30; i++) dab(r.x + rnd() * r.w, r.y + rnd() * r.h, R1(1.5, 4), [160, 128, 96], 0.25);
          ctx.restore();
        };
        const ragged = (pts) => {
          const out = [];
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
            for (let q = 0; q < 3; q++) {
              const t = q / 3;
              out.push([a[0] + (b[0] - a[0]) * t + R1(-1.2, 1.2), a[1] + (b[1] - a[1]) * t + R1(-1.2, 1.2)]);
            }
          }
          return out;
        };
        skinPatch(ragged([[-86, 64], [-72, 70], [-56, 64], [-56, 36], [-64, 34], [-72, 40], [-78, 50], [-84, 56]]), MEAT, [MEAT2, SKIN, [60, 28, 18], [168, 166, 156], [156, 100, 54]]);
        skinPatch(ragged([[-92, 30], [-84, 34], [-76, 26], [-76, 8], [-86, 6], [-94, 16]]), [142, 98, 48], [SKIN, GREY, [176, 140, 76], [168, 166, 156]]);
        skinPatch(ragged([[-108, 52], [-100, 58], [-94, 50], [-100, 44]]), [158, 112, 56], [SKIN, GREY, [176, 140, 76], [168, 166, 156]]);
        // gill cover: ridged plates and radiating striations
        ctx.lineCap = "round";
        for (let rr = 15; rr <= 26; rr += 3.6) {
          ctx.strokeStyle = rgba(rr === 26 ? WET : BONE_D, rr === 26 ? 0.8 : 0.6);
          ctx.lineWidth = rr === 26 ? 2.2 : 1.2;
          ctx.beginPath();
          for (let a = -1.15; a <= 1.15; a += 0.12) {
            const [px, py] = hp(-93 + Math.cos(a) * rr * 1.0, 36 + Math.sin(a) * rr * 1.2);
            if (a < -1.1) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        for (let i = 0; i < 12; i++) {
          const a = -1.0 + i * 0.18;
          ctx.strokeStyle = rgba(BONE_D, 0.5);
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          const [x0, y0] = hp(-90 + Math.cos(a) * 8, 36 + Math.sin(a) * 9);
          const [x1, y1] = hp(-90 + Math.cos(a) * 25, 36 + Math.sin(a) * 28);
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
        // cheek ridge
        ctx.strokeStyle = rgba(BONE_L, 0.7);
        ctx.lineWidth = 2;
        ctx.beginPath();
        let [cx0, cy0] = hp(-108, 26);
        ctx.moveTo(cx0, cy0);
        let [cx1, cy1] = hp(-84, 16);
        let [cx2, cy2] = hp(-102, 20);
        ctx.quadraticCurveTo(cx2, cy2, cx1, cy1);
        ctx.stroke();
        // the eye: gone, an empty socket with a rim of bone
        const [ex, ey] = hp(-100, 46);
        dab(ex, ey, 24, BONE_L, 0.55);
        const sg = ctx.createRadialGradient(ex, ey, 1, ex, ey, 16);
        sg.addColorStop(0, rgba([8, 6, 4], 1));
        sg.addColorStop(0.7, rgba([22, 17, 12], 1));
        sg.addColorStop(1, rgba([60, 46, 30], 0.0));
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 15, 17, 0.3, 0, 7);
        ctx.fill();
        ctx.strokeStyle = rgba(BONE_D, 0.9);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 14, 16, 0.3, 0, 7);
        ctx.stroke();
        ctx.strokeStyle = rgba(BONE_L, 0.7);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 18, 20, 0.3, 2.6, 5.4);
        ctx.stroke();
        for (let i = 0; i < 8; i++) dab(ex + gs() * 12, ey + gs() * 12, R1(2, 4), [70, 56, 40], 0.5);
        // teeth specks along the upper edge and the jaw, bone-white and chipped
        for (let i = 0; i < 40; i++) {
          const t = rnd();
          const jaw = i % 2;
          const [x, y] = jaw ? hp(-114 + t * 22, 24.5 - t * 6 + R1(-1.5, 1.5)) : hp(-115 + t * 14, 36 - t * 5 + R1(-1, 1));
          ctx.fillStyle = rgba(BONE_L, 0.95);
          ctx.fillRect(x, y, R1(1, 2.2), R1(1.4, 3));
        }
        // the jaw gets its own dried skin
        for (let i = 0; i < 10; i++) dab(...hp(R1(-112, -92), R1(10, 24)), R1(5, 10), SKIN, 0.4);
        // flesh-coloured browning growing out from the skin edges, darkest at the heart
        for (let i = 0; i < 30; i++) dab(...hp(R1(-90, -58), R1(34, 64)), R1(6, 14), BROWN, 0.35);
        // mould: lumps get a clump each, the damp skin gets more
        [[-76, 22, 18], [-62, 48, 15], [-88, 20, 14], [-70, 60, 13], [-100, 18, 12], [-110, 44, 9], [-82, 52, 12], [-64, 26, 13], [-78, 40, 10], [-72, 8, 12]].forEach(([x, y, rd]) => {
          const [px, py] = hp(x, y);
          fuzz(px, py, rd, 1);
        });
        // dirt and the dark wet line along the bottom where it lay
        const g = ctx.createLinearGradient(0, hy(16), 0, hy(0));
        g.addColorStop(0, rgba(WET, 0));
        g.addColorStop(1, rgba(WET, 0.7));
        ctx.fillStyle = g;
        ctx.fillRect(r.x, hy(16), r.w, hy(0) - hy(16));
        specks({ x: r.x, y: hy(14), w: r.w, h: hy(0) - hy(14) }, 900, [DIRT, [110, 96, 78], [150, 140, 120]], 1, 2.8, 0.9);
        // torn flesh over the neck end
        for (let i = 0; i < 18; i++) dab(...hp(R1(-60, -56), R1(4, 62)), R1(5, 12), MEAT, 0.6);
        // gnaw scratches and tooth pits
        gnaw(...hp(-112, 36), 0.5, 4, 10);
        gnaw(...hp(-96, 58), 0.2, 4, 12);
        gnaw(...hp(-80, 8), -0.3, 3, 10);
        gnaw(...hp(-66, 26), 1.0, 3, 9);
        specks(r, 2600, [BONE_L, BONE_D, GREY, [60, 48, 34], [220, 206, 170]], 1, 3, 0.55);
        for (let i = 0; i < 30; i++) dab(r.x + rnd() * r.w, r.y + rnd() * r.h, R1(1.2, 2.4), [50, 38, 26], 0.7);
      }
    );
  }

  // ---------- a last pass over everything: stains, streaks and cracks, only where there is paint ----------
  {
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    const all = { x: 0, y: 0, w: S, h: S };
    blotches(all, 200, [BROWN, DIRT, GREY, MEAT2], 8, 30, 0.26);
    blotches(all, 40, [WET], 10, 28, 0.16);
    blotches(all, 90, [[204, 170, 104], [180, 140, 74]], 8, 24, 0.22);
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 260; i++) {
      ctx.strokeStyle = rgba(pick([WET, BROWN, DIRT]), R1(0.2, 0.45));
      const x = rnd() * S;
      const y = rnd() * S;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + R1(-3, 3), y + R1(6, 22));
      ctx.stroke();
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  // ======================= GEOMETRY =======================
  const gb = { p: [], uv: [], i: [] };
  const V = (x, y, z, uv) => {
    gb.p.push(x, y, z);
    gb.uv.push(uv[0], uv[1]);
    return gb.p.length / 3 - 1;
  };
  const TRI = (a, b, c) => gb.i.push(a, b, c);
  const QUAD = (a, b, c, d) => gb.i.push(a, b, c, a, c, d);
  const P = (i) => new THREE.Vector3(gb.p[i * 3], gb.p[i * 3 + 1], gb.p[i * 3 + 2]);
  const UVof = (i) => [gb.uv[i * 2], gb.uv[i * 2 + 1]];
  // a flat cap with its own vertices, so the shading does not smear
  function cap(ring) {
    const c = ring.map((i) => V(P(i).x, P(i).y, P(i).z, UVof(i)));
    for (let k = 1; k < c.length - 1; k++) TRI(c[0], c[k], c[k + 1]);
  }

  // ----- head: a lofted solid, flat-sided, from the snout to the torn neck -----
  const st = [
    [-116, 40, 35, 1.5],
    [-107, 51, 29, 5],
    [-95, 60, 12, 8.5],
    [-81, 66, 2, 10.5],
    [-68, 70, 0, 11],
    [-57, 62, 3, 8.5],
  ];
  const jag = [0, -3, 1, -2, 2.5, -1.5];
  const hr = st.map(([x, yt, yb, hw], si) => {
    const yc = (yt + yb) / 2;
    const h = yt - yb;
    const pts = [[0, yt], [hw, yc + 0.28 * h], [hw, yc - 0.28 * h], [0, yb], [-hw, yc - 0.28 * h], [-hw, yc + 0.28 * h]];
    return pts.map(([z, y]) => {
      const xx = x + (si === 5 ? jag[pts.findIndex((q) => q[0] === z && q[1] === y)] : 0);
      return V(xx, y, z, hUV(xx, y));
    });
  });
  for (let s = 0; s < hr.length - 1; s++) {
    for (let j = 0; j < 6; j++) QUAD(hr[s][j], hr[s][(j + 1) % 6], hr[s + 1][(j + 1) % 6], hr[s + 1][j]);
  }
  cap(hr[0]);
  cap(hr[hr.length - 1]);
  // lower jaw, hanging open
  {
    const js = [[-115, 24, 3.5, 1.4], [-103, 19, 7, 3.4], [-90, 14, 10, 5]];
    const jr = js.map(([x, yc, h, hw]) => {
      const pts = [[0, yc + h / 2], [hw, yc + h * 0.15], [hw, yc - h * 0.15], [0, yc - h / 2], [-hw, yc - h * 0.15], [-hw, yc + h * 0.15]];
      return pts.map(([z, y]) => V(x, y, z, hUV(x, y)));
    });
    for (let s2 = 0; s2 < 2; s2++) for (let j = 0; j < 6; j++) QUAD(jr[s2][j], jr[s2][(j + 1) % 6], jr[s2 + 1][(j + 1) % 6], jr[s2 + 1][j]);
    cap(jr[0]);
  }

  // ----- spine: a flat diamond tube, thick at the head, thin at the tail -----
  const SX0 = -62;
  const SLEN = 150;
  const spineC = (x) => {
    const t = (x - SX0) / SLEN;
    return new THREE.Vector3(x, 52 - 28 * t + 2.5 * Math.sin(Math.PI * t), 2.5 * Math.sin(t * 2.4));
  };
  const NR = 9;
  const spR = [];
  for (let i = 0; i < NR; i++) {
    const x = SX0 + (i * SLEN) / (NR - 1);
    const c = spineC(x);
    const tg = spineC(x + 0.5).sub(spineC(x - 0.5)).normalize();
    const side = new THREE.Vector3().crossVectors(tg, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(side, tg).normalize();
    const t = i / (NR - 1);
    const rz = 3.5 - 1.6 * t;
    const ry = 3.1 - 1.4 * t;
    const dirs = [side.clone().multiplyScalar(rz), up.clone().multiplyScalar(ry), side.clone().multiplyScalar(-rz), up.clone().multiplyScalar(-ry), side.clone().multiplyScalar(rz)];
    spR.push(dirs.map((d, j) => V(c.x + d.x, c.y + d.y, c.z + d.z, uvR(R.spine, (x - SX0) / SLEN, j / 4))));
  }
  for (let i = 0; i < NR - 1; i++) for (let j = 0; j < 4; j++) QUAD(spR[i][j], spR[i][j + 1], spR[i + 1][j + 1], spR[i + 1][j]);

  // ----- ribs: a comb of curved ribs hanging from the spine on both sides -----
  const ribPts = (k, side, scale) => {
    const x = -50 + 14 * k;
    const c = spineC(x);
    const Ls = (c.y - 1.5) * (1 - 0.35 * Math.pow(k / 9, 1.5)) * (scale || 1);
    const W = side > 0 ? 27 - (8 * k) / 9 : 17 - (4 * k) / 9;
    const yf = [0, 0.2, 0.58, 1];
    const zf = [0, 0.5, 0.88, 1];
    return yf.map((f, i) => new THREE.Vector3(x + 0.2 * Ls * Math.pow(i / 3, 2), c.y - Ls * f, c.z + side * W * zf[i]));
  };
  // panels (the thin ribs between are painted and cut out of these)
  [[1, R.panN], [-1, R.panF]].forEach(([side, reg]) => {
    const cols = [0, 3, 6, 9].map((k) => ribPts(k, side, 1));
    const grid = cols.map((col, c) => col.map((p, i) => V(p.x, p.y, p.z, uvR(reg, c / 3, i / 3))));
    for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) QUAD(grid[c][i], grid[c + 1][i], grid[c + 1][i + 1], grid[c][i + 1]);
  });
  // modelled ribs, the ones that make the outline
  function ribbon(pts, side, taper) {
    const n = pts.length;
    const L = [];
    const Rr = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(i - 1, 0)];
      const b = pts[Math.min(i + 1, n - 1)];
      const tg = b.clone().sub(a).normalize();
      const nrm = new THREE.Vector3(0, side * tg.z, -side * tg.y).normalize();
      const w = new THREE.Vector3(1, 0, 0).multiplyScalar(Math.cos(0.6)).add(nrm.multiplyScalar(Math.sin(0.6)));
      const hw = taper ? 2.0 - 1.0 * (i / (n - 1)) : 2.0 - 0.2 * (i / (n - 1));
      const o = nrm.clone();
      L.push(V(pts[i].x - w.x * hw, pts[i].y - w.y * hw, pts[i].z - w.z * hw, uvR(R.rib, i / (n - 1) * (taper ? 1 : 0.8), 0)));
      Rr.push(V(pts[i].x + w.x * hw, pts[i].y + w.y * hw, pts[i].z + w.z * hw, uvR(R.rib, i / (n - 1) * (taper ? 1 : 0.8), 1)));
    }
    for (let i = 0; i < n - 1; i++) QUAD(L[i], L[i + 1], Rr[i + 1], Rr[i]);
  }
  [0, 3, 6, 9].forEach((k) => ribbon(ribPts(k, 1, 1), 1, true));
  ribbon(ribPts(0, -1, 1), -1, true);
  ribbon(ribPts(3, -1, 1), -1, true);
  ribbon(ribPts(6, -1, 1).slice(0, 3), -1, false);

  // ----- dorsal pins: a thin card along the spine, painted and cut out -----
  {
    const xs = [-50, -17.5, 15, 47.5, 80];
    const base = [];
    const top = [];
    xs.forEach((x, j) => {
      const c = spineC(x);
      const zz = j % 2 ? 1.2 : -1.2;
      const t = (x - SX0) / SLEN;
      base.push(V(c.x, c.y + 2.6 - 1.2 * t, c.z + zz, uvR(R.dors, j / 4, 1)));
      top.push(V(c.x + 1.5, c.y + 2.6 - 1.2 * t + 9 - 3 * t, c.z - zz, uvR(R.dors, j / 4, 0)));
    });
    for (let j = 0; j < 4; j++) QUAD(base[j], base[j + 1], top[j + 1], top[j]);
  }

  // ----- tail: a flat forked fan, leaning over onto its lower lobe -----
  {
    const e = spineC(88);
    const ang = 0.44;
    const vd = new THREE.Vector3(0, Math.cos(ang), -Math.sin(ang));
    const tv = tailLoop.map(([u, v]) => V(e.x - 1 + u, e.y + vd.y * v, e.z + vd.z * v, tUV(u, v)));
    TRI(tv[0], tv[1], tv[8]);
    TRI(tv[1], tv[7], tv[8]);
    TRI(tv[1], tv[2], tv[3]);
    TRI(tv[1], tv[3], tv[4]);
    TRI(tv[1], tv[4], tv[7]);
    TRI(tv[4], tv[5], tv[7]);
    TRI(tv[5], tv[6], tv[7]);
  }

  // ----- bumps: real mould blooms on the head, and a flap of dried flesh hanging off it -----
  const hwAt = (x) => {
    for (let s = 0; s < st.length - 1; s++) {
      if (x >= st[s][0] && x <= st[s + 1][0]) {
        const t = (x - st[s][0]) / (st[s + 1][0] - st[s][0]);
        return st[s][3] + (st[s + 1][3] - st[s][3]) * t;
      }
    }
    return 8;
  };
  function lump(cx, cy, rad, hgt) {
    const zb = hwAt(cx) - 0.3;
    const apex = V(cx + R1(-0.5, 0.5), cy + R1(-0.5, 0.5), zb + hgt, hUV(cx, cy));
    const rim = [];
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * Math.PI * 2 + 0.3;
      const rr = rad * R1(0.8, 1.15);
      rim.push(V(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, zb, hUV(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr)));
    }
    for (let j = 0; j < 6; j++) TRI(apex, rim[j], rim[(j + 1) % 6]);
  }
  lump(-76, 22, 4.2, 2.6);
  lump(-62, 48, 3.8, 2.4);
  lump(-88, 20, 3.2, 2.0);
  {
    const f = R.flap;
    const a = V(-68, 50, 11.4, uvR(f, 0.05, 0.02));
    const b = V(-58, 50, 11.0, uvR(f, 0.95, 0.02));
    const c = V(-67.5, 39, 12.4, uvR(f, 0.1, 0.5));
    const d = V(-58.5, 39, 12.2, uvR(f, 0.9, 0.5));
    const e = V(-63, 28, 11.8, uvR(f, 0.5, 0.98));
    QUAD(a, b, d, c);
    TRI(c, d, e);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(gb.p, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(gb.uv, 2));
  geo.setIndex(gb.i);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.86,
    metalness: 0,
    side: THREE.DoubleSide,
    alphaTest: 0.4,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "fish-bones";
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  // convert from mm to metres
  mesh.scale.setScalar(0.001);
  const group = new THREE.Group();
  group.name = "fish bones";
  group.add(mesh);
  return group;
}
