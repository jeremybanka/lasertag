---
"overlake": minor
---

🎞️ `PanoramaView`'s backdrop is now its slowest layer. It pans the way the title does, a third as far, and is only that much wider than the window, so no edge of it can come into view. `--panorama-backdrop-rate` sets another share of the title's travel, and `--panorama-backdrop-width` still sets a width outright. `--backdrop-travel` is gone: the travel is always the width less the window's.
