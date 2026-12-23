// Pizza box baseline: the 14 inch mailer box, shut. One plain box (every wall is flush with the lid and floor), 12 triangles.
// The lid's edge, the floor's edge, the walls' cut ends at the corners and the thumb notch are painted; the fold grooves and
// the notch's cut edge are in the normal map. Painting comes from field-guide/probes/pizza-box/build.js, at its texel density.
// make("under") drops the bottom face: nothing changes with the box on the ground, but it is see-through from below.
import * as THREE from "three";

const MM = 0.001;
// Sizes in mm, as built: inside 356 x 356 x 51, board 3. Outside: two boards more at the front and sides, one at the back.
const X = 184, TOP = 57, Z = 182.5, B = 3;
const NOTCH_R = 25.5, NOTCH_SIDES = 12;

const WHITE = "#ebe7dc", FOLD = "#cac7bd", RED = "#b5302a", CORE = "#b8925f", WAVE = "#6e5030", DARK = "#2a2018", NOTCH_EDGE = "#987650";

const SIZE = 512, S = 0.83065;   // texture px, and px per mm (the detailed model's density)
const BLEED = 1.5;
// Each face's place on the texture: [x, y, width, height] in canvas pixels.
const RECT = {
  top: [3, 3, 2 * X * S, 2 * Z * S],
  front: [3, 312, 2 * X * S, TOP * S],
  back: [3, 362, 2 * X * S, TOP * S],
  left: [3, 412, 2 * Z * S, TOP * S],
  right: [3, 462, 2 * Z * S, TOP * S],
  bottom: [315, 3, 194, 194 * Z / X],
};

// The thumb notch's edge as [x, depth below the walls' top], in mm: 12 sides to the round, flats on the radius.
function notchArc(rx, rd) {
  const k = 1 / Math.cos(Math.PI / NOTCH_SIDES), pts = [[-rx, 0]];
  for (let i = 0; i < NOTCH_SIDES / 2; i++) { const f = Math.PI - Math.PI / NOTCH_SIDES - (i * 2 * Math.PI) / NOTCH_SIDES; pts.push([rx * k * Math.cos(f), rd * k * Math.sin(f)]); }
  pts.push([rx, 0]);
  return pts;
}
// The notch on the front face: the hole's outline, and the dark inside it. Between them the board's cut edge shows,
// widest at the bottom (that is the part seen from above).
const HOLE = () => notchArc(NOTCH_R, NOTCH_R);
const INSIDE = () => notchArc(NOTCH_R - 2.6, NOTCH_R - 4.2);
function notchPath(ctx, pts) {
  const [x0, y0, w] = RECT.front;
  ctx.beginPath();
  pts.forEach(([x, d], i) => { const px = x0 + w / 2 + x * S, py = y0 + (B + d) * S; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
  ctx.closePath();
}

const canvas = () => { const c = document.createElement("canvas"); c.width = c.height = SIZE; return c; };

function paintColor(ctx) {
  ctx.fillStyle = WHITE; ctx.fillRect(0, 0, SIZE, SIZE);

  // The four walls: white, with the floor's edge below and the lid's edge above (folds, a shade darker).
  for (const name of ["front", "back", "left", "right"]) {
    const [x, y, w, h] = RECT[name];
    // The walls' cut ends: brown board with its wave. Two boards at the front (both layers of the front wall), one at the back.
    if (name === "left" || name === "right") {
      const stripes = name === "left" ? [[2 * Z - B, 1], [2 * Z - 2 * B, 0], [0, -1]] : [[0, -1], [B, 0], [2 * Z - B, 1]];
      for (const [at, end] of stripes) {
        const a = x + at * S - (end < 0 ? BLEED : 0), b = x + (at + B) * S + (end > 0 ? BLEED : 0);
        ctx.fillStyle = CORE; ctx.fillRect(a, y, b - a, h);
        ctx.strokeStyle = WAVE; ctx.lineWidth = 0.2; ctx.beginPath();
        for (let v = 0; v <= h; v += 0.25) { const px = x + (at + B / 2 + Math.sin((v / S / (2 * B)) * 2 * Math.PI) * 0.3 * B) * S; v ? ctx.lineTo(px, y + v) : ctx.moveTo(px, y + v); }
        ctx.stroke();
      }
    }
    ctx.fillStyle = FOLD;
    ctx.fillRect(x - BLEED, y - BLEED, w + 2 * BLEED, B * S + BLEED);
    ctx.fillRect(x - BLEED, y + h - B * S, w + 2 * BLEED, B * S + BLEED);
  }

  // The thumb notch: the cut edge, then the dark flap behind.
  // (painted darker than the board's core: its normals lean into the light, and the real recess shades it)
  ctx.fillStyle = NOTCH_EDGE; notchPath(ctx, HOLE()); ctx.fill();
  ctx.fillStyle = DARK; notchPath(ctx, INSIDE()); ctx.fill();

  // The lid print: a frame and plain block print, 0.2 to 0.8 across and 0.35 to 0.65 back from the front edge.
  const [x, y, w, h] = RECT.top;
  const bw = 0.6 * w, bh = 0.3 * h, bx = x + 0.2 * w, by = y + h * (1 - 0.65), line = 5 * S;
  ctx.strokeStyle = RED; ctx.lineWidth = line;
  ctx.strokeRect(bx + line / 2, by + line / 2, bw - line, bh - line);
  const text = "HOT AND FRESH";
  let px = bh * 0.42;
  ctx.font = `800 ${px}px sans-serif`;
  const wide = ctx.measureText(text).width, room = bw * 0.82;
  if (wide > room) { px *= room / wide; ctx.font = `800 ${px}px sans-serif`; }
  ctx.fillStyle = RED; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, bx + bw / 2, by + bh / 2);
}

// The colour of a normal leaning (nx right, ny up) off the face.
const lean = (nx, ny) => `rgb(${Math.round((nx + 1) * 127.5)},${Math.round((ny + 1) * 127.5)},${Math.round((Math.sqrt(1 - nx * nx - ny * ny) + 1) * 127.5)})`;

function paintNormals(ctx) {
  ctx.fillStyle = "rgb(128,128,255)"; ctx.fillRect(0, 0, SIZE, SIZE);
  const g = 2, tilt = 0.5;
  const strip = (nx, ny, x, y, w, h) => { ctx.fillStyle = lean(nx, ny); ctx.fillRect(x, y, w, h); };
  // The walls: a groove's side under the lid's edge and over the floor's.
  for (const name of ["front", "back", "left", "right"]) {
    const [x, y, w, h] = RECT[name];
    strip(0, tilt, x, y + B * S, w, g);
    strip(0, -tilt, x, y + h - B * S - g, w, g);
  }
  // The lid and the floor: the fold round all four edges.
  for (const name of ["top", "bottom"]) {
    const [x, y, w, h] = RECT[name];
    strip(-tilt, 0, x - BLEED, y, g + BLEED, h);
    strip(tilt, 0, x + w - g, y, g + BLEED, h);
    strip(0, tilt, x, y - BLEED, w, g + BLEED);
    strip(0, -tilt, x, y + h - g, w, g + BLEED);
  }
  // The notch's cut edge faces in toward its middle, so it takes the light as the real edge does.
  const [x0, y0, w] = RECT.front, cx = x0 + w / 2, cy = y0 + B * S, out = HOLE(), inn = INSIDE();
  const at = ([x, d]) => [cx + x * S, cy + d * S];
  for (let i = 0; i < out.length - 1; i++) {
    const quad = [at(out[i]), at(out[i + 1]), at(inn[i + 1]), at(inn[i])];
    const mx = (out[i][0] + out[i + 1][0]) / 2, md = (out[i][1] + out[i + 1][1]) / 2;
    let nx = out[i + 1][1] - out[i][1], ny = out[i + 1][0] - out[i][0];   // across the side, in face terms (up is -depth)
    if (nx * -mx + ny * md < 0) { nx = -nx; ny = -ny; }
    const l = Math.hypot(nx, ny);
    ctx.fillStyle = lean((0.8 * nx) / l, (0.8 * ny) / l);
    ctx.beginPath(); quad.forEach(([a, b], k) => (k ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill();
  }
}

export default function make(step) {
  const c = canvas(), n = canvas();
  paintColor(c.getContext("2d")); paintNormals(n.getContext("2d"));
  const map = new THREE.CanvasTexture(c), normalMap = new THREE.CanvasTexture(n);
  map.colorSpace = THREE.SRGBColorSpace; normalMap.colorSpace = THREE.NoColorSpace; map.anisotropy = normalMap.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ name: "cardboard", map, normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.9, metalness: 0 });

  const group = new THREE.Group();
  group.name = "pizza box";
  // One flat face: corners bottom left, bottom right, top left, top right, as seen from outside.
  const face = (name, rect, corners) => {
    const [x, y, w, h] = RECT[rect], u0 = x / SIZE, u1 = (x + w) / SIZE, v0 = 1 - (y + h) / SIZE, v1 = 1 - y / SIZE;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(corners.flat().map((v) => v * MM), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u0, v1, u1, v1], 2));
    g.setIndex([0, 1, 3, 0, 3, 2]);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, material);
    m.name = name; m.userData.partName = "body";
    group.add(m);
  };
  face("lid", "top", [[-X, TOP, Z], [X, TOP, Z], [-X, TOP, -Z], [X, TOP, -Z]]);
  face("front outer", "front", [[-X, 0, Z], [X, 0, Z], [-X, TOP, Z], [X, TOP, Z]]);
  face("back wall", "back", [[X, 0, -Z], [-X, 0, -Z], [X, TOP, -Z], [-X, TOP, -Z]]);
  face("side outer left", "left", [[-X, 0, -Z], [-X, 0, Z], [-X, TOP, -Z], [-X, TOP, Z]]);
  face("side outer right", "right", [[X, 0, Z], [X, 0, -Z], [X, TOP, Z], [X, TOP, -Z]]);
  if (step !== "under") face("floor", "bottom", [[-X, 0, -Z], [X, 0, -Z], [-X, 0, Z], [X, 0, Z]]);

  // Markers for the printed pieces.
  for (const [name, at] of [["lid print", [0, TOP, 0]], ["thumb notch", [0, TOP - B - NOTCH_R / 2, Z]]]) {
    const m = new THREE.Object3D();
    m.name = name; m.userData.marker = true; m.userData.on = "body"; m.position.set(...at.map((v) => v * MM));
    group.add(m);
  }
  return group;
}
