---
"overlake": minor
---

✨ Undo, back and no are three things, and each has its key: `z`, Escape and `c`. `back` is a new `CommandRole`, on Escape, which goes back a step and changes nothing. As with every role's key, `checkCommands` finds a command that has Escape without it, so give yours `role: "back"` in place of `keys: ["Escape"]`. The palette no longer finds undo by the word "back".
