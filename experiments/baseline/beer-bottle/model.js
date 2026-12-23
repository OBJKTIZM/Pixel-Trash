// Baseline build of the sealed longneck 12 oz beer bottle, from field-guide/probes/beer-bottle/build.js (492 triangles).
// make() is the baseline; make("under") is one step too far. See notes.md.
import * as THREE from "three";

const mm = (v) => v * 0.001, TAU = Math.PI * 2;

// ---------- Shape, in mm: [radius, height] ----------
// The wall, bottom to top. The body label wraps round it as a band of its own; the neck label is one of its bands.
const PROUD = 0.5;    // how far the body label stands out from the glass
const IN = PROUD / 2;   // taken half each way, so both stay within half a millimetre of the body's true radius
const FOOT = [26.23, 0], BODY_LOW = [30.5 - IN, 4.27], LAB0 = [30.5, 20.244], LAB1 = [30.5, 98.836], BODY_TOP = [30.5 - IN, 119.08];
const MID = [27.6, 131.675], NECK = [16, 144.27];
const onNeck = (y) => [16 + (11.5 - 16) * (y - 144.27) / (223 - 144.27), y];
const NLAB0 = onNeck(163.953), NLAB1 = onNeck(203.318), TOP = [11.5, 223];
const WALL = [FOOT, BODY_LOW, BODY_TOP, MID, NECK, NLAB0, NLAB1, TOP];
const LIP_R = 13, H = 229, BORE = 8.5;
const CAP = [[13, 223.2], [14.85, 227.2], [12.85, 229.2]];

// ---------- Texture layout (the detailed model's) ----------
const L = {
  label: [0, 0.56, 1, 1], neckLabel: [0, 0.42, 1, 0.49], wall: [0, 0.27, 1, 0.41], lip: [0, 0.23, 1, 0.26],
  base: [0.07, 0.07, 0.065], mouth: [0.21, 0.07, 0.065], capSide: [0.3, 0.01, 0.6, 0.065], capTop: [0.72, 0.07, 0.055], back: [0.9, 0.01, 0.99, 0.13],
};
const TINT = { glass: "#7a4a1c", paper: "#efe9dc", cap: "#b9bcbf", ink: "#3a2a1a" };

function paint() {
  const n = 512, c = document.createElement("canvas");
  c.width = c.height = n;
  const ctx = c.getContext("2d");
  ctx.translate(0, n); ctx.scale(1, -1);   // draw in UV terms: v = 0 at the bottom
  const rect = ([u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  const disc = ([cu, cv, r], color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cu * n, cv * n, r * n, 0, 7); ctx.fill(); };
  rect(L.wall, TINT.glass); rect(L.lip, TINT.glass);
  disc(L.base, TINT.glass);
  // the lip's top, seen with the cap off: a ring of glass round a dark mouth
  disc(L.mouth, TINT.glass); disc([L.mouth[0], L.mouth[1], L.mouth[2] * BORE / LIP_R], "#1c1007");
  rect(L.label, TINT.paper);
  ctx.fillStyle = TINT.ink;
  ctx.font = `700 ${Math.round(25 * ((L.label[3] - L.label[1]) * n / (LAB1[1] - LAB0[1])) * 1.35)}px serif`;
  ctx.save(); ctx.translate(n * 0.5, n * (L.label[1] + L.label[3]) / 2); ctx.scale(1, -1);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("PROBE", 0, 0); ctx.restore();
  rect(L.neckLabel, TINT.paper);
  ctx.strokeStyle = TINT.ink; ctx.lineWidth = 2; ctx.strokeRect(0, L.neckLabel[1] * n + 3, n, (L.neckLabel[3] - L.neckLabel[1]) * n - 6);
  rect(L.capSide, TINT.cap);
  for (let k = 0; k < 21; k++) {
    const du = (L.capSide[2] - L.capSide[0]) / 21, u = L.capSide[0] + du * k;
    rect([u, L.capSide[1], u + du / 2, L.capSide[3]], "rgba(255,255,255,0.18)"); rect([u + du / 2, L.capSide[1], u + du, L.capSide[3]], "rgba(0,0,0,0.18)");
  }
  disc(L.capTop, TINT.cap);
  ctx.strokeStyle = "#a3201b"; ctx.lineWidth = n * 0.008; ctx.beginPath(); ctx.arc(L.capTop[0] * n, L.capTop[1] * n, L.capTop[2] * n * 0.62, 0, 7); ctx.stroke();
  rect(L.back, "#d9d3c2");
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping;
  return t;
}

// ---------- Geometry ----------

// Fewer sides than the detailed model's 12 get a slightly bigger radius, so the average width stays the same,
// and their corners are turned a quarter step, so the bottle is as wide from the side as from the front.
const widen = (n) => (12 * Math.sin(Math.PI / 12)) / (n * Math.sin(Math.PI / n));
const offset = (n) => (n % 4 === 0 ? 0 : TAU / n / 4);
const angle = (n, j) => -Math.PI + offset(n) + (j * TAU) / n;

function mesher() {
  const pos = [], nor = [], uv = [], idx = [];
  const vert = (p, q, t) => { pos.push(mm(p[0]), mm(p[1]), mm(p[2])); nor.push(...q); uv.push(...t); return pos.length / 3 - 1; };
  // one ring of a band: corners round, with its 2D normal [out, up] and its v (or a function of the corner for u)
  const ring = ([r, y], n, [nr, ny], v, rectU) => Array.from({ length: n + 1 }, (_, j) => {
    const a = angle(n, j), R = r * widen(n);
    const u = rectU ? rectU[0] + (rectU[1] - rectU[0]) * j / n : (a + Math.PI) / TAU;
    return vert([R * Math.sin(a), y, R * Math.cos(a)], [nr * Math.sin(a), ny, nr * Math.cos(a)], [u, v]);
  });
  // joins two rings, which may have different corner counts (a + b triangles)
  const join = (lo, hi, nl, nh) => {
    let i = 0, k = 0;
    while (i < nl || k < nh) {
      if (k >= nh || (i < nl && angle(nl, i + 1) <= angle(nh, k + 1) + 1e-9)) { idx.push(lo[i], lo[i + 1], hi[k]); i++; }
      else { idx.push(lo[i], hi[k + 1], hi[k]); k++; }
    }
  };
  // a flat disc as a fan from one corner, facing up or down, with a flat print
  const disc = ([r, y], n, [cu, cv, rad], up) => {
    const ids = Array.from({ length: n }, (_, j) => {
      const a = angle(n, j), R = r * widen(n);
      return vert([R * Math.sin(a), y, R * Math.cos(a)], [0, up ? 1 : -1, 0], [cu + Math.sin(a) * rad, cv + Math.cos(a) * rad]);
    });
    for (let j = 1; j < n - 1; j++) up ? idx.push(ids[0], ids[j], ids[j + 1]) : idx.push(ids[0], ids[j + 1], ids[j]);
  };
  const mesh = (name, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  };
  // a quad facing the other way round from join's
  const tri2 = (a, b, c, d) => idx.push(a, c, b, b, c, d);
  return { ring, join, disc, mesh, vert, tri2 };
}

// Smooth normals of a profile's rings, weighted by each neighbouring band's area, as the detailed model's come out.
function normals(prof) {
  return prof.map((_, i) => {
    let nr = 0, ny = 0;
    for (const s of [i - 1, i]) {
      if (s < 0 || s >= prof.length - 1) continue;
      const [r0, y0] = prof[s], [r1, y1] = prof[s + 1], w = r0 + r1;   // (dy, -dr) has the segment's length already
      nr += (y1 - y0) * w; ny += -(r1 - r0) * w;
    }
    const l = Math.hypot(nr, ny);
    return [nr / l, ny / l];
  });
}

// Sides round the bottle: the body, the neck, the lip with its cap, and each label's plain back, which must divide its
// front's sides. oneNeck (tried, not used: 250 triangles) runs the neck's glass in one band past its label, which then wraps
// round it like the body's.
function build({ body, neck, top, back, neckBack, oneNeck }) {
  const map = paint();
  const glass = new THREE.MeshPhysicalMaterial({ name: "glass", map, transmission: 1, thickness: mm(3), roughness: 0.08, ior: 1.5, metalness: 0 });
  const paper = new THREE.MeshStandardMaterial({ name: "labels and closure", map, roughness: 0.6, metalness: 0.15 });

  const sidesAt = (q) => (q[1] >= NECK[1] ? neck : body);
  const wall = oneNeck ? WALL.filter((q) => q !== NLAB0 && q !== NLAB1) : WALL;
  // ends[i] is the pair of normals for the wall's band i. They start as the round shape's.
  const N = normals(wall), ends = wall.slice(1).map((_, i) => [N[i], N[i + 1]]);
  // The long body wall runs on behind its label, so it would drag the rounding at its ends along its whole length, and
  // the highlights with it. It is shaded straight instead, and the foot and shoulder keep the rounding the detailed
  // model has, where short bands meet them.
  ends[0][1] = normals([FOOT, BODY_LOW, LAB0])[1];
  ends[1] = [[1, 0], [1, 0]];
  ends[2][0] = normals([LAB1, BODY_TOP, MID])[1];
  if (oneNeck) {
    // The same for the long neck: its foot keeps the rounding, and its top leans as far as it did over the last short band.
    const foot = normals([MID, NECK, NLAB0])[1], cone = normals([NECK, TOP])[0], at = (v) => Math.atan2(v[1], v[0]);
    const tip = at(cone) + (at(cone) - at(foot)) * (TOP[1] - NLAB1[1]) / (NLAB1[1] - NECK[1]);
    ends[3][1] = foot;
    ends[4] = [foot, [Math.cos(tip), Math.sin(tip)]];
  }
  const len = [0];
  for (let i = 1; i < wall.length; i++) len.push(len[i - 1] + Math.hypot(wall[i][0] - wall[i - 1][0], wall[i][1] - wall[i - 1][1]));

  const G = mesher(), label = mesher(), neckLabel = mesher(), labelBack = mesher(), neckLabelBack = mesher(), lip = mesher(), cap = mesher();
  G.disc(FOOT, body, L.base, false);
  for (let i = 0; i < wall.length - 1; i++) {
    const a = wall[i], b = wall[i + 1], na = sidesAt(a), nb = sidesAt(b), neckPaper = a === NLAB0;
    // the neck label is the wall's own band: a neck in one band behind it would stretch the highlights
    const m = neckPaper ? neckLabel : G;
    const [v0, v1] = neckPaper ? [L.neckLabel[1], L.neckLabel[3]] : [i, i + 1].map((k) => L.wall[1] + (L.wall[3] - L.wall[1]) * len[k] / len.at(-1));
    m.join(m.ring(a, na, ends[i][0], v0), m.ring(b, nb, ends[i][1], v1), na, nb);
  }

  // A label round the glass is its own band just proud of it, with the same corners as the glass running on behind it.
  const wrap = (m, a, b, n, spot, lift) => {
    const out = (q) => [q[0] + lift, q[1]], lean = normals([a, b])[0];
    m.join(m.ring(out(a), n, lean, spot[1]), m.ring(out(b), n, lean, spot[3]), n, n);
  };
  wrap(label, LAB0, LAB1, body, L.label, PROUD - IN);
  if (oneNeck) wrap(neckLabel, NLAB0, NLAB1, neck, L.neckLabel, PROUD);

  // Each label's plain back, seen through the glass above it. It is dim, so fewer sides than the front do: its corners
  // sit just inside the front's, and its faces cut across inside the glass.
  const plain = (m, a, b, n, sides) => {
    if (!sides) return;
    const spot = [(L.back[0] + L.back[2]) / 2, (L.back[1] + L.back[3]) / 2], step = n / sides;
    const rings = [a, b].map(([r, y]) => Array.from({ length: sides + 1 }, (_, j) => {
      const x = Math.sin(angle(n, j * step)), z = Math.cos(angle(n, j * step)), R = r * widen(n) - PROUD;
      return m.vert([R * x, y, R * z], [-x, 0, -z], spot);
    }));
    for (let j = 0; j < sides; j++) m.tri2(rings[0][j], rings[0][j + 1], rings[1][j], rings[1][j + 1]);
  };
  plain(labelBack, LAB0, LAB1, body, back);
  plain(neckLabelBack, NLAB0, NLAB1, neck, neckBack);

  // The crown finish, whole, so it is there when the cap comes off: the ledge, the side and the top with its painted mouth.
  // The ledge steps from the neck's corner count to the lip's and cap's.
  lip.join(lip.ring(TOP, neck, [0, -1], L.lip[1]), lip.ring([LIP_R, TOP[1]], top, [0, -1], L.lip[3]), neck, top);
  lip.join(lip.ring([LIP_R, TOP[1]], top, [1, 0], L.lip[1]), lip.ring([LIP_R, H], top, [1, 0], L.lip[3]), top, top);
  lip.disc([LIP_R, H], top, L.mouth, true);

  const skirt = CAP, cn = normals(skirt), cl = [0];
  for (let i = 1; i < skirt.length; i++) cl.push(cl[i - 1] + Math.hypot(skirt[i][0] - skirt[i - 1][0], skirt[i][1] - skirt[i - 1][1]));
  const rings = skirt.map((q, i) => cap.ring(q, top, cn[i], L.capSide[1] + (L.capSide[3] - L.capSide[1]) * cl[i] / cl.at(-1), [L.capSide[0], L.capSide[2]]));
  for (let i = 0; i < rings.length - 1; i++) cap.join(rings[i], rings[i + 1], top, top);
  cap.disc(skirt.at(-1), top, L.capTop, true);

  const group = new THREE.Group();
  group.name = "beer bottle";
  const add = (m, part) => { m.userData.part = part; group.add(m); return m; };
  add(G.mesh("glass", glass), "body");
  add(lip.mesh("lip", glass), "crown finish");
  add(label.mesh("label", paper), "body label");
  add(labelBack.mesh("label back", paper), "body label");
  add(neckLabel.mesh("neck label", paper), "neck label");
  if (neckBack) add(neckLabelBack.mesh("neck label back", paper), "neck label");
  add(cap.mesh("cap", paper), "crown cap").userData.closure = true;
  group.userData.parts = ["body", "crown finish", "body label", "neck label", "crown cap"];
  return group;
}

const BASELINE = { body: 10, neck: 8, top: 10, back: 5, neckBack: 4 };
const UNDER = { body: 10, neck: 8, top: 10, back: 5, neckBack: 0 };

export default function make(step) {
  return build(step === "under" ? UNDER : BASELINE);
}
