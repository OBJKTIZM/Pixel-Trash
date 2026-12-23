# Car tire: baseline

Read experiments/baseline/rules.md first, then experiments/baseline/builder-brief.md for how to work. Your object is "car tire". Your folder is the one you were given.

**The detailed model:** the passenger tire, whole, lying flat, from field-guide/probes/car-tire/build.js (with its spec.json, and field-guide/probes/tools/probe.js for the shared code it calls). 864 triangles, with a 1024 px colour texture and a normal map. That file builds every variant from sizes. You need only this one: write its points and sizes in as plain numbers. Its pictures are experiments/baseline/models/car-tire-source-*.png. Judged at 2 m, where 1 mm is about 0.74 pixels. The tire is about 470 pixels across there.

**Must still show:**
1. A thick black ring with a round hole. It must read as round, from above and from the side.
2. The tread band with its grooves, and the soft shoulder between tread and sidewall.
3. The rounded sidewall with its raised letters.
4. The hollow inside, seen through the hole.

**Where I expect the waste:** it has 24 sides and 18 rings. Inner liner: 336 triangles for a dark hollow seen at a slant. Body: 8 rings for one soft curve on each side. Beads: 96 for two 20 mm faces. The tread is already in the normal map. Sides times rings is the whole cost here, so look for the best mix: with fewer rings you may be able to keep the ring rounder.

**What must come off:** nothing.

**Watch for:** a tire also stands up and rolls in the game, so both sidewalls and the whole tread must be finished, not just the side facing up. Never open a hole into the hollow that shows the ground or the tire's own back faces from an ordinary angle.
