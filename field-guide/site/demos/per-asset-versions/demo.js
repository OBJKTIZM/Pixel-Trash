/* Per-asset versions: one asset's changelog. Each version keeps its spec, so it can be built again and compared. */
import { countMesh } from "../../app/viewer.js";
import { PRESETS, buildCan, ground, sizeOf } from "../../examples/lib/pilota-can.js";
import { exportGlb, kb } from "../../examples/lib/b05-kit.js";

// Sample history. The dates and notes are made up. Each version's model is really built from its spec.
const FIRST = { diameter: 74, height: 116, sides: 24, ribs: 0, lid: "closed", label: "plain steel", hue: 150, torn: 0, crush: 0, seed: 1 };
const VERSIONS = [];
for (const [v, date, kind, note, change] of [
  ["1.0.0", "2 Mar 2026", "First release", "Closed food tin, bare steel.", {}],
  ["1.0.1", "9 Mar 2026", "Fixed", "Too tall. Now 108 mm instead of 116.", { height: 108 }],
  ["1.1.0", "21 Mar 2026", "Added", "Paper label, butter beans.", { label: "food" }],
  ["1.2.0", "14 Apr 2026", "Added", "Four ribs pressed into the wall.", { ribs: 4 }],
  ["1.2.1", "20 Apr 2026", "Fixed", "Sides cut from 24 to 14 to save triangles.", { sides: 14 }],
  ["2.0.0", "18 May 2026", "Changed", "Opened and empty, with the lid bent up and the label torn.", { lid: "open", torn: 0.3 }],
  ["2.1.0", "2 Jun 2026", "Added", "Crushed a little, so it looks stepped on.", { crush: 0.22, seed: 9 }],
]) VERSIONS.push({ v, date, kind, note, spec: { ...(VERSIONS.at(-1)?.spec ?? FIRST), ...change } });
const UNITS = { diameter: "mm", height: "mm" }, FIELDS = Object.keys(FIRST);
const at = (v) => VERSIONS.findIndex((x) => x.v === v);

const tin = (s) => buildCan({ ...PRESETS.food, diameter: s.diameter, height: s.height, sides: s.sides, ribs: s.ribs, open: s.lid === "open", label: s.label === "plain steel" ? "bare" : s.label, hue: s.hue, torn: s.torn, crush: s.crush, seed: s.seed });
const frame = { reach: 0.058, rise: 0.082 };
const panel = (x, label) => { const object = tin(x.spec); return { label, object, setup: ground, frame, note: `${sizeOf(object).join(" × ")} mm${x.spec.lid === "open" ? ", with the lid" : ""}` }; };

// Real measurements, one per version.
const measured = new Map();
async function measure(x) {
  if (!measured.has(x.v)) {
    const object = tin(x.spec), facts = { ...countMesh(object), size: sizeOf(object) };
    const glb = await exportGlb(() => object);      // also frees the model
    measured.set(x.v, { ...facts, bytes: glb.length });
  }
  return measured.get(x.v);
}

const now = (s) => VERSIONS[at(s.version)];
const other = (s) => (s.against === "previous" ? VERSIONS[Math.max(0, at(s.version) - 1)] : VERSIONS[0]);
const pair = (s) => [panel(other(s), other(s) === now(s) ? "The same version" : `Version ${other(s).v}`), panel(now(s), `Version ${s.version}, selected`)];
const value = (x, k) => `${x.spec[k]}${UNITS[k] ? ` ${UNITS[k]}` : ""}`;
const changed = (s) => FIELDS.filter((k) => other(s).spec[k] !== now(s).spec[k]);
const wrap = (text, width = 27) => text.split(" ").reduce((out, w) => { if (`${out.at(-1)} ${w}`.trim().length > width) out.push(w); else out[out.length - 1] = `${out.at(-1)} ${w}`.trim(); return out; }, [""]);
// Each measurement: its name, both values, and the change.
function compared(s) {
  const a = measured.get(other(s).v), b = measured.get(s.version), count = (n) => n.toLocaleString();
  const more = (x, y) => (x === y ? "none" : `${y > x ? "+" : "−"}${Math.round((Math.abs(y - x) / x) * 100)}%`);
  return [
    ["Triangles", count(a.tris), count(b.tris), more(a.tris, b.tris)], ["Vertices", count(a.verts), count(b.verts), more(a.verts, b.verts)],
    ["Size in mm", a.size.join(" × "), b.size.join(" × "), String(a.size) === String(b.size) ? "none" : "changed"],
    ["GLB file", kb(a.bytes), kb(b.bytes), more(a.bytes, b.bytes)],
  ];
}
let ready = false;

export default {
  title: "Per-asset versions",
  intro: "One food tin and its changelog. Select a version in the log to rebuild it from that version's spec. What changed is marked under it.",
  about: "A version number and a changelog tell people what changed and whether it is safe to update. In the rule used here, the first number goes up when scenes using the asset may need fixing, the second when something is added, and the third for a fix.",
  sample: "Sample dates, notes and order of events",
  notes: "The models, differences and measurements are real. Every version is built from its spec when the page opens, and made into a GLB to get the file size.",
  viewer: { pitch: 0.36 },
  tools: [
    { key: "version", label: "Version", type: "choice", value: "2.0.0", options: VERSIONS.map((x) => x.v) },
    { key: "against", label: "Compare with", type: "choice", value: "previous", options: [["previous", "The version before"], ["first", "The first version"]] },
  ],
  spec: (s) => [
    ["food-tin: changelog"], [""],
    ...[...VERSIONS].reverse().flatMap((x) => {
      const on = x.v === s.version, text = [`${x.v}  ${x.kind}${on ? " ←" : ""}`, ...wrap(`${x.date}. ${x.note}`)].join("\n");
      const diff = !on ? [] : changed(s).length ? changed(s).map((k) => [`${k}: ${value(other(s), k)} → ${value(x, k)}`, true]) : [["nothing earlier to compare"]];
      return [[text, false, () => ({ version: x.v })], ...diff];
    }),
  ],
  // The first call waits for every version to be measured.
  views: (s) => (ready ? pair(s) : (async () => { for (const x of VERSIONS) await measure(x); ready = true; return pair(s); })()),
  numbers: (s) => [["Compared", other(s) === now(s) ? "nothing earlier" : `${other(s).v} to ${s.version}`], ["Spec fields changed", `${changed(s).length} of ${FIELDS.length}`], ...compared(s).map(([name, , y, c]) => [name, c === "none" || c === "changed" ? `${y}, ${c === "none" ? "same" : c}` : `${y}, ${c}`])],
  table: (s) => {
    const moved = changed(s);
    return { head: ["", other(s).v, s.version, "Change"], rows: [...moved.map((k) => [k, value(other(s), k), { mark: value(now(s), k) }, "changed"]), ...compared(s), ...FIELDS.filter((k) => !moved.includes(k)).map((k) => [k, value(other(s), k), value(now(s), k), "none"])] };
  },
};
