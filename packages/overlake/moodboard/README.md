# Overlake moodboard

Run `pnpm moodboard` from `packages/overlake` to open the current survey on
port 6010. Press **V** for yes, **C** for no, **Enter** for a note, or the
arrow keys to browse. **H** shows the whole screen. **O** opens the overview
with the shortlists, original presentations and a way to copy the results.
**?** shows all the keys. Only round three accepts answers.

## Presentations and picks

Both previous rounds are preserved as single HTML files with their original
verdicts and notes. Open either file directly, even offline. The shortlists
use today's source and the original settings. They are editorial selections
from the yes votes. All the original votes remain intact.

- [Round one](./rounds/1/index.html) has 58 samples, 38 yes and 20 no.
  [Five picks](http://localhost:6010/?round=1&picks) carry forward upright
  and horizontal openings, grain on both surfaces, coarse grain, and open
  boughs. The window frame gives the trees a place to end.
- [Round two](./rounds/2/index.html) has 33 samples, 21 yes and 12 no.
  [Eight picks](http://localhost:6010/?round=2&picks) keep the coarse and
  fine cuts, polish and light frost, people, the lock screen, confirmation
  and a single fir. Large centered marks are reserved for the date. The
  diagonal walls and the arrival animation stay in the archive. “Arriving”
  flickers in the recorded version.

## Round three

The [16 samples](http://localhost:6010/?round=3&overview) use the adaptive
WebGL renderer and Overlake's own sigil and fir paths. Try the following.

- **Recognition.** Switch proofs with identical titles, switch senders with
  the same first name, check an archive action, and reopen a pinned sheet.
  Each mark follows a stable ID across sizes. The data is fictional.
- **Matching.** Find the large mark among six smaller marks. The three
  treatments share five target IDs and their closest alternatives from a
  pool of 96. The order varies. The score is saved with the vote. Compare
  at the same size and weather. These are informal trials with some
  potential for learning across repetitions.
- **Glass.** Compare clearing only the grain, polishing with a fine lit edge,
  and diffusing the sky. The last sample tests a finer 49-cell cut. Tap the
  date to change the day's sign.
- **Douglas firs.** Compare one crown, a stand, a close branch and a print
  on paper. All four extend through the frame. Try **G** to isolate each
  surface, **W** and **T** to change the light, and **Z** to reset.

### Identity and repetition

Run `node moodboard/rounds/3/measure.ts` to regenerate these counts for
4,096 document IDs (`sheet-0` through `sheet-4095`). Each repeat is an
additional ID yielding an identical binary pattern after its first appearance.

| Cells across |  Ink | Repeats | First matching pair |
| -----------: | ---: | ------: | ------------------- |
|           13 | 0.30 |     101 | 356 and 617         |
|           13 | 0.55 |       3 | 1887 and 1927       |
|           17 | 0.55 |       0 | None observed       |

A coarser grid can keep its silhouette while variation along the edges adds
distinguishing detail. Start with 17 cells for larger collections and test
the worn 13-cell cut where space is tight. These counts say nothing about how
often two different marks _look_ alike. Keep human-readable labels and use
the underlying ID for every action.

### Verification

With the survey running and Playwright Chromium installed, run
`node --test moodboard/rounds/3/survey.test.ts`. Set `MOODBOARD_URL` to use
a different server. The tests intercept survey writes.

### Keeping a record

`pnpm moodboard:build` produces a portable `moodboard/dist/index.html`.
When a round is finished, import its `verdicts.json` as its `record` in
`rounds.ts`, remove it from `OPEN` in `vite.config.ts`, build while it is
still the latest round, and keep the result as that round's `index.html`.
