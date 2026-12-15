# Overlake skies

Run `pnpm exec vp dev packages/overlake/skybox --port 5197` from the workspace
root. Open the local URL in a browser with WebGL 2. Each sky has a fragment
link, such as `#snow`.

Use the arrow keys to move between skies. The mountain button toggles the
landscape. Click the sky to hide the controls, then click again or press Escape
to restore them. The study starts paused when reduced motion is enabled.

## Using the renderer

Give the canvas a CSS width and height. Keep one painter per canvas and pass
elapsed seconds on each frame. Draw again after a resize, even when paused.

```ts
import { paint } from "./paint.ts"

const painter = paint(canvas)
painter?.draw("rain", 0, false)
```

The third argument controls the landscape and defaults to true. Call
`painter?.stop()` on teardown. If WebGL 2 is unavailable, `paint` returns null.

These full-color studies are independent of the published sky painter.
The colors exceed Overlake’s background wash limits. Check text contrast
separately when using them behind content.
