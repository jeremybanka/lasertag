---
"overlake": minor
---

✨ A sigil no longer depends on how its name is typed: capitals do not count, and any number of spaces is one, so `John  SMITH` and `john smith` share a sigil. **Every name with a capital in it gets a new sigil, once.** A person or document can have an `alias` that the sigil is drawn from in place of the name, which `SigilName`, `ContactAvatar` and the rows of a desk list take. `renamed` gives something a new name and keeps the old one as its alias, and `SigilAlias` offers the new sigil beside the field where the name was changed.
