/* Spec as a recipe: the lines of recipe text are read and run, and their model is shown beside them. */
import * as THREE from "three";
import { PRESETS, buildCan, ground, profileOf, sizeOf } from "../../examples/lib/pilota-can.js";

const BASE = { ...PRESETS.drink, label: "bare", seed: 4 };
const PROFILE = profileOf(BASE);
// What each step of a recipe does to the can's parameters.
const STEPS = {
  lathe: (p, profile, sides) => ({ ...p, sides }),
  ribs: (p, count) => ({ ...p, ribs: count, ribDepth: 2 }),
  label: (p, kind) => ({ ...p, label: kind }),
  dents: (p, count) => ({ ...p, dents: count }),
  crush: (p, amount) => ({ ...p, crush: amount }),
};
// Reads text such as "lathe(profile, 8) + crush(0.3)". Numbers become numbers, words stay words.
function readRecipe(text) {
  return text.split("+").map((part) => {
    const m = part.trim().match(/^(\w+)\(([^)]*)\)$/);
    if (!m || !STEPS[m[1]]) throw new Error(`Unknown step: ${part.trim()}`);
    return [m[1], m[2].split(",").map((a) => { const t = a.trim().replace(/^"|"$/g, ""); return t !== "" && !isNaN(t) ? Number(t) : t; })];
  });
}
const runRecipe = (text) => readRecipe(text).reduce((p, [name, args]) => STEPS[name](p, ...args), BASE);

const lines = (s) => [
  ["lathe", `lathe(profile, ${s.sides})`, true],
  ["ribs", "ribs(4)", s.ribs],
  ["label", 'label("drink")', s.label],
  ["dents", "dents(3)", s.dents],
  ["crush", `crush(${s.amount})`, s.crush],
];
const recipe = (s) => lines(s).filter(([, , on]) => on).map(([, text]) => text).join("\n+ ");
const FRAME = { reach: 0.039, rise: 0.058 };

// The half outline as a thin line with a dot at each point, and the dashed axis it is turned around.
function outline() {
  const g = new THREE.Group(), line = new THREE.MeshBasicMaterial({ color: 0x4f74f0, toneMapped: false }), dot = new THREE.MeshBasicMaterial({ color: 0xd08a00, toneMapped: false }), gray = new THREE.MeshBasicMaterial({ color: 0x8a8c8f, toneMapped: false });
  const rod = (a, b, r, m) => { const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), m); mesh.position.copy(a).lerp(b, 0.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(mesh); };
  const at = PROFILE.map(([r, y]) => new THREE.Vector3(r, y, 0));
  at.forEach((p, i) => { if (i && p.distanceTo(at[i - 1]) > 1e-6) rod(at[i - 1], p, 0.0005, line); const d = new THREE.Mesh(new THREE.SphereGeometry(0.0011, 10, 8), dot); d.position.copy(p); g.add(d); });
  for (let y = -0.002; y < 0.117; y += 0.006) rod(new THREE.Vector3(0, y, 0), new THREE.Vector3(0, y + 0.003, 0), 0.0003, gray);
  return g;
}
const step = (key, value) => ({ key, label: key, type: "switch", value });

export default {
  title: "Spec as a recipe",
  intro: "The recipe text is read and run to make the model beside it. Switch steps on and off, in the panel or by clicking a line, or change their numbers.",
  about: "A spec written as a list of operations can be read by a person and run by code, so the text and the model can't drift apart. Each line is one step. What the recipe doesn't state has to come from somewhere else: here a fixed seed, 4, decides where the dents land.",
  notes: `A line starting with // is off, and isn't run. The profile is ${PROFILE.length} points, from the middle of the base, up the wall, over the rim and in to the middle of the lid. The lathe turns this line around the dashed axis. The ribs step cuts grooves into the wall part. The order of the lines is fixed: dents always come before the crush.`,
  viewer: { yaw: 0.5, pitch: 0.36 },
  tools: [
    { key: "sides", label: "Sides", type: "slider", min: 6, max: 24, step: 2, value: 8 },
    { key: "amount", label: "Crush", type: "slider", min: 0.1, max: 0.6, step: 0.1, value: 0.3, format: (v) => v.toFixed(1) },
    step("crush", true), step("dents", false), step("label", true), step("ribs", false),
  ],
  spec: (s) => lines(s).map(([key, text, on], i) => [`${on ? "  " : "//"} ${i ? "+" : " "} ${text}`, key === s.last || (key === "lathe" && s.last === "sides") || (key === "crush" && s.last === "amount"), i ? () => ({ [key]: !s[key], last: key }) : undefined]),
  views: (s) => [
    { label: "What the recipe makes", object: buildCan(runRecipe(recipe(s))), setup: ground, frame: FRAME },
    { label: "The profile", object: outline(), frame: FRAME, count: false, note: `${PROFILE.length} points, turned around the dashed axis`, setup: ({ object }) => { object.position.x = object.position.z = 0; return {}; } },      // the axis stays in the middle
  ],
  numbers: (s, [v]) => [["Steps on", `${lines(s).filter((l) => l[2]).length} of ${lines(s).length}`], ["Size in mm", sizeOf(v.object).join(" × ")], ["Seed", BASE.seed]],
};
