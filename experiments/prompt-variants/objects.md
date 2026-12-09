# Objects

Four objects, each built once with every prompt: 28 models. Each already has a scout model from the control prompt (`experiments/scout/<object>/`), so every object has two control takes to compare against. The builders never open those.

Picked for different kinds of shape, two small and two medium:

| Object | Class | `{triangles}` | `{max}` | `{target}` (F) | `{texture}` | Scout's first take | Why |
|---|---|---|---|---|---|---|---|
| rotary phone | small | 100 to 300 | 300 | 250 | 512 | 265 | A curved body and a handset: a character piece |
| toaster | small | 100 to 300 | 300 | 250 | 512 | 282 | A rounded shiny box with slots and a lever |
| fire extinguisher | medium | 300 to 1,500 | 1,500 | 700 | 1024 | 1,202 | A spun cylinder with a valve, hose and label: an everyday icon |
| teddy bear | medium | 300 to 1,500 | 1,500 | 700 | 1024 | 1,270 | A soft organic body, the weak point of earlier tests |

The classes and budgets are the library's (`library/docs/shared-lists.md`), as in scout. F's targets are a guess from what the owner has seen (most small objects read at 250 to 300) and what the scout medium objects spent (1,200 to 1,400 of 1,500, the cone 894).

Each model is named `<object> <prompt>`, as `rotary phone a`, in a folder `rotary-phone-a/`.
