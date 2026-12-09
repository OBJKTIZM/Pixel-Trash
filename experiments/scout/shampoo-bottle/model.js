import * as THREE from "three";

// Shampoo bottle: 400 ml oval bottle, 75 x 45 mm, flip-top cap with the flap open, dried shampoo crust.
// Units: metres. Y up, origin under the middle of the base, front faces +Z.

const H = 0.1914; // height the texture's v spans (also the oval's perimeter, so print keeps its proportions)

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------- texture: one 512 px sheet ----------
// Body and cap: unrolled around the oval (u runs around, v up, 0.3738 mm per px).
// Top strip (py < 62): flat colours for the cap top, the flap underside, and the crust.
function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const R = rng(7);
  const body = "#8d87ad", cream = "#e6dfcb", ink = "#463f72", capc = "#c9c4b0", crust = "#c9a350";

  g.fillStyle = body; g.fillRect(0, 0, 512, 512);
  // sun-bleached on one side, tiles around u
  const gr = g.createLinearGradient(0, 0, 512, 0);
  gr.addColorStop(0, "rgba(255,255,255,0.05)"); gr.addColorStop(0.5, "rgba(255,255,255,0.22)"); gr.addColorStop(1, "rgba(255,255,255,0.05)");
  g.fillStyle = gr; g.fillRect(0, 105, 512, 407);

  // cap band + top strip
  g.fillStyle = capc; g.fillRect(0, 0, 512, 106);

  // front label (centre u = 0.75 -> x 384)
  const fx = 384, px = fx - 88, pw = 176, py0 = 185, py1 = 440;
  g.fillStyle = cream; g.beginPath(); g.roundRect(px, py0, pw, py1 - py0, 14); g.fill();
  g.fillStyle = ink; g.beginPath(); g.roundRect(px, py0, pw, 62, [14, 14, 0, 0]); g.fill();
  g.fillStyle = "#6a63a0"; g.beginPath(); g.moveTo(px, py0 + 62);
  for (let x = 0; x <= pw; x += 4) g.lineTo(px + x, py0 + 62 + 12 + Math.sin(x / pw * Math.PI * 3) * 10);
  g.lineTo(px + pw, py0 + 62); g.closePath(); g.fill();
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = cream; g.font = "bold 40px Georgia, serif"; g.fillText("FERNA", fx, py0 + 34);
  // leaf motif
  g.fillStyle = "#6f9a7c";
  for (const [dx, dy, a] of [[-22, 0, -0.9], [0, -6, 0], [22, 0, 0.9]]) {
    g.save(); g.translate(fx + dx, 322 + dy); g.rotate(a);
    g.beginPath(); g.moveTo(0, 38); g.quadraticCurveTo(-20, 0, 0, -38); g.quadraticCurveTo(20, 0, 0, 38); g.fill(); g.restore();
  }
  g.fillStyle = ink; g.font = "bold 22px Arial, sans-serif"; g.fillText("GENTLE  SHINE", fx, 380);
  g.font = "bold 30px Arial, sans-serif"; g.fillText("SHAMPOO", fx, 406);
  g.font = "italic 15px Georgia, serif"; g.fillText("400 ml  /  13.5 fl oz", fx, 428);

  // back label (u = 0.25 -> x 128)
  const bx = 128;
  g.fillStyle = cream; g.beginPath(); g.roundRect(bx - 88, 200, 176, 235, 10); g.fill();
  g.fillStyle = ink; g.font = "bold 18px Arial, sans-serif"; g.fillText("DIRECTIONS", bx, 222);
  g.fillStyle = "#8d88aa";
  for (let i = 0; i < 9; i++) g.fillRect(bx - 74 + (i % 2) * 4, 242 + i * 13, 140 - R() * 40, 5);
  g.fillStyle = ink; g.font = "bold 14px Arial, sans-serif"; g.fillText("WARNING: AVOID EYES", bx, 372);
  for (let x = 0; x < 110; x += 3) { g.fillRect(bx - 55 + x, 386, 1 + (R() * 2 | 0), 32); }

  // fade the print
  g.fillStyle = "rgba(240,236,226,0.16)"; g.fillRect(0, 106, 512, 406);
  // peeled corner of the front label
  g.fillStyle = body; g.beginPath(); g.moveTo(px + pw, py1 - 46); g.lineTo(px + pw - 36, py1); g.lineTo(px + pw, py1); g.closePath(); g.fill();
  g.fillStyle = "rgba(0,0,0,0.18)"; g.beginPath(); g.moveTo(px + pw, py1 - 46); g.lineTo(px + pw - 36, py1); g.lineTo(px + pw - 22, py1 - 20); g.closePath(); g.fill();
  // scuffs and speckle
  for (let i = 0; i < 700; i++) {
    g.fillStyle = R() < 0.6 ? "rgba(255,255,255,0.20)" : "rgba(40,30,50,0.20)";
    g.fillRect(R() * 512, 106 + R() * 406, 1 + R() * 2, 1 + R() * 2);
  }
  g.strokeStyle = "rgba(255,255,255,0.28)"; g.lineWidth = 1.2;
  for (let i = 0; i < 26; i++) {
    const x = R() * 512, y = 150 + R() * 340, a = R() * 3;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 28, y + Math.sin(a) * 28); g.stroke();
  }
  // grime low down
  const gd = g.createLinearGradient(0, 400, 0, 512);
  gd.addColorStop(0, "rgba(60,48,30,0)"); gd.addColorStop(1, "rgba(60,48,30,0.62)");
  g.fillStyle = gd; g.fillRect(0, 400, 512, 112);

  // cap: dirt and the dried shampoo
  g.fillStyle = "rgba(90,75,50,0.22)";
  for (let i = 0; i < 40; i++) g.fillRect(R() * 512, 62 + R() * 44, 2 + R() * 6, 1 + R() * 3);
  // flat cap-top swatch (cap top, spout, flap top and sides)
  g.fillStyle = capc; g.fillRect(0, 0, 130, 60);
  // flap underside swatch with its crusty ring
  g.fillStyle = capc; g.fillRect(138, 0, 112, 62);
  g.fillStyle = "#a9a38d"; g.beginPath(); g.ellipse(195, 31, 13, 13, 0, 0, 7); g.fill();
  g.fillStyle = crust; g.beginPath(); g.ellipse(196, 33, 10, 8, 0, 0, 7); g.fill();
  g.fillStyle = "rgba(201,163,80,0.7)"; g.beginPath(); g.ellipse(212, 20, 14, 7, 0.5, 0, 7); g.fill();
  // crust swatch
  const cg = g.createLinearGradient(400, 0, 480, 60);
  cg.addColorStop(0, "#d6b867"); cg.addColorStop(1, "#a07f38");
  g.fillStyle = cg; g.fillRect(380, 0, 132, 60);
  // crust drips down the cap front, over the shoulder
  function drip(x, y0, w, len) {
    g.fillStyle = "#9c7a35"; g.beginPath(); g.moveTo(x - w - 2, y0); g.quadraticCurveTo(x - w - 2, y0 + len, x, y0 + len + 5);
    g.quadraticCurveTo(x + w + 2, y0 + len, x + w + 2, y0); g.closePath(); g.fill();
    g.fillStyle = crust; g.beginPath(); g.moveTo(x - w, y0); g.quadraticCurveTo(x - w, y0 + len - 2, x, y0 + len);
    g.quadraticCurveTo(x + w, y0 + len - 2, x + w, y0); g.closePath(); g.fill();
    g.fillStyle = "rgba(255,240,190,0.5)"; g.fillRect(x - w * 0.4, y0, w * 0.3, len * 0.7);
  }
  drip(384, 62, 14, 70); drip(405, 62, 7, 38); drip(340, 64, 6, 28); drip(448, 62, 8, 24);
  g.fillStyle = "rgba(201,163,80,0.55)"; g.fillRect(360, 100, 50, 6);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- tiny mesh builder ----------
class Builder {
  constructor() { this.p = []; this.uv = []; this.idx = []; this.seams = []; }
  // rings go bottom to top, each {y, rx, rz, cx, cz}; N sides, N+1 verts per ring so u can wrap
  loft(rings, N, uvf) {
    const base = this.p.length / 3, M = N + 1;
    for (const r of rings) {
      r.pts = []; r.arc = [0];
      for (let j = 0; j <= N; j++) {
        const a = (j / N) * Math.PI * 2;
        const x = (r.cx || 0) + r.rx * Math.cos(a), z = (r.cz || 0) + r.rz * Math.sin(a);
        r.pts.push([x, r.y, z]);
        if (j) r.arc.push(r.arc[j - 1] + Math.hypot(x - r.pts[j - 1][0], z - r.pts[j - 1][2]));
      }
      r.S = r.arc[N];
    }
    rings.forEach((r, ri) => {
      for (let j = 0; j <= N; j++) { this.p.push(...r.pts[j]); this.uv.push(...uvf(r, j, r.pts[j])); }
      this.seams.push([base + ri * M, base + ri * M + N]);
    });
    for (let ri = 0; ri < rings.length - 1; ri++) for (let j = 0; j < N; j++) {
      const a0 = base + ri * M + j, a1 = a0 + 1, b0 = a0 + M, b1 = b0 + 1;
      this.idx.push(a0, b0, a1, a1, b0, b1);
    }
  }
  // flat cap over a ring (up = facing +y)
  fan(r, N, up, uvf) {
    const base = this.p.length / 3;
    const cx = r.cx || 0, cz = r.cz || 0;
    this.p.push(cx, r.y, cz); this.uv.push(...uvf(cx, r.y, cz));
    for (let j = 0; j < N; j++) {
      const a = (j / N) * Math.PI * 2, x = cx + r.rx * Math.cos(a), z = cz + r.rz * Math.sin(a);
      this.p.push(x, r.y, z); this.uv.push(...uvf(x, r.y, z));
    }
    for (let j = 0; j < N; j++) {
      const a = base + 1 + j, b = base + 1 + ((j + 1) % N);
      if (up) this.idx.push(base, b, a); else this.idx.push(base, a, b);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (const [a, b] of this.seams) {
      const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
    }
    return g;
  }
}

export default function make() {
  const tex = paint();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58, metalness: 0 });
  const px = (x, y) => [x / 512, 1 - y / 512];
  const around = (r, j, p) => [1 - r.arc[j] / r.S, p[1] / H];
  const flatCap = () => px(60, 30);
  const flatCrust = () => px(440, 30);

  // body, cap, spout, crust lump
  const b = new Builder();
  b.loft([
    { y: 0.0, rx: 0.0335, rz: 0.0195 },
    { y: 0.005, rx: 0.0370, rz: 0.0222 },
    { y: 0.075, rx: 0.0360, rz: 0.0215 },
    { y: 0.125, rx: 0.0375, rz: 0.0225 },
    { y: 0.140, rx: 0.0345, rz: 0.0208 },
    { y: 0.148, rx: 0.0265, rz: 0.0170 },
    { y: 0.152, rx: 0.0250, rz: 0.0166 },
  ], 12, around);
  b.fan({ y: 0, rx: 0.0335, rz: 0.0195 }, 12, false, () => px(256, 500));
  b.loft([
    { y: 0.152, rx: 0.0256, rz: 0.0170 },
    { y: 0.168, rx: 0.0242, rz: 0.0160 },
  ], 12, around);
  b.fan({ y: 0.168, rx: 0.0242, rz: 0.0160 }, 12, true, flatCap);
  b.loft([{ y: 0.168, rx: 0.0062, rz: 0.0062 }, { y: 0.1715, rx: 0.0056, rz: 0.0056 }], 8, flatCap);
  b.fan({ y: 0.1715, rx: 0.0056, rz: 0.0056 }, 8, true, flatCrust);
  b.loft([
    { y: 0.1675, rx: 0.0095, rz: 0.0068, cz: 0.006 },
    { y: 0.1725, rx: 0.0062, rz: 0.0048, cz: 0.0055 },
  ], 6, flatCrust);
  b.fan({ y: 0.1725, rx: 0.0062, rz: 0.0048, cz: 0.0055 }, 6, true, flatCrust);
  const bodyMesh = new THREE.Mesh(b.geometry(), mat);

  // flip-top flap, hinged at the back of the cap top and swung open about 110 degrees
  const f = new Builder();
  const fz = 0.0165;
  f.loft([
    { y: 0, rx: 0.0250, rz: 0.0165, cz: fz },
    { y: 0.008, rx: 0.0245, rz: 0.0161, cz: fz },
  ], 10, flatCap);
  f.fan({ y: 0.008, rx: 0.0245, rz: 0.0161, cz: fz }, 10, true, flatCap);
  f.fan({ y: 0, rx: 0.0250, rz: 0.0165, cz: fz }, 10, false, (x, y, z) =>
    px(142 + ((x / 0.049) + 0.5) * 104, 2 + ((z - fz) / 0.033 + 0.5) * 56));
  f.loft([{ y: -0.007, rx: 0.0055, rz: 0.0055, cz: fz }, { y: 0, rx: 0.0055, rz: 0.0055, cz: fz }], 6, flatCap);
  f.fan({ y: -0.007, rx: 0.0055, rz: 0.0055, cz: fz }, 6, false, flatCrust);
  const flap = new THREE.Mesh(f.geometry(), mat);
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.168, -0.0160);
  hinge.rotation.x = -110 * Math.PI / 180;
  hinge.add(flap);

  const group = new THREE.Group();
  group.name = "shampoo-bottle";
  group.add(bodyMesh, hinge);
  return group;
}
