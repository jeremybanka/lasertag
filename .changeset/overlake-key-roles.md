---
"overlake": minor
---

Commands are one list in `overlake/foundations`, and the keys that mean one thing in every application are given by a command's `role`: WASD, HJKL and the arrows move, `q` and `e` turn the view, `z` undoes and with Shift does it again, `x` takes away, `c` copies, `v` picks, and the backtick or `p` opens the palette. `strayKeys` finds a command that gives one of them another meaning.

A `Hotbar` has twenty slots: ten for the figures and ten for Shift and each. `slotFor` knows a figure by its place on the keyboard, so it is found on one that types figures only with Shift, and `slotKey` names a slot's key. A hotbar kept with ten slots is still read.

Shift and `z` no longer undoes where there is nothing to do again.
