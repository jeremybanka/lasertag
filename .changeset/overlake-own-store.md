---
"overlake": minor
---

Overlake works in an application's own atom.io store. `overlakeStates`, and `deskStates` from `overlake/desk`, are every state there is to install in a `Silo`; some that components needed were not exported before. `desk` and `followTheSky` take the `store`, and a desk command's `act` is given it beside its rows.
