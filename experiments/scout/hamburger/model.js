import * as THREE from "three";

// Half-eaten hamburger, found as junk. One lofted stack (bun, patty, lettuce, top bun)
// with a bite scooped through every layer, plus a hanging cheese slice and a few mould bumps.

const N = 12;
const isBite = (i) => i >= 1 && i <= 4;
const TAU = Math.PI * 2;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ texture */

const SZ = 512;
// regions: outer walls on the left half, bitten (cut) walls on the right half, the same rows
const RG = {
  outB: { x: 0, y: 0, w: 256, h: 40 },
  cutB: { x: 256, y: 0, w: 256, h: 40 },
  outP: { x: 0, y: 40, w: 256, h: 40 },
  cutP: { x: 256, y: 40, w: 256, h: 40 },
  outL: { x: 0, y: 80, w: 256, h: 70 },
  cutC: { x: 256, y: 80, w: 256, h: 32 },
  cutL: { x: 256, y: 112, w: 256, h: 38 },
  outT: { x: 0, y: 150, w: 256, h: 150 },
  cutT: { x: 256, y: 150, w: 256, h: 150 },
  outS: { x: 0, y: 300, w: 256, h: 16 },
  cutS: { x: 256, y: 300, w: 256, h: 16 },
  cheese: { x: 0, y: 320, w: 128, h: 128 },
  pcap: { x: 128, y: 320, w: 128, h: 128 },
  under: { x: 256, y: 320, w: 128, h: 128 },
  mould: { x: 384, y: 320, w: 128, h: 128 },
  bot: { x: 0, y: 448, w: 128, h: 64 },
  dcap: { x: 128, y: 448, w: 128, h: 64 },
};

function hex(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
function rgba(c, a) {
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
}

function paintTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = SZ;
  canvas.height = SZ;
  const ctx = canvas.getContext("2d");
  const R2 = rng(2024);

  const clipTo = (r, fn) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    fn();
    ctx.restore();
  };
  const fill = (r, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(r.x, r.y, r.w, r.h);
  };
  const vgrad = (r, stops) => {
    const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    stops.forEach(([t, c]) => g.addColorStop(t, c));
    ctx.fillStyle = g;
    ctx.fillRect(r.x, r.y, r.w, r.h);
  };
  const speck = (r, n, cols, smin, smax, a) =>
    clipTo(r, () => {
      for (let k = 0; k < n; k++) {
        ctx.fillStyle = rgba(hex(cols[(R2() * cols.length) | 0]), a * (0.5 + R2() * 0.5));
        const s = smin + R2() * (smax - smin);
        ctx.fillRect(r.x + R2() * r.w, r.y + R2() * r.h, s * (1 + R2()), s * (R2() < 0.5 ? 1 : 0.6));
      }
    });
  // soft round dabs; box = optional sub area {x,y,w,h} to place them in
  const dabs = (r, n, col, rmin, rmax, a, box) =>
    clipTo(r, () => {
      const c = hex(col);
      const b = box || r;
      for (let k = 0; k < n; k++) {
        const x = b.x + R2() * b.w;
        const y = b.y + R2() * b.h;
        const rad = rmin + R2() * (rmax - rmin);
        const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, rgba(c, a));
        g.addColorStop(0.45, rgba(c, a * 0.65));
        g.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, TAU);
        ctx.fill();
      }
    });
  const cracks = (r, n, col, seg, a, w, box) =>
    clipTo(r, () => {
      const b = box || r;
      ctx.strokeStyle = rgba(hex(col), a);
      ctx.lineWidth = w;
      for (let k = 0; k < n; k++) {
        let x = b.x + R2() * b.w;
        let y = b.y + R2() * b.h;
        let ang = R2() * TAU;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < seg; s++) {
          ang += (R2() - 0.5) * 1.3;
          x += Math.cos(ang) * (2 + R2() * 5);
          y += Math.sin(ang) * (2 + R2() * 5);
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    });
  const colony = (r, cx, cy, rad, kind) =>
    clipTo(r, () => {
      const pal =
        kind === "blue"
          ? ["#5a8a7e", "#7aa89a", "#3a6a62"]
          : kind === "grey"
            ? ["#8a9878", "#a2ae8e", "#68775c"]
            : ["#d2d6c2", "#b4bca2", "#98a488"];
      const soft = (x, y, rd, col, al) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, rd);
        g.addColorStop(0, rgba(col, al));
        g.addColorStop(0.5, rgba(col, al * 0.55));
        g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, rd, 0, TAU);
        ctx.fill();
      };
      // pale halo, then an irregular heap of soft dabs
      soft(cx, cy, rad * 1.4, hex("#d8dccb"), 0.18);
      const sx = 0.7 + R2() * 0.9;
      const n = Math.round(rad * 1.6) + 5;
      for (let k = 0; k < n; k++) {
        const a = R2() * TAU;
        const d = Math.sqrt(R2()) * rad;
        soft(cx + Math.cos(a) * d * sx, cy + Math.sin(a) * d * (2 - sx) * 0.6, 1 + R2() * rad * 0.35, hex(pal[(R2() * 3) | 0]), 0.5);
      }
      // dark heart: a soft dab and a few spores
      soft(cx, cy, rad * 0.35, hex("#1c2016"), 0.45);
      for (let k = 0; k < Math.round(n / 3); k++) {
        const a = R2() * TAU;
        const d = Math.sqrt(R2()) * rad * 0.5;
        soft(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.8 + R2() * 1.2, hex("#12140d"), 0.7);
      }
      // white fuzz specks round the edge
      for (let k = 0; k < n; k++) {
        const a = R2() * TAU;
        ctx.fillStyle = rgba(hex("#eceede"), 0.5);
        ctx.fillRect(cx + Math.cos(a) * rad * (0.7 + R2() * 0.7), cy + Math.sin(a) * rad * 0.7 * (0.7 + R2() * 0.7), 1, 1);
      }
    });
  const colonies = (r, n, rmin, rmax, box) => {
    const b = box || r;
    const kinds = ["white", "grey", "blue", "grey", "white", "blue"];
    for (let k = 0; k < n; k++) {
      colony(r, b.x + R2() * b.w, b.y + R2() * b.h, rmin + R2() * (rmax - rmin), kinds[(R2() * kinds.length) | 0]);
    }
  };
  const seeds = (r, n, box) =>
    clipTo(r, () => {
      const b = box || r;
      for (let k = 0; k < n; k++) {
        const x = b.x + R2() * b.w;
        const y = b.y + R2() * b.h;
        const a = R2() * TAU;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.scale(1.7, 1);
        ctx.fillStyle = rgba(hex("#2e200f"), 0.5);
        ctx.beginPath();
        ctx.arc(0.6, 0.8, 1.5, 0, TAU);
        ctx.fill();
        ctx.fillStyle = rgba(hex(R2() < 0.5 ? "#b8a272" : "#a08a5e"), 0.9);
        ctx.beginPath();
        ctx.arc(0, 0, 1.5, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    });
  const crumbHoles = (r, n, a, box) => {
    dabs(r, n, "#5e4c2c", 1, 3.2, a, box);
    speck(box || r, n * 3, ["#6b5834", "#c2b185"], 1, 2, 0.5);
  };

  /* ---------- base fill so nothing is ever blank */
  fill({ x: 0, y: 0, w: SZ, h: SZ }, "#5a4a32");

  /* ---------- bottom bun, outer: dry dull crust, dirty low edge */
  {
    const r = RG.outB;
    vgrad(r, [[0, "#a46f32"], [0.5, "#8c5e28"], [1, "#5a3a1c"]]);
    dabs(r, 40, "#c89850", 6, 16, 0.3);
    dabs(r, 55, "#3c2a16", 4, 12, 0.35);
    speck(r, 900, ["#2e2113", "#b59a6a", "#5a3f20"], 1, 2, 0.55);
    cracks(r, 14, "#25190c", 5, 0.7, 1);
    // pale flour bloom
    dabs(r, 12, "#b8aa88", 5, 12, 0.18);
    // dirt and the dark wet line where it lay
    dabs(r, 60, "#2e281d", 3, 9, 0.5, { x: 0, y: 28, w: 256, h: 12 });
    speck({ x: 0, y: 26, w: 256, h: 14 }, 260, ["#8a8272", "#3a342a", "#a89c82"], 1, 2, 0.7);
    ctx.fillStyle = "rgba(18,12,6,0.6)";
    ctx.fillRect(0, 36, 256, 4);
    // damp mould creeping from the cut edge at the top
    colonies(r, 7, 3, 7, { x: 0, y: 0, w: 256, h: 14 });
  }
  /* ---------- bottom bun, cut wall (bite) */
  {
    const r = RG.cutB;
    vgrad(r, [[0, "#3e2d18"], [0.12, "#a48a4c"], [0.55, "#b09454"], [0.9, "#84642c"], [1, "#684820"]]);
    // thin crust band at the low edge
    ctx.fillStyle = "rgba(92,66,34,0.95)";
    ctx.fillRect(r.x, r.y + 33, r.w, 7);
    crumbHoles(r, 120, 0.55, { x: r.x, y: r.y + 4, w: r.w, h: 28 });
    // browned from the patty's grease
    dabs(r, 30, "#4c3720", 4, 10, 0.55, { x: r.x, y: r.y, w: r.w, h: 10 });
    dabs(r, 40, "#4a3418", 5, 12, 0.45);
    speck(r, 500, ["#7a6640", "#cdbd90", "#4a3820"], 1, 2, 0.5);
    colonies(r, 12, 3, 8, { x: r.x, y: r.y + 4, w: r.w, h: 30 });
    dabs(r, 24, "#8a9878", 3, 8, 0.3);
  }
  /* ---------- patty, outer: grey-brown, greasy, dark char */
  {
    const r = RG.outP;
    vgrad(r, [[0, "#4a301a"], [0.2, "#6e4a2a"], [0.65, "#664626"], [1, "#38241a"]]);
    dabs(r, 50, "#2a2018", 4, 11, 0.5);
    dabs(r, 40, "#7a6c54", 3, 9, 0.35);
    speck(r, 1100, ["#24190f", "#a88860", "#7e5c38", "#b89c6e"], 1, 3, 0.6);
    cracks(r, 10, "#1a120a", 6, 0.6, 1);
    dabs(r, 14, "#a89c78", 2, 5, 0.3); // grease sheen
    colonies(r, 4, 3, 6, { x: 0, y: 0, w: 256, h: 40 });
  }
  /* ---------- patty, cut wall: grainy, crust edges */
  {
    const r = RG.cutP;
    vgrad(r, [[0, "#2e231a"], [0.15, "#82603a"], [0.5, "#8e6842"], [0.85, "#7a5836"], [1, "#2a2018"]]);
    speck(r, 1500, ["#a68660", "#4a3d30", "#b49a70", "#3a2e22"], 1, 3, 0.65);
    dabs(r, 30, "#b09068", 2, 6, 0.3); // fat marbling
    dabs(r, 26, "#3a2d20", 3, 8, 0.4);
    cracks(r, 12, "#1c140c", 6, 0.6, 1);
    colonies(r, 2, 3, 5, { x: r.x, y: r.y + 4, w: r.w, h: 30 });
  }
  /* ---------- lettuce, outer: limp dull green, brown frilly edge */
  {
    const r = RG.outL;
    vgrad(r, [[0, "#5a4a24"], [0.12, "#668c2a"], [0.42, "#548026"], [0.5, "#3a5a1c"], [0.62, "#486e22"], [0.9, "#5e862c"], [1, "#54421c"]]);
    dabs(r, 60, "#7ea234", 4, 12, 0.35);
    dabs(r, 60, "#2e4a18", 4, 12, 0.4);
    cracks(r, 50, "#a2ae6c", 8, 0.45, 1); // veins
    cracks(r, 30, "#2d3418", 6, 0.5, 1);
    speck(r, 700, ["#2a3016", "#9aa660", "#7a5a2c"], 1, 2, 0.5);
    dabs(r, 16, "#6b4a22", 3, 8, 0.5, { x: 0, y: 80, w: 256, h: 8 }); // brown torn rim (band 4 edge)
    dabs(r, 20, "#6b4a22", 3, 8, 0.5, { x: 0, y: 140, w: 256, h: 10 }); // brown torn rim (band 5 edge)
    dabs(r, 18, "#26200f", 2, 6, 0.55); // slimy dark spots
  }
  /* ---------- cheese, cut wall: hardened orange-yellow edge */
  {
    const r = RG.cutC;
    vgrad(r, [[0, "#7a4e14"], [0.2, "#dca030"], [0.8, "#cc9024"], [1, "#7a4e14"]]);
    speck(r, 400, ["#7a5a22", "#d2aa52", "#5a3e16"], 1, 2, 0.5);
    cracks(r, 8, "#4a3212", 4, 0.6, 1);
  }
  /* ---------- lettuce, cut wall: pale green cross-section */
  {
    const r = RG.cutL;
    vgrad(r, [[0, "#4a3c1e"], [0.15, "#7a9a32"], [0.5, "#668c2a"], [0.85, "#7a9a32"], [1, "#443820"]]);
    speck(r, 500, ["#3e4a20", "#aab870", "#5e6c30"], 1, 2, 0.55);
    cracks(r, 12, "#c4cf92", 5, 0.4, 1);
    dabs(r, 10, "#2b2410", 2, 5, 0.5);
  }
  /* ---------- top bun, outer dome: toasty dull crust, seeds, cracks, grease */
  {
    const r = RG.outT;
    vgrad(r, [[0, "#bc8a3c"], [0.35, "#ac7630"], [0.7, "#8e5c26"], [1, "#5c3a1c"]]);
    dabs(r, 90, "#d09c54", 7, 20, 0.3);
    dabs(r, 90, "#3d2a15", 6, 18, 0.35);
    dabs(r, 14, "#2a1c0e", 9, 20, 0.4); // grease stains
    speck(r, 2200, ["#2e2113", "#b59a6a", "#5a3f20", "#8e7242"], 1, 2, 0.55);
    cracks(r, 32, "#22160a", 7, 0.7, 1);
    cracks(r, 24, "#b09c74", 6, 0.35, 1); // pale dried wrinkles
    seeds(r, 150, { x: 0, y: 150, w: 256, h: 105 });
    dabs(r, 20, "#c4baa0", 4, 12, 0.1); // dust
    // damp low edge: darker, mould
    dabs(r, 60, "#33261a", 3, 9, 0.5, { x: 0, y: 270, w: 256, h: 30 });
    colonies(r, 9, 3, 8, { x: 0, y: 262, w: 256, h: 36 });
    speck({ x: 0, y: 285, w: 256, h: 15 }, 200, ["#8a8272", "#3a342a"], 1, 2, 0.7);
  }
  /* ---------- top bun, cut wall: crumb, toasted lower lip, crust on top, mould */
  {
    const r = RG.cutT;
    vgrad(r, [[0, "#4a3420"], [0.06, "#5e4426"], [0.12, "#a08848"], [0.5, "#b09858"], [0.85, "#9c8244"], [0.95, "#664c2a"], [1, "#3e2c1a"]]);
    crumbHoles(r, 260, 0.55, { x: r.x, y: r.y + 14, w: r.w, h: 124 });
    dabs(r, 50, "#5a3e1e", 5, 14, 0.5, { x: r.x, y: r.y + 120, w: r.w, h: 30 });
    dabs(r, 60, "#4a3418", 5, 14, 0.45);
    dabs(r, 20, "#9a9078", 5, 12, 0.12);
    speck(r, 900, ["#7a6640", "#cdbd90", "#4a3820"], 1, 2, 0.5);
    colonies(r, 22, 6, 18, { x: r.x, y: r.y + 40, w: r.w, h: 108 });
    colonies(r, 20, 3, 7, { x: r.x, y: r.y + 30, w: r.w, h: 118 });
    dabs(r, 36, "#8a9878", 3, 9, 0.25, { x: r.x, y: r.y + 60, w: r.w, h: 90 });
    dabs(r, 30, "#2c2a1c", 3, 8, 0.3, { x: r.x, y: r.y + 60, w: r.w, h: 90 });
  }
  /* ---------- bun step faces */
  for (const r of [RG.outS, RG.cutS]) {
    vgrad(r, [[0, "#5a4224"], [1, "#2e2212"]]);
    speck(r, 150, ["#7a6640", "#2a1e10"], 1, 2, 0.6);
    colonies(r, 2, 2, 4);
  }
  /* ---------- cheese slice */
  {
    const r = RG.cheese;
    vgrad(r, [[0, "#d49c26"], [0.6, "#c48c20"], [1, "#905e18"]]);
    dabs(r, 40, "#e4b040", 6, 16, 0.3);
    dabs(r, 50, "#5a3c14", 5, 14, 0.45);
    speck(r, 1100, ["#6a4818", "#d4ae58", "#54381a"], 1, 2, 0.5);
    cracks(r, 18, "#3e2a0e", 6, 0.65, 1);
    // hardened dark edge on all sides
    ctx.fillStyle = "rgba(70,44,14,0.5)";
    ctx.fillRect(r.x, r.y, r.w, 6);
    ctx.fillRect(r.x, r.y, 6, r.h);
    ctx.fillRect(r.x + r.w - 6, r.y, 6, r.h);
    ctx.fillStyle = "rgba(60,38,12,0.65)";
    ctx.fillRect(r.x, r.y + r.h - 12, r.w, 12);
    dabs(r, 6, "#e0bf66", 2, 5, 0.4); // sweat
    dabs(r, 5, "#2a2410", 3, 8, 0.45);
    colonies(r, 5, 3, 8, { x: r.x, y: r.y + 30, w: r.w, h: 90 });
  }
  /* ---------- patty top (exposed where the bun slid) */
  {
    const r = RG.pcap;
    vgrad(r, [[0, "#62402a"], [1, "#583a22"]]);
    dabs(r, 50, "#2a2018", 5, 14, 0.5);
    dabs(r, 30, "#7e7058", 4, 10, 0.35);
    dabs(r, 14, "#9a8a64", 2, 5, 0.35); // grease pools
    speck(r, 1300, ["#24190f", "#a88860", "#7e5c38", "#b89c6e"], 1, 3, 0.6);
    cracks(r, 14, "#1a120a", 6, 0.6, 1);
    colonies(r, 3, 3, 7);
    dabs(r, 10, "#4a5a28", 4, 9, 0.35); // lettuce slime stain
  }
  /* ---------- top bun underside */
  {
    const r = RG.under;
    fill(r, "#ac9458");
    // toasted rim, dark all round the edge
    const g = ctx.createRadialGradient(r.x + 64, r.y + 64, 20, r.x + 64, r.y + 64, 66);
    g.addColorStop(0, "rgba(90,66,34,0)");
    g.addColorStop(0.75, "rgba(90,66,34,0.35)");
    g.addColorStop(1, "rgba(60,40,20,0.95)");
    ctx.fillStyle = g;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    crumbHoles(r, 120, 0.5);
    dabs(r, 30, "#5a4222", 4, 12, 0.35);
    dabs(r, 14, "#2c2412", 3, 8, 0.4); // grease
    speck(r, 800, ["#7a6640", "#cdbd90", "#4a3820"], 1, 2, 0.5);
    colonies(r, 9, 6, 15);
  }
  /* ---------- mould swatch for the real bumps */
  {
    const r = RG.mould;
    fill(r, "#6e7a5c");
    dabs(r, 60, "#a8b094", 3, 10, 0.45);
    dabs(r, 40, "#48685a", 3, 9, 0.55);
    dabs(r, 24, "#1a1c14", 2, 5, 0.6);
    speck(r, 800, ["#e2e6d4", "#46605a", "#a8b496"], 1, 2, 0.6);
  }
  /* ---------- underside: dirt */
  {
    const r = RG.bot;
    fill(r, "#3c3226");
    dabs(r, 40, "#1c1710", 4, 12, 0.6);
    dabs(r, 30, "#6a5c44", 3, 9, 0.4);
    speck(r, 700, ["#8a8272", "#1a150e", "#a89c82"], 1, 2, 0.7);
  }
  /* ---------- dome top cap */
  {
    const r = RG.dcap;
    fill(r, "#ac7630");
    dabs(r, 30, "#d09c54", 5, 14, 0.3);
    dabs(r, 30, "#3d2a15", 4, 12, 0.35);
    speck(r, 700, ["#2e2113", "#b59a6a", "#5a3f20"], 1, 2, 0.55);
    cracks(r, 10, "#22160a", 6, 0.7, 1);
    seeds(r, 24);
  }

  /* ---------- whole-sheet finish: grain and soft blotches so no patch is flat */
  const all = { x: 0, y: 0, w: SZ, h: SZ };
  dabs(all, 160, "#1e160c", 5, 16, 0.12);
  dabs(all, 100, "#d8b878", 4, 12, 0.08);
  speck(all, 6000, ["#1a1209", "#d2c49c", "#6a5230"], 1, 1.6, 0.18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ------------------------------------------------------------------ geometry */

const uvOf = (px, py) => [px / SZ, 1 - py / SZ];

export default function make() {
  const R = rng(11);
  const tex = paintTexture();

  // ring: y, outer radius (or fn), bite radius, options
  function ring(y, r, bite, o = {}) {
    const cx = o.cx || 0;
    const cz = o.cz || 0;
    const rough = o.rough ?? 0.0012;
    const tilt = o.tilt || 0;
    const sg = o.sgn || 1;
    const sc = o.scal ?? 1;
    const rad = [];
    const dy = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      let rr;
      if (isBite(i)) rr = bite + sg * (i % 2 ? 1 : -1) * 0.0035 * sc + (R() - 0.5) * 0.004 * sc;
      else rr = (typeof r === "function" ? r(i) : r) + (R() - 0.5) * 2 * rough;
      rad.push(rr);
      dy.push(tilt * Math.cos(a) + (o.dyn ? (R() - 0.5) * o.dyn : 0) + (o.dyf ? o.dyf(i) : 0));
    }
    return { y, cx, cz, rad, dy };
  }
  const P = (rg, i) => {
    const k = ((i % N) + N) % N;
    const a = (k / N) * TAU;
    return [rg.cx + rg.rad[k] * Math.cos(a), rg.y + rg.dy[k], rg.cz + rg.rad[k] * Math.sin(a)];
  };

  const lettuceDroop = (i) => ({ 7: -0.002, 8: -0.006, 9: -0.0085, 10: -0.0075, 11: -0.003 })[i] || 0;
  const lettuceR = (i) => ({ 5: 0.0385, 6: 0.0405, 7: 0.0465, 8: 0.0495, 9: 0.0485, 10: 0.0505, 11: 0.0455, 0: 0.0375 })[i];
  const rg = [
    ring(0.0, 0.0315, 0.032, { rough: 0.0012, scal: 0.5 }),
    ring(0.0078, 0.0375, 0.026, { sgn: 1 }),
    ring(0.0158, 0.0365, 0.024, { sgn: -1, dyn: 0.001 }),
    ring(0.0166, 0.0405, 0.0285, { cx: -0.002, sgn: 1, rough: 0.0016 }),
    ring(0.0278, 0.0415, 0.0245, { cx: -0.002, sgn: -1, rough: 0.0018, dyn: 0.0012 }),
    // 5: lettuce edge
    ring(0.0286, (i) => lettuceR(i) + (i % 2 ? 0.003 : -0.002), 0.0305, { cx: -0.002, rough: 0.0025, dyn: 0.0034, dyf: lettuceDroop }),
    // 6..9: top bun, slid to +X and tilted
    ring(0.0316, 0.0395, 0.0255, { cx: 0.006, cz: -0.004, tilt: -0.005, sgn: 1 }),
    ring(0.0372, 0.0415, 0.0235, { cx: 0.007, cz: -0.005, tilt: -0.0045, sgn: -1, rough: 0.0018 }),
    ring(0.0515, 0.03, 0.0195, { cx: 0.008, cz: -0.005, tilt: -0.0025, sgn: 1 }),
    ring(0.0595, 0.0105, 0.0075, { cx: 0.0085, cz: -0.005, tilt: -0.001, sgn: -1, rough: 0.0006, dyn: 0.0004, scal: 0.3 }),
  ];

  // bands: [lower ring, upper ring, section, material, row at lower ring, row at upper ring]
  const BANDS = [
    [0, 1, "A", 0, 40, 18],
    [1, 2, "A", 0, 18, 0],
    [2, 3, "B", 0, 316, 300],
    [3, 4, "C", 1, 80, 40],
    [4, 5, "D1", 1, 112, 80],
    [5, 6, "D2", 1, 150, 112],
    [6, 7, "E", 0, 300, 250],
    [7, 8, "E", 0, 250, 190],
    [8, 9, "E", 0, 190, 150],
  ];

  const verts = [];
  const keyMap = new Map();
  const tris = [];
  const V = (key, p, uv) => {
    let i = keyMap.get(key);
    if (i === undefined) {
      i = verts.length;
      verts.push({ p, uv, n: [0, 0, 0] });
      keyMap.set(key, i);
    }
    return i;
  };
  const tri = (a, b, c, m) => {
    tris.push({ a, b, c, m });
    const A = verts[a].p;
    const B = verts[b].p;
    const C = verts[c].p;
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2];
    const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const k of [a, b, c]) {
      verts[k].n[0] += n[0];
      verts[k].n[1] += n[1];
      verts[k].n[2] += n[2];
    }
  };

  // wall bands
  BANDS.forEach(([lo, up, sec, mat, rowLo, rowUp], b) => {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const cut = i <= 4;
      const g = cut ? "c" : "o";
      const uCoord = (vi) => {
        if (cut) return 257.5 + (253 * vi) / 5;
        const ii = vi < 5 ? vi + 12 : vi;
        return 1.5 + (253 * (ii - 5)) / 7;
      };
      const vi0 = i;
      const vi1 = cut ? i + 1 : i === 11 ? 12 : i + 1;
      const mk = (ringIdx, vi, row, vIdx) =>
        V(`${sec}|${ringIdx}|${vIdx}|${g}`, P(rg[ringIdx], vIdx), uvOf(uCoord(vi), row));
      const l0 = mk(lo, vi0, rowLo, i);
      const l1 = mk(lo, vi1, rowLo, j);
      const u0 = mk(up, vi0, rowUp, i);
      const u1 = mk(up, vi1, rowUp, j);
      tri(l0, u0, l1, mat);
      tri(u0, u1, l1, mat);
    }
  });

  // planar uv into a region from world x,z
  const planar = (rect, x, z, cx, cz, span) =>
    uvOf(rect.x + rect.w * (0.5 + (x - cx) / span), rect.y + rect.h * (0.5 + (z - cz) / span));

  // caps. dir up: (c, p[i+1], p[i]); down: (c, p[i], p[i+2])
  const capUp = (name, ringIdx, centre, rect, span, mat) => {
    const r = rg[ringIdx];
    const cv = V(`${name}|c`, centre, planar(rect, centre[0], centre[2], r.cx, r.cz, span));
    for (let i = 0; i < N; i++) {
      const p0 = P(r, i);
      const p1 = P(r, i + 1);
      const a = V(`${name}|${i}`, p0, planar(rect, p0[0], p0[2], r.cx, r.cz, span));
      const b = V(`${name}|${(i + 1) % N}`, p1, planar(rect, p1[0], p1[2], r.cx, r.cz, span));
      tri(cv, b, a, mat);
    }
  };
  const capDown = (name, ringIdx, centre, rect, span, mat) => {
    const r = rg[ringIdx];
    const cv = V(`${name}|c`, centre, planar(rect, centre[0], centre[2], r.cx, r.cz, span));
    for (let i = 0; i < N; i += 2) {
      const p0 = P(r, i);
      const p1 = P(r, i + 2);
      const a = V(`${name}|${i}`, p0, planar(rect, p0[0], p0[2], r.cx, r.cz, span));
      const b = V(`${name}|${(i + 2) % N}`, p1, planar(rect, p1[0], p1[2], r.cx, r.cz, span));
      tri(cv, a, b, mat);
    }
  };
  // dome top, patty top, bun undersides
  capUp("dome", 9, [rg[9].cx, rg[9].y + 0.0012, rg[9].cz], RG.dcap, 0.03, 0);
  capUp("pcap", 4, [rg[4].cx, rg[4].y - 0.0022, rg[4].cz], RG.pcap, 0.09, 1);
  capDown("under", 6, [rg[6].cx, rg[6].y + 0.0012, rg[6].cz], RG.under, 0.09, 0);
  capDown("base", 0, [rg[0].cx, rg[0].y, rg[0].cz], RG.bot, 0.09, 0);

  // cheese slice: a thin sheet from under the top bun, drooping over the edge on the -X side
  {
    const phi = (192 * Math.PI) / 180;
    const d = [Math.cos(phi), Math.sin(phi)];
    const t = [-Math.sin(phi), Math.cos(phi)];
    const rows = [
      { d: 0.026, y: 0.0288, w: [-0.0185, 0.0, 0.0185], dy: [0, 0, 0] },
      { d: 0.04, y: 0.0286, w: [-0.0188, 0.0, 0.019], dy: [0.0004, 0.0008, 0] },
      { d: 0.0485, y: 0.0224, w: [-0.0175, 0.001, 0.0195], dy: [0.0012, 0, -0.0016] },
      { d: 0.0518, y: 0.0098, w: [-0.0158, 0.003, 0.0188], dy: [0.0012, -0.0016, 0.0024] },
    ];
    const ids = rows.map((row, k) =>
      row.w.map((w, m) => {
        const x = d[0] * row.d + t[0] * w - 0.002;
        const z = d[1] * row.d + t[1] * w;
        return V(`ch|${k}|${m}`, [x, row.y + row.dy[m], z], uvOf(2 + (124 * m) / 2 + RG.cheese.x, RG.cheese.y + 2 + (124 * k) / 3));
      }),
    );
    for (let k = 0; k < 3; k++) {
      for (let m = 0; m < 2; m++) {
        const a = ids[k][m], b = ids[k][m + 1], c = ids[k + 1][m], e = ids[k + 1][m + 1];
        for (const [p, q, r2] of [[a, c, b], [b, c, e]]) {
          // face up
          const A = verts[p].p, B = verts[q].p, C = verts[r2].p;
          const ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]);
          if (ny < 0) tri(p, r2, q, 0);
          else tri(p, q, r2, 0);
        }
      }
    }
  }

  // real mould bumps on the cut walls: small three-sided pyramids
  const bump = (name, band, i, size, height) => {
    const [lo, up] = BANDS[band];
    const j = (i + 1) % N;
    const c = [P(rg[lo], i), P(rg[lo], j), P(rg[up], i), P(rg[up], j)];
    const mid = [0, 1, 2].map((k) => (c[0][k] + c[1][k] + c[2][k] + c[3][k]) / 4);
    const e1 = [c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]];
    const e2 = [c[2][0] - c[0][0], c[2][1] - c[0][1], c[2][2] - c[0][2]];
    let n = [e2[1] * e1[2] - e2[2] * e1[1], e2[2] * e1[0] - e2[0] * e1[2], e2[0] * e1[1] - e2[1] * e1[0]];
    const nl = Math.hypot(...n) || 1;
    n = n.map((v) => v / nl);
    // orient away from the stack's axis so the bump grows out of the bitten wall into the pocket
    const ax = rg[lo].cx;
    const az = rg[lo].cz;
    if (n[0] * (mid[0] - ax) + n[2] * (mid[2] - az) < 0) n = n.map((v) => -v);
    const eu = e1.map((v) => v / (Math.hypot(...e1) || 1));
    const ev = [n[1] * eu[2] - n[2] * eu[1], n[2] * eu[0] - n[0] * eu[2], n[0] * eu[1] - n[1] * eu[0]];
    const base = [0, 1, 2].map((k) => {
      const a = (k / 3) * TAU + 0.4;
      return [0, 1, 2].map((m) => mid[m] + (eu[m] * Math.cos(a) + ev[m] * Math.sin(a)) * size);
    });
    const apex = [0, 1, 2].map((m) => mid[m] + n[m] * height);
    const uvs3 = [[30, 40], [95, 50], [60, 95], [64, 60]].map(([a, b]) => uvOf(RG.mould.x + a, RG.mould.y + b));
    const pts = [base[0], base[1], base[2], apex];
    const id = pts.map((p, k) => V(`${name}|${k}`, p, uvs3[k]));
    for (const [p, q, r2] of [[0, 1, 3], [1, 2, 3], [2, 0, 3]]) {
      const A = pts[p], B = pts[q], C = pts[r2];
      const tn = [
        (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]),
        (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]),
        (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]),
      ];
      const cen = [0, 1, 2].map((m) => (A[m] + B[m] + C[m]) / 3 - mid[m]);
      if (tn[0] * cen[0] + tn[1] * cen[1] + tn[2] * cen[2] < 0) tri(id[p], id[r2], id[q], 0);
      else tri(id[p], id[q], id[r2], 0);
    }
  };
  bump("m1", 6, 1, 0.0042, 0.0024);
  bump("m2", 6, 3, 0.0038, 0.0022);
  bump("m3", 7, 2, 0.0048, 0.0026);
  bump("m4", 7, 0, 0.004, 0.0024);
  bump("m5", 1, 2, 0.0038, 0.0022);

  // recentre on the ground under the middle of the box
  let mn = [Infinity, Infinity, Infinity];
  let mx = [-Infinity, -Infinity, -Infinity];
  for (const v of verts)
    for (let k = 0; k < 3; k++) {
      mn[k] = Math.min(mn[k], v.p[k]);
      mx[k] = Math.max(mx[k], v.p[k]);
    }
  const off = [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2];

  const pos = new Float32Array(verts.length * 3);
  const nor = new Float32Array(verts.length * 3);
  const uvs = new Float32Array(verts.length * 2);
  verts.forEach((v, i) => {
    pos[i * 3] = v.p[0] - off[0];
    pos[i * 3 + 1] = v.p[1] - off[1];
    pos[i * 3 + 2] = v.p[2] - off[2];
    const l = Math.hypot(...v.n) || 1;
    nor[i * 3] = v.n[0] / l;
    nor[i * 3 + 1] = v.n[1] / l;
    nor[i * 3 + 2] = v.n[2] / l;
    uvs[i * 2] = v.uv[0];
    uvs[i * 2 + 1] = v.uv[1];
  });
  const idx = [[], []];
  for (const t of tris) idx[t.m].push(t.a, t.b, t.c);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex([...idx[0], ...idx[1]]);
  geo.addGroup(0, idx[0].length, 0);
  geo.addGroup(idx[0].length, idx[1].length, 1);

  const dry = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
  const wet = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58, metalness: 0, side: THREE.DoubleSide });

  const mesh = new THREE.Mesh(geo, [dry, wet]);
  mesh.name = "hamburger";
  const group = new THREE.Group();
  group.name = "hamburger";
  group.add(mesh);
  return group;
}
