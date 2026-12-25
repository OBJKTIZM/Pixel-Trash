# Tire chain: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "tire chain". Your folder is tire-chain.

**The detailed model:** experiments/scout/tire-chain/model.js, 426 triangles (one mesh), one map at 1024 px, with cut-outs, and colours stored in the corners. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/tire-chain-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. Two side chains in loose loops with cross chains between them, lying in a heap about 90 mm tall.
2. Links that read as links, with holes, from every side: the detailed one uses strips with the links cut out, crossed so they hold up from the side.
3. The snapped cross chain, the bent hook at one end.
4. Rust brown, darker lower down.

**What must come off:** nothing.

**Watch for:** It is already lean: strips with cut-out links. So look at what each strip needs. First, where a run is crossed by a second strip at right angles, does the second one show at 2 m, or could one strip that twists do? Then, joints only where a loop turns, about one for every 25 degrees. Keep the links the same size and evenly spaced along every run, with no stretching at the joints, and keep each strip's direction where it is seen edge-on from low down. A cut of 30 to 40% would be good here; don't force more.

**How low:** round things save less than boxes, because their sides are their outline. See the note above for what to expect here. Share corners between neighbouring triangles (an indexed mesh) wherever the shading and texture run on.
