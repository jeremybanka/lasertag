---
"overlake": minor
---

Make the sky the default palette, and add the pieces that draw it. Breaking: `data-accent` scopes and the `hue` prop on tiles and `ContactAvatar` no longer do anything; set `data-palette` on any element instead, to one of the skies or a fixed palette such as `metro-blue`. New: `followTheSky` chooses the palette from the hour and the weather; `SkyBackdrop`, `SkyWindow`, `SkyLight` and `FrostedPane` draw the sky behind and through a page; `ContourBackdrop` and `FirBackdrop` draw the ground; and `SigilMark` makes a square sign from a name, which `ContactAvatar` can show in place of initials with `fallback="sigil"`.
