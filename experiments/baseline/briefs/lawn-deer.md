# Lawn deer: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "lawn deer". Your folder is lawn-deer.

**The detailed model:** experiments/scout/lawn-deer/model.js, 876 triangles, one 1024 px texture. Keep its part names, and give plain ones where it has none that help. Its pictures are experiments/baseline/models/lawn-deer-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A young buck standing: rump, back, belly tuck, chest, upright neck and head in one smooth skin.
2. The head: long narrow muzzle, dark nose, dark eyes in pale rings, two big leaf-shaped ears.
3. One forked antler and one snapped one.
4. Four thin legs with knees, hocks and dark hooves; the near front one snapped off at the knee, with its rusty rod reaching the ground.
5. The grey-brown coat with the bleached back, pale belly and spots, and the seam along the middle.

**What must come off:** nothing. Keep "rod" and "stake" as their own parts.

**Watch for:** this is an animal with a face. If it stops looking like a deer, or its body turns blocky, the build has failed, whatever the numbers say. Put free corners where the body turns, not rings of equal sides: the withers, rump, belly tuck and chest make the outline. The legs and hooves take 356 triangles, the most of any part: try 4 sides down to 3 below the knee, with joints only at the knee, the hock and the hoof, and keep the hock's backward bend. The antlers and rod are thin: 3 sides. An ear is a two-sided leaf with one fold. Mirror the head left to right. Every hoof and the rod must stand on the ground.

**How low:** about 380 to 480 triangles is likely here. That is a guide, not a target: rules.md says when to stop.
