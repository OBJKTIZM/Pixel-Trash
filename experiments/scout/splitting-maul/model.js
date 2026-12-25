import * as THREE from "three";

// Splitting maul, 880 mm, head 190 x 75 x 60. Lies on its head's cheek and the butt.
// Built with u = distance from the butt along the handle, y = up, z = edge (+) / poll (-).

const S = 512;
const HEAD_U = 0.8425;          // head centre along the handle
const BUTT_U = 0, END_U = 0.816; // handle runs from the butt into the eye
const HEAD_Y = 0.030;           // half the head's thickness
const BUTT_Y = 0.0195;

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- texture
const R = {
  handle: [0, 0, 512, 96],
  cheek: [0, 100, 388, 160],
  top: [0, 264, 388, 128],
  under: [0, 396, 388, 116],
  edge: [392, 100, 120, 48],
  poll: [392, 152, 120, 120],
  splint: [392, 280, 120, 64],
  flap: [392, 350, 120, 64],
  butt: [392, 420, 80, 80],
};

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const fill = (r, col) => { g.fillStyle = col; g.fillRect(r[0], r[1], r[2], r[3]); };
  const inside = (r, fn) => {
    g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip(); fn(r); g.restore();
  };
  // soft cloud of faint dabs
  const dabs = (x, y, rx, ry, rgb, alpha, n, size) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
      const px = x + Math.cos(a) * d * rx, py = y + Math.sin(a) * d * ry;
      const s = size * (0.4 + rnd());
      g.fillStyle = `rgba(${rgb},${alpha * (0.5 + rnd())})`;
      g.beginPath(); g.ellipse(px, py, s, s * (0.6 + rnd() * 0.6), rnd() * 3, 0, 7); g.fill();
    }
  };

  const STEEL = "#5b5955";
  fill([0, 0, S, S], STEEL);

  // ---- cheek: faded ochre, scraped off towards the edge (px 0 = poll, right = edge)
  const zx = (z) => ((z + 0.072) / 0.194) * 388;
  inside(R.cheek, ([x0, y0, w, h]) => {
    // paint body with a ragged end towards the edge
    g.fillStyle = "#97834f";
    g.beginPath();
    g.moveTo(zx(-0.043), y0);
    let e = zx(0.062);
    for (let y = 0; y <= h; y += 3) {
      e += (rnd() - 0.5) * 7; e = Math.max(zx(0.050), Math.min(zx(0.074), e));
      g.lineTo(e + Math.sin((y / h) * Math.PI) * -6, y0 + y);
    }
    for (let y = h; y >= 0; y -= 4) g.lineTo(zx(-0.043) + (rnd() - 0.5) * 6, y0 + y);
    g.fill();
    // soft break-up of both ends
    for (let y = 4; y < h; y += 7) {
      dabs(zx(0.062) + (rnd() - 0.5) * 16, y0 + y, 14, 7, "91,89,85", 0.30, 26, 2.2);
      dabs(zx(0.055), y0 + y, 20, 8, "151,131,79", 0.16, 10, 1.8);
      dabs(zx(-0.043), y0 + y, 6, 6, "91,89,85", 0.28, 10, 1.8);
    }
    // long faint drags into the bare steel
    for (let i = 0; i < 34; i++) {
      const y = y0 + 12 + rnd() * (h - 24), x = zx(0.060) + rnd() * 24, len = 8 + rnd() * 24;
      const gr = g.createLinearGradient(x, 0, x + len, 0);
      gr.addColorStop(0, "rgba(151,127,74,0.55)"); gr.addColorStop(1, "rgba(151,127,74,0)");
      g.fillStyle = gr; g.fillRect(x, y, len, 1 + rnd() * 2);
    }
    // old grime over the paint, greying it
    g.fillStyle = "rgba(96,94,88,0.24)";
    g.fillRect(zx(-0.043), y0, zx(0.058) - zx(-0.043), h);
    // paint rubbed thin along the two folds of the cheek, unevenly
    for (const [s, from, to] of [[-1, -0.040, 0.020], [-1, 0.038, 0.060], [1, -0.012, 0.064]]) {
      let wide = 3;
      for (let x = zx(from); x < zx(to); x += 3) {
        wide = Math.max(1, Math.min(8, wide + (rnd() - 0.5) * 2.4));
        const fade = Math.min(1, (x - zx(from)) / 22, (zx(to) - x) / 22);
        dabs(x, y0 + h / 2 + s * (54 + rnd() * 3), 4, wide * fade, "96,93,86", 0.26, 9, 1.6);
      }
    }
    // the working end rubbed paler
    const gr = g.createLinearGradient(zx(0.07), 0, zx(0.12), 0);
    gr.addColorStop(0, "rgba(150,147,138,0)"); gr.addColorStop(0.6, "rgba(150,147,138,0.22)");
    gr.addColorStop(1, "rgba(160,157,148,0.55)");
    g.fillStyle = gr; g.fillRect(zx(0.07), y0, x0 + w - zx(0.07), h);
    // grinding marks along the bevel
    for (let i = 0; i < 90; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(170,167,158,0.20)" : "rgba(50,48,45,0.18)";
      g.fillRect(zx(0.096) + rnd() * 30, y0 + rnd() * h, 6 + rnd() * 14, 1);
    }
    // a little grime round the eye
    dabs(zx(0.0), y0 + h / 2, 40, 62, "60,50,36", 0.035, 220, 4);
  });

  // ---- head ends and sides: steel; rust film on the poll
  const rustBand = (r, edge) => {
    // full rust from the left, fading out towards +z
    const gr = g.createLinearGradient(r[0], 0, r[0] + edge + 24, 0);
    gr.addColorStop(0, "rgba(104,71,50,0.88)"); gr.addColorStop(0.55, "rgba(102,73,52,0.7)");
    gr.addColorStop(1, "rgba(102,73,52,0)");
    g.fillStyle = gr; g.fillRect(r[0], r[1], edge + 24, r[3]);
    for (let y = 0; y < r[3]; y += 6) {
      dabs(r[0] + edge * (0.7 + rnd() * 0.45), r[1] + y, 16, 7, "100,68,47", 0.24, 30, 2.4);
      dabs(r[0] + edge * 0.35 * rnd(), r[1] + y, 16, 8, "125,93,66", 0.18, 14, 2.6);
      dabs(r[0] + edge * 0.5 * rnd(), r[1] + y, 14, 8, "70,48,36", 0.22, 14, 1.6);
    }
  };
  inside(R.cheek, (r) => rustBand(r, zx(-0.038)));
  inside(R.top, (r) => rustBand(r, zx(-0.040)));
  inside(R.under, (r) => rustBand(r, zx(-0.040)));
  for (const r of [R.top, R.under]) {
    inside(r, ([x0, y0, w, h]) => {
      const gr = g.createLinearGradient(zx(0.07), 0, zx(0.12), 0);
      gr.addColorStop(0, "rgba(150,147,138,0)"); gr.addColorStop(1, "rgba(155,152,143,0.4)");
      g.fillStyle = gr; g.fillRect(zx(0.07), y0, x0 + w - zx(0.07), h);
    });
  }
  // the eye on top of the head: handle end and its steel wedge
  inside(R.top, ([x0, y0, w, h]) => {
    const cx = zx(0), cy = y0 + h / 2;
    const oval = (a, b, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, a, b, 0, 0, 7); g.fill(); };
    dabs(cx, cy, 52, 34, "45,38,30", 0.07, 120, 4);
    oval(43, 26, "#3c3a35");
    oval(40, 23, "#625f57");
    dabs(cx, cy, 36, 20, "132,128,116", 0.20, 90, 2);
    dabs(cx + 8, cy + 4, 34, 20, "88,66,47", 0.18, 130, 2.5);
    g.fillStyle = "rgba(50,44,36,0.6)";
    g.beginPath(); g.moveTo(cx - 34, cy + 1); g.lineTo(cx, cy - 3); g.lineTo(cx + 33, cy); g.lineTo(cx, cy + 3); g.fill();
  });
  // edge face
  inside(R.edge, ([x0, y0, w, h]) => {
    fill(R.edge, "#77746c");
    dabs(x0 + w * 0.7, y0 + h / 2, 14, 24, "170,167,157", 0.14, 40, 2.5);
    dabs(x0 + w * 0.15, y0 + h / 2, 22, 24, "95,72,52", 0.12, 40, 3);
  });
  // poll face: rust film, the struck middle a little smoother
  inside(R.poll, ([x0, y0, w, h]) => {
    fill(R.poll, "#66493a");
    dabs(x0 + w / 2, y0 + h / 2, 60, 60, "122,92,66", 0.14, 200, 4);
    dabs(x0 + w / 2, y0 + h / 2, 62, 62, "72,50,38", 0.18, 220, 2);
    dabs(x0 + w / 2, y0 + h / 2, 34, 30, "112,105,95", 0.12, 160, 4);
  });

  // ---- handle: black-grey fibreglass, rubber collar, brick-red grip
  const ux = (u) => (u / END_U) * 512;
  const ty = (deg) => (deg / 360 + 0.5) * 96;
  inside(R.handle, ([x0, y0, w, h]) => {
    fill(R.handle, "#41413e");
    for (let i = 0; i < 260; i++) { // fibres along the length
      g.fillStyle = rnd() < 0.5 ? "rgba(120,118,110,0.16)" : "rgba(20,20,18,0.18)";
      g.fillRect(rnd() * w - 20, rnd() * h, 20 + rnd() * 70, 1);
    }
    dabs(ux(0.34), ty(20), 60, 50, "25,22,18", 0.04, 120, 5);

    // collar: its own black rubber with two moulded ribs
    fill([ux(0.732), 0, 512 - ux(0.732), 96], "#2f2e2c");
    for (const u of [0.752, 0.776]) {
      g.fillStyle = "rgba(130,126,118,0.45)"; g.fillRect(ux(u), 0, 2, h);
      g.fillStyle = "rgba(8,8,7,0.6)"; g.fillRect(ux(u) + 2, 0, 3, h);
    }
    dabs(ux(0.80), ty(0), 14, 50, "105,80,58", 0.07, 110, 2.5);

    // splintered shaft: pale fibres opened up below the collar
    for (let i = 0; i < 270; i++) {
      const spread = rnd() - rnd();
      const th = 35 + (rnd() - rnd()) * 95;
      const u = 0.694 + spread * 0.075 * (1 - Math.abs(th - 35) / 190);
      const len = 6 + rnd() * 24;
      const col = rnd() < 0.55 ? "150,145,132" : rnd() < 0.45 ? "115,111,101" : "26,25,22";
      g.fillStyle = `rgba(${col},${0.35 + rnd() * 0.45})`;
      g.beginPath();
      g.moveTo(ux(u) - len / 2, ty(th));
      g.lineTo(ux(u), ty(th) - 0.5 - rnd());
      g.lineTo(ux(u) + len / 2, ty(th));
      g.lineTo(ux(u), ty(th) + 0.5 + rnd());
      g.fill();
    }
    dabs(ux(0.700), ty(38), 18, 16, "148,143,130", 0.18, 90, 2);

    // grip
    const gx = ux(0.264);
    fill([0, 0, gx, 96], "#6f3931");
    for (let u = 0.045; u < 0.245; u += 0.017) { // moulded rings
      g.fillStyle = "rgba(190,130,112,0.24)"; g.fillRect(ux(u), 0, 2, h);
      g.fillStyle = "rgba(45,18,14,0.40)"; g.fillRect(ux(u) + 2, 0, 2.5, h);
    }
    dabs(ux(0.09), ty(10), 44, 52, "45,28,20", 0.06, 260, 4);  // old hand grease
    dabs(ux(0.012), ty(0), 8, 52, "150,130,112", 0.10, 90, 2);
    g.fillStyle = "rgba(30,14,10,0.55)"; g.fillRect(gx - 4, 0, 4, h);

    // tear: the dark handle shows through, ragged rim
    const cx = ux(0.175), cy = ty(32);
    const rim = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const k = 0.72 + rnd() * 0.5;
      rim.push([cx + Math.cos(a) * 30 * k, cy + Math.sin(a) * 17 * k]);
    }
    g.fillStyle = "#3a3935";
    g.beginPath(); rim.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill();
    for (const [x, y] of rim) dabs(x, y, 3.5, 3.5, "66,36,30", 0.35, 7, 1.6);
    for (let i = 0; i < 30; i++) {
      g.fillStyle = "rgba(135,132,122,0.25)";
      g.fillRect(cx - 20 + rnd() * 28, cy - 9 + rnd() * 18, 5 + rnd() * 12, 1);
    }
    // the split running on from the tear
    g.fillStyle = "rgba(40,18,14,0.75)";
    g.beginPath(); g.moveTo(cx + 24, cy - 2); g.lineTo(cx + 62, cy + 7); g.lineTo(cx + 24, cy + 2); g.fill();
  });

  inside(R.splint, ([x0, y0, w, h]) => {
    fill(R.splint, "#827e72");
    for (let i = 0; i < 130; i++) {
      g.fillStyle = rnd() < 0.55 ? "rgba(168,163,150,0.55)" : "rgba(62,59,52,0.5)";
      g.fillRect(x0 + rnd() * w - 10, y0 + rnd() * h, 14 + rnd() * 50, 1 + rnd());
    }
    const gr = g.createLinearGradient(x0, 0, x0 + w * 0.5, 0);
    gr.addColorStop(0, "rgba(58,57,53,0.85)"); gr.addColorStop(1, "rgba(58,57,53,0)");
    g.fillStyle = gr; g.fillRect(x0, y0, w * 0.5, h);
  });
  inside(R.flap, ([x0, y0, w, h]) => {
    fill(R.flap, "#6b362f");
    dabs(x0 + w / 2, y0 + h / 2, 60, 32, "48,24,20", 0.10, 130, 3);
    dabs(x0 + w, y0 + h / 2, 22, 34, "160,108,94", 0.14, 60, 2.5);
  });
  inside(R.butt, ([x0, y0, w, h]) => {
    fill(R.butt, "#60322b");
    dabs(x0 + w / 2, y0 + h / 2, 38, 38, "135,110,92", 0.10, 150, 3);
    dabs(x0 + w / 2, y0 + h / 2, 30, 30, "45,28,20", 0.10, 90, 3);
  });

  // grain and slow unevenness over everything
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const lattice = Array.from({ length: 34 * 34 }, () => rnd() - 0.5);
  const soft = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const at = (a, b) => lattice[b * 34 + a];
    return lerp(lerp(at(i, j), at(i + 1, j), fx), lerp(at(i, j + 1), at(i + 1, j + 1), fx), fy);
  };
  const fine = Array.from({ length: 257 * 257 }, () => rnd() - 0.5);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const k = 1 + fine[(y >> 1) * 257 + (x >> 1)] * 0.085 + (rnd() - 0.5) * 0.035 +
      soft(x / 22, y / 22) * 0.10 + soft(x / 61 + 3, y / 61 + 5) * 0.08;
    const p = (y * S + x) * 4;
    d[p] *= k; d[p + 1] *= k; d[p + 2] *= k;
  }
  g.putImageData(img, 0, 0);

  // worn stamp on the cheek, between eye and poll, reading along the handle
  g.save();
  g.translate(zx(-0.026), R.cheek[1] + R.cheek[3] / 2);
  g.rotate(-Math.PI / 2);
  g.font = "bold 27px Arial, Helvetica, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "rgba(205,184,125,0.55)"; g.fillText("8 LB", 1, 1.5);
  g.fillStyle = "rgba(52,42,24,0.85)"; g.fillText("8 LB", 0, 0);
  dabs(14, 3, 20, 10, "151,131,79", 0.22, 45, 2);
  g.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- geometry
function builder() {
  const tris = [];
  return {
    tris,
    // corners as [pos, [px, py]]; out = a point the face must look away from
    tri(a, b, c, group, away) {
      if (away) {
        const A = new THREE.Vector3(...a[0]), B = new THREE.Vector3(...b[0]), C = new THREE.Vector3(...c[0]);
        const n = B.clone().sub(A).cross(C.clone().sub(A));
        const m = A.add(B).add(C).divideScalar(3).sub(new THREE.Vector3(...away));
        if (n.dot(m) < 0) [b, c] = [c, b];
      }
      tris.push({ v: [a, b, c], group });
    },
    geometry() {
      const faces = tris.map(({ v }) => {
        const [A, B, C] = v.map((q) => new THREE.Vector3(...q[0]));
        return B.sub(A).clone().cross(C.sub(A));
      });
      const key = (p) => p.map((x) => x.toFixed(5)).join(",");
      const at = new Map();
      tris.forEach((t, i) => t.v.forEach((q) => {
        const k = t.group + key(q[0]);
        if (!at.has(k)) at.set(k, []);
        at.get(k).push(i);
      }));
      const crease = { head: 24, handle: 50, sliver: 1 };
      const pos = [], nor = [], uv = [];
      tris.forEach((t, i) => {
        const own = faces[i].clone().normalize();
        const limit = Math.cos((crease[t.group] * Math.PI) / 180);
        for (const [p, [px, py]] of t.v) {
          const n = new THREE.Vector3();
          for (const j of at.get(t.group + key(p)))
            if (faces[j].clone().normalize().dot(own) >= limit) n.add(faces[j]);
          n.normalize();
          pos.push(...p); nor.push(n.x, n.y, n.z); uv.push(px / S, 1 - py / S);
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}

function head(b) {
  // local: x along the handle from the head's centre, y thickness, z edge(+)/poll(-)
  const zx = (z) => ((z + 0.072) / 0.194) * 388;
  const P = (x, y, z) => [HEAD_U + x, HEAD_Y + y, z];
  const clampY = (v, r) => Math.max(r[1] + 1, Math.min(r[1] + r[3] - 1, v));
  const uvFor = {
    cheekTop: (x, y, z) => [zx(z), clampY(R.cheek[1] + 80 - x * 2000, R.cheek)],
    cheekBot: (x, y, z) => [zx(z), clampY(R.cheek[1] + 80 + x * 2000, R.cheek)],
    top: (x, y, z) => [zx(z), R.top[1] + 64 + y * 2000],
    under: (x, y, z) => [zx(z), R.under[1] + 58 + y * 1800],
    edge: (x, y) => [R.edge[0] + 60 + x * 1500, R.edge[1] + 24 + y * 1800],
    poll: (x, y) => [R.poll[0] + 60 + x * 1800, R.poll[1] + 60 - y * 1800],
  };
  const tri = (pts, map) => {
    const [a, c, d] = pts.map((p) => [P(...p), uvFor[map](...p)]);
    // face outward from the head's own axis
    const mz = (pts[0][2] + pts[1][2] + pts[2][2]) / 3;
    const away = map === "edge" ? P(0, 0, mz - 0.05) : map === "poll" ? P(0, 0, mz + 0.05) : P(0, 0, mz);
    b.tri(a, c, d, "head", away);
  };
  const quad = (a, c, d, e, map) => { tri([a, c, d], map); tri([a, d, e], map); };

  // chamfered sections: [z, half width, half thickness, chamfer]
  const oct = ([z, w, h, k]) => [
    [-w, h - k, z], [-(w - k), h, z], [w - k, h, z], [w, h - k, z],
    [w, -(h - k), z], [w - k, -h, z], [-(w - k), -h, z], [-w, -(h - k), z],
  ];
  const maps = ["cheekTop", "cheekTop", "cheekTop", "top", "cheekBot", "cheekBot", "cheekBot", "under"];
  const rings = [
    [0.096, 0.0345, 0.0205, 0.0050], // end of the grind
    [0.056, 0.0330, 0.0300, 0.0085], // flared cheeks
    [-0.042, 0.0295, 0.0242, 0.0080], // waist
    [-0.052, 0.0325, 0.0300, 0.0065], // square poll
    [-0.070, 0.0300, 0.0275, 0.0060],
  ].map(oct);
  for (let r = 0; r < rings.length - 1; r++)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      quad(rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i], maps[i]);
    }
  const back = rings[rings.length - 1];
  for (let i = 1; i < 7; i++) tri([back[0], back[i], back[i + 1]], "poll");

  // the edge: straight and short, rolled over and chipped near one corner
  const E = [ // x, z, top y, bottom y
    [-0.0375, 0.1195, 0.0058, -0.0058],
    [0.0070, 0.1205, 0.0068, -0.0055],
    [0.0125, 0.1132, 0.0100, -0.0080],
    [0.0230, 0.1122, 0.0104, -0.0075],
    [0.0310, 0.1188, 0.0085, -0.0050],
    [0.0375, 0.1180, 0.0055, -0.0055],
  ];
  const T = E.map(([x, z, t]) => [x, t, z]), B = E.map(([x, z, , d]) => [x, d, z]);
  const f = rings[0];
  // top face
  tri([f[1], T[0], T[1]], "cheekTop"); tri([f[1], T[1], T[2]], "cheekTop");
  tri([f[1], T[2], f[2]], "cheekTop");
  tri([f[2], T[2], T[3]], "cheekTop"); tri([f[2], T[3], T[4]], "cheekTop"); tri([f[2], T[4], T[5]], "cheekTop");
  // bottom face
  tri([f[6], B[0], B[1]], "cheekBot"); tri([f[6], B[1], B[2]], "cheekBot");
  tri([f[6], B[2], f[5]], "cheekBot");
  tri([f[5], B[2], B[3]], "cheekBot"); tri([f[5], B[3], B[4]], "cheekBot"); tri([f[5], B[4], B[5]], "cheekBot");
  // sides and corners
  quad(f[0], T[0], B[0], f[7], "under");
  quad(T[5], f[3], f[4], B[5], "top");
  tri([f[0], f[1], T[0]], "cheekTop"); tri([f[2], f[3], T[5]], "cheekTop");
  tri([f[7], f[6], B[0]], "cheekBot"); tri([f[4], f[5], B[5]], "cheekBot");
  for (let i = 0; i < E.length - 1; i++) {
    tri([T[i], T[i + 1], B[i + 1]], "edge");
    tri([T[i], B[i + 1], B[i]], "edge");
  }
}

const axisY = (u) => lerp(BUTT_Y, HEAD_Y, u / END_U);
// point on the handle: deg 0 = up, 90 = front; ry/rz = half sizes
function onHandle(u, deg, ry, rz) {
  const a = (deg * Math.PI) / 180;
  return [u, axisY(u) + Math.cos(a) * ry, Math.sin(a) * rz];
}
const handleUV = (u, deg) => [(u / END_U) * 512, ((deg / 360 + 0.5) * 94) + 1];

function handle(b) {
  // u, half thickness (y), half depth (z)
  const rings = [
    [BUTT_U, 0.0165, 0.0215],
    [0.010, 0.0195, 0.0255],
    [0.052, 0.0188, 0.0248], // butt swell
    [0.150, 0.0162, 0.0212],
    [0.261, 0.0176, 0.0232], // grip lip
    [0.266, 0.0142, 0.0192],
    [0.655, 0.0146, 0.0196],
    [0.697, 0.0146, 0.0196], // broken place
    [0.729, 0.0150, 0.0200],
    [0.737, 0.0196, 0.0258], // collar
    [END_U, 0.0188, 0.0248],
  ];
  const crush = { 0: 0.66, 36: 0.62, 72: 0.80 };
  const vert = (r, i) => {
    const [u, ry, rz] = rings[r];
    let deg = -180 + i * 36;
    const k = r === 7 ? crush[deg] ?? 1 : 1;
    return [onHandle(u, deg, ry * k, rz * k), handleUV(u, deg)];
  };
  // a point on the faces themselves, just sunk, so that slivers root without a gap
  const surface = (u, deg) => {
    const r = rings.findIndex((q, k) => k < rings.length - 1 && u >= q[0] && u <= rings[k + 1][0]);
    const t = (u - rings[r][0]) / (rings[r + 1][0] - rings[r][0]);
    const i = Math.floor((deg + 180) / 36), f = (deg + 180) / 36 - i;
    return [0, 1, 2].map((k) => {
      const p = lerp(lerp(vert(r, i)[0][k], vert(r, i + 1)[0][k], f),
        lerp(vert(r + 1, i)[0][k], vert(r + 1, i + 1)[0][k], f), t);
      const c = [u, axisY(u), 0][k];
      return c + (p - c) * 0.96;
    });
  };
  for (let r = 0; r < rings.length - 1; r++)
    for (let i = 0; i < 10; i++) {
      const um = (rings[r][0] + rings[r + 1][0]) / 2;
      const away = [um, axisY(um), 0];
      b.tri(vert(r, i), vert(r, i + 1), vert(r + 1, i + 1), "handle", away);
      b.tri(vert(r, i), vert(r + 1, i + 1), vert(r + 1, i), "handle", away);
    }
  // butt face
  const cap = (i) => {
    const p = vert(0, i)[0];
    return [p, [R.butt[0] + 40 + p[2] * 1600, R.butt[1] + 40 - (p[1] - axisY(0)) * 1600]];
  };
  for (let i = 1; i < 9; i++) b.tri(cap(0), cap(i), cap(i + 1), "handle", [0.05, axisY(0), 0]);
  return surface;
}

// splinters of the fibreglass: thin three-sided slivers, rooted in the shaft
function splinters(b, surface) {
  const [x0, y0, w, h] = R.splint;
  const list = [
    // root u, root angle, tip u, tip angle, lift, half width in degrees
    [0.718, 18, 0.632, 2, 0.019, 17],
    [0.710, 62, 0.646, 84, 0.015, 15],
    [0.676, 40, 0.731, 30, 0.013, 14],
  ];
  for (const [u, a, tu, ta, lift, hw] of list) {
    const A = [surface(u, a - hw), [x0 + 2, y0 + 8]];
    const B = [surface(u, a + hw), [x0 + 2, y0 + h - 8]];
    const C = [onHandle(u, a, 0.0070, 0.0095), [x0 + 14, y0 + h / 2]];
    const tip = [onHandle(tu, ta, 0.0146 + lift, 0.0196 + lift), [x0 + w - 3, y0 + h / 2]];
    const mid = [0, 1, 2].map((k) => (A[0][k] + B[0][k] + C[0][k] + tip[0][k]) / 4);
    b.tri(A, B, tip, "sliver", mid);
    b.tri(B, C, tip, "sliver", mid);
    b.tri(C, A, tip, "sliver", mid);
  }
}

// a torn tongue of grip rubber peeled back from the tear
function flap(b, surface) {
  const [x0, y0, w, h] = R.flap;
  const A = [surface(0.140, -2), [x0 + 4, y0 + 6]];
  const B = [surface(0.145, 74), [x0 + 4, y0 + h - 6]];
  const C = [onHandle(0.143, 34, 0.0120, 0.0160), [x0 + 14, y0 + h / 2]]; // inside the grip
  const tip = [onHandle(0.190, 30, 0.0246, 0.0296), [x0 + w - 6, y0 + h / 2]];
  const mid = [0, 1, 2].map((k) => (A[0][k] + B[0][k] + C[0][k] + tip[0][k]) / 4);
  for (const [p, q, r] of [[A, C, tip], [C, B, tip], [A, B, tip]]) b.tri(p, q, r, "sliver", mid);
}

export default function make() {
  seed = 7;
  const b = builder();
  head(b);
  const surface = handle(b);
  splinters(b, surface);
  flap(b, surface);
  const geo = b.geometry();

  // turn so the head comes a little towards the front, then centre it
  geo.rotateY((-15 * Math.PI) / 180);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.72, metalness: 0.18 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "splitting_maul";
  const group = new THREE.Group();
  group.name = "splitting_maul";
  group.add(mesh);
  return group;
}
