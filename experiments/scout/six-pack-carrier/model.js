import * as THREE from "three";

// Six pack carrier, found junk: printed paperboard basket, damp-stained, sagging, one corner torn.
// Built in millimetres, scaled to metres at the end. X = length (190), Z = width (130), Y up.

const PPM = 256 / 190; // texture pixels per mm, same on every panel so print is never stretched
const REG = {
  handle: { x: 0, y: 0, w: 256, h: 304, a0: -95, bt: 225 },
  wall: { x: 256, y: 0, w: 256, h: 203, a0: -95, bt: 150 },
  end: { x: 256, y: 203, w: 175, h: 203, a0: -65, bt: 150 },
  plain: { x: 0, y: 304, w: 256, h: 208 },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const R = rng(7);
  const sans = (px, w = "bold") => `${w} ${px}px "Helvetica Neue", Arial, sans-serif`;
  g.fillStyle = "#8a7552";
  g.fillRect(0, 0, 512, 512);

  const cream = "#d9cba6", red = "#97402f", teal = "#46706a", ink = "#2b2521";
  const clipTo = (r, fn) => { g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); fn(); g.restore(); };
  const center = (txt, cx, cy, font, col) => {
    g.font = font; g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, cx, cy);
  };
  const emblem = (cx, cy, r) => {
    g.fillStyle = red; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.strokeStyle = cream; g.lineWidth = Math.max(1.5, r * 0.07);
    g.beginPath(); g.arc(cx, cy, r * 0.84, 0, 7); g.stroke();
    // a stylised bird: two wing chevrons over a body
    g.fillStyle = cream;
    g.beginPath(); g.moveTo(cx - r * 0.6, cy - r * 0.15); g.lineTo(cx, cy - r * 0.55); g.lineTo(cx + r * 0.6, cy - r * 0.15);
    g.lineTo(cx, cy - r * 0.3); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(cx - r * 0.35, cy + r * 0.05); g.lineTo(cx, cy - r * 0.15); g.lineTo(cx + r * 0.35, cy + r * 0.05);
    g.lineTo(cx, cy - r * 0.02); g.closePath(); g.fill();
    center("6", cx, cy + r * 0.45, sans(r * 0.6), cream);
  };

  // plain kraft: inner faces, floor, dividers
  const P = REG.plain;
  clipTo(P, () => {
    const gr = g.createLinearGradient(P.x, P.y, P.x + P.w, P.y + P.h);
    gr.addColorStop(0, "#a48c66"); gr.addColorStop(1, "#8f7a57");
    g.fillStyle = gr; g.fillRect(P.x, P.y, P.w, P.h);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = R() < 0.5 ? "rgba(70,50,28,0.10)" : "rgba(210,190,150,0.10)";
      g.fillRect(P.x + R() * P.w, P.y + R() * P.h, 6 + R() * 22, 0.8);
    }
  });

  // handle: red cap above the hand hole, cream below
  const H = REG.handle;
  clipTo(H, () => {
    g.fillStyle = cream; g.fillRect(H.x, H.y, H.w, H.h);
    g.fillStyle = red; g.fillRect(H.x, H.y, H.w, 101);
    g.fillStyle = teal; g.fillRect(H.x, H.y + 101, H.w, 7);
    center("OLD KESTREL", H.x + 128, H.y + 86, sans(17), cream);
    emblem(H.x + 128, H.y + 190, 44);
    center("PALE LAGER", H.x + 128, H.y + 252, sans(22), ink);
    center("6 x 12 FL OZ", H.x + 128, H.y + 278, sans(13, "normal"), ink);
  });

  // long wall: the main face
  const W = REG.wall;
  clipTo(W, () => {
    g.fillStyle = cream; g.fillRect(W.x, W.y, W.w, W.h);
    g.fillStyle = red; g.fillRect(W.x, W.y, W.w, 26);
    g.fillStyle = teal; g.fillRect(W.x, W.y + W.h - 22, W.w, 22);
    center("OLD KESTREL", W.x + 166, W.y + 66, sans(22), red);
    center("PALE LAGER", W.x + 166, W.y + 92, sans(18), ink);
    center("SIX BOTTLES - 12 FL OZ EACH", W.x + 166, W.y + 114, sans(9, "normal"), ink);
    emblem(W.x + 46, W.y + 88, 36);
    center("BREWED SLOW. DRUNK FAST.", W.x + 128, W.y + W.h - 11, sans(10), cream);
  });

  // end wall
  const E = REG.end;
  clipTo(E, () => {
    g.fillStyle = cream; g.fillRect(E.x, E.y, E.w, E.h);
    g.fillStyle = red; g.fillRect(E.x, E.y, E.w, 26);
    g.fillStyle = teal; g.fillRect(E.x, E.y + E.h - 22, E.w, 22);
    emblem(E.x + 88, E.y + 90, 40);
    center("OLD KESTREL", E.x + 88, E.y + 148, sans(17), red);
    center("LAGER", E.x + 88, E.y + 168, sans(14), ink);
  });

  // damp: tide lines and blooms, heavier low down; scuffs
  const damp = (r, lowY) => clipTo(r, () => {
    for (let i = 0; i < 7; i++) {
      const x = r.x + R() * r.w, y = r.y + r.h * (0.45 + R() * 0.65), rad = 25 + R() * 55;
      const gr = g.createRadialGradient(x, y, 2, x, y, rad);
      gr.addColorStop(0, "rgba(92,62,28,0.42)"); gr.addColorStop(0.7, "rgba(105,75,36,0.2)"); gr.addColorStop(1, "rgba(105,75,36,0)");
      g.fillStyle = gr; g.fillRect(r.x, r.y, r.w, r.h);
    }
    const gr2 = g.createLinearGradient(0, r.y + r.h * lowY, 0, r.y + r.h);
    gr2.addColorStop(0, "rgba(80,56,28,0)"); gr2.addColorStop(1, "rgba(70,48,24,0.5)");
    g.fillStyle = gr2; g.fillRect(r.x, r.y, r.w, r.h);
    g.strokeStyle = "rgba(75,50,22,0.5)"; g.lineWidth = 2;
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      const y0 = r.y + r.h * (lowY - 0.08 + k * 0.1);
      for (let x = 0; x <= r.w; x += 8) {
        const y = y0 + Math.sin(x * 0.07 + k) * 4 + (R() - 0.5) * 3;
        if (x === 0) g.moveTo(r.x + x, y); else g.lineTo(r.x + x, y);
      }
      g.stroke();
    }
    for (let i = 0; i < 90; i++) {
      g.fillStyle = R() < 0.6 ? "rgba(40,36,28,0.35)" : "rgba(255,248,225,0.14)";
      g.fillRect(r.x + R() * r.w, r.y + R() * r.h, 1 + R() * 3, 1 + R() * 3);
    }
  });
  damp(H, 0.55); damp(W, 0.5); damp(E, 0.5); damp(P, 0.7);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const pos = [], uv = [];
  const T = 0.8; // board thickness, mm

  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // One flat panel: front face carries the print, back face is plain kraft (or the print mirrored).
  // outline / holes are [a,b] points in the panel's own plane; u,v are the plane's axes in 3D.
  function panel({ outline, holes = [], origin, u, v, front, back = "plain", deform, rim = false }) {
    const O = V(...origin), U = V(...u), Vv = V(...v);
    const N = new THREE.Vector3().crossVectors(U, Vv).normalize();
    const all = [outline, ...holes];
    const flat = all.flat();
    const amin = Math.min(...outline.map((p) => p[0]));
    const bmax = Math.max(...outline.map((p) => p[1]));
    const to3 = (p, side) => {
      const q = O.clone().addScaledVector(U, p[0]).addScaledVector(Vv, p[1]).addScaledVector(N, side * T / 2);
      if (deform) deform(q);
      return q;
    };
    const uvFor = (p, mode) => {
      let px, py, r;
      if (mode === "plain") { r = REG.plain; px = r.x + (p[0] - amin) * PPM; py = r.y + (bmax - p[1]) * PPM; }
      else { r = REG[mode.replace("~", "")]; const a = mode.startsWith("~") ? -p[0] : p[0]; const a0 = mode.startsWith("~") ? -(r.a0 + 190 * (r.w === 256 ? 1 : 130 / 190)) : r.a0; px = r.x + (a - a0) * PPM; py = r.y + (r.bt - p[1]) * PPM; }
      return [px / 512, 1 - py / 512];
    };
    const tris = THREE.ShapeUtils.triangulateShape(outline.map((p) => new THREE.Vector2(...p)), holes.map((h) => h.map((p) => new THREE.Vector2(...p))));
    const emit = (p, side, mode) => {
      const q = to3(p, side); pos.push(q.x * 0.001, q.y * 0.001, q.z * 0.001);
      const t = uvFor(p, mode); uv.push(t[0], t[1]);
    };
    for (const [i, j, k] of tris) {
      let ids = [i, j, k];
      const [A, B, C] = ids.map((n) => flat[n]);
      if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) < 0) ids = [i, k, j];
      for (const n of ids) emit(flat[n], 1, front);
      const bm = back === "mirror" ? "~" + front : "plain";
      for (const n of [ids[0], ids[2], ids[1]]) emit(flat[n], -1, bm);
    }
    if (rim) {
      for (const h of holes) {
        const cx = h.reduce((s, p) => s + p[0], 0) / h.length, cy = h.reduce((s, p) => s + p[1], 0) / h.length;
        for (let i = 0; i < h.length; i++) {
          const p = h[i], q = h[(i + 1) % h.length];
          const quad = [[p, 1], [p, -1], [q, -1], [p, 1], [q, -1], [q, 1]];
          const a = to3(p, 1), b = to3(p, -1), c = to3(q, -1);
          const nrm = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
          const toC = to3([cx, cy], 0).sub(to3(p, 0));
          const seq = nrm.dot(toC) < 0 ? [quad[0], quad[2], quad[1], quad[3], quad[5], quad[4]] : quad;
          for (const [pt, s] of seq) { emit(pt, s, "plain"); }
        }
      }
    }
  }

  // --- outlines (mm) ---
  // long wall: top peaks mid-length, drops to the ends
  const wallOutline = [[-95, 0], [95, 0], [95, 128], [80, 150], [30, 148], [-30, 148], [-80, 150], [-95, 128]];
  // front wall, torn at its right corner
  const frontOutline = [[-95, 0], [95, 0], [95, 46], [88, 58], [92, 72], [82, 85], [86, 99], [73, 111], [76, 126], [61, 137], [56, 150], [30, 148], [-30, 148], [-80, 150], [-95, 128]];
  const endOutline = [[-65, 0], [65, 0], [65, 120], [52, 134], [-52, 134], [-65, 120]];
  // torn end wall: the +Z end (local a = -65) is ripped down from the top
  const endTorn = [[-65, 0], [65, 0], [65, 120], [52, 134], [-40, 134], [-46, 120], [-56, 108], [-52, 94], [-64, 82], [-58, 66], [-65, 54]];

  const stadium = [];
  for (let a = -90; a <= 90; a += 22.5) stadium.push([20 + 14 * Math.cos(a * Math.PI / 180), 192 + 14 * Math.sin(a * Math.PI / 180)]);
  for (let a = 90; a <= 270; a += 22.5) stadium.push([-20 + 14 * Math.cos(a * Math.PI / 180), 192 + 14 * Math.sin(a * Math.PI / 180)]);
  stadium.reverse(); // hole winds opposite the outline
  const handleOutline = [[-95, 0], [95, 0], [95, 150], [62, 150], [50, 214], [40, 225], [-40, 225], [-50, 214], [-62, 150], [-95, 150]];

  // --- panels ---
  // front long wall (+Z), bowed out and leaning out
  panel({
    outline: frontOutline, origin: [0, 0, 65], u: [1, 0, 0], v: [0, 1, 0], front: "wall",
    deform: (q) => { const k = q.y / 150; q.z += 5 * k * k * (1 - (q.x / 95) ** 2) + 2 * k; q.y -= 6 * k * (1 - (q.x / 95) ** 2); },
  });
  // back long wall (-Z), leaning slightly in
  panel({
    outline: wallOutline, origin: [0, 0, -65], u: [-1, 0, 0], v: [0, 1, 0], front: "wall",
    deform: (q) => { const k = q.y / 150; q.z += 3 * k * k * (1 - (q.x / 95) ** 2) + 1 * k; q.y -= 4 * k * (1 - (q.x / 95) ** 2); },
  });
  // right end (+X), torn at its +Z corner, belly out
  panel({
    outline: endTorn, origin: [95, 0, 0], u: [0, 0, -1], v: [0, 1, 0], front: "end",
    deform: (q) => { const k = q.y / 134; q.x += 4 * k * k; },
  });
  // left end (-X)
  panel({
    outline: endOutline, origin: [-95, 0, 0], u: [0, 0, 1], v: [0, 1, 0], front: "end",
    deform: (q) => { const k = q.y / 134; q.x -= 2 * k * k; q.y -= 2 * k; },
  });
  // centre handle, printed both sides, leaning over, with a hand hole
  panel({
    outline: handleOutline, holes: [stadium], origin: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], front: "handle", back: "mirror", rim: true,
    deform: (q) => { const k = q.y / 225; q.x += 7 * k * k; q.z += 4 * k * k; },
  });
  // two cross dividers between the three cells
  const divOutline = [[-65, 0], [65, 0], [65, 128], [45, 140], [-45, 140], [-65, 128]];
  for (const x of [-31.7, 31.7]) {
    panel({
      outline: divOutline, origin: [x, 0, 0], u: [0, 0, -1], v: [0, 1, 0], front: "plain",
      deform: (q) => { q.y -= 3 * (q.y / 140) * (x < 0 ? 1 : 0.4); },
    });
  }
  // floor
  panel({ outline: [[-95, -65], [95, -65], [95, 65], [-95, 65]], origin: [0, 1.2, 0], u: [1, 0, 0], v: [0, 0, -1], front: "plain" });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  const g = new THREE.Group();
  g.name = "six pack carrier";
  g.add(new THREE.Mesh(geo, mat));
  return g;
}
