# Lawn chair, second build: softer round shading

Opus's change to the Sonnet build in [../lawn-chair/](../lawn-chair/notes.md), 2026-12-23. Same shape, same 228 triangles.

**The fault:** a dotted white line down the back leg, seen from behind at the judging distance. It was there with shadows off too. On a 3-sided tube, fully round shading points a face's edges up to 60 degrees away from the face itself, so a face seen nearly edge-on catches a false glint.

**The fix:** each corner's shading leans 45% of the way back to its flat face. No triangle more, but each ring takes 6 vertices, not 4. The tube still looks round.

**Also tried:** 4 sides on the legs and braces (256 triangles). The tubes look thinner and have glints of their own.
