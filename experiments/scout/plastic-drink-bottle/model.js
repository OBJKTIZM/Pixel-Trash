import * as THREE from "three";

// Plastic drink bottle (0.5 L), found junk: dented, half-peeled label, murky water left inside.
// One mesh, one material, one 512 px canvas texture. 260 triangles.

const N = 10; // sides
const H = 0.2025; // total height, v = y / H

// Strips of (radius, y) points. Each strip owns its vertices so edges can stay hard.
const STRIPS = [
  // punt (pushed-up base)
  [[0, 0.008], [0.027, 0]],
  // foot, rib groove under the label, body, shoulder, neck
  [[0.027, 0], [0.0335, 0.010], [0.0335, 0.030], [0.030, 0.040], [0.0335, 0.050],
   [0.0335, 0.114], [0.0305, 0.140], [0.0195, 0.163], [0.0145, 0.175]],
  // support ring under the cap
  [[0.0145, 0.175], [0.0200, 0.1775], [0.0200, 0.1800], [0.0168, 0.1822]],
  // cap
  [[0.0168, 0.1822], [0.0168, 0.2], [0, 0.2025]],
];
const BODY = 1; // strip holding the dent
const BASE_PUNT = 0;

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

const Y = (y) => (1 - y / H) * 512; // metres up the bottle -> canvas row

function paint() {
  const S = 512;
  const cv = makeCanvas(S, S);
  const g = cv.getContext("2d");
  const R = rng(7);
  g.clearRect(0, 0, S, S);

  // --- clear, scuffed, slightly green plastic
  g.fillStyle = "rgba(175,208,200,0.40)";
  g.fillRect(0, 0, S, S);
  // faint lighter band: the bottle's moulded "window" feel, and grime streaks
  for (let i = 0; i < 60; i++) {
    const x = R() * S, y = R() * S, w = 2 + R() * 10, h = 20 + R() * 120;
    g.fillStyle = `rgba(${90 + R() * 40},${85 + R() * 30},${60},${0.04 + R() * 0.08})`;
    g.fillRect(x, y, w, h);
  }
  // scratches
  g.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const x = R() * S, y = R() * S, a = R() * Math.PI;
    g.strokeStyle = `rgba(255,255,255,${0.10 + R() * 0.2})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (6 + R() * 22), y + Math.sin(a) * (6 + R() * 22)); g.stroke();
  }

  // --- murky water left in the bottom, with a meniscus line
  const wl = Y(0.046);
  g.fillStyle = "rgba(100,112,55,0.60)";
  g.fillRect(0, wl, S, S - wl);
  g.fillStyle = "rgba(190,200,130,0.55)";
  g.fillRect(0, wl - 1, S, 3);
  for (let i = 0; i < 40; i++) { // silt
    g.fillStyle = `rgba(60,50,25,${0.1 + R() * 0.15})`;
    g.fillRect(R() * S, Y(0.036) + R() * 50, 3 + R() * 14, 2 + R() * 5);
  }

  // --- rib groove (dark line + highlight)
  g.fillStyle = "rgba(40,70,70,0.55)";
  g.fillRect(0, Y(0.040) - 3, S, 6);
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.fillRect(0, Y(0.040) + 4, S, 2);
  // shoulder / neck threads hint
  g.fillStyle = "rgba(255,255,255,0.18)";
  g.fillRect(0, Y(0.172), S, 3);

  // --- label
  const ly0 = Y(0.110), ly1 = Y(0.052);
  g.fillStyle = "#2c6a8e";
  g.fillRect(0, ly0, S, ly1 - ly0);
  // darker top and bottom bands
  g.fillStyle = "#1d4a66";
  g.fillRect(0, ly0, S, 10);
  g.fillRect(0, ly1 - 10, S, 10);
  // white wave
  g.fillStyle = "#e6eef0";
  g.beginPath();
  g.moveTo(0, ly1 - 10);
  for (let x = 0; x <= S; x += 8) g.lineTo(x, ly1 - 34 - 12 * Math.sin(x / S * Math.PI * 6));
  g.lineTo(S, ly1 - 10); g.closePath(); g.fill();
  g.fillStyle = "#5fa7c6";
  g.beginPath();
  g.moveTo(0, ly1 - 10);
  for (let x = 0; x <= S; x += 8) g.lineTo(x, ly1 - 22 - 9 * Math.sin(x / S * Math.PI * 6 + 1.2));
  g.lineTo(S, ly1 - 10); g.closePath(); g.fill();
  // front logo: a big drop
  g.fillStyle = "#f2f6f6";
  g.beginPath();
  g.moveTo(256, ly0 + 22);
  g.bezierCurveTo(290, ly0 + 62, 296, ly0 + 78, 256, ly0 + 96);
  g.bezierCurveTo(216, ly0 + 78, 222, ly0 + 62, 256, ly0 + 22);
  g.fill();
  g.fillStyle = "#e0722f";
  g.beginPath();
  g.arc(256, ly0 + 70, 9, 0, Math.PI * 2); g.fill();
  // text-like bars either side of the logo
  g.fillStyle = "rgba(240,245,245,0.9)";
  for (let r = 0; r < 3; r++) {
    g.fillRect(310, ly0 + 28 + r * 14, 70 - r * 18, 7);
    g.fillRect(132 + r * 18, ly0 + 28 + r * 14, 70 - r * 18, 7);
  }
  // back barcode
  g.fillStyle = "#e9eeee";
  g.fillRect(56, ly0 + 24, 80, 50);
  g.fillStyle = "#222";
  for (let x = 60; x < 132; x += 3 + ((x * 7) % 4)) g.fillRect(x, ly0 + 28, 1 + (x % 3), 34);

  // peeled-off patch at the back right: erase, ragged
  g.save();
  g.globalCompositeOperation = "destination-out";
  g.beginPath();
  g.moveTo(352, ly0 - 4);
  g.lineTo(486, ly0 - 4);
  g.lineTo(486, ly0 + 70);
  g.lineTo(452, ly0 + 82);
  g.lineTo(438, ly0 + 60);
  g.lineTo(412, ly0 + 76);
  g.lineTo(398, ly0 + 48);
  g.lineTo(372, ly0 + 54);
  g.lineTo(362, ly0 + 26);
  g.closePath(); g.fill();
  g.restore();
  // re-lay clear plastic + glue residue in the hole
  g.save();
  g.beginPath();
  g.moveTo(352, ly0 - 4); g.lineTo(486, ly0 - 4); g.lineTo(486, ly0 + 70); g.lineTo(452, ly0 + 82);
  g.lineTo(438, ly0 + 60); g.lineTo(412, ly0 + 76); g.lineTo(398, ly0 + 48); g.lineTo(372, ly0 + 54);
  g.lineTo(362, ly0 + 26); g.closePath(); g.clip();
  g.fillStyle = "rgba(175,208,200,0.40)"; g.fillRect(340, ly0 - 6, 160, 100);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(170,140,70,${0.15 + R() * 0.25})`;
    g.beginPath(); g.ellipse(350 + R() * 140, ly0 + R() * 80, 4 + R() * 10, 3 + R() * 7, R() * 3, 0, 7); g.fill();
  }
  g.restore();
  // pale torn edge
  g.strokeStyle = "rgba(230,235,230,0.85)"; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(362, ly0 + 26); g.lineTo(372, ly0 + 54); g.lineTo(398, ly0 + 48); g.lineTo(412, ly0 + 76);
  g.lineTo(438, ly0 + 60); g.lineTo(452, ly0 + 82); g.lineTo(486, ly0 + 70);
  g.stroke();

  // label grime, fading and scuffs
  for (let i = 0; i < 45; i++) {
    const x = R() * S;
    if (x > 345 && x < 490 && R() < 0.8) continue;
    g.fillStyle = `rgba(${70 + R() * 50},${60 + R() * 40},${40},${0.08 + R() * 0.12})`;
    g.fillRect(x, ly0 + R() * (ly1 - ly0), 4 + R() * 16, 3 + R() * 10);
  }
  g.fillStyle = "rgba(255,255,255,0.10)";
  g.fillRect(150, ly0, 90, ly1 - ly0); // sun-faded side

  // --- cap (opaque), tamper band, ridges
  g.fillStyle = "#c0502c";
  g.fillRect(0, 0, S, Y(0.1775));
  g.fillStyle = "#8f3a20";
  g.fillRect(0, Y(0.1800) , S, Y(0.1775) - Y(0.1800) + 1); // tamper band
  g.fillStyle = "rgba(0,0,0,0.30)";
  g.fillRect(0, Y(0.1822) - 1, S, 3);
  g.fillStyle = "rgba(60,20,10,0.38)";
  for (let x = 0; x < S; x += 7) g.fillRect(x, 8, 3, Y(0.1822) - 10);
  g.fillStyle = "rgba(255,200,170,0.15)";
  g.fillRect(0, 0, S, 7);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(60,50,30,${0.10 + R() * 0.15})`;
    g.fillRect(R() * S, R() * 50, 3 + R() * 10, 2 + R() * 5);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildGeometry() {
  const pos = [], uv = [], idx = [];
  const rings = []; // rings[strip][k] = first vertex index of ring
  STRIPS.forEach((strip) => {
    const list = [];
    strip.forEach(([r, y]) => {
      const first = pos.length / 3;
      const count = r === 0 ? 1 : N + 1; // N+1 so the texture seam has its own vertices
      for (let i = 0; i < count; i++) {
        const phi = Math.PI + (i / N) * Math.PI * 2; // seam at the back, front (+Z) at u = 0.5
        pos.push(r * Math.sin(phi), y, r * Math.cos(phi));
        uv.push(r === 0 ? 0.5 : i / N, y / H);
      }
      list.push({ first, pole: r === 0 });
    });
    rings.push(list);
  });

  // dent: crushed on the right side of the upper body
  const b = rings[BODY];
  const squash = (k, i, f) => {
    const v = b[k].first + i;
    pos[v * 3] *= f; pos[v * 3 + 2] *= f;
  };
  // front-right: a pinched crease running from the shoulder down into the label
  [[5, 5, 0.9], [5, 6, 0.74], [5, 7, 0.72], [5, 8, 0.88],
   [4, 6, 0.92], [4, 7, 0.88], [6, 6, 0.88], [6, 7, 0.84], [6, 8, 0.94], [7, 7, 0.95]]
    .forEach(([k, i, f]) => squash(k, i, f));

  // the bottle was stepped on and bent: everything above the crease leans to the right
  const t = 0.12, ct = Math.cos(t), st = Math.sin(t), py = 0.114;
  for (let v = 0; v < pos.length / 3; v++) {
    const y = pos[v * 3 + 1];
    if (y <= py + 1e-6) continue;
    const x = pos[v * 3], dy = y - py;
    pos[v * 3] = x * ct + dy * st;
    pos[v * 3 + 1] = py + dy * ct - x * st;
  }

  // triangles
  rings.forEach((list, s) => {
    for (let k = 0; k < list.length - 1; k++) {
      const lo = list[k], hi = list[k + 1];
      for (let i = 0; i < N; i++) {
        if (lo.pole) { // bottom fan, faces down
          idx.push(lo.first, hi.first + i + 1, hi.first + i);
        } else if (hi.pole) { // top fan, faces up
          idx.push(lo.first + i, lo.first + i + 1, hi.first);
        } else {
          const a = lo.first + i, bb = lo.first + i + 1, c = hi.first + i, d = hi.first + i + 1;
          idx.push(a, bb, d, a, d, c);
        }
      }
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  // make the texture seam smooth: share normals between first and last vertex of each ring
  const nrm = geo.getAttribute("normal");
  rings.forEach((list) => list.forEach(({ first, pole }) => {
    if (pole) return;
    const a = first, z = first + N;
    const x = nrm.getX(a) + nrm.getX(z), y = nrm.getY(a) + nrm.getY(z), w = nrm.getZ(a) + nrm.getZ(z);
    const l = Math.hypot(x, y, w) || 1;
    nrm.setXYZ(a, x / l, y / l, w / l);
    nrm.setXYZ(z, x / l, y / l, w / l);
  }));
  return geo;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "plastic-drink-bottle";
  const mat = new THREE.MeshStandardMaterial({
    map: paint(),
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.38,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(buildGeometry(), mat);
  mesh.name = "bottle";
  group.add(mesh);
  return group;
}
