---
"overlake": patch
---

🐛 A `StartTile` with a `sign` and a `count` leaves out the cells of the sigil that the count would touch, each of them whole. They were sliced through by a circle, and in Chromium the sigil ran right up to the count.
