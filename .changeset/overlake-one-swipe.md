---
"overlake": patch
---

A swipe on a trackpad turns one step even when a slow frame holds its events back. `WheelReader` used to take the first of them for a click and then count the rest as a second turn.
