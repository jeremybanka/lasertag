---
"overlake": minor
---

Segnavia, the successor to Brahmin, is the default typeface, from `@librefonts/segnavia`, which overlake now depends on in place of shipping font files of its own. `overlake/brahmin.css` is now `overlake/segnavia.css`. Segnavia numbers its weights lower, so `--font-weight-normal` is 350 and `--font-weight-semibold` is 500, and both look as they did. If you set `--font-family` yourself, set these two as well: 400 and 600 suit most typefaces. Segnavia also has an italic.
