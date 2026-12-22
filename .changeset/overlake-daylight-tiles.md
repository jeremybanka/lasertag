---
"overlake": minor
---

A tile with the sky in it has dark text on a light page, so the sky keeps its clouds and its brightness by day and at dawn. Dusk and night are as they were, and so is a tile with no sky in it. The two colors are new tokens, `--color-sky-tile` and `--color-on-sky-tile`; a component of your own with a `tile` window should read them through `--sky-window-tile` and `--sky-window-on-tile`. A palette set further in than `data-sky-windows` now gives its windows its own colors.
