# Fiberglass statue: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "fiberglass statue". Your folder is fiberglass-statue.

**The detailed model:** experiments/scout/fiberglass-statue/model.js, 1,274 triangles, one 1024 px texture. Keep its part names, and give plain ones where it has none that help. Its pictures are experiments/baseline/models/fiberglass-statue-source-near.png and -source-around.png. Judged at 3 m, where 1 mm is about 0.5 pixels.

**Must still show:**
1. A giant rooster, 2.2 m tall, on a flat rusting steel plate: high tail, deep breast, tall neck, two thick legs.
2. The head: the red zigzag comb, the red face with its round eye, one short hooked beak, the wattles.
3. The tail of wide, arched, drooping grey-green plumes, one of them snapped.
4. The wing with its rows of big feathers, and the ragged neck feathers.
5. The jagged hole in the breast, really open, with the dim hollow and the steel strut inside.
6. The thick three-toed feet with their spurs.

**What must come off:** nothing.

**Watch for:** this is an animal with a face. If it stops looking like a proud rooster, the build has failed, whatever the numbers say. At 3 m the feather tips inside the outline are paint, with a soft light edge and a dark one and a normal map if you need it; keep real points only where feathers break the outline, at the wing's tail end, the neck's edge and the thighs. The plumes need width and an arch: each a dished two-sided strip, not a strap, with enough joints that the curve stays round. The comb is a thin plate with two sides and an edge only if it shows. Toes: 3 or 4 sides and one bend. 75 triangles are never seen, so look for buried ones first. Behind the hole you need only what the hole shows.

**How low:** about 450 to 600 triangles is likely here. That is a guide, not a target: rules.md says when to stop.
