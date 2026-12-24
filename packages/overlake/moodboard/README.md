# Overlake moodboard

Run `pnpm moodboard` from `packages/overlake` to open the current survey on
port 6010. Press **V** for yes, **C** for no, **Enter** for a note, or the
arrow keys to browse. **H** shows the whole screen. **O** opens the overview
with the shortlists, original presentations and a way to copy the results.
**?** shows all the keys. The first fifteen rounds have been judged and accept no
answers.

## Round sixteen

Seven cards on what round fifteen left open. The stretched sigil is cut down
from whatever it has become when loading ends, and runs along the top of the
page from edge to edge. Three others are seen through one fisheye as wide as
the page, which rises as loading starts. Two are small changes to the chosen
toggle, and on those **Space** shows it as it was chosen. The last card has
the whole set on one page.

The samples are built from `rounds/16/sample` to `rounds/16/sample.html` with
`vp build --config moodboard/sample.vite.config.ts`.

## Round fifteen

Seventeen cards that refined the best of round fourteen: six toggles that
answer to a touch, five loaders that turn, and six that go across. Every
loader had a resting state, still and grey. Five were chosen: the four corners
that turn 45 degrees at every press, the middle that turns against the edge,
the one that reconnects, the five crosses, and the stretched sigil on a
heartbeat. The small lenses were not what was meant. The one that was meant is
as wide as the screen.

## Round fourteen

Twenty cards that refined round thirteen: seven toggles, seven loaders that
turn, and six that go across a page, with no bounce in any of them. Thirteen
were chosen. Of the toggles the eye, the flood and the four corners were liked
best. Of the loaders it was the figure behind still cells, the middle that
turns against the edge, the one that reconnects, and the stretched sigil. The
notes asked for a response to touch, a resting state for every loader, and a
lens.

## Round thirteen

Twenty cards that followed from round twelve: eight stranger, simpler toggles,
six loaders that turn, and six that go across a page. The loaders are timed by
the five dots they would replace, which dart, drift and dart. A turn is always
45, 135, 225 or 315 degrees, so that it takes what is square to what is
diagonal. Eight were chosen. The figure that turns behind still cells and the
one of bare strokes were liked best, and anything that bounced was not liked.

## Round twelve

Twenty cards on what could replace the switch and the five dots: eight
switches, three loaders across the top of a page, five in place, and four that
go together. Four were chosen: the cells that swell shut, the single mark, the
switch that is its own words, and the rings. None of the switches was quite
right, and the loaders had lost the timing of the original, so round thirteen
goes on from there.

## Round eleven

[Open the 12 samples](http://localhost:6010/?round=11) on photographs in the
day and dawn skies: how much color cloud, rain and snow let them keep, whether
white in one may be brighter than the page, and how they look beside tiles and
in a list. Hold **Space** to see each the other way. Two have a dial, turned
with the up and down arrows. All twelve were liked, and the cloudy dawn was
turned up to all of the color.

The pages are kept as they were judged, built into `rounds/11/sample.html`,
with the grades in `rounds/11/grade.ts` and `rounds/11/cast.ts`. What was built
from the answers is `pictureGradeOf` in `src/cast.ts`, and `SkyPicture`. The
photographs are CC0, and `rounds/11/photos/README.md` says where they are from.

## Round ten

[Open the 14 samples](http://localhost:6010/?round=10) on a personal accent
color, which is the moon's until one is chosen: what it colors and what stays
the sky's, the moon's four colors, how its month is divided, and how a color
of one's own is offered. Hold **Space** to see each the other way. Two have a
dial for the hue, turned with the up and down arrows.

`rounds/10/accent.ts` worked out an accent in each sky, by the sky's own grade
and with every contrast held, and laid it over the real pages as tokens. The
pages are kept as they were judged, built into `rounds/10/sample.html`, and so
is the grade, in `rounds/10/cast.ts`. What was built from the answers is in
`scripts/accents.ts` and `src/accent.ts`, and differs: the moon's red became a
pink, the night keeps more red, and no accent can be chosen too.

## Round nine

Three cards, all of the bar of a template with commands pinned to it: whether
the tiles stand at its left edge, after what is in view, or in the middle as
they do now, and where the ten that come with Shift stand over them. Hold
**Space** to see each the other way.

Where a sample is the real thing in a window of its own, as in this round,
the backslash key gives it the keys, and takes them back for the deck: `keys:
sample` or `keys: deck` on the bar says whose they are, and is the same switch
to press. The next card, a note and the overview take them back as well. A new
round's `frame.ts` starts from this one's, which has `give`.

## Round eight

[Open the 13 samples](http://localhost:6010/?round=8) on commands: the
palette and the hotbar the templates draw from one list of commands, and the
keys that came with them. Each asks one question. A sample is the template
itself, solved, in a window of its own, as wide as a phone or as the stage;
it can be pressed and pointed at, and every key goes to the deck. Hold
**Space** to see it the other way, where there is one. What a card changes is
in `rounds/8/cards.ts`, as styles laid over the real thing.

The templates have changed since, so the samples are kept as they were
judged, built into `rounds/8/sample.html`.

## Round seven

[Open the 15 samples](http://localhost:6010/?round=7) on the corrections and
what they left open. Each asks one question. A sample is the component itself
in a window of its own, as wide as a phone or as the stage, so it can be
pressed and pointed at, and the deck's keys still work after that. Hold
**Space** to see it the other way. The button says which way that is, as of
the day it was judged. What a card changes is in `rounds/7/cards.ts`, as
styles laid over the real thing.

The components have changed since, and four of them are gone, so the samples
are kept as they were judged: `rounds/7/sample.html` is every view of the
round built into one page, and each card opens it in a frame.

## Round six

[Open the 23 samples](http://localhost:6010/?round=6) on texture and
contrast. Each asks one question. **↑** and **↓** turn its first dial, and
the answer keeps the setting. Hold **Space** to see the library as it is now.
Under the question is what the sample measures of itself, on the screen it is
shown on. That reading is saved with the answer, with the size and density of
the screen, because grain is finer on a dense one.

One shader in `rounds/6/press.ts` draws the paper, glass, grain and seals.

- **Grain** is a step in Oklab lightness, up as often as down. A strength of
  1.8 is a standard deviation of 1.8 percent of the way from black to white.
  The library's blends at the time reached 0.7 to 1.4 on the twenty papers
  and moved the average lightness of the page by 1.9 to 5.7 as they did.
  `grain-then.css` keeps them for the studies.
- **Contrast** is held by moving the sky's luminance under a soft ceiling, or
  over a floor for dark ink, and keeping its hue. The reading is the worst
  2 percent of the ground behind the words, averaged over about the width of
  a stroke. It is not a WCAG measure, which is defined for two flat colors.
- **Seals** are one step in lightness toward the page, whatever is behind.

## Light and material

[Open the studies](http://localhost:6010/light/) to compare the same ferry
ticket across 20 skies. Grain compares paper and glass blends on one frame.
Contrast measures the least favorable pixel against each foreground at
normal canvas resolution. Step through the weather in four-second intervals
and toggle grain. Sigils shows how the same construction grows with the input.
Enter public values only. The binary grid is reversible.

[Tune the surfaces](http://localhost:6010/light/#tune) against all 20 skies
at once. Each weather, time and surface has its own trial and winner. Select
a pane or use the arrow keys in the grid. Use the numeric fields for fine
steps. Detail scales the variation around the mean color of the weather,
then tint and grain go on top. The ink opacity applies to both text and sigil.
Switch the entire grid between library, winners and trials. Unpicked cells
in the winners view show library settings. Surface only clears the overlays.

Trials stay in this browser tab. Picking saves the recipe, note, sample size,
time and measured contrast in the browser and in `light/verdicts.json` when
running the moodboard server. Download winners for a portable JSON copy.
Picks leave library tokens and survey votes untouched.

From `packages/overlake`, build a portable HTML file with
`vp build --config moodboard/light/vite.config.ts`. With Playwright Chromium
available, run `node --test moodboard/light/light.test.ts` to measure all
20 skies at 0, 4 and 8 seconds with grain. The checks use the
[WCAG contrast formula](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
across the whole pane, before text. Each check samples a specific viewport
and instant. Open sky is for decoration. Reading surfaces use a bounded ramp.

## Presentations and picks

The nine judged rounds are preserved as single HTML files with their original
verdicts and notes. Open any file directly, even offline. The shortlists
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

- [Round three](./rounds/3/index.html) has 16 samples, 11 yes and 5 no.
  [Seven picks](http://localhost:6010/?round=3&picks) keep coarse proof marks,
  senders, confirmation, pins and three glass treatments. The four fir
  experiments are in the full presentation.

- [Round four](./rounds/4/index.html) has 18 samples, 6 yes and 12 no.
  [Six picks](http://localhost:6010/?round=4&picks) preserve the ink and
  satin fields plus four Sinko experiments.

- [Round five](./rounds/5/index.html) has 12 samples, 10 yes and 2 no.
  [Nine picks](http://localhost:6010/?round=5&picks) went into the library:
  glass cut and tinted with the paper, small frosted marks lit from above,
  and crosses at the corners, at the ends and across the glass. Satin lost
  on the two large pieces. An opening may touch no edge at all.

- [Round six](./rounds/6/index.html) has 23 samples, 14 yes and 9 no.
  [Ten picks](http://localhost:6010/?round=6&picks) went into the library:
  grain as a step in lightness, the whole window held to a contrast, tiles
  and lists in the sky's own color, and seals with a larger step when small.

- [Round seven](./rounds/7/index.html) has 15 samples, 11 yes and 4 no.
  [Six picks](http://localhost:6010/?round=7&picks) went on: hints cut out of
  the rows, the phone's bar at the desk, pickers on the page's own paper, a
  jump list with nothing behind it, buttons that answer a mouse, and faces in
  every weather. Notes on five of them changed what was built: the bar has
  icons, a picker is a sheet near the thumb, and a clear day keeps all of
  every color.

- [Round eight](./rounds/8/index.html) has 13 samples, 5 yes and 8 no.
  [Five picks](http://localhost:6010/?round=8&picks) went on: commands that
  say why they cannot be done, the palette named on the bar and opened with
  the backtick, four icons on a phone, and a palette that rises from its bar.
  The notes on the rest set the keys that mean one thing everywhere, moved
  the palette to the middle near the top, and made pins and pinning tiles.

- [Round nine](./rounds/9/index.html) has 3 samples, 2 yes and 1 no.
  [Two picks](http://localhost:6010/?round=9&picks) went on: the tiles come
  after what is in view, and the ten that come with Shift stand over them
  from the same edge.

## Round five

[Open the 12 compositions](http://localhost:6010/?round=5&overview).
The first two groups repeat the same scene to compare the glass under the
same conditions. Use **W** for weather, **T** for time and **H** to hide
the controls. The data, recordings and forecasts are fictional. Brahmin carries all text.

- **Record sleeves** pair a title with its seal. Tap the title to change
  records. Polish takes its tint from the paper. Dodge lifts the sky on
  light themes, burn deepens it on dark themes. Satin diffuses the sky
  and retains some surface grain.
- **Collections** let you select an item by name or its small engraving.
  All sizes use one tint and opacity. The small edge slider adjusts the
  light and shadow along the cut. Public sample UUIDs use 31 by 31 cells.
  The almanac uses an 11 by 11 mark for its 16-bit day number.
- **Intervals** compare shared corners, a pair of endpoints and a field
  of satin crosses with a 2 px stroke on a 64 px grid.
- **Editions** pair dates, letters and names with their seals. Tap the
  date to change days. Edit the label below the last seal.

## Round four

[Open the 18 studies](http://localhost:6010/?round=4&overview). Votes include
the UUID, day or specimen you selected. Use sample identifiers. Anyone with
the original artwork can recover the identifier.

- **Identity.** Paste a UUID or draw one. Save the SVG and use **read SVG**
  to recover its value on the first card. The second card shows distinct
  UUIDs that happen to share all 169 coarse cells.
- **Contrast.** Each row shows the same mark at three opacities. The small and
  large sliders set the middle column, with the geometric mean in the middle
  row. Compare 0.44 for a small mark with 0.20 for a large one. The calendar
  starts at 0.15 over dusk rain. Satin keeps some grain over a 2 px blur and
  a lit edge. Both paper and glass start at 1.6 grain.
- **Plus signs.** Compare a field and an appointment separator in ink, satin
  and decal. Stroke, spacing and contrast can change independently.
- **Sinko.** Enter text on the first three type cards. Press Enter to return
  to deck shortcuts. Try the whole character set and a departure time at
  weights from 200 to 800. The field flags letters outside the font.

### What the sigil carries

The seed selects an eight-way symmetric 13 by 13 silhouette. Each filled
cell has an interior grid of possible cuts. A deterministic ordering picks
128 sites in one octant. An invertible permutation spreads the UUID across
these sites. Each set bit opens a hole along with its mirror images.
The reader reconstructs the coarse grid from the edges of the cells,
reads the cuts, checks their reflections and verifies the recovered UUID
against the silhouette. No ID is embedded as text. The 936 px square export
has a known scale and orientation. Small previews lose detail and two can
look alike. Use the stored identifier for actions.

### Building the Sinko studies

The two study fonts are derived from Jeremy Banka’s Sinko. Copyright © 2015
by Jeremy Banka. All rights reserved. Keep the fonts and the HTML that
embeds them local. The source file stays outside the checkout.

The fonts and the full pages for rounds four and six are on a local branch,
`overlake-sinko`. Here, the pages for rounds four to nine leave the
fonts out, and the Sinko cards appear in another typeface. Git ignores the two
font files if you build them, and `moodboard:build` takes them out of the page.

With a built create-font checkout, run the following from packages/overlake.

```sh
node moodboard/rounds/4/build-sinko.ts /path/to/Sinko.glyphs /path/to/create-font moodboard/rounds/4
```

The importer reads the original unit squares. The builder follows their
outside edges and traces the counters. Grid keeps the square corners.
Melt rounds the outside corners and inside joins with the same approach
as the sigils. Both have compatible outlines at 200, 400 and 800. Moving
the edge and corner radius together keeps a diagonal from turning into a
heavy knot as the strokes thicken.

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
`node --test moodboard/rounds/{3,4,5}/*.test.ts`. Set `MOODBOARD_URL` to use
a different server. The tests intercept survey writes, check navigation,
exercise the glass treatments and verify saved settings. The round four tests
exercise all 128 individual bits and read rasterized SVG exports back in
Chromium, including the two marks with matching silhouettes.

### Keeping a record

`pnpm moodboard:build` produces a portable `moodboard/dist/index.html`.
When a round is finished, import its `verdicts.json` as its `record` in
`rounds.ts`, remove it from `OPEN` in `vite.config.ts`, build while it is
still the latest round, and keep the result as that round's `index.html`.
