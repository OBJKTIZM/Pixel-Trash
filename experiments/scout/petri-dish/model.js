// Petri dishes: a slumped stack of three, the top lid slid back, partly off.
// The two closed dishes are one outer wall and one flat top each, so the stack reads as drums.
// Built in millimetres, scaled to metres at the end. One 512 px atlas, two materials.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2;
const N = 16; // sides of the glass
const DISH_R = 45, DISH_H = 14, LID_R = 47.5, LID_H = 9, TALL = 16;
const BITE = 2; // rim vertex of the cracked lid that is broken out
const TURN = 1.13; // yaw of the top lid: puts the bite on the part that hangs off

// atlas regions: x, y, w, h in canvas px
const AT = {
  jellyA: [0, 0, 200, 200],
  jellyB: [200, 0, 156, 156],
  jellyC: [356, 0, 156, 156],
  sideA: [200, 158, 312, 13],
  sideB: [200, 172, 312, 13],
  sideC: [200, 186, 312, 13],
  lidCracked: [0, 200, 192, 192],
  lidPlain: [192, 200, 192, 192],
  floor: [384, 200, 128, 128],
  rim: [384, 340, 128, 14],
  wallCracked: [0, 394, 512, 30],
  wallDrum: [0, 426, 512, 40],
  wallDish: [0, 468, 512, 44],
};

function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ paint */

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const g = canvas.getContext("2d");
  g.clearRect(0, 0, 512, 512);
  const rnd = random(71);
  const between = (a, b) => a + rnd() * (b - a);
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  // draw inside a region, in the region's own millimetres
  const within = ([x, y, w, h], mmW, mmH, ox, oy, fn) => {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    g.scale(w / mmW, h / mmH);
    g.translate(ox, oy);
    fn();
    g.restore();
  };
  const dab = (x, y, r, c, a) => {
    g.fillStyle = rgba(c, a);
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  };
  // soft patch, no hard edge
  const haze = (x, y, r, c, a, squash = 1, turn = 0) => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.scale(1, squash);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, rgba(c, a));
    gr.addColorStop(0.55, rgba(c, a * 0.6));
    gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  };
  const line = (pts, c, a, w) => {
    g.strokeStyle = rgba(c, a);
    g.lineWidth = w;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };

  const GLASS = [190, 204, 196], THICK = [104, 124, 110], MILK = [226, 228, 216];
  const DUST = [172, 160, 134], BROWN = [128, 84, 36], DARK = [56, 40, 22];
  const BREAK = [222, 242, 228], RIM = [72, 94, 82];

  /* ---- dried jelly, seen from above: radius 44 mm ---- */
  const jelly = (region, colonies) => {
    within(region, 88, 88, 44, 44, () => {
      g.fillStyle = "#96551a";
      g.fillRect(-44, -44, 88, 88);
      for (let i = 0; i < 90; i++) {
        const c = [[184, 118, 34], [122, 62, 18], [164, 94, 26], [90, 46, 20], [198, 140, 56]][i % 5];
        haze(between(-40, 40), between(-40, 40), between(4, 15), c, between(0.25, 0.65));
      }
      // shrunken, leathery rim: darker, with a glossy lip inside it
      for (let i = 0; i < 700; i++) {
        const a = rnd() * TAU, r = between(31, 44);
        dab(Math.cos(a) * r, Math.sin(a) * r, between(0.6, 2.4), [84, 40, 12], 0.2);
      }
      // wrinkles running in from the edge
      for (let i = 0; i < 46; i++) {
        let a = rnd() * TAU, r = between(36, 44);
        const pts = [];
        for (let k = 0; k < 4; k++) {
          pts.push([Math.cos(a) * r, Math.sin(a) * r]);
          r -= between(2, 5);
          a += between(-0.09, 0.09);
        }
        line(pts, [70, 34, 10], 0.55, 0.6);
        line(pts.map(([x, y]) => [x + 0.7, y + 0.5]), [240, 190, 100], 0.35, 0.45);
      }
      for (let i = 0; i < 1100; i++)
        dab(between(-44, 44), between(-44, 44), between(0.2, 0.55),
          rnd() < 0.55 ? [60, 30, 10] : [214, 164, 84], between(0.25, 0.6));

      for (const [kind, cx, cy, R] of colonies) {
        const spot = (r0, r1, n, size, c, a) => {
          for (let i = 0; i < n; i++) {
            const t = rnd() * TAU, r = between(r0, r1) * R * (1 + 0.13 * Math.sin(t * 3 + cx) + 0.07 * Math.sin(t * 7 + cy));
            dab(cx + Math.cos(t) * r, cy + Math.sin(t) * r, between(0.6, 1.4) * size, c, a);
          }
        };
        if (kind === "green") {
          spot(0.95, 1.2, 130, 1.0, [204, 196, 160], 0.3); // pale fringe
          spot(0.62, 0.98, 260, 1.1, [88, 124, 76], 0.45);
          spot(0.5, 0.62, 90, 0.8, [196, 208, 170], 0.5); // pale ring
          spot(0.0, 0.5, 200, 1.1, [56, 92, 60], 0.45);
          spot(0.0, 0.18, 50, 0.9, [24, 46, 30], 0.6);
          spot(0.0, 0.9, 160, 0.35, [170, 188, 140], 0.7);
        } else if (kind === "white") {
          spot(1.0, 1.25, 80, 0.7, [204, 198, 176], 0.3);
          spot(0.55, 1.0, 230, 1.1, [196, 192, 170], 0.34);
          spot(0.35, 0.5, 90, 0.8, [124, 114, 86], 0.4);
          spot(0.0, 0.4, 140, 1.0, [212, 210, 194], 0.45);
          spot(0.0, 0.95, 120, 0.3, [236, 234, 222], 0.7);
        } else {
          spot(0.7, 1.15, 90, 0.9, [90, 74, 36], 0.3);
          spot(0.0, 0.75, 260, 0.85, [22, 20, 16], 0.55);
          spot(0.75, 1.5, 60, 0.45, [20, 18, 14], 0.8);
          spot(0.1, 0.5, 40, 0.5, [78, 82, 66], 0.6);
        }
      }
      // splits where it dried out
      let x = between(-30, -18), y = between(6, 20);
      const split = [[x, y]];
      for (let i = 0; i < 6; i++) split.push([(x += between(3, 7)), (y += between(-5, 4))]);
      line(split, [52, 24, 8], 0.85, 0.9);
      line(split.map(([px, py]) => [px, py + 0.9]), [250, 204, 120], 0.5, 0.5);
    });
  };
  jelly(AT.jellyA, [
    ["green", -13, -6, 16], ["white", 14, -15, 11], ["black", 8, 16, 9.5],
    ["green", 24, 8, 7], ["white", -18, 22, 7], ["black", -28, -18, 4.5], ["black", 0, -28, 3.5],
  ]);
  jelly(AT.jellyB, [
    ["white", 27, -4, 14], ["white", 18, 22, 11], ["white", -16, 10, 13], ["white", -4, -26, 9], ["green", -26, -14, 5],
  ]);
  jelly(AT.jellyC, [
    ["black", 28, 6, 13], ["black", 20, -24, 9], ["black", -8, 22, 11], ["black", -22, -10, 10], ["white", 4, -4, 5],
  ]);

  // the jelly's edge, seen through the wall: amber, with each dish's own mould on it
  const edge = (region, colours) => {
    within(region, 270, 5, 0, 0, () => {
      g.fillStyle = "#b06a1c";
      g.fillRect(0, 0, 270, 5);
      for (let i = 0; i < 150; i++)
        haze(between(0, 270), between(0, 5), between(2, 8),
          [[198, 124, 34], [128, 66, 16], [214, 150, 54]][i % 3], between(0.35, 0.75), 0.6);
      for (let k = 0; k < 9; k++) {
        const x = (k + between(0.2, 0.8)) * 30, wide = between(6, 11), y = between(1, 4);
        for (let i = 0; i < 90; i++)
          dab(x + between(-1, 1) * wide * between(0.4, 1), y + between(-2.2, 2.2), between(0.6, 1.5),
            colours[i % colours.length], between(0.35, 0.8));
      }
      line([[0, 0.3], [270, 0.3]], [236, 184, 92], 0.6, 0.6);
      line([[0, 4.8], [270, 4.8]], [70, 34, 8], 0.6, 0.5);
    });
  };
  edge(AT.sideA, [[88, 124, 76], [56, 92, 60], [184, 198, 150]]);
  edge(AT.sideB, [[226, 222, 202], [240, 238, 224], [184, 178, 150]]);
  edge(AT.sideC, [[24, 22, 18], [40, 36, 26], [84, 80, 54]]);

  /* ---- lid tops: radius LID_R ---- */
  const lidTop = (region, cracked) => {
    const R = LID_R;
    within(region, R * 2, R * 2, R, R, () => {
      g.fillStyle = rgba(GLASS, cracked ? 0.13 : 0.05);
      g.fillRect(-R, -R, R * 2, R * 2);
      for (let i = 0; i < 12; i++) {
        const a = rnd() * TAU, r = between(8, 40);
        haze(Math.cos(a) * r, Math.sin(a) * r, between(8, 18), MILK, between(0.04, cracked ? 0.13 : 0.07), between(0.4, 1), rnd() * 3);
      }
      // dust drifted to one side
      for (let i = 0; i < (cracked ? 140 : 70); i++) {
        const a = between(1.8, 5.4), r = between(14, 45);
        haze(Math.cos(a) * r, Math.sin(a) * r, between(3, 9), DUST, between(0.03, cracked ? 0.11 : 0.07));
      }
      if (!cracked) return;
      // a drip off the leaking roof: a soft brown film, its tide edge ragged
      haze(25, -12, 15, BROWN, 0.16, 0.7, 0.8);
      for (let i = 0; i < 600; i++) {
        const a = between(0.6, 5.2), r = 14 * between(0.62, 0.94) * (1 + 0.18 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 7));
        const c = Math.cos(a) * r, sn = Math.sin(a) * r * 0.7;
        dab(25 + c * 0.7 - sn * 0.72, -12 + c * 0.72 + sn * 0.7, between(0.4, 1.6), BROWN, between(0.02, 0.055));
      }
      // wiped streaks through the dust
      g.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 3; i++) {
        const y = -14 + i * 7;
        line([[-34, y + 10], [-12, y], [8, y - 1]], [0, 0, 0], 0.4, 3.2);
      }
      g.globalCompositeOperation = "source-over";
      for (let i = 0; i < 18; i++) {
        const x = between(-34, 34), y = between(-34, 34), a = rnd() * TAU, l = between(2, 7);
        line([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], rnd() < 0.7 ? MILK : DARK, between(0.14, 0.3), 0.3);
      }
      // one soft rim
      g.strokeStyle = rgba(THICK, 0.3);
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 0, R - 1.5, 0, TAU);
      g.stroke();
      // the break, and cracks that stay on the half that hangs off
      const at = (i, r) => [Math.cos((i / N) * TAU) * r, Math.sin((i / N) * TAU) * r];
      const notch = at(BITE, LID_R * 0.64);
      line([at(BITE - 1, LID_R), notch, at(BITE + 1, LID_R)], BREAK, 0.9, 1.3);
      line([at(BITE - 1, LID_R - 2), [notch[0] * 0.92, notch[1] * 0.92], at(BITE + 1, LID_R - 2)], DARK, 0.45, 0.8);
      const crack = (pts) => {
        line(pts.map(([x, y]) => [x + 0.6, y + 0.6]), [40, 46, 36], 0.75, 0.6);
        line(pts, BREAK, 0.85, 0.55);
      };
      crack([notch, [15, 10], [19, -3], [28, -15], [30, -37]]);
      crack([[19, -3], [31, 2], [38, -1], [47, 5]]);
    });
  };
  lidTop(AT.lidCracked, true);
  lidTop(AT.lidPlain, false);

  /* ---- the open dish's floor: radius DISH_R ---- */
  within(AT.floor, DISH_R * 2, DISH_R * 2, DISH_R, DISH_R, () => {
    const R = DISH_R;
    g.fillStyle = rgba(GLASS, 0.16);
    g.fillRect(-R, -R, R * 2, R * 2);
    for (let i = 0; i < 14; i++) haze(between(-35, 35), between(-35, 35), between(8, 18), MILK, between(0.05, 0.12));
    // the thin stain left as the jelly shrank
    for (let i = 0; i < 300; i++) {
      const a = rnd() * TAU, r = between(40, 44);
      dab(Math.cos(a) * r, Math.sin(a) * r, between(0.5, 1.5), BROWN, between(0.06, 0.2));
    }
  });

  // the open dish's rim: the wall's thickness
  within(AT.rim, 280, 1.8, 0, 0, () => {
    g.fillStyle = rgba(RIM, 0.55);
    g.fillRect(0, 0, 280, 1.8);
    for (let i = 0; i < 24; i++) haze(between(0, 280), between(0, 1.8), between(4, 12), MILK, between(0.15, 0.4), 0.2);
  });

  /* ---- walls: strips in mm, v = 0 at the bottom ---- */
  const glints = (w, h, strength) => {
    for (const [u, wide, a] of [[0.2, 9, 1], [0.72, 6, 0.7]]) {
      const x = u * w;
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, rgba([255, 255, 250], 0));
      gr.addColorStop(0.45, rgba([255, 255, 250], a * strength));
      gr.addColorStop(1, rgba([255, 255, 250], 0));
      g.fillStyle = gr;
      g.fillRect(x - wide / 2, 0, wide, h);
    }
  };
  // one soft darker rim per dish, at its base: each drum ends where the next one's begins
  const softRim = (w, h, deep, a) => {
    const gr = g.createLinearGradient(0, h, 0, h - deep);
    gr.addColorStop(0, rgba(RIM, a));
    gr.addColorStop(0.5, rgba(RIM, a * 0.7));
    gr.addColorStop(1, rgba(RIM, 0));
    g.fillStyle = gr;
    g.fillRect(0, h - deep, w, deep);
  };

  { // a closed dish: one wall, one rim, clean enough to see the jelly
    const w = TAU * LID_R, h = TALL;
    within(AT.wallDrum, w, h, 0, 0, () => {
      g.fillStyle = rgba(GLASS, 0.14);
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) haze(between(0, w), between(2, 9), between(5, 14), MILK, between(0.05, 0.14), 0.55);
      for (let i = 0; i < 30; i++) haze(between(0, w), between(11, 14), between(3, 8), DUST, between(0.08, 0.2), 0.45);
      // a few dried runs under the rim
      for (let i = 0; i < 9; i++) {
        const x = between(0, w);
        line([[x, 0.5], [x + between(-1, 1), between(4, 9)]], BROWN, between(0.14, 0.28), between(0.5, 1.2));
      }
      softRim(w, h, 4, 0.8);
      glints(w, h, 0.26);
    });
  }
  { // the lid that is off
    const w = TAU * LID_R, h = LID_H;
    within(AT.wallCracked, w, h, 0, 0, () => {
      g.fillStyle = rgba(GLASS, 0.17);
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) haze(between(0, w), between(0, h), between(5, 14), MILK, between(0.06, 0.18), 0.6);
      for (let i = 0; i < 40; i++) haze(between(0, w), between(0, 2.5), between(3, 8), DUST, between(0.08, 0.2), 0.5);
      for (let i = 0; i < 150; i++) {
        const x = between(0, w);
        dab(x, h - between(0, 1.8), between(0.3, 0.9), BROWN, between(0.06, 0.22));
      }
      g.fillStyle = rgba(THICK, 0.4);
      g.fillRect(0, h - 1.6, w, 1.6);
      glints(w, h, 0.34);
      const u = (i) => (i / N) * w;
      line([[u(BITE - 1), h], [u(BITE), 0], [u(BITE + 1), h]], BREAK, 0.9, 1.1);
    });
  }
  { // the open dish
    const w = TAU * DISH_R, h = DISH_H;
    within(AT.wallDish, w, h, 0, 0, () => {
      g.fillStyle = rgba(GLASS, 0.13);
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) haze(between(0, w), between(0, h), between(5, 15), MILK, between(0.06, 0.16), 0.6);
      // a faint tide line above the jelly
      for (let i = 0; i < 420; i++) {
        const x = between(0, w);
        const y = h - 7.6 - 1.2 * Math.sin((x / w) * TAU + 1) - 0.4 * Math.sin((x / w) * TAU * 5);
        dab(x, y + between(-0.3, 0.6), between(0.25, 0.65), BROWN, between(0.1, 0.3));
      }
      softRim(w, h, 3.5, 0.6);
      glints(w, h, 0.28);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* --------------------------------------------------------------- geometry */

const uvAt = ([x, y, w, h], s, t) => [(x + 0.5 + s * (w - 1)) / 512, 1 - (y + 0.5 + t * (h - 1)) / 512];

function builder() {
  const pos = [], nor = [], uv = [], index = [];
  return {
    vert(p, n, t) {
      pos.push(...p);
      nor.push(...n);
      uv.push(...t);
      return pos.length / 3 - 1;
    },
    tri(a, b, c) { index.push(a, b, c); },
    geometry(flat) {
      let geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(index);
      if (flat) { geo = geo.toNonIndexed(); geo.computeVertexNormals(); }
      return geo;
    },
  };
}

// an open cylinder wall from y0 to y1, with a flat disc at discY
function shell(R, y0, y1, discY, discRegion, wallRegion, bite) {
  const b = builder();
  const ang = (i) => (i / N) * TAU;
  const radius = (i) => (bite && i % N === BITE ? R * 0.64 : R);
  // wall
  const low = [], high = [];
  for (let i = 0; i <= N; i++) {
    const a = ang(i), c = Math.cos(a), s = Math.sin(a), r = radius(i);
    const bitten = bite && i === BITE;
    // the lid's lip is at y0; its bitten vertex rises to the plate
    const yb = bitten ? discY : y0;
    low.push(b.vert([c * r, yb, s * r], [c, 0, s], uvAt(wallRegion, i / N, bitten ? 0 : 1)));
    high.push(b.vert([c * r, y1, s * r], [c, 0, s], uvAt(wallRegion, i / N, 0)));
  }
  for (let i = 0; i < N; i++) {
    b.tri(low[i], high[i], high[i + 1]);
    b.tri(low[i], high[i + 1], low[i + 1]);
  }
  // disc, fanned from the bitten vertex so the notch stays clean
  const ring = [];
  for (let i = 0; i < N; i++) {
    const a = ang(i), r = radius(i), x = Math.cos(a) * r, z = Math.sin(a) * r;
    ring.push(b.vert([x, discY, z], [0, 1, 0], uvAt(discRegion, 0.5 + x / R / 2, 0.5 + z / R / 2)));
  }
  const o = bite ? BITE : 0;
  for (let k = 1; k < N - 1; k++) b.tri(ring[o], ring[(o + k + 1) % N], ring[(o + k) % N]);
  return b.geometry(false);
}

// the flat top of an open dish's wall
function rimRing(outer, inner, y) {
  const b = builder();
  for (let i = 0; i < N; i++) {
    const v = [[outer, i], [outer, i + 1], [inner, i], [inner, i + 1]].map(([r, k]) =>
      b.vert([Math.cos((k / N) * TAU) * r, y, Math.sin((k / N) * TAU) * r], [0, 1, 0], uvAt(AT.rim, k / N, r === outer ? 0 : 1)));
    b.tri(v[0], v[2], v[3]);
    b.tri(v[0], v[3], v[1]);
  }
  return b.geometry(false);
}

// a flat disc of dried jelly, a little ragged, its edge curled up in one place
function cake({ n, radius, thick, curl, at, region, side, seed }) {
  const rnd = random(seed);
  const b = builder();
  const rim = [], foot = [];
  const first = Math.round((at / TAU) * n) % n;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const away = Math.min((i - first + n) % n, (first - i + n) % n);
    const up = away === 0 ? curl : away === 1 ? curl * 0.3 : 0;
    const r = radius + (rnd() - 0.5) * 2.2 - (away === 0 ? 2.5 : 0);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    rim.push([x, thick + up + (rnd() - 0.5) * 0.5, z]);
    foot.push([x, up, z]);
  }
  const top = (p) => uvAt(region, 0.5 + p[0] / 88, 0.5 + p[2] / 88);
  const up = [0, 1, 0];
  const mid = [0, thick, 0];
  const c = b.vert(mid, up, top(mid));
  const t = rim.map((p) => b.vert(p, up, top(p)));
  for (let i = 0; i < n; i++) b.tri(c, t[(i + 1) % n], t[i]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const s0 = i / n, s1 = (i + 1) / n;
    const hi0 = b.vert(rim[i], up, uvAt(side, s0, 0)), hi1 = b.vert(rim[j], up, uvAt(side, s1, 0));
    const lo0 = b.vert(foot[i], up, uvAt(side, s0, 1)), lo1 = b.vert(foot[j], up, uvAt(side, s1, 1));
    b.tri(lo0, hi0, hi1);
    b.tri(lo0, hi1, lo1);
  }
  const under = foot.map((p) => b.vert(p, up, top(p)));
  for (let k = 1; k < n - 1; k++) b.tri(under[0], under[k], under[k + 1]);
  return b.geometry(true);
}

/* ------------------------------------------------------------------ build */

export default function make() {
  const map = paint();
  const glass = new THREE.MeshStandardMaterial({
    map, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    metalness: 0, roughness: 0.1,
  });
  const agar = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0, side: THREE.DoubleSide });

  // the stack has slumped sideways, each dish stepped off the one under it
  const at = [[0, 0], [-12, 3], [-22, -2]].map(([x, z], i) => new THREE.Vector3(x, i * TALL, z));

  const dishes = [
    shell(LID_R, 0, TALL, TALL, AT.lidPlain, AT.wallDrum, false).rotateY(-0.5),
    shell(LID_R, 0, TALL, TALL, AT.lidPlain, AT.wallDrum, false).rotateY(2.1),
    mergeGeometries([
      shell(DISH_R, 0, DISH_H, 0.2, AT.floor, AT.wallDish, false),
      rimRing(DISH_R, DISH_R - 1.8, DISH_H),
    ]),
  ].map((geo, i) => geo.translate(at[i].x, at[i].y, at[i].z));
  // bottom: black mould; middle: white; top: green
  const cakes = [
    cake({ n: 14, radius: 43.4, thick: 5.2, curl: 3.5, at: 0.5, region: AT.jellyC, side: AT.sideC, seed: 5 }),
    cake({ n: 14, radius: 43.4, thick: 5.2, curl: 3.5, at: 1.7, region: AT.jellyB, side: AT.sideB, seed: 9 }),
    cake({ n: 16, radius: 41, thick: 5.2, curl: 7.5, at: 2.4, region: AT.jellyA, side: AT.sideA, seed: 3 }),
  ].map((geo, i) => geo.translate(at[i].x, at[i].y + 0.5, at[i].z));

  const group = new THREE.Group();
  group.name = "petri dish";
  const bases = new THREE.Mesh(mergeGeometries(dishes), glass);
  bases.name = "dishes";
  const jellies = new THREE.Mesh(mergeGeometries(cakes), agar);
  jellies.name = "jelly";
  group.add(jellies, bases);

  // top lid: slid back and to the right, resting on the rim and tipping a little.
  // Its origin is the middle of the plate, the lip hanging LID_H below.
  const top = new THREE.Mesh(shell(LID_R, -LID_H, 0, 0, AT.lidCracked, AT.wallCracked, true), glass);
  top.name = "lid";
  group.add(top);
  const phi = -0.8;
  const d = new THREE.Vector3(Math.cos(phi), 0, Math.sin(phi));
  const tilt = 0.32; // enough for its lip to clear the rim at the sides
  const pivot = at[2].clone().addScaledVector(d, DISH_R).setY(at[2].y + DISH_H + 0.4);
  const downhill = d.clone().multiplyScalar(Math.cos(tilt)).setY(-Math.sin(tilt));
  top.quaternion.setFromAxisAngle(new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, -1, 0)).normalize(), tilt);
  top.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), TURN));
  top.position.copy(pivot).addScaledVector(downhill, -4);
  top.renderOrder = 1;

  // to metres, centred, sitting on the ground
  const S = 0.001;
  for (const m of group.children) {
    m.geometry.scale(S, S, S);
    m.position.multiplyScalar(S);
    m.castShadow = m.material === agar;
    m.receiveShadow = true;
  }
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group, true);
  const mid = box.getCenter(new THREE.Vector3());
  for (const m of group.children) {
    m.position.x -= mid.x;
    m.position.z -= mid.z;
    m.position.y -= box.min.y;
  }
  return group;
}
