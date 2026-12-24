import * as THREE from "three";

// A sprung wooden snap trap, 100 x 47 x 14 mm. Long axis X, bait end +X.
// Base top is y = TOP; every metal part sits on it.
const TOP = 0.008, HL = 0.05, HW = 0.0235;
const S = 512;

// Atlas regions, in canvas pixels [x, y, w, h].
const R = {
  top: [4, 4, 400, 188],
  pedal: [412, 4, 96, 96],
  cap: [412, 108, 48, 48],
  wire: [4, 200, 504, 32],
  coil: [4, 240, 256, 64],
  bottom: [268, 240, 240, 113],
  sideA: [4, 364, 504, 36],
  sideB: [4, 412, 504, 36],
  gnaw: [4, 462, 320, 44],
};

// The gnawed corner (+X, +Z): [x, z] on the top face; the underside is bitten less.
const BITE = [
  [HL, 0.0034], [0.0436, 0.0082], [0.0456, 0.0128], [0.0402, 0.0182], [0.039, 0.0212], [0.0302, HW],
];
const BITE_LOW = BITE.map(([x, z], i) =>
  i === 0 || i === BITE.length - 1 ? [x, z] : [x + (HL - x) * 0.45, z + (HW - z) * 0.45]);

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTextures() {
  const rand = rng(1187);
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = S; return c; };
  const colour = mk(), height = mk();
  const g = colour.getContext("2d", { willReadFrequently: true });
  const h = height.getContext("2d", { willReadFrequently: true });
  h.fillStyle = "#808080"; h.fillRect(0, 0, S, S);
  g.fillStyle = "#7f796d"; g.fillRect(0, 0, S, S);

  const clip = (ctx, [x, y, w, ht], pad, fn) => {
    ctx.save(); ctx.beginPath(); ctx.rect(x - pad, y - pad, w + pad * 2, ht + pad * 2); ctx.clip(); fn(); ctx.restore();
  };
  // soft round dab
  const dab = (ctx, x, y, r, rgb, a, sx = 1, sy = 1) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = gr; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
  };
  const fill = (reg, c, pad = 4) => { g.fillStyle = c; g.fillRect(reg[0] - pad, reg[1] - pad, reg[2] + pad * 2, reg[3] + pad * 2); };

  // ---- grey pine: soft unevenness, then long faint grain
  const pine = (reg, lines) => {
    fill(reg, "#827c6f");
    const [x, y, w, ht] = reg;
    clip(g, reg, 4, () => {
      for (let i = 0; i < (w * ht) / 700; i++) {
        dab(g, x + rand() * w, y + rand() * ht, 14 + rand() * 26, rand() < 0.5 ? "102,97,86" : "150,144,129", 0.12, 2, 1);
      }
      for (let i = 0; i < lines; i++) {
        let py = y + ((i + 0.2 + rand() * 0.6) / lines) * ht;
        const dark = 0.1 + rand() * 0.16, wide = 1 + rand() * 2.2;
        let px = x - 8;
        while (px < x + w + 8) {
          const len = 16 + rand() * 30, ny = py + (rand() - 0.5) * 2.4;
          for (const [ctx, style] of [[g, `rgba(70,62,50,${dark * (0.6 + rand() * 0.6)})`], [h, `rgba(60,60,60,${dark})`]]) {
            ctx.strokeStyle = style; ctx.lineWidth = wide * (0.7 + rand() * 0.6); ctx.lineCap = "butt";
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + len, ny); ctx.stroke();
          }
          px += len; py = ny;
        }
      }
    });
  };
  pine(R.top, 17);
  pine(R.bottom, 11);
  pine(R.sideA, 4);
  pine(R.sideB, 4);

  // end grain on the two short ends: growth rings, faint arcs
  const endGrain = (x, w, y, ht) => clip(g, [x, y, w, ht], 0, () => {
    g.fillStyle = "rgba(108,96,76,0.35)"; g.fillRect(x, y, w, ht);
    for (let r = 10; r < w * 1.2; r += 6 + rand() * 5) {
      g.strokeStyle = `rgba(68,56,40,${0.16 + rand() * 0.14})`; g.lineWidth = 1.5 + rand() * 1.5;
      g.beginPath(); g.arc(x + w * 0.32, y + ht + 14, r, Math.PI, Math.PI * 2); g.stroke();
    }
  });
  endGrain(R.sideA[0] + 340, 164, R.sideA[1] - 4, R.sideA[3] + 8);
  endGrain(R.sideB[0] + 283, 108, R.sideB[1] - 4, R.sideB[3] + 8);

  const [tx, ty] = R.top;
  const P = (x, z) => [tx + (x + HL) * 4000, ty + (z + HW) * 4000];

  // ---- faded red print on the back half
  {
    const c = document.createElement("canvas"); c.width = 160; c.height = 108;
    const p = c.getContext("2d");
    const red = "#813a30";
    p.fillStyle = red; p.strokeStyle = red; p.textAlign = "center"; p.textBaseline = "alphabetic";
    p.lineWidth = 3; p.strokeRect(3, 3, 154, 102);
    const word = (s, y, size, w) => {
      p.font = `900 ${size}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
      p.fillText(s, 80, y, w);
    };
    word("PANTRY", 37, 35, 140);
    word("WARDEN", 70, 35, 140);
    p.fillRect(14, 77, 132, 3);
    word("SPRING TRAP  No.3", 98, 16, 138);
    p.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 330; i++) dab(p, rand() * 160, rand() * 108, 2 + rand() * 7, "0,0,0", 0.32);
    for (let i = 0; i < 7; i++) dab(p, 100 + rand() * 60, rand() * 108, 14 + rand() * 14, "0,0,0", 0.25);
    const [px, py] = P(-0.0275, -0.0055);
    g.globalAlpha = 0.86; g.drawImage(c, px - 76, py - 51, 152, 103); g.globalAlpha = 1;
  }

  // ---- rust soaked into the wood under the spring: one ragged band
  clip(g, R.top, 4, () => {
    for (let i = 0; i < 520; i++) {
      const t = rand();
      const z = -0.0205 + t * 0.041;
      const spread = 0.0036 + 0.0022 * Math.sin(t * 9.1 + 1) + 0.0012 * Math.sin(t * 23);
      const x = (rand() + rand() - 1) * spread * 1.35 + 0.0004;
      const [px, py] = P(x, z + (rand() - 0.5) * 0.003);
      dab(g, px, py, 3 + rand() * 8, rand() < 0.7 ? "96,59,35" : "68,43,29", 0.2, 1.5, 0.85);
    }
    // bleeding along the grain
    for (let i = 0; i < 46; i++) {
      const [px, py] = P((rand() < 0.7 ? -1 : 1) * (0.003 + rand() * 0.005), (rand() - 0.5) * 0.034);
      dab(g, px, py, 4 + rand() * 6, "100,64,38", 0.3, 2.8, 0.35);
    }
  });

  // ---- dark stain at the bait, greasy and soft
  clip(g, R.top, 4, () => {
    for (let i = 0; i < 420; i++) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand());
      const k = 1 + 0.25 * Math.sin(a * 3 + 2) + 0.15 * Math.sin(a * 7);
      const [px, py] = P(0.022 + Math.cos(a) * r * 0.0165 * k, 0.001 + Math.sin(a) * r * 0.0148 * k);
      dab(g, px, py, 4 + rand() * 9, rand() < 0.6 ? "52,38,25" : "34,26,19", 0.15, 1.2, 0.9);
    }
  });

  // chewed rim on the top face beside the bite
  clip(g, R.top, 4, () => {
    for (let i = 0; i < BITE.length - 1; i++) {
      for (let k = 0; k < 14; k++) {
        const t = k / 14, a = BITE[i], b = BITE[i + 1];
        const [px, py] = P(a[0] + (b[0] - a[0]) * t - rand() * 0.0009, a[1] + (b[1] - a[1]) * t - rand() * 0.0009);
        dab(g, px, py, 3 + rand() * 4, "150,133,104", 0.3);
      }
      const t = 0.25 + rand() * 0.5;
      const [mx, my] = P(BITE[i][0] + (BITE[i + 1][0] - BITE[i][0]) * t, BITE[i][1] + (BITE[i + 1][1] - BITE[i][1]) * t);
      const len = 5 + rand() * 9, lean = 0.6 + rand() * 0.5;
      for (const off of [0, 4]) {
        for (let k = 0; k < 8; k++) {
          dab(g, mx + off - (k / 7) * len * lean, my - (k / 7) * len * 0.7, 2.4 * (1 - k / 11), "70,53,34", 0.4);
        }
      }
    }
  });

  // ---- the bitten faces: paler, dirtied wood with paired tooth furrows
  {
    const [x, y, w, ht] = R.gnaw;
    fill(R.gnaw, "#877a65");
    clip(g, R.gnaw, 4, () => {
      for (let i = 0; i < 90; i++) dab(g, x + rand() * w, y + rand() * ht, 6 + rand() * 12, rand() < 0.55 ? "92,76,54" : "164,148,117", 0.22);
      // short scoops, mostly in pairs, each tapering out, at uneven places
      for (let i = 3; i < w; i += 13 + rand() * 18) {
        const lean = 2 + rand() * 9, y0 = y - 4 + rand() * 20, len = 14 + rand() * 20;
        for (const off of rand() < 0.75 ? [0, 8] : [0]) {
          for (let k = 0; k <= 24; k++) {
            const t = k / 24, px = x + i + off + lean * t * t, py = y0 + len * t;
            dab(g, px, py, 4.6 * (1 - t * 0.7), "70,54,36", 0.16);
            dab(g, px + 4, py, 3.6 * (1 - t * 0.7), "172,157,126", 0.09);
            dab(h, px, py, 5.5 * (1 - t * 0.6), "20,20,20", 0.2);
          }
        }
      }
      // grime along the foot of the bite
      for (let i = 0; i < 90; i++) dab(g, x + rand() * w, y + ht - rand() * rand() * 16, 4 + rand() * 7, "72,62,46", 0.22);
    });
  }

  // ---- tin pedal: dull grey, a pressed rim and bait cup, dark crust at the cup
  {
    const [x, y, w, ht] = R.pedal;
    const cx = x + w / 2, cy = y + ht / 2;
    fill(R.pedal, "#85847b");
    clip(g, R.pedal, 4, () => {
      for (let i = 0; i < 40; i++) dab(g, x + rand() * w, y + rand() * ht, 8 + rand() * 18, rand() < 0.5 ? "96,94,86" : "154,154,145", 0.22);
      // pressed rim: light edge above, shade below
      for (const [dy, col] of [[0, "rgba(174,174,164,0.75)"], [3, "rgba(70,66,58,0.6)"]]) {
        g.strokeStyle = col; g.lineWidth = 3; g.strokeRect(x + 9, y + 9 + dy, w - 18, ht - 21);
      }
      h.strokeStyle = "#c8c8c8"; h.lineWidth = 5; h.strokeRect(x + 10, y + 11, w - 20, ht - 22);
      for (let i = 0; i < 300; i++) {
        const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * (31 + 7 * Math.sin(a * 3) + 4 * Math.sin(a * 5 + 1));
        dab(g, cx + 3 + Math.cos(a) * r, cy + 2 + Math.sin(a) * r, 3 + rand() * 7, rand() < 0.6 ? "68,47,28" : "40,30,20", 0.2);
      }
      for (let i = 0; i < 80; i++) dab(g, cx + 2 + (rand() + rand() - 1) * 14, cy + (rand() + rand() - 1) * 12, 2 + rand() * 6, "34,25,17", 0.35);
    });
    dab(h, cx, cy, 16, "20,20,20", 0.9);
  }

  // ---- wire: dull steel mostly gone over to brown rust
  {
    const [x, y, w, ht] = R.wire;
    fill(R.wire, "#77736a");
    clip(g, R.wire, 4, () => {
      for (let i = 0; i < 520; i++) {
        const u = rand() * w;
        if (Math.sin(u * 0.052) + Math.sin(u * 0.131 + 2) > 1.15) continue; // bare stretches
        dab(g, x + u, y + rand() * ht, 4 + rand() * 9, ["100,68,48", "82,55,40", "115,80,56"][(rand() * 3) | 0], 0.55, 1.6, 1);
      }
      for (let i = 0; i < 260; i++) dab(g, x + rand() * w, y + rand() * ht, 1 + rand() * 2, "70,45,32", 0.45);
    });
    for (let i = 0; i < 500; i++) dab(h, x + rand() * w, y + rand() * ht, 1 + rand() * 2.5, rand() < 0.5 ? "90,90,90" : "170,170,170", 0.6);
  }

  // ---- coil: close-wound turns, one per period, slightly slanted
  {
    const [x, y, w, ht] = R.coil;
    const pad = 4, turns = 7;
    const ci = g.getImageData(x - pad, y - pad, w + pad * 2, ht + pad * 2);
    const hi = h.getImageData(x - pad, y - pad, w + pad * 2, ht + pad * 2);
    for (let j = 0; j < ci.height; j++) {
      for (let i = 0; i < ci.width; i++) {
        const u = (i - pad) / w, v = (j - pad) / ht;
        const phase = (((u * turns + v * 0.4) % 1) + 1) % 1;
        const ridge = Math.sqrt(Math.max(0, Math.sin(phase * Math.PI)));
        const rust = 0.5 + 0.5 * Math.sin(u * 11 + Math.sin(v * 6.283) * 2) * Math.cos(v * 6.283 + u * 5);
        const base = rust > 0.22 ? [101, 72, 53] : [108, 103, 93];
        const k = 0.5 + 0.64 * ridge + (rand() - 0.5) * 0.14;
        const o = (j * ci.width + i) * 4;
        ci.data[o] = base[0] * k; ci.data[o + 1] = base[1] * k; ci.data[o + 2] = base[2] * k; ci.data[o + 3] = 255;
        hi.data[o] = hi.data[o + 1] = hi.data[o + 2] = 40 + ridge * 190; hi.data[o + 3] = 255;
      }
    }
    g.putImageData(ci, x - pad, y - pad);
    h.putImageData(hi, x - pad, y - pad);
  }
  {
    const [x, y, w, ht] = R.cap;
    const cx = x + w / 2, cy = y + ht / 2;
    fill(R.cap, "#7d5438");
    clip(g, R.cap, 4, () => {
      for (let i = 0; i < 40; i++) dab(g, x + rand() * w, y + rand() * ht, 3 + rand() * 8, rand() < 0.5 ? "92,60,40" : "140,110,84", 0.4);
      dab(g, cx, cy, 19, "30,22,16", 0.95); dab(g, cx, cy, 14, "30,22,16", 0.9);
    });
  }

  // ---- fine grain over everything, a few percent
  {
    const img = g.getImageData(0, 0, S, S), d = img.data;
    const n = 257, lattice = Float32Array.from({ length: n * n }, () => rand() - 0.5);
    for (let j = 0; j < S; j++) {
      for (let i = 0; i < S; i++) {
        const v = lattice[(j >> 1) * n + (i >> 1)] * 9 + (rand() - 0.5) * 6;
        const o = (j * S + i) * 4;
        d[o] += v; d[o + 1] += v; d[o + 2] += v;
      }
    }
    g.putImageData(img, 0, 0);
  }

  // ---- height to normal map
  const normal = mk(), nctx = normal.getContext("2d");
  const src = h.getImageData(0, 0, S, S).data, out = nctx.createImageData(S, S);
  const at = (i, j) => src[(Math.min(S - 1, Math.max(0, j)) * S + Math.min(S - 1, Math.max(0, i))) * 4] / 255;
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const nx = -(at(i + 1, j) - at(i - 1, j)) * 1.6, ny = (at(i, j + 1) - at(i, j - 1)) * 1.6;
      const l = Math.hypot(nx, ny, 1), o = (j * S + i) * 4;
      out.data[o] = (nx / l * 0.5 + 0.5) * 255; out.data[o + 1] = (ny / l * 0.5 + 0.5) * 255;
      out.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[o + 3] = 255;
    }
  }
  nctx.putImageData(out, 0, 0);

  const map = new THREE.CanvasTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(normal);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---- geometry helpers ----
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvAt = ([x, y, w, ht], u, v) => [(x + u * w) / S, 1 - (y + v * ht) / S]; // u, v from the region's top left

class Builder {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // one triangle; wound to agree with its normals
  tri(a, b, c, na, nb, nc, ta, tb, tc) {
    const face = b.clone().sub(a).cross(c.clone().sub(a));
    if (face.dot(na.clone().add(nb).add(nc)) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; [tb, tc] = [tc, tb]; }
    for (const [p, n, t] of [[a, na, ta], [b, nb, tb], [c, nc, tc]]) {
      this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.t.push(...t);
    }
  }
  flat(pts, uvs, out) {
    const n = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    if (n.dot(out) < 0) n.negate();
    for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], n, n, n, uvs[0], uvs[i], uvs[i + 1]);
  }
  mesh(name, material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, material);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
  // a bent wire: mitred tube of `sides` along the points; caps = [start, end]
  wire(points, r, sides, caps = [false, false], shift = 0) {
    const dirs = points.slice(1).map((p, i) => p.clone().sub(points[i]).normalize());
    const up = Math.abs(dirs[0].y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
    const a = up.clone().addScaledVector(dirs[0], -up.dot(dirs[0])).normalize();
    const b = dirs[0].clone().cross(a);
    const rings = [Array.from({ length: sides }, (_, j) => {
      const q = (j / sides) * Math.PI * 2;
      return points[0].clone().addScaledVector(a, Math.cos(q) * r).addScaledVector(b, Math.sin(q) * r);
    })];
    for (let i = 1; i < points.length; i++) {
      const d = dirs[i - 1];
      const plane = i < dirs.length ? d.clone().add(dirs[i]).normalize() : d;
      rings.push(rings[i - 1].map((v) =>
        v.clone().addScaledVector(d, points[i].clone().sub(v).dot(plane) / d.dot(plane))));
    }
    const norms = rings.map((ring, i) => ring.map((v) => v.clone().sub(points[i]).normalize()));
    let s = shift;
    for (let i = 0; i < points.length - 1; i++) {
      const s2 = s + points[i].distanceTo(points[i + 1]) / 0.14;
      for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides;
        const A = uvAt(R.wire, s, j / sides), B = uvAt(R.wire, s2, j / sides);
        const C = uvAt(R.wire, s2, (j + 1) / sides), D = uvAt(R.wire, s, (j + 1) / sides);
        this.tri(rings[i][j], rings[i + 1][j], rings[i + 1][k], norms[i][j], norms[i + 1][j], norms[i + 1][k], A, B, C);
        this.tri(rings[i][j], rings[i + 1][k], rings[i][k], norms[i][j], norms[i + 1][k], norms[i][k], A, C, D);
      }
      s = s2;
    }
    const cap = (i, out) => {
      const uv = rings[i].map((_, j) => uvAt(R.wire, shift + 0.02 + 0.012 * Math.cos(j * 2.1), 0.5 + 0.4 * Math.sin(j * 2.1)));
      this.flat(rings[i], uv, out);
    };
    if (caps[0]) cap(0, dirs[0].clone().negate());
    if (caps[1]) cap(points.length - 1, dirs[dirs.length - 1]);
  }
}

export default function make() {
  const { map, normalMap } = makeTextures();
  const wood = new THREE.MeshStandardMaterial({ name: "pine", map, normalMap, roughness: 0.92, metalness: 0 });
  const metal = new THREE.MeshStandardMaterial({ name: "metal", map, normalMap, roughness: 0.52, metalness: 0.3 });
  const trap = new THREE.Group();
  trap.name = "mousetrap";

  // ---- wood base with the gnawed corner
  {
    const b = new Builder();
    const top = [[-HL, -HW], [HL, -HW], ...BITE, [-HL, HW]];
    const low = [[-HL, -HW], [HL, -HW], ...BITE_LOW, [-HL, HW]];
    const at = ([x, z], y) => V(x, y, z);
    const faces = THREE.ShapeUtils.triangulateShape(top.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const f of faces) {
      b.flat(f.map((i) => at(top[i], TOP)), f.map((i) => uvAt(R.top, (top[i][0] + HL) / 0.1, (top[i][1] + HW) / 0.047)), V(0, 1, 0));
    }
    const facesLow = THREE.ShapeUtils.triangulateShape(low.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const f of facesLow) {
      b.flat(f.map((i) => at(low[i], 0)), f.map((i) => uvAt(R.bottom, (low[i][0] + HL) / 0.1, (HW - low[i][1]) / 0.047)), V(0, -1, 0));
    }
    let gnawU = 0.01;
    for (let i = 0; i < top.length; i++) {
      const j = (i + 1) % top.length, p = top[i], q = top[j];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const out = V(q[1] - p[1], 0, -(q[0] - p[0])).normalize();
      let reg = R.gnaw, u0, u1;
      const px = (m) => (m * 3400) / 504;
      if (i === 0) { reg = R.sideA; u0 = 0; u1 = px(len); }                               // back
      else if (i === top.length - 1) { reg = R.sideA; u0 = 340 / 504; u1 = u0 + px(len); } // -X end
      else if (i === top.length - 2) { reg = R.sideB; u0 = 0; u1 = px(len); }              // front
      else if (i === 1) { reg = R.sideB; u0 = 283 / 504; u1 = u0 + px(len); }              // +X end
      else { u0 = gnawU; u1 = gnawU + len * 31; gnawU = u1 + 0.01; }
      b.flat([at(p, TOP), at(q, TOP), at(low[j], 0), at(low[i], 0)],
        [uvAt(reg, u0, 0), uvAt(reg, u1, 0), uvAt(reg, u1, 1), uvAt(reg, u0, 1)], out);
    }
    trap.add(b.mesh("base", wood));
  }

  // ---- spring: two coils on the axle, the axle's ends stapled down, two arms bearing on the bar
  {
    const b = new Builder();
    const rad = 0.0032, cy = TOP + rad * Math.cos(Math.PI / 6);
    for (const side of [-1, 1]) {
      const z0 = side * 0.0034, z1 = side * 0.0156;
      const ring = (z, j) => {
        const q = (j / 6) * Math.PI * 2; // flat face down
        return V(Math.sin(q + Math.PI / 6) * -rad, cy - Math.cos(q + Math.PI / 6) * rad, z);
      };
      const nrm = (j) => ring(0, j).setY(ring(0, j).y - cy).setZ(0).normalize();
      for (let j = 0; j < 6; j++) {
        const A = uvAt(R.coil, 0, j / 6), B = uvAt(R.coil, 1, j / 6), C = uvAt(R.coil, 1, (j + 1) / 6), D = uvAt(R.coil, 0, (j + 1) / 6);
        b.tri(ring(z0, j), ring(z1, j), ring(z1, j + 1), nrm(j), nrm(j), nrm(j + 1), A, B, C);
        b.tri(ring(z0, j), ring(z1, j + 1), ring(z0, j + 1), nrm(j), nrm(j + 1), nrm(j + 1), A, C, D);
      }
      for (const [z, out] of [[z0, -side], [z1, side]]) {
        const pts = Array.from({ length: 6 }, (_, j) => ring(z, j));
        b.flat(pts, pts.map((p) => uvAt(R.cap, 0.5 + p.x / rad * 0.48, 0.5 - (p.y - cy) / rad * 0.48)), V(0, 0, out));
      }
      // the spring's free end, running out over the hammer bar
      b.wire([V(0, cy + 0.0017, side * 0.0146), V(0.0165, 0.01135, side * 0.0161)], 0.00095, 3, [false, true], side > 0 ? 0.55 : 0.3);
    }
    const y = 0.0108;
    b.wire([V(0, TOP - 0.0002, -0.0218), V(0, y, -0.0204), V(0, y, 0.0204), V(0, TOP - 0.0002, 0.0218)], 0.00095, 3, [false, false], 0.1);
    trap.add(b.mesh("spring", metal));
  }

  // ---- hammer: the square bar, shut down over the bait end
  {
    const b = new Builder();
    const w = 0.0164, x = 0.0382, y = TOP + 0.00068;
    b.wire([V(-0.0012, 0.0106, -w), V(x, y, -w), V(x, y, w), V(-0.0012, 0.0106, w)], 0.00136, 3, [true, true], 0.16);
    trap.add(b.mesh("hammer", metal));
  }

  // ---- tin bait pedal
  {
    const b = new Builder();
    const outline = [[0.0094, -0.0112], [0.0322, -0.0092], [0.0322, 0.0092], [0.0094, 0.0112]];
    const yTop = TOP + 0.00165;
    const uv = ([x, z]) => uvAt(R.pedal, (x - 0.0094) / 0.0228, (z + 0.0112) / 0.0224);
    b.flat(outline.map(([x, z]) => V(x, yTop, z)), outline.map(uv), V(0, 1, 0));
    for (let i = 0; i < 4; i++) {
      const p = outline[i], q = outline[(i + 1) % 4];
      b.flat([V(p[0], yTop, p[1]), V(q[0], yTop, q[1]), V(q[0], TOP, q[1]), V(p[0], TOP, p[1])],
        [uvAt(R.pedal, 0.1, 0.01), uvAt(R.pedal, 0.9, 0.01), uvAt(R.pedal, 0.9, 0.06), uvAt(R.pedal, 0.1, 0.06)],
        V(q[1] - p[1], 0, -(q[0] - p[0])));
    }
    trap.add(b.mesh("pedal", metal));
  }

  // ---- holding bar, flung back, and the staple that keeps it
  {
    const y = TOP + 0.00055;
    const a = V(-0.0442, y, 0.0066), z = V(-0.0075, y, 0.0188);
    const d = z.clone().sub(a).normalize();
    const b = new Builder();
    b.wire([a, z], 0.0011, 3, [true, true], 0.62);
    trap.add(b.mesh("holding_bar", metal));
    const c = a.clone().addScaledVector(d, 0.0013), across = V(-d.z, 0, d.x);
    const s = new Builder();
    s.wire([
      c.clone().addScaledVector(across, -0.0034).setY(TOP - 0.0002),
      c.clone().setY(TOP + 0.0024),
      c.clone().addScaledVector(across, 0.0034).setY(TOP - 0.0002),
    ], 0.00085, 3, [false, false], 0.8);
    trap.add(s.mesh("staple", metal));
  }

  return trap;
}
