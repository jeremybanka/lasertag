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

The sky shader moves each cloud layer at its own speed and evolves the
turbulence that shapes its edges. The painter interpolates between two
successive cloud renders, updating eight times per second. The glass, falling
precipitation and stars update at the display loop's cadence. A window wider
than 2:1 shows a vertical crop of a 2:1 pane, including its precipitation.

Pass a monotonically increasing time for continuous rain. The glass simulation
steps at 60 Hz and limits catch-up to one second per draw. A backward seek
resets the glass. A single draw at a later time gives a representative frame,
while replaying the same steps reproduces the same runs. Drops combine on
contact, slide once their weight overcomes pinning, and lose water along
their path. The distinct starting and stopping thresholds follow
[Kaneda, Kagawa and Yamashita's glass model](https://home.hiroshima-u.ac.jp/kin/publications/CA93/wdroplet.html).
