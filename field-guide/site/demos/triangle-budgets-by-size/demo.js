/* Triangle budgets by size: the whole test set against the style contract's budgets.
   The contract gives no measurements for its classes, so the size limits here are a working guess. */
import { countMesh, loadTestModel } from "../../app/engine.js";

const CLASSES = [
  { name: "Tiny", upTo: 0.05, min: 50, max: 150 },
  { name: "Small", upTo: 0.3, min: 150, max: 500 },
  { name: "Medium", upTo: Infinity, min: 500, max: 1500 },
];
// Longest side in metres, from docs/test-assets.md.
const MODELS = [
  ["Drinks can", "a-drinks-can", 0.118],
  ["Crushed can", "a-drinks-can-crushed", 0.082],
  ["Crisp packet", "c-crisp-packet", 0.195],
  ["Aerosol can", "e-aerosol-can", 0.2],
  ["Jam jar", "f-jam-jar", 0.123],
  ["Teddy bear", "d-teddy-bear", 0.24],
  ["Parcel", "b-parcel", 0.36],
];

function verdict(tris, size) {
  const c = CLASSES.find((k) => size <= k.upTo);
  const times = (n) => `${n.toFixed(1)}×`;
  const result = tris > c.max ? `${times(tris / c.max)} over` : tris < c.min ? "under" : "within";
  return `${c.name}: ${c.min.toLocaleString()}–${c.max.toLocaleString()} (${result})`;
}

const panels = () => Promise.all(MODELS.map(async ([label, file, size]) => {
  const object = await loadTestModel(file);
  return { label, object, note: verdict(countMesh(object).tris, size) };
}));

export default {
  title: "Triangle budgets by size",
  intro: "Seven test models against the style contract's budgets. Close up, each fills its panel. The distances show their true sizes.",
  about: "A triangle budget for each size class keeps small items from costing as much as large ones, and scenes with many items affordable. Size matters because a small item covers few pixels. Wireframe shows where each model spends its triangles.",
  notes: "The contract doesn't say where small ends, so this counts up to 5 cm as tiny and up to 30 cm as small. Nothing in the set is tiny.",
  distances: [3, 5, 10],
  viewer: { fit: "each" },
  panels,
};
