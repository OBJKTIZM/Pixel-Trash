# Food can, second build: 12 sides, painted ribs

Opus's change to the Sonnet build in [../food-can/](../food-can/notes.md), 2026-12-23. The first build kept both ribs in the mesh and went down to 10 sides (183 triangles). This one paints the ribs and spends part of what that saves on two more sides.

| Version | Triangles | Outline: area that differs | Over 2 px |
|---|---|---|---|
| Detailed | 288 | | |
| Sonnet's baseline: 10 sides, modelled ribs | 183 | 2.67% | 0.58% |
| **This: 12 sides, painted ribs** | **171** | 2.63% | 0.62% |
| One step too far: 10 sides, painted ribs | 143 | 2.89% | 0.80% |
| For comparison: 12 sides, modelled ribs | 219 | 2.14% | 0.40% |

It has 12 triangles fewer, is as close in outline, and the open rim, the first place the eye goes, is rounder. What it gives up is the small notch between each rim and the label.

**The lesson:** a cut can pay for a better one elsewhere. Judge the whole mix, not each cut alone: sides times rings is what a round shape costs, so dropping two rings pays for two more sides on every ring left.
