# Overlake skies

Run `pnpm exec vp dev packages/overlake/skybox --port 5197` from the workspace
root, then open the local URL in a browser with WebGL 2.

Select a condition and a time independently. Left and right change the weather.
Up and down change the time. The URL records both, for example
`#partly-cloudy-dawn` or `#snow-night`. The four original links still work.

The sliders button opens the frame and scale controls. Try the same sky in a
strip, square tile, tall panel or full window. Scale starts at 1.25× and goes
from 1× to 2×. Short canvases automatically magnify the precipitation. Click
the sky to hide the controls. Click again or press Escape to restore them.

## Skylights

Choose **designs** or open [the studies](./designs.html) to see the actual
Overlake Skylights stories. Try `#today/rain-day`, `#lock/rain-dusk`,
`#reading/partly-cloudy-dawn`, `#horizon/partly-cloudy-dusk` and
`#start/snow-day`. Each link sets a starting sky. The two menus change it
and the page palette together. Hide the controls for a clean view and tap
the study or press Escape to bring them back.

The library, the preview and Storybook share the renderer in
`src/weather`. One WebGL 2 canvas supplies all visible windows in a palette
scope. Each opening copies its own rectangle of the sky, and lays its own water
or frost over it, which stays with it as it moves. Open skylights retain the full
sky while the quiet and tile passes map every pixel onto the UI ramps.

## The still skies

At low power a skylight shows pictures, from `src/stills`. They are rendered
here, by the same renderer, and only need it again when a sky is changed:

```sh
pnpm -C packages/overlake stills
```

That opens [the page that renders them](./stills.html) and saves each one as it
is done. Add `?only=rain` for the ones with that in their name. A sky is
rendered in three shapes with nothing falling in it. What is on the glass is
rendered once for rain and once for snow, as light and shade on a middle grey
that repeats without a seam, and takes its tint from the palette when it is
shown. `beads.ts` stands the drops, and `frost.ts` draws the frost.

## Following the page

Give the canvas a CSS width and height. Import the painter from this study
and let it follow the nearest Overlake `data-palette`. Pages already running
`followTheSky` supply the weather and time. The study makes no location or
weather requests.

```ts
import { animateSky } from "./animate.ts"

const sky = animateSky(canvas)
if (sky) sky.scale = 1.5
```

Call `sky?.stop()` on teardown. The animation starts paused for reduced motion,
suspends out of view and redraws on resize or palette changes even when paused.
Set `sky.playing` to pause or resume it.

The target is 30 fps for five seconds after interaction. Idle rain targets
15 fps with exactly the same glass resolution and fixed simulation steps.
Other idle skies target 12 fps and cap density at 1.5× and 2.5 megapixels
instead of 2× and 5 megapixels. The elapsed time drives motion at both
rates. Input restores full quality.

Set `sky.lowPower = true` from the host’s power-saving signal to hold a
single sharp frame. Set it to false to restore the previous play preference.
The previews expose this switch under framing or in the **adaptive / still**
menu. They do not read the system battery state.

## Drawing a single frame

For an existing render loop, keep one painter per canvas and pass the palette,
elapsed seconds and optional scale. A `{ condition, daypart }` object also works.

```ts
import { paint } from "./paint.ts"

const painter = paint(canvas)
painter?.draw("rain-dusk", 12, 1.25)
```

Call `painter?.stop()` on teardown. Both entry points return null without WebGL 2.
These full-color studies exceed Overlake’s background wash limits. Check text
contrast separately when using them behind content.

With the preview server running and Playwright Chromium installed, run
`node --test packages/overlake/skybox/preview.test.ts` to check every palette.

## Weather in motion

Pass elapsed seconds to the painter. The weather clock runs at half speed for
all skies. Each cloud layer drifts and changes shape independently. The painter
interpolates between cloud renders sampled four times per wall-clock second.
A window wider than 2:1 shows a vertical crop of a 2:1 pane, including its
precipitation.

The rain model advances in fixed steps of 1/60 of a weather second. Use
monotonically increasing time for continuous rain. A backward seek resets
the glass and catch-up is capped at one weather second per draw.

Every drop lets go of the glass at the same critical size, and sticks again
once it has lost most of that weight. The two thresholds follow
[Kaneda, Kagawa and Yamashita’s glass model](https://home.hiroshima-u.ac.jp/kin/publications/CA93/wdroplet.html).
Each run spreads a shallow streak almost as wide as the passing drop. A small
drop that lands on a wet streak goes into it, and a large one runs down it.
Two drops join just before they touch, at their common middle. Once the streak has dried, some of its water stands as new beads at irregular
points on the glass. When a drop takes in another it moves into it: the middle
of the new drop divides the line between them by the glass each one covered.

The water is drawn as a layer of its own, and the last pass puts it out of
focus by 3 pixels (`HAZE` in `paint.ts`).
This is a reduced model for the study, with visually tuned flow
rates and contact angles.

For a timing reference, watch the upper-right drop at 2.8–3.2 seconds in
[Raindrops on a window](https://commons.wikimedia.org/wiki/File:Radevormwald_-_Raindrops_on_a_window_10_%281%29_ies.webm).
It creeps, slips in a few frames, then catches again. The model varies the
distance between catches and lets the rear follow the leading edge with a
delay, inspired by [Varagnolo et al., figure 2](https://oro.open.ac.uk/70453/1/1_PhysRevLett.pdf#page=2).
Their experiment uses deliberately patterned glass. The study uses irregular
spacing and tunes the delay to the video’s playback timing.
