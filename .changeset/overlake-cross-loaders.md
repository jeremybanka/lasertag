---
"overlake": minor
---

✨ Loaders are drawn from a cross, and have a resting state. `ProgressBar` without a `value` is five crosses that turn over from the middle out, where it was five dots, and `idle` leaves them upright and grey. `LoadingMark` is a small one for beside a line of text: its middle turns one way and its edge the other. `LoadingBand` runs along the top of a page from edge to edge, and a little of it changes at every beat. When it is done it is cut down from whatever it has become, and left in grey. `ReconnectMark` is for a lost connection: its edge runs down to the next try, and it opens to a cross when a try works. `StatusBar` has a `LoadingMark` beside its text where the dots were. `DeskFrame` has a `LoadingBand` while it is `busy`, in a place of its own over the title: give `busy` as `false` when there is nothing to wait for, and it stays there at rest. Under `prefers-reduced-motion` they all hold still.
