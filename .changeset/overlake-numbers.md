---
"overlake": minor
---

🐛 `FormNumber` keeps what is typed. It has no least or most unless you give it one, where it had 0 and 100 and quietly changed anything outside them, and what is typed is no longer moved to a whole step. `places` says how many decimals are kept. `spokenAgo` says `1 day`, where it said `yesterday`, so that "ago" can follow it. In the Post room template, a search that finds nothing says so, where it said that everything was dealt with.
