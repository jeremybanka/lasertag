---
"overlake": patch
---

A swipe on a trackpad turns one step even when a slow frame holds its events back. `WheelReader` used to take the first of them for a click and then count the rest as a second turn.

A drag that pauses before it is let go stays where it is, instead of gliding on at the speed it had before the pause.
