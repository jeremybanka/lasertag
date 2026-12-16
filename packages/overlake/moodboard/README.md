# Overlake moodboard

Samples to judge with one key each, in rounds. `pnpm moodboard` serves it on
port 6010 and opens the latest round.

- `rounds/1` is finished: 58 samples, 38 yes and 20 no. `verdicts.json` holds
  the answers and notes. `index.html` is that round frozen as it was judged,
  in one file that needs no server: open it to present. It shows each live
  sample with its verdict and note, and nothing in it can be changed.
  `?round=1` opens the same round from today's source, which may drift.
- `rounds/2` is finished too: 33 samples, 21 yes and 12 no, kept the same way.
  "Arriving" flickers in it, as it did when it was judged; Overlake's own
  `SigilMark` does not.

To finish a round, import its `verdicts.json` as its `record` in `rounds.ts`,
take it out of `OPEN` in `vite.config.ts`, run `pnpm moodboard:build`, and keep
`dist/index.html` as the round's `index.html`.
