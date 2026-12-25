# Trailer wheel: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "trailer wheel". Your folder is trailer-wheel.

**The detailed model:** experiments/scout/trailer-wheel/model.js, 876 triangles (tire 440, rim 320, rim centre 84, bore collar 32), map and normal map at 1024 px. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/trailer-wheel-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A small fat tire lying flat on its rim, with a plain ribbed tread.
2. The white painted rim, flaking to rust, dished, its centre standing a little proud.
3. The centre bore and the four lug holes.
4. The dry-rotted sidewalls.

**What must come off:** nothing.

**Watch for:** The tire is closed by the rim: no inside of the tire can be seen, so no liner. The tire's crown is outline and needs about 20 sides; its ribs are paint and normal map. The rim, its centre and the bore collar should become one simple dished shape on top and one underneath, with fewer sides toward the middle. The holes can be cut-outs or dark paint, whichever looks the same from above. Keep the parts' names where they stay separate.

**How low:** round things save less than boxes, because their sides are their outline. Between 40 and 55% of the detailed count is likely here. Share corners between neighbouring triangles (an indexed mesh) wherever the shading and texture run on.
