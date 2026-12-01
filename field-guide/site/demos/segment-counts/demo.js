/* Segment counts: the same drinks can with different numbers of sides.
   The 20-sided can is the owner's model. The others are rebuilt to its measurements. */
import { buildCan, loadCan } from "../../shapes.js";

const REAL = 20;
const SIDES = [5, 6, 8, 12, 20, 24];

async function panels() {
  const { real, wall, cap } = await loadCan();
  return SIDES.map((n) => ({
    label: n === REAL ? `${n} sides (original)` : `${n} sides`,
    object: n === REAL ? real : buildCan(n, wall.clone(), cap.clone()),
  }));
}

export default {
  title: "Segment counts",
  intro: "The same can, with only the number of sides changed. Distances show the size it would have on a 1080p screen.",
  about: "A round shape is drawn with flat sides, and their number decides how smooth the outline looks. Extra sides show up close and disappear with distance, and each one costs triangles. The style contract suggests 6 to 8 sides for small round things and 10 to 12 for medium ones.",
  distances: [2, 5, 10],
  panels,
};
