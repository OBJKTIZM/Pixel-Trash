import * as THREE from "three";

// Used tampon applicator, lying on the ground, tip toward +Z.
// Two parts: a ridged barrel with a petal tip, and the inner plunger pushed out the back.

const TEX = 512;
const Z_TIP = 0.036, Z_REAR = -0.031;      // barrel extent
const BARREL_PX = 320;                      // barrel occupies canvas y 0..320
const PL_Z0 = -0.022, PL_Z1 = -0.0745;      // plunger extent
const PL_Y0 = 332, PL_Y1 = 510;

const yBarrel = (z) => ((Z_TIP - z) / (Z_TIP - Z_REAR)) * BARREL_PX;
const yPlunger = (z) => PL_Y0 + ((PL_Z0 - z) / (PL_Z0 - PL_Z1)) * (PL_Y1 - PL_Y0);

// Lathe about Z. profile: [r, z, canvasY] from front to back. Each segment gets its own
// vertices so ridges stay crisp while the surface is smooth around.
function lathe(profile, radial) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let s = 0; s < profile.length - 1; s++) {
    const [r0, z0, y0] = profile[s], [r1, z1, y1] = profile[s + 1];
    let nr = -(z1 - z0), nz = r1 - r0;
    const l = Math.hypot(nr, nz) || 1; nr /= l; nz /= l;
    const base = pos.length / 3;
    for (let k = 0; k <= radial; k++) {
      const a = (k / radial) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      for (const [r, z, y] of [[r0, z0, y0], [r1, z1, y1]]) {
        pos.push(r * c, r * sn, z);
        nor.push(nr * c, nr * sn, nz);
        uv.push(k / radial, 1 - y / TEX);
      }
    }
    for (let k = 0; k < radial; k++) {
      const a = base + k * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeCanvas() {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas"); c.width = c.height = TEX; return c;
  }
  return new OffscreenCanvas(TEX, TEX);
}

function paint() {
  const cv = makeCanvas(), g = cv.getContext("2d"), R = rng(7);
  // wrap-around blotch helper
  const blot = (x, y, rad, col, a) => {
    for (const dx of [-TEX, 0, TEX]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
      gr.addColorStop(0, col.replace("A", a)); gr.addColorStop(1, col.replace("A", 0));
      g.fillStyle = gr; g.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
    }
  };

  // --- base colours
  g.fillStyle = "#16120f"; g.fillRect(0, 0, TEX, TEX);
  // barrel: faded mauve plastic
  let gr = g.createLinearGradient(0, 0, 0, BARREL_PX);
  gr.addColorStop(0, "#d8b0c0"); gr.addColorStop(0.5, "#e6bccb"); gr.addColorStop(1, "#dcb5c3");
  g.fillStyle = gr; g.fillRect(0, 0, TEX, BARREL_PX + 6);
  // plunger: yellowed off-white
  g.fillStyle = "#d9d1b8"; g.fillRect(0, PL_Y0 - 6, TEX, TEX - PL_Y0 + 6);

  // grip ridges: slightly lighter tops, dark grime in grooves
  const ridgeZ = [[-0.0112, 0.0014], [-0.0155, 0.0014]];
  const grooves = [[-0.0095, -0.0135], [-0.0135, -0.0175]];
  for (const [a, b] of grooves) {
    g.fillStyle = "rgba(70,48,38,0.45)";
    g.fillRect(0, yBarrel(a), TEX, yBarrel(b) - yBarrel(a));
  }
  for (const [zc, hw] of ridgeZ) {
    g.fillStyle = "rgba(240,225,232,0.35)";
    g.fillRect(0, yBarrel(zc + hw), TEX, yBarrel(zc - hw) - yBarrel(zc + hw));
  }

  // printed brand and mark, running along the barrel on the top side (u about 0.25)
  g.save();
  g.translate(122, yBarrel(0.0215));
  g.rotate(Math.PI / 2); g.scale(0.5, 1);
  g.fillStyle = "#2f6f78"; g.font = "bold 44px Arial, Helvetica, sans-serif";
  g.textAlign = "left"; g.textBaseline = "middle";
  g.fillText("SOFTLY", 0, -8);
  g.font = "26px Arial, Helvetica, sans-serif"; g.fillStyle = "#4a8088";
  g.fillText("regular  ·  slim", 0, 28);
  g.restore();
  // thin stripe ring above the grip
  g.fillStyle = "#2f6f78"; g.fillRect(0, yBarrel(-0.0042), TEX, 5);
  g.fillRect(0, yBarrel(-0.0042) + 9, TEX, 2);
  // a second small print on the far side
  g.save(); g.translate(384, yBarrel(0.0),); g.rotate(Math.PI / 2); g.scale(0.5, 1);
  g.fillStyle = "#4a8088"; g.font = "24px Arial, sans-serif"; g.textBaseline = "middle";
  g.fillText("this side up  ▲", 0, 0); g.restore();

  // petal slits at the tip
  const slitEnd = yBarrel(0.0262);
  for (const x of [0, 128, 256, 384, 512]) {
    g.fillStyle = "rgba(40,28,26,0.9)"; g.fillRect(x - 5, 0, 10, slitEnd);
    g.fillStyle = "rgba(255,240,245,0.4)"; g.fillRect(x + 5, 0, 3, slitEnd - 6);
  }
  // petal base shading line
  g.fillStyle = "rgba(60,40,40,0.35)"; g.fillRect(0, slitEnd - 2, TEX, 4);

  // --- plunger details
  g.fillStyle = "rgba(120,110,90,0.3)";
  g.fillRect(0, yPlunger(-0.0705), TEX, yPlunger(-0.0725) - yPlunger(-0.0705));  // flare shadow
  g.fillStyle = "rgba(150,70,60,0.35)";
  g.fillRect(0, yPlunger(-0.0728) , TEX, 6);  // faded red ring on the finger rest
  g.fillStyle = "rgba(90,74,52,0.8)"; g.fillRect(0, PL_Y1 - 6, TEX, 8);  // dirty end
  g.fillStyle = "#3a3330"; g.fillRect(0, yPlunger(-0.0748), TEX, TEX);

  // --- grime and age
  for (let i = 0; i < 90; i++) blot(R() * TEX, R() * BARREL_PX, 14 + R() * 40, "rgba(84,62,44,A)", 0.14 + R() * 0.14);
  for (let i = 0; i < 70; i++) blot(R() * TEX, PL_Y0 + R() * (PL_Y1 - PL_Y0), 12 + R() * 34, "rgba(96,78,50,A)", 0.12 + R() * 0.16);
  // the underside (u about 0.75) is dirtier: it lay in the muck
  for (const dx of [-TEX, 0, TEX]) {
    const gu = g.createLinearGradient(384 + dx - 110, 0, 384 + dx + 110, 0);
    gu.addColorStop(0, "rgba(60,46,34,0)"); gu.addColorStop(0.5, "rgba(60,46,34,0.6)"); gu.addColorStop(1, "rgba(60,46,34,0)");
    g.fillStyle = gu; g.fillRect(384 + dx - 110, 0, 220, BARREL_PX);
  }
  // mud speckle
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${60 + R() * 30},${44 + R() * 20},${30 + R() * 12},${0.35 + R() * 0.4})`;
    const r = 1 + R() * 3.5; g.fillRect(R() * TEX, R() * BARREL_PX, r, r);
  }
  // heavy dirt at the tip and rear rim
  gr = g.createLinearGradient(0, 0, 0, 90);
  gr.addColorStop(0, "rgba(70,52,38,0.5)"); gr.addColorStop(1, "rgba(70,52,38,0)");
  g.fillStyle = gr; g.fillRect(0, 0, TEX, 70);
  gr = g.createLinearGradient(0, BARREL_PX - 40, 0, BARREL_PX);
  gr.addColorStop(0, "rgba(50,38,30,0)"); gr.addColorStop(1, "rgba(50,38,30,0.4)");
  g.fillStyle = gr; g.fillRect(0, BARREL_PX - 40, TEX, 40);
  // dried brown stain smear on the side facing the viewer (u about 0.1), plus drips
  blot(185, yBarrel(0.010), 58, "rgba(92,40,28,A)", 0.75);
  blot(200, yBarrel(0.002), 34, "rgba(70,28,22,A)", 0.5);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = "rgba(80,36,26,0.4)";
    const x = 165 + i * 14, y = yBarrel(0.014);
    g.fillRect(x, y, 4, 20 + R() * 40);
  }
  // scuffs: short pale scratches
  g.strokeStyle = "rgba(245,236,238,0.5)"; g.lineWidth = 1.5;
  for (let i = 0; i < 70; i++) {
    const x = R() * TEX, y = R() * BARREL_PX, a = R() * 0.7 - 0.35;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * 18, y + Math.cos(a) * 18 * (0.5 + R())); g.stroke();
  }
  g.strokeStyle = "rgba(90,78,58,0.55)";
  for (let i = 0; i < 40; i++) {
    const x = R() * TEX, y = PL_Y0 + R() * (PL_Y1 - PL_Y0);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 8 - 4, y + 10 + R() * 22); g.stroke();
  }
  // cracks near the tip and in the rim
  g.strokeStyle = "rgba(35,25,22,0.9)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(190, slitEnd); g.lineTo(200, slitEnd + 26); g.lineTo(194, slitEnd + 50); g.stroke();
  g.beginPath(); g.moveTo(300, BARREL_PX - 2); g.lineTo(296, BARREL_PX - 30); g.lineTo(306, BARREL_PX - 50); g.stroke();
  // grain
  const im = g.getImageData(0, 0, TEX, TEX), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (R() - 0.5) * 22;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(im, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({
    map: paint(), roughness: 0.55, metalness: 0.0, side: THREE.DoubleSide,
  });

  const B = (r, z) => [r, z, yBarrel(z)];
  const barrel = lathe([
    B(0.0, 0.0360),
    B(0.0052, 0.0346),
    B(0.0075, 0.0295),
    B(0.0078, 0.0240),
    B(0.0078, -0.0090),
    B(0.0068, -0.0100),
    B(0.0090, -0.0113),
    B(0.0068, -0.0136),
    B(0.0090, -0.0156),
    B(0.0068, -0.0176),
    B(0.0072, -0.0310),
    B(0.0063, -0.0310),
  ], 10);

  const P = (r, z) => [r, z, yPlunger(z)];
  const plunger = lathe([
    P(0.0056, -0.0220),
    P(0.0056, -0.0700),
    P(0.0067, -0.0725),
    P(0.0067, -0.0745),
    P(0.0, -0.0745),
  ], 8);
  // bent a little where it was stepped on
  plunger.translate(0, 0, 0.022);
  plunger.rotateX(0.04);
  plunger.rotateY(0.02);
  plunger.translate(0, 0, -0.022);

  const inner = new THREE.Group();
  const bm = new THREE.Mesh(barrel, mat); bm.name = "barrel";
  const pm = new THREE.Mesh(plunger, mat); pm.name = "plunger";
  inner.add(bm, pm);

  const root = new THREE.Group();
  root.add(inner);
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner);
  const c = box.getCenter(new THREE.Vector3());
  inner.position.set(-c.x, -box.min.y, -c.z);
  return root;
}
