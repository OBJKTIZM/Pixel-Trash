/* Segment counts: the same drinks can with different numbers of sides.
   The 20-sided can is the owner's model. The others are rebuilt to its measurements. */
import { renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { buildCan, loadCan } from "../shapes.js";

const REAL = 20;
const SIDES = [5, 6, 8, 12, 20, 24];

async function panels() {
  const { real, wall, cap } = await loadCan();
  return SIDES.map((n) => ({
    label: n === REAL ? `${n} sides (your can)` : `${n} sides`,
    object: n === REAL ? real : buildCan(n, wall.clone(), cap.clone()),
  }));
}

const lesson = {
  id: "segment-counts",
  title: "Segment counts",
  intro: "The same can, with only the number of sides changed. Distances show the size it would have on a 1080p screen.",
  look: "Compare the rim outline close up, then step back. Which differences can you still see? The style contract suggests 6 to 8 sides for small round things.",
  distances: [2, 5, 10],
  panels,
};

let still = null;
export async function mount(stage) {
  still ??= panels().then((list) => renderStill(list.filter((_, i) => [0, 2, 4].includes(i)).map((p) => p.object)));
  mountCard(stage, await still, lesson);
}
