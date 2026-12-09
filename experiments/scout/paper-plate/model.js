import * as THREE from "three";

// Paper plate, found as junk: 230 mm across, 18 mm deep, flat middle ~150 mm,
// fluted rim, bent and stained, a bite torn from the rim.
const R = 0.115;
const SEGS = 32;

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const N = 512;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d");
  const rand = rng(7);
  const cx = N / 2, cy = N / 2, pxm = N / (2 * R); // pixels per metre

  // paper base, slightly warm and mottled
  g.fillStyle = "#e2ddd0";
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < 2600; i++) {
    const v = 214 + rand() * 30;
    g.fillStyle = `rgba(${v},${v - 2},${v - 10},0.16)`;
    g.fillRect(rand() * N, rand() * N, 1 + rand() * 3, 1 + rand() * 3);
  }

  // clip to disc so nothing leaks past the rim
  g.save();
  g.beginPath();
  g.arc(cx, cy, R * pxm, 0, Math.PI * 2);
  g.clip();

  // faded printed border: scalloped band with small leaves, invented pattern
  const band = (r0, r1, col) => {
    g.strokeStyle = col;
    g.lineWidth = (r1 - r0) * pxm;
    g.beginPath();
    g.arc(cx, cy, ((r0 + r1) / 2) * pxm, 0, Math.PI * 2);
    g.stroke();
  };
  band(0.1065, 0.1085, "#7c9aa0");
  band(0.0985, 0.0995, "#8fa9ae");
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r = 0.1025 * pxm;
    g.save();
    g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    g.rotate(a + Math.PI / 2);
    g.fillStyle = i % 2 ? "#8aa7aa" : "#a8b9b2";
    g.beginPath();
    g.ellipse(0, 0, 1.6, 4.2, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // embossed rings where the plate steps (flat middle edge, bend)
  const ring = (r, col, w) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    g.arc(cx, cy, r * pxm, 0, Math.PI * 2);
    g.stroke();
  };
  ring(0.075, "rgba(120,112,98,0.35)", 2);
  ring(0.0765, "rgba(255,255,255,0.5)", 1.5);
  ring(0.0885, "rgba(120,112,98,0.25)", 2);

  // flute lines on the rim
  g.strokeStyle = "rgba(130,122,108,0.22)";
  g.lineWidth = 1;
  for (let i = 0; i < SEGS / 2; i++) {
    const a = ((i * 2 + 0.0) / SEGS) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 0.088 * pxm, cy + Math.sin(a) * 0.088 * pxm);
    g.lineTo(cx + Math.cos(a) * R * pxm, cy + Math.sin(a) * R * pxm);
    g.stroke();
  }

  // grease bloom in the middle, translucent and greyish
  let gr = g.createRadialGradient(cx - 20, cy + 14, 4, cx - 20, cy + 14, 80);
  gr.addColorStop(0, "rgba(190,165,110,0.55)");
  gr.addColorStop(0.7, "rgba(190,170,120,0.25)");
  gr.addColorStop(1, "rgba(190,170,120,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, N, N);

  // sauce smear (dried red-brown)
  g.save();
  g.translate(cx + 38, cy - 30);
  g.rotate(-0.5);
  gr = g.createRadialGradient(0, 0, 2, 0, 0, 36);
  gr.addColorStop(0, "rgba(150,52,34,0.8)");
  gr.addColorStop(0.6, "rgba(160,70,40,0.5)");
  gr.addColorStop(1, "rgba(160,80,50,0)");
  g.fillStyle = gr;
  g.scale(1.9, 0.7);
  g.beginPath();
  g.arc(0, 0, 36, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // coffee ring stain, partial, near the rim
  g.strokeStyle = "rgba(110,76,42,0.4)";
  g.lineWidth = 2;
  g.beginPath();
  g.arc(cx - 150, cy + 80, 30, 0.9, 5.6);
  g.stroke();
  gr = g.createRadialGradient(cx - 150, cy + 80, 8, cx - 150, cy + 80, 30);
  gr.addColorStop(0, "rgba(150,110,70,0.02)");
  gr.addColorStop(1, "rgba(130,92,55,0.14)");
  g.fillStyle = gr;
  g.beginPath();
  g.arc(cx - 150, cy + 80, 30, 0, Math.PI * 2);
  g.fill();

  // creases from being bent
  g.strokeStyle = "rgba(100,95,85,0.3)";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(cx - 120, cy - 110);
  g.lineTo(cx - 20, cy - 10);
  g.lineTo(cx + 40, cy + 8);
  g.stroke();
  g.strokeStyle = "rgba(255,255,255,0.4)";
  g.beginPath();
  g.moveTo(cx - 118, cy - 108);
  g.lineTo(cx - 18, cy - 8);
  g.stroke();

  // dirt: darker towards the edge, grimy scuffs
  gr = g.createRadialGradient(cx, cy, R * pxm * 0.6, cx, cy, R * pxm);
  gr.addColorStop(0, "rgba(90,80,60,0)");
  gr.addColorStop(1, "rgba(90,80,60,0.38)");
  g.fillStyle = gr;
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < 90; i++) {
    const a = rand() * Math.PI * 2, r = (0.07 + rand() * 0.045) * pxm;
    g.fillStyle = `rgba(70,60,45,${0.06 + rand() * 0.14})`;
    g.beginPath();
    g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1 + rand() * 4, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  // rings: radius, height. Ring 0 is the centre point.
  const rings = [
    [0.0, 0.0022], // the middle sags up a little, so only the ring around it touches the ground
    [0.075, 0.0005], // edge of the flat middle
    [0.088, 0.0055], // bend up
    [0.104, 0.0125], // wall
    [0.115, 0.0168], // rim edge
  ];
  const gauss = (d, w) => {
    d = Math.atan2(Math.sin(d), Math.cos(d));
    return Math.exp(-(d * d) / (w * w));
  };

  const pos = [];
  const uv = [];
  const idx = [];
  const vi = (ring, s) => (ring === 0 ? 0 : 1 + (ring - 1) * SEGS + (s % SEGS));

  pos.push(0, rings[0][1], 0);
  for (let ring = 1; ring < rings.length; ring++) {
    for (let s = 0; s < SEGS; s++) {
      const th = (s / SEGS) * Math.PI * 2;
      let r = rings[ring][0];
      let y = rings[ring][1];
      const flute = s % 2 ? 1 : -1;
      if (ring >= 3) {
        // pleats pressed into the rim
        y += flute * (ring === 4 ? 0.0011 : 0.0007);
        r += flute * (ring === 4 ? -0.0014 : -0.0005);
      }
      const t = Math.max(0, (r - 0.075) / 0.04);
      // bent: one side crushed down and in, the opposite side lifted, a slow warp
      y -= 0.0058 * t * gauss(th - 0.75, 0.55);
      r -= 0.006 * t * gauss(th - 0.75, 0.5);
      y += 0.0036 * t * gauss(th - 3.9, 0.45);
      y += 0.0022 * t * Math.cos(2 * th + 1.0);
      r -= 0.0025 * t * Math.max(0, Math.cos(th - 5.2));
      y = Math.max(0.0005, y);
      pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
    }
  }
  // a torn bite out of the rim: the outer ring pulled in and down at a few spots
  const bite = [20, 21, 22];
  bite.forEach((s, i) => {
    const k = vi(4, s) * 3;
    const f = [0.4, 1.0, 0.55][i];
    const th = (s / SEGS) * Math.PI * 2;
    pos[k] -= Math.cos(th) * 0.011 * f;
    pos[k + 2] -= Math.sin(th) * 0.011 * f;
    pos[k + 1] -= 0.0025 * f;
  });

  for (let i = 0; i < pos.length; i += 3) {
    uv.push(pos[i] / (2 * R) + 0.5, 0.5 - pos[i + 2] / (2 * R));
  }

  for (let s = 0; s < SEGS; s++) {
    idx.push(0, vi(1, s + 1), vi(1, s));
  }
  for (let ring = 1; ring < rings.length - 1; ring++) {
    for (let s = 0; s < SEGS; s++) {
      const a = vi(ring, s), b = vi(ring, s + 1), c = vi(ring + 1, s), d = vi(ring + 1, s + 1);
      // the torn spot: leave the outer band's quads open there
      if (ring === 3 && (s === 20 || s === 21)) continue;
      idx.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    color: 0xe6e2d8,
    roughness: 0.88,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "paper plate";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
