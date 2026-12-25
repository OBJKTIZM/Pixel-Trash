# Tire planter: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "tire planter". Your folder is tire-planter.

**The detailed model:** experiments/scout/tire-planter/model.js, 852 triangles, one 1024 px texture. Keep its part names, and give plain ones where it has none that help. Its pictures are experiments/baseline/models/tire-planter-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A fat, low, round bowl, bulging out past its foot, with a flat dry soil bed inside.
2. The crown of fourteen rounded petals, curling outward, evenly spaced. They make the outline from every side.
3. Two petals torn to low stumps, and one hanging down outside.
4. The bone paint worn to dark rubber on the petal edges and in long stretches round the bulge, the crack below the front stump, the tread grooves inside.

**What must come off:** nothing. Keep "hanging petal" as its own part.

**Watch for:** the petals are 512 of the 852 triangles, so work out one petal first: the fewest corners that still give a round tip and an outward curl. Both skins matter, since you see the outside of the near ones and the inside of the far ones: one two-sided skin may do, with a painted light and dark edge for its thickness, if no petal thins to a line seen from the side. Don't cut the petals out of a band in the texture: from the side they make the outline against the background. The petals and the bowl's rim must meet, with no slits. The tread and the crack are paint. The bulge needs its widest line and its foot; the underside can be one flat face.

**How low:** about 350 to 450 triangles is likely here. That is a guide, not a target: rules.md says when to stop.
