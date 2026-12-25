# Drink pack: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "drink pack take 2". Your folder is drink-pack-take-2.

**The detailed model:** experiments/scout/drink-pack-take-2/model.js, 1,422 triangles, four materials and one 1024 px texture. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/drink-pack-take-2-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. The low cardboard tray, with its crushed, leaning corners in the outline and the printed strip round it, and the rings on its floor.
2. The 15 standing bottles in their places, each leaning as it does now, with the gaps between them.
3. On each bottle: round shoulders, a short neck, and the thin dark blue cap a little wider than the neck. Three have no cap: an open neck.
4. The torn clear film standing round it all, taller than the bottles in places, with its peaks and dips, creases and blue printed band, readable from both sides.
5. The small differences in tint from bottle to bottle.

**What must come off:** nothing.

**Watch for:** The bottles are 1,248 of the triangles, 88 each, so every triangle on a bottle counts 15 times. A bottle is about 47 pixels wide, its neck 19, its cap 22. Work out one bottle first: fewer sides round the neck and cap than round the body, a plain cap top without a centre point, the neck and its flange as one piece. Judge the row of bottles against the ground, where the shoulders make the outline, before you settle the count. A bottle's side facing its neighbour still shows from above, so don't leave faces out. The film: two surfaces, outside and inside, as now, each with fewer pieces: a straight run between two peaks needs only its corners. Its torn edge can also be cut out in the texture. The tray's walls are thin: outer, inner and a narrow top edge, with corners only where a wall is crushed. A fault to fix: the words on the bottles' own labels run backwards (ZELLA mirrored). Turn them the right way round. The strip on the tray's short front side also looks squeezed at one end: even it out. Check that the bottles' feet don't come through the tray's floor or walls.
