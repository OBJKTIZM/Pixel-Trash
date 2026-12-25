# Bottle tree: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "bottle tree". Your folder is bottle-tree.

**The detailed model:** experiments/scout/bottle-tree/model.js, 1,095 triangles, one 1024 px texture. Keep its part names, and give plain ones where it has none that help. Its pictures are experiments/baseline/models/bottle-tree-source-near.png and -source-around.png. Judged at 3 m, where 1 mm is about 0.5 pixels.

**Must still show:**
1. A thin upright steel post on a flat crossed foot.
2. The rods sweeping up and out all round, three of them bare, one bent down with its bottle hanging.
3. Ten bottles pushed on neck first, one crowning the post, in blue, brown and grey-green, each with its shoulder and neck.
4. The two bottles broken to neck and shoulder, with jagged edges.
5. The dust on the glass and the rust on the post.

**What must come off:** the ten bottles: keep "bottle_1" to "bottle_10" as their own parts, with the rod whole under each.

**Watch for:** the bottles are 828 of the 1,095 triangles, and each saving counts eight times, so work out one whole bottle first. A bottle is about 75 mm wide, under 40 pixels, so fewer sides than 12 may hold, but its round shoulder and flat bottom do show: one bottom face, a straight body, one or two rings for the shoulder, a short neck. You mostly see bottles from below and from the side, so look there too. The glass is not see-through now; keep it as it is. The rods are thin: 3 sides, joints only where they bend. Nothing may float: each neck sits on its rod.

**How low:** about 380 to 500 triangles is likely here. That is a guide, not a target: rules.md says when to stop.
