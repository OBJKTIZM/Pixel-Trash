# Stone lion: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "stone lion". Your folder is stone-lion.

**The detailed model:** experiments/scout/stone-lion/model.js, 1,131 triangles, one 1024 px texture. Keep its part names, and give plain ones where it has none that help. Its pictures are experiments/baseline/models/stone-lion-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A concrete lion sitting upright on a flat plinth, head and chest turned as they are now.
2. The face: a rounded muzzle that stands well out, the nose, both almond eyes under a low brow, the closed mouth. It must look like a lion, not a man and not a bear.
3. The big mane of thick, overlapping locks, with a broken edge of locks in the outline.
4. Straight forelegs, round haunches, toed paws, the tail lying round the side.
5. One ear and one lock broken off, the chipped paw, the cracked plinth, the faint green low down.

**What must come off:** nothing.

**Watch for:** this is an animal with a face. If the face loses its look, the build has failed, whatever the numbers say. Three rounds went into it: keep the muzzle round and the brow low enough that both eyes show. The mane is 273 triangles: make it one shell with a stepped, uneven outline, and paint the locks with a soft light edge and a dark one, with a normal map if you need it. Only locks that break the outline need corners. The paws are 270 with the legs: toes are paint with a small step in the front edge. 112 triangles are never seen from any side, so look for buried ones first. The join between haunch and back looks ragged from behind now: fix it.

**How low:** about 380 to 500 triangles is likely here. That is a guide, not a target: rules.md says when to stop.
