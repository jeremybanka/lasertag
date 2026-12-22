---
"overlake": minor
---

Commands are one list in `overlake/foundations`. A `Command` has a `label`, the word or two every button for it says, and a `title` where there is more to say, as in the palette. While it is `off` it does nothing and says why; `off` can be written as `empty && "nothing is here"`. `titleOf`, `whyOff` and `runCommand` read one the same way everywhere.

The keys that mean one thing in every application are given by a command's `role`: WASD, HJKL and the arrows move, `q` and `e` turn the view, `z` undoes and with Shift does it again, `x` takes away, `c` copies, `v` picks, and the backtick or `p` opens the palette.

`checkCommands` says what is wrong with a list: a key of a role on a command without it, a label of more than two words, or an id used twice.

A `Hotbar` has twenty slots: ten for the figures and ten for Shift and each. Given one, `commandFor` finds what is pinned to a figure before anything else. `slotFor` knows a figure by its place on the keyboard, so it is found on one that types figures only with Shift, and `slotKey` names a slot's key. A hotbar kept with ten slots is still read.

Shift and `z` no longer undoes where there is nothing to do again.

`sideways` reads a press to the left or the right as a step back or on, and leaves chords to the browser. `WheelReader` has `carry`, for what a trackpad carries along, such as a slider: a click of a wheel is one step, and fingers go as far as they go.
