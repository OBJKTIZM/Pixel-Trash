/* Seeded and deterministic: a seed picks a can's size, label, dents and crush, and always picks the same ones. */
import { PRESETS, buildCan, buildGeometry, compareGeometry, fingerprint, ground, random } from "../../examples/lib/pilota-can.js";

const LIMITS = { diameter: [58, 70], height: [98, 130], dents: [0, 4], crush: [0, 0.3] };
// Everything a seed decides.
function variant(seed) {
  const r = random(seed, "variant"), pick = ([a, b]) => a + r() * (b - a);
  return {
    ...PRESETS.drink, seed,
    diameter: Math.round(pick(LIMITS.diameter)), height: Math.round(pick(LIMITS.height)),
    hue: Math.floor(r() * 360), dents: Math.round(pick(LIMITS.dents)), crush: r() < 0.5 ? 0 : Math.round(pick(LIMITS.crush) * 100) / 100,
  };
}
const about = (p) => `${p.diameter} × ${p.height} mm before damage, hue ${p.hue}, ${p.dents} ${p.dents === 1 ? "dent" : "dents"}, crush ${p.crush}`;
const frame = { reach: 0.04, rise: 0.062 };
const panel = (seed, label = `Seed ${seed}`) => {
  const p = variant(seed), object = buildCan(p);
  return { label, object, setup: ground, frame, note: `${about(p)}. Shape code ${fingerprint(object.children[0].geometry)}` };
};
const FIRST = 7;
const four = (seed) => [panel(seed), panel(seed, `Seed ${seed}, built again`), panel(seed + 1), panel(seed + 2)];

const geo = (seed) => buildGeometry(variant(seed));
const result = ({ checked, different }) => `${checked.toLocaleString()} numbers compared, ${different.toLocaleString()} different`;

// Builds each seed twice, with another can in between, and compares every stored number.
function checkMany(count) {
  const codes = new Set();
  let checked = 0, different = 0;
  for (let seed = 0; seed < count; seed++) {
    const a = geo(seed), other = geo(seed + count), b = geo(seed), c = compareGeometry(a, b);
    checked += c.checked; different += c.different;
    codes.add(fingerprint(a));
    for (const g of [a, b, other]) g.dispose();
  }
  return `Seeds 0 to ${count - 1}, each built twice: ${result({ checked, different })}. ${codes.size} different shape codes.`;
}

export default {
  title: "Seeded and deterministic",
  intro: `One number, the seed, decides each can's size, label color, dents and crush. The first two cans are built separately from the same seed. Limits: ${LIMITS.diameter.join(" to ")} mm wide, ${LIMITS.height.join(" to ")} mm tall, up to ${LIMITS.dents[1]} dents, crush up to ${LIMITS.crush[1]}.`,
  about: "A seed is a number that starts the random choices. The same seed gives the same choices in the same order, so a model can be stored as one number, rebuilt exactly, and compared after the code changes. The results of a comparison appear under the cans.",
  notes: "Only shapes are compared (positions, normals, texture positions and triangles), in this browser. Label pictures aren't, and another browser could round some numbers differently.",
  viewer: { pitch: 0.3 },
  tools: [
    { key: "seed", label: "Seed", type: "slider", min: 1, max: 60, value: FIRST },
    { key: "compare", label: "Build again and compare", type: "action" },
    { key: "many", label: "Check 100 seeds", type: "action" },
  ],
  panels: async () => four(FIRST),
  update({ seed }, { key, viewer }) {
    if (key === "seed") return four(seed).forEach((p, i) => viewer.replace(i, p));
    if (key === "many") return viewer.replace(0, { note: checkMany(100) });
    const first = geo(seed);
    viewer.replace(0, { note: `${about(variant(seed))}. The can the others are compared with` });
    for (const [i, s] of [[1, seed], [2, seed + 1], [3, seed + 2]]) {
      const next = geo(s);
      viewer.replace(i, { note: `Compared with seed ${seed}: ${result(compareGeometry(first, next))}` });
      next.dispose();
    }
    first.dispose();
  },
};
