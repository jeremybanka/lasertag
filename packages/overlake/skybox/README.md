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

The preview’s Vite config substitutes a painter for the stories’ sky windows.
It draws one pane the size of the opening, or one pane clipped across all
five Start tiles. The preview adapts layout and type at narrow widths and
shades the glass under the white tile labels. The library and Storybook
keep their original renderer.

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

A drop slides when its weight overcomes pinning and can stick again as it
loses water. The two thresholds follow
[Kaneda, Kagawa and Yamashita’s glass model](https://home.hiroshima-u.ac.jp/kin/publications/CA93/wdroplet.html).
Each run spreads a shallow streak across most of the width of the passing
drop. As it drains, some water gathers into new beads at irregular points
on the glass. The shader tracks film and bead height separately so that the
streak can fade while the beads keep their rounded reflections.
This is a reduced model for the study, with visually tuned flow
rates and contact angles.

For a timing reference, watch the upper-right drop at 2.8–3.2 seconds in
[Raindrops on a window](https://commons.wikimedia.org/wiki/File:Radevormwald_-_Raindrops_on_a_window_10_%281%29_ies.webm).
It creeps, slips in a few frames, then catches again. The model varies the
distance between catches and lets the rear follow the leading edge with a
delay, inspired by [Varagnolo et al., figure 2](https://oro.open.ac.uk/70453/1/1_PhysRevLett.pdf#page=2).
Their experiment uses deliberately patterned glass. The study uses irregular
spacing and tunes the delay to the video’s playback timing.
