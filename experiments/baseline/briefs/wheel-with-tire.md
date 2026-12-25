# Wheel with tire: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "wheel with tire". Your folder is wheel-with-tire.

**The detailed model:** experiments/scout/wheel-with-tire/model.js, 960 triangles (tire 576, rim 384), map and normal map at 1024 px. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/wheel-with-tire-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A car wheel standing up on its flat tire: the bottom squashed 40 mm, the sidewalls bulging out there.
2. The rim's face with its centre bore, lug holes and five round vents, all seen through.
3. The deep dish on the back side, with the barrel's rusty inside.
4. The tread, the lettering, the cracked dusty rubber.

**What must come off:** nothing.

**Watch for:** It stands, so it is seen face on, from both sides: the crown and the opening at the rim are both outline or hard edges and need about 20 to 24 sides. The tire is closed by the rim, so it has no visible inside at all: no liner, and nothing behind the rim's flange. The holes are already cut out in the texture: keep them so. The rim's centre is one shallow shape. A flat tire rests on an edge at each end of its flat, and the squashed part needs its bulge from the front and from the end.

**How low:** round things save less than boxes, because their sides are their outline. Between 40 and 55% of the detailed count is likely here. Share corners between neighbouring triangles (an indexed mesh) wherever the shading and texture run on.
