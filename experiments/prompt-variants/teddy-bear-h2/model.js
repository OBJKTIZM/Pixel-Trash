import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Atlas 1024 x 512. Regions in canvas pixels [x0, y0, x1, y1].
const W = 1024, H = 512;
const R = {
  fur1: [0, 0, 512, 256],        // body
  fur2: [512, 0, 1024, 256],     // head, limbs
  muzzle: [0, 256, 256, 512],
  pad: [256, 256, 384, 384],
  dark: [384, 256, 448, 320],
  patch: [256, 384, 384, 512],
  fluff: [448, 256, 576, 384],
  plaid: [576, 256, 832, 512],
  thread: [832, 256, 896, 320],
};

function rnd(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const r = rnd(7);

  const furRegion = (reg, base, lights, darks, dirt, wear) => {
    const [x0, y0, x1, y1] = reg, w = x1 - x0, h = y1 - y0;
    g.save();
    g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    g.fillStyle = base; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 5200; i++) {
      const x = x0 + r() * w, y = y0 + r() * h;
      const a = Math.PI / 2 + (r() - 0.5) * 0.9;
      const len = 5 + r() * 11;
      g.strokeStyle = (r() < 0.5 ? lights : darks)[Math.floor(r() * 3)];
      g.globalAlpha = 0.35 + r() * 0.35;
      g.lineWidth = 1 + r() * 1.4;
      for (const ox of [-w, 0, w]) {
        g.beginPath();
        g.moveTo(x + ox, y);
        g.lineTo(x + ox + Math.cos(a) * len, y + Math.sin(a) * len);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
    // grime gathers at the bottom of every sphere (v = 0 is the bottom)
    const gr = g.createLinearGradient(0, y1, 0, y0);
    gr.addColorStop(0, dirt); gr.addColorStop(0.35, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x0, y0, w, h);
    // stains
    for (let i = 0; i < 6; i++) {
      const x = x0 + r() * w, y = y0 + h * (0.2 + r() * 0.6), rad = 14 + r() * 34;
      for (const ox of [-w, 0, w]) {
        const rg = g.createRadialGradient(x + ox, y, 2, x + ox, y, rad);
        rg.addColorStop(0, "rgba(50,30,16,0.38)"); rg.addColorStop(1, "rgba(50,30,16,0)");
        g.fillStyle = rg; g.fillRect(x + ox - rad, y - rad, rad * 2, rad * 2);
      }
    }
    // worn, rubbed-bald areas
    for (let i = 0; i < wear; i++) {
      const x = x0 + r() * w, y = y0 + h * (0.25 + r() * 0.5), rad = 22 + r() * 30;
      for (const ox of [-w, 0, w]) {
        const rg = g.createRadialGradient(x + ox, y, 2, x + ox, y, rad);
        rg.addColorStop(0, "rgba(165,140,105,0.7)"); rg.addColorStop(1, "rgba(165,140,105,0)");
        g.fillStyle = rg; g.fillRect(x + ox - rad, y - rad, rad * 2, rad * 2);
      }
    }
    g.restore();
  };

  const fur = ["#c08e5c", "#b07c4c", "#cfa070"], furD = ["#7a5233", "#6a4528", "#8a5e3a"];
  furRegion(R.fur1, "#a97a4b", fur, furD, "rgba(35,22,12,0.7)", 5);
  furRegion(R.fur2, "#ad7e50", fur, furD, "rgba(35,22,12,0.5)", 4);
  furRegion(R.muzzle, "#cdb08a", ["#dcc3a0", "#d2b794", "#e2cdb0"], ["#9a7d58", "#8a6c48", "#a58a66"], "rgba(40,26,14,0.35)", 2);

  // mouth stitched on the muzzle (front of the sphere is x = 128, equator y = 384)
  {
    const [x0, y0] = R.muzzle;
    g.save(); g.strokeStyle = "#241710"; g.lineWidth = 5; g.lineCap = "round";
    g.beginPath(); g.moveTo(x0 + 128, y0 + 118); g.lineTo(x0 + 128, y0 + 150); g.stroke();
    g.beginPath(); g.moveTo(x0 + 98, y0 + 146); g.quadraticCurveTo(x0 + 128, y0 + 172, x0 + 158, y0 + 146); g.stroke();
    g.restore();
  }

  // pad: faded felt with stitching
  {
    const [x0, y0, x1, y1] = R.pad;
    g.fillStyle = "#8c5f4a"; g.fillRect(x0, y0, 128, 128);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(60,38,28,0.18)" : "rgba(190,150,125,0.18)";
      g.fillRect(x0 + r() * 128, y0 + r() * 128, 2, 2);
    }
    g.strokeStyle = "#3b2a20"; g.setLineDash([5, 4]); g.lineWidth = 2;
    g.strokeRect(x0 + 12, y0 + 12, 104, 104);
  }

  // dark: bead / nose
  {
    const [x0, y0] = R.dark;
    const rg = g.createLinearGradient(0, y0, 0, y0 + 64);
    rg.addColorStop(0, "#3a2c28"); rg.addColorStop(0.5, "#120d0c"); rg.addColorStop(1, "#0a0707");
    g.fillStyle = rg; g.fillRect(x0, y0, 64, 64);
  }

  // patch: mismatched gingham, sewn round with thread
  {
    const [x0, y0] = R.patch;
    g.fillStyle = "#4f6a7a"; g.fillRect(x0, y0, 128, 128);
    g.fillStyle = "rgba(220,225,210,0.35)";
    for (let i = 0; i < 128; i += 16) { g.fillRect(x0 + i, y0, 8, 128); g.fillRect(x0, y0 + i, 128, 8); }
    for (let i = 0; i < 400; i++) {
      g.fillStyle = "rgba(30,20,12,0.15)"; g.fillRect(x0 + r() * 128, y0 + r() * 128, 3, 3);
    }
    g.strokeStyle = "#e5dcc6"; g.lineWidth = 3; g.setLineDash([7, 5]);
    g.beginPath(); g.arc(x0 + 64, y0 + 64, 54, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    g.fillStyle = "rgba(60,40,20,0.35)"; g.fillRect(x0, y0 + 80, 128, 48); // dirt line
  }

  // fluff
  {
    const [x0, y0] = R.fluff;
    g.fillStyle = "#d9d3c4"; g.fillRect(x0, y0, 128, 128);
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = r() < 0.5 ? "#bdb5a3" : "#efeadc"; g.lineWidth = 2;
      const x = x0 + r() * 128, y = y0 + r() * 128, a = r() * 6.28;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke();
    }
  }

  // plaid ribbon, faded red
  {
    const [x0, y0] = R.plaid;
    g.fillStyle = "#8f2f2a"; g.fillRect(x0, y0, 256, 256);
    g.fillStyle = "rgba(235,215,170,0.35)";
    for (let i = 0; i < 256; i += 32) { g.fillRect(x0 + i, y0, 10, 256); g.fillRect(x0, y0 + i, 256, 10); }
    g.fillStyle = "rgba(30,10,8,0.3)";
    for (let i = 16; i < 256; i += 32) { g.fillRect(x0 + i, y0, 6, 256); g.fillRect(x0, y0 + i, 256, 6); }
    for (let i = 0; i < 700; i++) { g.fillStyle = "rgba(40,28,20,0.12)"; g.fillRect(x0 + r() * 256, y0 + r() * 256, 4, 4); }
  }

  // thread
  g.fillStyle = "#1d1612"; g.fillRect(R.thread[0], R.thread[1], 64, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const E = 2; // pixel inset to avoid bleeding between regions
function toRegion(geo, key) {
  const [x0, y0, x1, y1] = R[key];
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const px = x0 + E + u * (x1 - x0 - 2 * E);
    const py = y0 + E + (1 - v) * (y1 - y0 - 2 * E);
    uv.setXY(i, px / W, 1 - py / H);
  }
  return geo;
}

function place(geo, key, pos, rot, scale) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))),
    new THREE.Vector3(...(scale || [1, 1, 1]))
  );
  geo.applyMatrix4(m);
  return toRegion(geo, key);
}

function ell(key, radii, pos, rot, ws = 8, hs = 5, deform) {
  const g = new THREE.SphereGeometry(1, ws, hs);
  if (deform) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      deform(v); p.setXYZ(i, v.x, v.y, v.z);
    }
  }
  return place(g, key, pos, rot, radii);
}

// ellipsoid stretched from one point to another
function limb(key, from, to, rx, rz, ws = 8, hs = 5) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const len = a.distanceTo(b);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return ell(key, [rx, len * 0.55, rz], [mid.x, mid.y, mid.z], [e.x, e.y, e.z], ws, hs);
}

export default function make() {
  const parts = [];
  const head = [];

  // body: pear shaped, heavier at the bottom, sagging a little
  parts.push(ell("fur1", [0.115, 0.14, 0.105], [0, 0.15, -0.01], [0.08, 0, 0], 10, 7, (v) => {
    const k = 1 + 0.16 * -v.y;
    v.x *= k; v.z *= k;
  }));
  // tail
  parts.push(ell("fur1", [0.03, 0.03, 0.03], [0, 0.07, -0.115], null, 6, 4));

  // head
  head.push(ell("fur2", [0.1, 0.086, 0.088], [0, 0.335, 0.005], null, 10, 7));
  head.push(ell("muzzle", [0.046, 0.034, 0.04], [0, 0.318, 0.078], null, 8, 5));
  head.push(ell("dark", [0.017, 0.011, 0.011], [0, 0.331, 0.114], null, 6, 3));
  // ears: right ear stands, left ear (the +x one) flops
  head.push(ell("fur2", [0.033, 0.033, 0.02], [-0.071, 0.399, -0.008], [0, 0.15, -0.35], 7, 4));
  head.push(ell("pad", [0.021, 0.021, 0.008], [-0.069, 0.399, 0.008], [0, 0.15, -0.35], 6, 3));
  head.push(ell("fur2", [0.033, 0.03, 0.02], [0.078, 0.388, -0.012], [0.1, -0.2, 0.9], 7, 4));
  head.push(ell("pad", [0.021, 0.019, 0.008], [0.074, 0.385, 0.004], [0.1, -0.2, 0.9], 6, 3));
  // eyes: bead on the -x side, the +x one is gone, only a thread X remains
  head.push(ell("dark", [0.0125, 0.0125, 0.01], [-0.037, 0.352, 0.079], null, 6, 4));
  for (const s of [1, -1]) {
    const b = new THREE.BoxGeometry(0.03, 0.0035, 0.003);
    head.push(place(b, "thread", [0.037, 0.352, 0.087], [0, 0, s * 0.8]));
  }
  // tilt the head
  const hm = new THREE.Matrix4()
    .makeTranslation(0, 0.26, 0.02)
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.1, 0, -0.13)))
    .multiply(new THREE.Matrix4().makeTranslation(0, -0.26, -0.02));
  for (const g of head) { g.applyMatrix4(hm); parts.push(g); }

  // arms: -x hangs, +x reaches out as if asking to be picked up
  parts.push(limb("fur2", [-0.105, 0.245, 0.01], [-0.165, 0.115, 0.07], 0.04, 0.04, 8, 5));
  parts.push(limb("fur2", [0.105, 0.245, 0.01], [0.17, 0.2, 0.14], 0.04, 0.04, 8, 5));
  parts.push(ell("pad", [0.022, 0.022, 0.012], [0.174, 0.2, 0.15], [0, 0.35, 0], 6, 3));

  // legs, soles facing forward
  for (const s of [-1, 1]) {
    parts.push(limb("fur1", [s * 0.075, 0.075, 0.0], [s * 0.105, 0.05, 0.185], 0.052, 0.05, 8, 5)
    );
    parts.push(ell("pad", [0.038, 0.04, 0.008], [s * 0.109, 0.053, 0.192], [0, s * 0.2, 0], 8, 3));
  }

  // belly patch
  {
    const g = new THREE.CircleGeometry(0.034, 8);
    parts.push(place(g, "patch", [0.0, 0.135, 0.1], [-0.08, 0.06, 0.25]));
  }

  // collar and bow, faded
  {
    const g = new THREE.CylinderGeometry(0.074, 0.084, 0.026, 10, 1, true);
    parts.push(place(g, "plaid", [0, 0.258, 0.012], [0.05, 0, 0], [1, 1, 0.95]));
    parts.push(place(new THREE.IcosahedronGeometry(0.013, 0), "plaid", [0, 0.25, 0.088]));
    for (const s of [-1, 1]) {
      parts.push(place(new THREE.PlaneGeometry(0.036, 0.022), "plaid", [s * 0.03, 0.254, 0.092], [0, s * 0.25, s * 0.3]));
      parts.push(place(new THREE.PlaneGeometry(0.014, 0.05), "plaid", [s * 0.01, 0.222, 0.098], [-0.2, 0, s * 0.18]));
    }
  }

  // burst seam low on the belly, stuffing poking out
  {
    parts.push(place(new THREE.PlaneGeometry(0.05, 0.007), "thread", [-0.071, 0.1, 0.075], [0, -0.64, 0.4]));
    parts.push(ell("fluff", [0.02, 0.016, 0.018], [-0.078, 0.103, 0.08], [0.3, 0.4, 0.2], 5, 3));
    parts.push(ell("fluff", [0.016, 0.014, 0.014], [-0.068, 0.09, 0.09], [0.1, 0.2, 0.5], 5, 3));
    parts.push(ell("fluff", [0.014, 0.012, 0.012], [-0.084, 0.115, 0.07], [0.5, 0.1, 0.1], 5, 3));
  }

  const geo = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false);
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.95, metalness: 0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "teddy bear";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
