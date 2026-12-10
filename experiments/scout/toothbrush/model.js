import * as THREE from "three";

// Worn toothbrush lying flat, bristles up, head toward +Z. Metres.
export default function make() {
  // ---------- seeded random ----------
  let seed = 7;
  const rnd = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- texture atlas (512) ----------
  // rows 0..190 handle strip (u along Z, v across X), 200..256 bristles, 280..340 rubber pad
  const Z0 = -0.0955, ZL = 0.193;
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 512;
  const g = canvas.getContext("2d");
  g.fillStyle = "#222"; g.fillRect(0, 0, 512, 512);

  const pxZ = (z) => ((z - Z0) / ZL) * 512;
  const pyX = (x) => 95 - clamp(x / 0.0115, -1, 1) * 93;

  // handle strip: faded teal plastic, darker at edges
  const grad = g.createLinearGradient(0, 0, 0, 190);
  grad.addColorStop(0, "#2d5f62");
  grad.addColorStop(0.18, "#4b9a98");
  grad.addColorStop(0.5, "#69b4ae");
  grad.addColorStop(0.82, "#4b9a98");
  grad.addColorStop(1, "#2d5f62");
  g.fillStyle = grad; g.fillRect(0, 0, 512, 190);
  // bleached, chalky zone near the grip, yellowed toward the head
  const gz = g.createLinearGradient(0, 0, 512, 0);
  gz.addColorStop(0, "rgba(220,225,200,0.10)");
  gz.addColorStop(0.55, "rgba(230,230,200,0.22)");
  gz.addColorStop(0.8, "rgba(120,100,50,0.25)");
  gz.addColorStop(1, "rgba(70,55,30,0.45)");
  g.fillStyle = gz; g.fillRect(0, 0, 512, 190);

  // orange accent band at the neck, wraps the edges
  g.fillStyle = "#d8782c";
  g.fillRect(pxZ(0.0045), 0, pxZ(0.0125) - pxZ(0.0045), 190);
  g.fillStyle = "rgba(255,220,160,0.25)";
  g.fillRect(pxZ(0.0045), 90, pxZ(0.0125) - pxZ(0.0045), 12);

  // printed name near the butt (invented), 90 degrees to the length
  g.save();
  g.translate(pxZ(-0.0915), 95);
  g.scale(1, 3.05);
  g.font = "bold 11px Arial, Helvetica, sans-serif";
  g.textBaseline = "middle";
  g.fillStyle = "#e9f1ea";
  g.fillText("MINTLY", 0, 0);
  g.restore();
  // little "SOFT" by the pad
  g.save();
  g.translate(pxZ(0.0215), 95);
  g.scale(1, 3.05);
  g.font = "bold 7px Arial, Helvetica, sans-serif";
  g.textBaseline = "middle";
  g.fillStyle = "#f4e7d0";
  g.fillText("SOFT", 0, 0);
  g.restore();

  // grime blotches, denser toward the head
  for (let i = 0; i < 70; i++) {
    const x = rnd() * 512, y = rnd() * 190, r = 4 + rnd() * 16;
    const near = x / 512;
    g.fillStyle = `rgba(${50 + rnd() * 30},${35 + rnd() * 20},${15 + rnd() * 15},${0.05 + near * 0.17})`;
    g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, 6.3); g.fill();
  }
  // mildew green flecks in the corner of the head
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(60,90,40,${0.1 + rnd() * 0.2})`;
    g.beginPath(); g.arc(300 + rnd() * 212, rnd() * 190, 1 + rnd() * 5, 0, 6.3); g.fill();
  }
  // scratches
  g.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = rnd() * 512, y = rnd() * 190, l = 6 + rnd() * 40;
    g.strokeStyle = `rgba(235,240,230,${0.12 + rnd() * 0.25})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (rnd() - 0.5) * 6); g.stroke();
  }
  // speckle
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(20,15,5,0.25)" : "rgba(255,255,240,0.2)";
    g.fillRect(rnd() * 512, rnd() * 190, 1, 1);
  }
  // sealed-in edges: keep outermost rows dark to read as the side wall
  g.fillStyle = "#2a5558"; g.fillRect(0, 0, 512, 3); g.fillRect(0, 187, 512, 3);
  // the little molded dent where a chewed corner is: darker chips near the butt
  g.fillStyle = "rgba(25,40,40,0.55)";
  g.beginPath(); g.moveTo(8, 150); g.lineTo(30, 175); g.lineTo(14, 180); g.closePath(); g.fill();

  // bristles block: blue and cream strands, faded, grimy at the base
  for (let x = 0; x < 512; x++) {
    const c = rnd();
    const col = c < 0.4 ? [70, 120, 170] : c < 0.7 ? [225, 220, 195] : c < 0.85 ? [110, 150, 160] : [190, 170, 120];
    const gr = g.createLinearGradient(0, 200, 0, 256);
    const a = (v, k) => Math.round(v * k);
    gr.addColorStop(0, `rgb(${a(col[0], 1.0) + 25},${a(col[1], 1.0) + 25},${a(col[2], 1.0) + 20})`);
    gr.addColorStop(0.5, `rgb(${a(col[0], 0.8)},${a(col[1], 0.78)},${a(col[2], 0.7)})`);
    gr.addColorStop(1, `rgb(${a(col[0], 0.28)},${a(col[1], 0.25)},${a(col[2], 0.2)})`);
    g.fillStyle = gr; g.fillRect(x, 200, 1, 56);
  }
  g.fillStyle = "rgba(80,62,38,0.42)"; g.fillRect(0, 200, 512, 56);
  for (let i = 0; i < 250; i++) {
    g.fillStyle = `rgba(30,22,10,${0.1 + rnd() * 0.25})`;
    g.fillRect(rnd() * 512, 220 + rnd() * 36, 1 + rnd() * 2, 2 + rnd() * 10);
  }
  // frayed pale tips
  g.fillStyle = "rgba(220,215,195,0.30)"; g.fillRect(0, 200, 512, 5);

  // rubber pad: dark slate, ridges across, scuffed
  g.fillStyle = "#33403f"; g.fillRect(0, 280, 512, 60);
  for (let x = 6; x < 512; x += 14) {
    g.fillStyle = "#1f2928"; g.fillRect(x, 284, 5, 52);
    g.fillStyle = "#4b5b59"; g.fillRect(x + 6, 284, 2, 52);
  }
  g.fillStyle = "#26302f"; g.fillRect(0, 280, 512, 5); g.fillRect(0, 335, 512, 5);
  for (let i = 0; i < 200; i++) {
    g.fillStyle = `rgba(${180 + rnd() * 60},${180 + rnd() * 60},${170 + rnd() * 50},${0.06 + rnd() * 0.12})`;
    g.fillRect(rnd() * 512, 284 + rnd() * 52, 1 + rnd() * 6, 1);
  }
  g.fillStyle = "rgba(90,75,50,0.22)"; g.fillRect(0, 280, 512, 60);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;

  // ---------- geometry builder ----------
  const P = [], N = [], U = [], I = [];
  const addV = (p, n, uv) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); U.push(uv[0], uv[1]); return P.length / 3 - 1; };
  const pos = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // indexed triangle, wound to face away from `inside`
  const tri = (a, b, c, inside) => {
    const pa = pos(a), pb = pos(b), pc = pos(c);
    const n = cross(sub(pb, pa), sub(pc, pa));
    const cen = [(pa[0] + pb[0] + pc[0]) / 3, (pa[1] + pb[1] + pc[1]) / 3, (pa[2] + pb[2] + pc[2]) / 3];
    if (dot(n, sub(cen, inside)) < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  // flat triangle with its own vertices
  const flat = (p0, p1, p2, uv0, uv1, uv2, inside) => {
    let n = cross(sub(p1, p0), sub(p2, p0));
    const cen = [(p0[0] + p1[0] + p2[0]) / 3, (p0[1] + p1[1] + p2[1]) / 3, (p0[2] + p1[2] + p2[2]) / 3];
    if (dot(n, sub(cen, inside)) < 0) { [p1, p2] = [p2, p1]; [uv1, uv2] = [uv2, uv1]; n = [-n[0], -n[1], -n[2]]; }
    n = norm(n);
    const a = addV(p0, n, uv0), b = addV(p1, n, uv1), c = addV(p2, n, uv2);
    I.push(a, b, c);
  };

  // UV mappers
  const hUV = (x, z) => [(z - Z0) / ZL, 1 - pyX(x) / 512];
  const padUV = (x, z) => [(z + 0.062) / 0.054, 1 - (310 - clamp(x / 0.0045, -1, 1) * 26) / 512];
  const brUV = (x, z, h) => [(x + 0.37 * z) * 4000 / 512, 1 - (252 - h * 49) / 512];

  // ---------- handle + head loft ----------
  // z, xc, yc, w (half width), t (half thickness)
  const rings = [
    [-0.0955, 0.0000, 0.0034, 0.0050, 0.0034],
    [-0.0885, 0.0000, 0.0048, 0.0070, 0.0048],
    [-0.0400, 0.0000, 0.0050, 0.0082, 0.0050],
    [0.0000, 0.0000, 0.0048, 0.0076, 0.0048],
    [0.0200, 0.0004, 0.0052, 0.0042, 0.0042],
    [0.0380, 0.0014, 0.0052, 0.0050, 0.0030],
    [0.0500, 0.0028, 0.0066, 0.0062, 0.0025],
    [0.0900, 0.0044, 0.0069, 0.0062, 0.0025],
    [0.0975, 0.0048, 0.0067, 0.0046, 0.0019],
  ];
  const ringAt = (z) => {
    for (let i = 0; i < rings.length - 1; i++) {
      const a = rings[i], b = rings[i + 1];
      if (z >= a[0] && z <= b[0]) {
        const k = (z - a[0]) / (b[0] - a[0]);
        return a.map((v, j) => v + (b[j] - v) * k);
      }
    }
    return rings[rings.length - 1];
  };
  const oct = (w, t) => {
    const c = 0.6 * Math.min(w, t);
    return [[w - c, t], [-(w - c), t], [-w, t - c], [-w, -(t - c)], [-(w - c), -t], [w - c, -t], [w, -(t - c)], [w, t - c]];
  };
  const ringIdx = [];
  rings.forEach(([z, xc, yc, w, t]) => {
    const row = [];
    oct(w, t).forEach(([x, y]) => {
      const n = norm([x / (w * w), y / (t * t), 0]);
      row.push(addV([xc + x, yc + y, z], n, hUV(xc + x, z)));
    });
    ringIdx.push(row);
  });
  for (let i = 0; i < rings.length - 1; i++) {
    const cen = [rings[i][1], rings[i][2], (rings[i][0] + rings[i + 1][0]) / 2];
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      tri(ringIdx[i][j], ringIdx[i][k], ringIdx[i + 1][j], cen);
      tri(ringIdx[i][k], ringIdx[i + 1][k], ringIdx[i + 1][j], cen);
    }
  }
  // end caps (flat)
  [[0, -1], [rings.length - 1, 1]].forEach(([ri, dir]) => {
    const [z, xc, yc, w, t] = rings[ri];
    const o = oct(w, t).map(([x, y]) => [xc + x, yc + y, z]);
    const far = [xc, yc, z - dir * 0.01];
    for (let j = 1; j < 7; j++) {
      flat(o[0], o[j], o[j + 1], hUV(o[0][0], z), hUV(o[j][0], z), hUV(o[j + 1][0], z), far);
    }
  });

  // ---------- rubber thumb pad ----------
  {
    const z0 = -0.062, z1 = -0.008, hw = 0.0042, ch = 0.0025;
    const yb = 0.0090, yt = 0.0106;
    const outline = [[-ch, z0], [ch, z0], [hw, z0 + ch], [hw, z1 - ch], [ch, z1], [-ch, z1], [-hw, z1 - ch], [-hw, z0 + ch]];
    const inside = [0, 0.0098, (z0 + z1) / 2];
    const top = outline.map(([x, z]) => addV([x, yt, z], [0, 1, 0], padUV(x, z)));
    for (let j = 1; j < 7; j++) tri(top[0], top[j], top[j + 1], inside);
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      const a = outline[j], b = outline[k];
      const c = norm([(a[1] - b[1]) * 0 + (b[1] - a[1]), 0, -(b[0] - a[0])]);
      flat([a[0], yt, a[1]], [b[0], yt, b[1]], [a[0], yb, a[1]],
        padUV(a[0], a[1]), padUV(b[0], b[1]), padUV(a[0], a[1]), inside);
      flat([b[0], yt, b[1]], [b[0], yb, b[1]], [a[0], yb, a[1]],
        padUV(b[0], b[1]), padUV(b[0], b[1]), padUV(a[0], a[1]), inside);
      void c;
    }
  }

  // ---------- bristle tufts ----------
  const rows = [0.0585, 0.0685, 0.0785, 0.0885];
  let ti = 0;
  rows.forEach((zc) => {
    [-1, 1].forEach((side) => {
      const r = ringAt(zc);
      const cx = r[1] + side * 0.0029;
      const by = r[2] + r[4] - 0.0004;
      const hx = 0.0022, hz = 0.0036;
      let h = 0.0092 + rnd() * 0.0026;
      let lx = (rnd() - 0.5) * 0.0014 + side * 0.0005, lz = (rnd() - 0.5) * 0.0012;
      let splay = 0.0004 + rnd() * 0.0006;
      if (ti === 3) { h = 0.0072; lx = side * 0.0034; lz = 0.0006; splay = 0.0012; } // flattened one
      if (ti === 6) { h = 0.0050; splay = 0.0008; }                                 // worn down stub
      const base = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([x, z]) => [cx + x, by, zc + z]);
      const topP = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([x, z]) => [
        cx + x + Math.sign(x) * splay + lx,
        by + h + (rnd() - 0.5) * 0.0030,
        zc + z + Math.sign(z) * splay + lz,
      ]);
      const inside = [cx, by + h * 0.4, zc];
      const bv = (p, hh) => addV(p, [0, 1, 0], brUV(p[0], p[2], hh));
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4;
        const a = base[j], b = base[k], c = topP[j], d = topP[k];
        flat(a, b, c, brUV(a[0], a[2], 0), brUV(b[0], b[2], 0), brUV(c[0], c[2], 1), inside);
        flat(b, d, c, brUV(b[0], b[2], 0), brUV(d[0], d[2], 1), brUV(c[0], c[2], 1), inside);
      }
      flat(topP[0], topP[1], topP[2], brUV(topP[0][0], topP[0][2], 1), brUV(topP[1][0], topP[1][2], 1), brUV(topP[2][0], topP[2][2], 1), inside);
      flat(topP[0], topP[2], topP[3], brUV(topP[0][0], topP[0][2], 1), brUV(topP[2][0], topP[2][2], 1), brUV(topP[3][0], topP[3][2], 1), inside);
      void bv;
      ti++;
    });
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  geo.setIndex(I);

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "toothbrush";
  const group = new THREE.Group();
  group.name = "toothbrush";
  group.add(mesh);
  return group;
}
