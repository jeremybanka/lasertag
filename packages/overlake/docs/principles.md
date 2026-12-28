# overlake principles

This is every duration, curve and dimension overlake holds to: how things move, how type is sized, how a screen is laid out, which colors play which roles, and how each control behaves. overlake is inspired by, and a functional extension of principles set forth by, the Metro design language of the early 2010s. [style-guide.md](style-guide.md) is the guide that applies these principles; the tokens in `src/tokens/` and the components carry the numbers.

## Units and notation

- Lengths are reference pixels, on a 480 × 800 reference screen. The token `--rpx` is one reference pixel.
- Times are milliseconds unless a unit is given. Angles are degrees unless a unit is given. They turn the opposite way to CSS's `rotateX()` and `rotateY()`, so the stylesheets and scripts negate each one where they apply it.
- Margins and paddings written as four numbers read left, top, right, bottom. Two numbers read horizontal, then vertical. This is not CSS order.
- Colors are CSS hex. Where there are eight digits, the last pair is alpha: `#00000099` is black at 60% opacity.
- Curves are written compactly:

| Notation       | Meaning                                    |
| -------------- | ------------------------------------------ |
| `exp-out n`    | exponential ease-out, exponent n           |
| `exp-in n`     | exponential ease-in, exponent n            |
| `exp-in-out n` | exponential ease-in-out, exponent n        |
| `quad-out`     | quadratic ease-out                         |
| `cubic-out`    | cubic ease-out                             |
| `quartic-out`  | quartic ease-out                           |
| `sine-out`     | sine ease-out                              |
| `linear`       | no easing                                  |
| `i`            | an item's position in its sequence, from 0 |
| A → B          | animates from A to B                       |
| A at T         | the value is A at time T                   |

Section 2 gives each curve's formula.

---

## 1 Motion

Arrivals take 350 ms and decelerate. Departures take 250 ms and accelerate. Both use an exponential curve with exponent 6. Every turn in three dimensions is seen at a perspective of 1000 reference pixels (`--perspective`).

### 1.1 Page transitions

Each family turns or moves the page about a fixed point:

| Family              | Axis and hinge                                                             |
| ------------------- | -------------------------------------------------------------------------- |
| Turnstile           | turns about a vertical axis on the page's left edge, at mid-height         |
| Feathered turnstile | the page hinges on its left edge; each part then turns on its own, see 1.2 |
| Swivel              | turns about a horizontal axis through the page's middle                    |
| Rotate, roll        | turns in the plane of the screen, about the page's center                  |
| Slide               | moves without turning                                                      |

Angles are given in the sense the tokens in `src/tokens/motion.css` hold them. CSS turns the other way, so the components negate them.

A page turns in on a turnstile: -80° to 0 over 350 ms, `exp-out 6`. The four turnstile moves:

| Move                         | Rotation | Duration | Curve       | Opacity                                 |
| ---------------------------- | -------- | -------- | ----------- | --------------------------------------- |
| Turnstile in, going forward  | -80 → 0  | 350      | `exp-out 6` | 0 at 0 → 1 at 10 (linear); shown from 0 |
| Turnstile out, going forward | 0 → 50   | 250      | `exp-in 6`  | 1 at 0, 1 at 240, 0 at 250              |
| Turnstile in, going back     | 50 → 0   | 350      | `exp-out 6` | 0 at 0 → 1 at 10                        |
| Turnstile out, going back    | 0 → -80  | 250      | `exp-in 6`  | 1 at 0, 1 at 240, 0 at 250              |

Slides fade as they move. The fade uses the same curve and duration as the movement:

| Move             | Translation | Opacity | Duration | Curve (both) |
| ---------------- | ----------- | ------- | -------- | ------------ |
| Slide up, in     | Y 200 → 0   | 0 → 1   | 350      | `exp-out 6`  |
| Slide up, out    | Y 0 → -200  | 1 → 0   | 250      | `exp-out 6`  |
| Slide down, in   | Y -200 → 0  | 0 → 1   | 350      | `exp-out 6`  |
| Slide down, out  | Y 0 → 200   | 1 → 0   | 250      | `exp-out 6`  |
| Slide left, in   | X 200 → 0   | 0 → 1   | 500      | `exp-out 6`  |
| Slide left, out  | X 0 → -200  | 1 → 0   | 300      | `exp-out 6`  |
| Slide right, in  | X -200 → 0  | 0 → 1   | 500      | `exp-out 6`  |
| Slide right, out | X 0 → 200   | 1 → 0   | 300      | `exp-out 6`  |

Slides leave on an ease-out too, not an ease-in.

Swivels tip the page about its horizontal middle:

| Move                      | Rotation                                | Curve                    | Opacity                    |
| ------------------------- | --------------------------------------- | ------------------------ | -------------------------- |
| Swivel in, going forward  | -45 at 0 → 0 at 350                     | `exp-out 6`              | 1 at 0                     |
| Swivel out, going forward | 0 → 90 at 250                           | `exp-in 15`              | 1, 1 at 240, 0 at 250      |
| Swivel in, going back     | -45 at 0, -30 at 200 (linear), 0 at 350 | last segment `exp-out 6` | 0 at 0, 0 at 200, 1 at 210 |
| Swivel out, going back    | 0 → 60 at 250                           | `exp-in 6`               | 1, 1 at 240, 0 at 250      |
| Full-screen swivel in     | -30 → 0 at 350                          | `exp-out 6`              | 1 at 0                     |
| Full-screen swivel out    | 0 → 30 at 250                           | `exp-in 1`               | 1, 1 at 240, 0 at 250      |

Going back, a swivel holds nearly edge-on and hidden for 200 ms, then settles.

Rotations all take 250 ms. The turn is on an exponential curve with exponent 1; the fade is `sine-out`:

| Move                              | Rotation | Turn curve  | Opacity |
| --------------------------------- | -------- | ----------- | ------- |
| Rotate in, 90° clockwise          | 90 → 0   | `exp-out 1` | 0 → 1   |
| Rotate in, 90° counterclockwise   | -90 → 0  | `exp-out 1` | 0 → 1   |
| Rotate in, 180° clockwise         | 180 → 0  | `exp-out 1` | 0 → 1   |
| Rotate in, 180° counterclockwise  | -180 → 0 | `exp-out 1` | 0 → 1   |
| Rotate out, 90° clockwise         | 0 → -90  | `exp-in 1`  | 1 → 0   |
| Rotate out, 90° counterclockwise  | 0 → 90   | `exp-in 1`  | 1 → 0   |
| Rotate out, 180° clockwise        | 0 → -180 | `exp-in 1`  | 1 → 0   |
| Rotate out, 180° counterclockwise | 0 → 180  | `exp-in 1`  | 1 → 0   |

In right-to-left text, clockwise and counterclockwise trade places.

A roll turns 0 at 0 → 45 at 300 (`exp-out 6`) → 90 at 600 (linear). It does not fade.

How page transitions run:

| Rule                | What overlake does                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| Default             | no transition unless the page asks for one                                                           |
| Order               | the old page's out transition finishes, then the new page's in transition starts; they never overlap |
| During a transition | neither page takes input; the new page is invisible until its transition begins                      |
| When it runs        | only on navigation inside the application; leaving it or returning to it is not animated here        |

### 1.2 Feathered turnstile

Instead of the page swinging as one sheet, its parts swing one after another, top to bottom.

| Move                       | Rotation | Duration | Delay per part | Curve       | Opacity                                            |
| -------------------------- | -------- | -------- | -------------- | ----------- | -------------------------------------------------- |
| Feather in, going forward  | -80 → 0  | 350      | 40 × `i`       | `exp-out 6` | hidden until its turn begins, then shown at once   |
| Feather out, going forward | 0 → 50   | 250      | 50 × `i`       | `exp-in 6`  | shown until it vanishes at once, at 50 × `i` + 250 |
| Feather in, going back     | 50 → 0   | 350      | 50 × `i`       | `exp-out 6` | hidden until its turn begins                       |
| Feather out, going back    | 0 → -80  | 250      | 40 × `i`       | `exp-in 6`  | shown until it vanishes at once, at 40 × `i` + 250 |

| Rule           | Value                                                                                                                                                                                     |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hinge          | -0.2 of the part's width: 20% of its width to the left of the part, which is 70% of its width left of its middle                                                                          |
| Vertical pivot | every part turns about the vertical middle of the screen: each is lifted by `offset = screenHeight / 2 - partCenterY` and moved back by the same amount, so all share one vanishing point |
| Order          | by feather group, ascending, then document order; only parts on screen, and not inside a transparent parent, take a turn                                                                  |
| Pressed part   | going forward, the part that was pressed takes the last turn                                                                                                                              |

### 1.3 Tilt

Anything pressable tilts toward the finger.

| Rule           | Value                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| Greatest angle | 0.3 rad (17.19°), `--tilt-max-angle`                                                                   |
| Greatest depth | 25, pushed straight back, `--tilt-max-depression`                                                      |
| Press          | applied at once, with no animation; follows the finger while it drags                                  |
| Return delay   | 200 after release, `--tilt-return-delay`                                                               |
| Return         | 100, `--tilt-return-duration`; both turns and the depth go to 0                                        |
| Return curve   | linear; optionally logarithmic, `ln(t + 1) / ln 2` run as an ease-out, which is `1 - ln(2 - t) / ln 2` |

The math. `nx, ny` is the touch point, normalized to 0..1 across the element.

```
xMag = |nx - 0.5|
yMag = |ny - 0.5|
angleMagnitude = xMag + yMag
angle = angleMagnitude * 0.3 * 180 / pi
depression = (1 - angleMagnitude) * 25
turnAboutVertical   = angle * xMag / (xMag + yMag) * -sign(nx - 0.5)
turnAboutHorizontal = angle * (1 - xMag / (xMag + yMag)) * sign(ny - 0.5)
```

A press in the center pushes the element 25 straight back with no tilt. A press in a corner tilts it 17.19° in all and pushes it back 0. The element turns about its own center.

### 1.4 Slide-in

When a pivot changes item, the lines of the new item slide in staggered.

| Rule          | Value                                                                                              |
| ------------- | -------------------------------------------------------------------------------------------------- |
| Offset        | 50 per line (`--slide-in-offset`): a line starts ± line index × 50 out; the sign follows the swipe |
| Keyframes (X) | the offset at 0; held to 350; 0.90 × the offset at 420 (linear); 0 at 1050                         |
| Last segment  | `exp-out 5`                                                                                        |

### 1.5 Pivot

| Behavior                    | Value                                                                                                                                                                                                     |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Changing item               | (1) the content slides to - or + its full width in 250, linear; (2) jumps to the opposite side in 0; (3) slides to 0 in 250, `quartic-out`                                                                |
| Dragging                    | the content follows the finger at 600 reference pixels per second: each move animates over `abs(deltaX) / 600` s                                                                                          |
| Commit on release           | when `abs(dragged) >= width / 3`; otherwise it springs back to 0 in 250, `quartic-out`. Any horizontal flick commits                                                                                      |
| Wrapping                    | the index wraps both ways; changes queued during a change play one after another                                                                                                                          |
| Header strip while dragging | moves by `dragged / contentWidth * w`, where `w` is the selected header's width (dragging left) or the previous header's width (dragging right)                                                           |
| Header strip on change      | moves to `-itemWidth` over `0.25 + abs(r * 0.25)` s, where `r = (itemWidth - abs(currentOffset)) / itemWidth`, which is 500 from rest; `quartic-out`; then the headers reorder and the strip returns to 0 |
| Jumping several headers     | 0.5 s in all, divided by header width; only the last step is eased (`quartic-out`)                                                                                                                        |
| Wrapped header              | fades 0 → 1 in 125, when the remaining headers are narrower than the control                                                                                                                              |
| Header opacity              | 0.4 unselected, 1 selected; the switch is instant                                                                                                                                                         |
| Items                       | one item shows at a time; the others are at opacity 0 and take no input                                                                                                                                   |

### 1.6 Panorama

A panorama moves in three layers: background, title and items.

| Behavior                     | Value                                                                                                                      |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Flick, snap and entrance     | 800                                                                                                                        |
| Following a drag             | 150, aimed again at every move of the finger                                                                               |
| Curve, all three layers      | `exp-out 5`                                                                                                                |
| Entrance                     | on the first frame every layer jumps to `+viewportWidth`; from the next, it animates to 0 over 800                         |
| Item width                   | `viewportWidth - 48`, which is 432 at 480, so 48 of the next item shows on the right                                       |
| Wide item                    | `max(432, its own width)`; it has an extra stop at its right edge, less 48                                                 |
| Snap                         | the neighboring item decides direction once `viewportWidth / 3` of it is in view                                           |
| Flick                        | moves exactly one stop in the flick's direction; a drag is ignored once `abs(dragged) > viewportWidth`                     |
| Wrapping                     | yes; each layer draws a copy of itself at left and right and jumps by its content width                                    |
| Items layer rate             | 1.0                                                                                                                        |
| Background layer rate        | `(max(VW, bgWidth) - VW/5*4) / max(VW, itemsWidth)`, in whole numbers; `VW/5*4` is 384 at 480                              |
| Title layer rate             | `(max(VW, titleWidth + 0.625*VW) - VW/5*4) / max(VW, itemsWidth)`; `0.625*480` is 300                                      |
| Example                      | four items (1728 wide) and a 1024 background: background rate 640 / 1728 = 0.370; a 700 title: (1000 - 384) / 1728 = 0.356 |
| Solid-color background       | does not move                                                                                                              |
| Moving to an offset directly | takes `abs(delta) * 2` ms                                                                                                  |

`VW` is the viewport width.

### 1.7 Live tile

A live tile is a viewport `H` tall that clips a title panel `2H` tall. The top half of the panel is an accent block with the title at its foot; the bottom half is the image. The viewport turns about a horizontal axis a quarter of the way down (0.25 of its height). The back face starts turned 180°.

| State         | Title panel offset | Viewport turn | Shows                                                 |
| ------------- | ------------------ | ------------- | ----------------------------------------------------- |
| Expanded      | -1 × `H`           | 0             | the image only                                        |
| Semi-expanded | -0.4566 × `H`      | -             | the title block over the top, image below             |
| Collapsed     | 0                  | -             | the accent block with the title                       |
| Flipped       | -1 × `H`           | 180           | the back: notification or message, and the back title |

| Rule                | Value                                                                                                                                                                            |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every state change  | 850                                                                                                                                                                              |
| Curve               | `cubic-out`                                                                                                                                                                      |
| Flip                | 0 → 180 to flipped, 180 → 360 back to expanded; image and back face swap visibility at 185                                                                                       |
| Default size        | 173 × 173; background accent; foreground `#FFFFFF`                                                                                                                               |
| The family of sizes | 173 × 173 default; small 99 × 99; medium 210 × 210; large 432 × 210                                                                                                              |
| Title               | normal weight, 41, line height 39, margin 10,0,0,6, no wrap                                                                                                                      |
| Back                | notification: large (32), line height 32, margin 8,8,0,6. Message: normal (20), line height 23.333, wraps, margin 10,10,10,6. Back title: semibold, normal size, margin 10,0,0,6 |

Tiles change on a shared schedule:

| Rule        | Value                                                                                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First tick  | 2500 after the first tile appears                                                                                                                                    |
| Later ticks | a whole number of tenths of a second from 100 to 3000, drawn again every tick                                                                                        |
| Each tick   | one enabled tile, chosen at random, changes state                                                                                                                    |
| Rest        | that tile sits out the next 3 ticks                                                                                                                                  |
| States      | expanded → semi-expanded or flipped (even odds when both are allowed); semi-expanded → collapsed; collapsed → expanded; flipped → expanded. Small tiles never change |

### 1.8 Indeterminate progress

Five dots cross the screen.

| Rule              | Value                                                                                           |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| Dots              | 5 squares, 4 × 4, in the foreground color (the accent by default); the track is padded 12,0     |
| Loop              | 4400, forever                                                                                   |
| Each dot, X       | 0% of the width at 0; 33% at 500 (`exp-out 1`); 66% at 2000 (linear); 100% at 2500 (`exp-in 1`) |
| Each dot, opacity | 1 from its start, 0 at 2500, with no fade                                                       |
| Stagger           | the dots start at 0, 200, 400, 600 and 800                                                      |
| Show, hide        | fades in over 250; fades out over 750                                                           |

### 1.9 Other controls

| Control                   | Motion                                                                                                                                                                                                                                                                           |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toggle switch             | the thumb and the track's fill move 0 ↔ 69 along X in 50 each way, linear; the thumb follows the finger while it drags; disabled at opacity 0.3                                                                                                                                  |
| List picker, in place     | the height and the items move over 200, `exp-in-out 4`; it opens in place when it has 5 items or fewer, and as a full page otherwise                                                                                                                                             |
| List picker, full page    | the header and items start turned -90 about a horizontal axis. Open: -45 → 0, 350, `exp-out 5`. Close: 0 → 90, 250, `exp-in 5`. Stagger 30 × index (the header is 0, the first item 1)                                                                                           |
| Context menu, page behind | an image of the page scales 1 → 0.94 about its center over 420, `exp-in-out 2`; an optional dimming layer fades 0 → 0.3 on the same timing                                                                                                                                       |
| Context menu, opening     | the outer panel scales across 0 → 1 over 0–300 (linear); the inner sheet scales down 0 at 300 → 1 at 420 (linear); the edge lines appear at 410. Closing is instant                                                                                                              |
| Date and time picker page | open: -50 → 0 about a horizontal axis, 200, linear. Close: → 90, 200, `exp-in 2`                                                                                                                                                                                                 |
| Looping selector          | snaps to an item in 500, `exp-in-out 2`; follows a drag in 100, `exp-out 2`; a drag starts after 12; items fade between states over 200; unselected items' content is at opacity 0.6                                                                                             |
| Flick physics             | speed decays as `v = v0 * 0.2^t` (friction 0.2); it stops below 80 per second and is capped at 4000 per second; `t_stop = ln(80 / abs(v0)) / ln(0.2)`; distance `= v0 (0.2^t - 1) / ln 0.2`; played as an exponential ease-in with exponent `t_stop * ln 0.2`, which is negative |
| Message box               | arrives on the swivel in, going back; leaves on the swivel out, going back (1.1)                                                                                                                                                                                                 |
| Expander items            | stagger 35 × `i`; each moves Y -150 → 0 by 225 + 35`i` and holds to 250 + 35`i`; opacity 0 until 75 + 35`i`, 1 at 250 + 35`i`; `quad-out` on every keyframe                                                                                                                      |
| Long list jump list       | the screen is dimmed by the page's background color at alpha `A0` (63%). Each group tile turns in from -60 → 0 about a horizontal axis in 85 when it opens, and 0 → 90 in 125 when it closes; `quad-out`; no stagger                                                             |

---

## 2 Easing

Every curve is built from an ease-in core, `core(t)`, and a direction:

| Direction   | Formula                                                                 |
| ----------- | ----------------------------------------------------------------------- |
| Ease-in     | `f(t) = core(t)`                                                        |
| Ease-out    | `f(t) = 1 - core(1 - t)`                                                |
| Ease-in-out | `t < 0.5: 0.5 * core(2t)`; otherwise `0.5 * (1 - core(2(1 - t))) + 0.5` |

A curve given without a direction is an ease-out.

| Curve       | `core(t)`                                                                 | Parameter when none is given |
| ----------- | ------------------------------------------------------------------------- | ---------------------------- |
| Exponential | `(e^(a t) - 1) / (e^a - 1)`, where `a` is the exponent; `t` when `a` is 0 | exponent 2                   |
| Power       | `t^p`, where `p = max(0, power)`                                          | power 2                      |
| Back        | `t^3 - t * amp * sin(pi t)`, where `amp = max(0, amplitude)`              | amplitude 1                  |
| Quadratic   | `t^2`                                                                     | -                            |
| Cubic       | `t^3`                                                                     | -                            |
| Quartic     | `t^4`                                                                     | -                            |
| Quintic     | `t^5`                                                                     | -                            |
| Sine        | `1 - sin(pi/2 * (1 - t))`                                                 | -                            |
| Circle      | `1 - sqrt(1 - t^2)`                                                       | -                            |

Closed forms: `exp-out 6` is `1 - (e^(6(1-t)) - 1) / (e^6 - 1)`; `exp-in 6` is `(e^(6t) - 1) / (e^6 - 1)`. `quartic-out` is `1 - (1-t)^4`. An exponent of 1 is nearly linear.

The curves overlake uses are tokens in `src/tokens/easings.css`, as `linear()` approximations. Script that drives its own animation computes the exponential curves exactly, from `src/easing.ts`.

| Token                         | Curve          | Used for                                                  |
| ----------------------------- | -------------- | --------------------------------------------------------- |
| `--ease-enter`                | `exp-out 6`    | turnstile, slide and swivel arrivals                      |
| `--ease-exit`                 | `exp-in 6`     | turnstile and swivel departures                           |
| `--ease-out-exponential-5`    | `exp-out 5`    | panorama flick, snap and entrance; slide-in               |
| `--ease-in-exponential-5`     | `exp-in 5`     | full-page list picker closing                             |
| `--ease-in-out-exponential-4` | `exp-in-out 4` | list picker opening in place                              |
| `--ease-in-out-exponential-2` | `exp-in-out 2` | context menu's page behind                                |
| `--ease-out-exponential-1`    | `exp-out 1`    | progress dots arriving; rotate in                         |
| `--ease-in-exponential-1`     | `exp-in 1`     | progress dots leaving; rotate out; full-screen swivel out |
| `--ease-in-exponential-15`    | `exp-in 15`    | swivel out, going forward                                 |
| `--ease-out-quadratic`        | `quad-out`     | expander items; jump list tiles                           |
| `--ease-out-cubic`            | `cubic-out`    | live tile state changes                                   |
| `--ease-out-quartic`          | `quartic-out`  | pivot content and headers                                 |
| `--ease-out-sine`             | `sine-out`     | rotate's fade                                             |

---

## 3 Type

A weight goes with each size: `--font-weight-<size>` for plain type and `--font-strong-<size>` for type that stands out, from 440 and 645 at `small` to 100 and 185 at `huge`. Text is 400 and a page title 200. `--font-family` sets the typeface.

Spacing belongs to the font. Tracking adjustment is banned: [`letter-spacing` is never set](style-guide.md#tracking-is-banned), at any size or to any value.

The ramp, as `--font-size-*`:

| Size              | Reference pixels | Points |
| ----------------- | ---------------- | ------ |
| small             | 18.667           | 14     |
| normal            | 20               | 15     |
| medium            | 22.667           | 17     |
| medium-large      | 25.333           | 19     |
| large             | 32               | 24     |
| extra-large       | 42.667           | 32     |
| extra-extra-large | 72               | 54     |
| huge              | 186.667          | 140    |

Reference pixels are points × 4/3 on every row. No text is smaller than 15 points (20 reference pixels).

Text styles. Each starts from normal weight, normal size, the foreground color and a margin of 12,0:

| Style        | Weight    | Size                  | Color               |
| ------------ | --------- | --------------------- | ------------------- |
| Normal       | normal    | normal, 20            | foreground          |
| Subtle       | normal    | 20                    | subtle              |
| Title 1      | semilight | extra-extra-large, 72 | foreground          |
| Title 2      | semilight | large, 32             | foreground          |
| Title 3      | semilight | medium, 22.667        | foreground          |
| Small        | normal    | small, 18.667         | subtle              |
| Large        | semilight | large, 32             | foreground          |
| Extra large  | semilight | extra-large, 42.667   | foreground          |
| Group header | semilight | large, 32             | subtle              |
| Contrast     | semibold  | 20                    | contrast foreground |
| Accent       | semibold  | 20                    | accent              |
| Huge         | light     | huge, 186.667         | foreground          |

Type in the larger controls:

| Element                 | Type and spacing                                                                                                  |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Panorama title          | light, 187, margin 10,-76,0,9                                                                                     |
| Panorama section header | semilight, 72, margin 10,-2,0,26; the section's margin is 12,0,0,0                                                |
| Application title       | semibold, 20, uppercase; margin 24,17,0,-7 over a pivot                                                           |
| Pivot header            | semilight, 72, padding 21,0,1,0                                                                                   |
| Pivot item content      | margin 12,28,12,0                                                                                                 |
| Context menu item       | semilight, large 32, padding 25,10,0,10                                                                           |
| Toggle switch           | header: normal 20, subtle. Value: light, large 32                                                                 |
| List picker             | item: medium-large 25.333; header: normal 20, subtle; full-page item: light 43; full-page title: semibold, medium |
| Date and time picker    | page title: semibold, medium, margin 24,16,24,24; wheel number: semibold 54; wheel label: normal 20, subtle       |
| Message box             | title: semibold 20; caption: semibold, large 32; message: semilight, medium 22.667                                |
| Jump list               | letter tile: semibold 48 in a 99 × 99 tile; group header: semilight 48 in a 62 × 62 accent square                 |

---

## 4 Layout metrics

| Metric                                    | Value                                                                                                                                                                |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Horizontal margin                         | 12,0                                                                                                                                                                 |
| Vertical margin                           | 0,12                                                                                                                                                                 |
| Margin                                    | 12                                                                                                                                                                   |
| Touch target overhang                     | 12                                                                                                                                                                   |
| Large touch target overhang               | 12,20                                                                                                                                                                |
| Text box inner margin                     | 1,2                                                                                                                                                                  |
| Password box inner margin                 | 3,2                                                                                                                                                                  |
| Border thickness                          | 3 (`--stroke`)                                                                                                                                                       |
| Stroke thickness                          | 3 (`--stroke`)                                                                                                                                                       |
| Ideal touch target                        | 9 mm square, which has the lowest average error rate, 1.6%. 9 mm is roughly 90 device pixels at 262 dpi; overlake holds it at 72 reference pixels (`--touch-target`) |
| Smallest touch target                     | 7 mm, only where the target is at least 15 mm wide or seldom used                                                                                                    |
| Smallest visible size of a touchable item | 4.2 mm                                                                                                                                                               |
| Least space between touchable items       | 2 mm                                                                                                                                                                 |
| Status bar                                | 32 high in portrait, 72 wide in landscape, opaque                                                                                                                    |
| Application bar                           | 72 high in portrait, 72 wide in landscape, fixed; opacity 0, 0.5 or 1                                                                                                |
| Application bar icon                      | 48 × 48, white on transparent; the glyph sits in a centered 26 × 26; the bar draws the circle                                                                        |
| Application bar contents                  | at most 4 icon buttons; at most 5 menu items, so the menu never scrolls; menu items 14 to 20 characters                                                              |
| Toast                                     | an opaque bar in the accent color at the top, a small application icon on the left, a bold title and a normal subtitle; shown for 10 s                               |
| Scroll indicators                         | fade out 1 s after the gesture ends                                                                                                                                  |
| Status bar extra indicators               | slide in on a double tap for about 8 s                                                                                                                               |
| Start tile                                | 173 × 173 (`--tile-size`)                                                                                                                                            |
| Wide tile                                 | 358 × 173: two tiles and the gutter between them                                                                                                                     |
| Tile gutter                               | 12 (`--tile-gap`)                                                                                                                                                    |
| Panorama item                             | 432 wide, with 48 of the next showing, at 480                                                                                                                        |
| Panorama background image                 | 480 × 800 to 1024 × 800; at most about 5 sections; portrait only                                                                                                     |
| Page content margin                       | 12,0,12,0                                                                                                                                                            |
| Page title margin                         | 12,17,0,28                                                                                                                                                           |
| Reference screen                          | 480 × 800; a layout measures against `min(width, 480)` and `min(height, 800)`                                                                                        |

---

## 5 Color

The plain dark and light themes. [style-guide.md](style-guide.md) describes how overlake's skies replace them.

| Role                                       | Dark        | Light       |
| ------------------------------------------ | ----------- | ----------- |
| Background                                 | `#000000`   | `#FFFFFF`   |
| Foreground                                 | `#FFFFFF`   | `#000000DE` |
| Chrome                                     | `#1F1F1F`   | `#DDDDDD`   |
| Contrast background                        | `#FFFFFF`   | `#000000DE` |
| Contrast foreground                        | `#000000`   | `#FFFFFF`   |
| Disabled                                   | `#FFFFFF66` | `#0000004D` |
| Subtle                                     | `#FFFFFF99` | `#00000066` |
| Semitransparent                            | `#000000AA` | `#FFFFFFAA` |
| Border                                     | `#FFFFFFBF` | `#00000099` |
| Inactive                                   | `#FFFFFF33` | `#00000033` |
| Inverse inactive                           | `#CCCCCC`   | `#E5E5E5`   |
| Inverse background                         | `#FFFFFF`   | `#DDDDDD`   |
| Text box                                   | `#FFFFFFBF` | `#00000026` |
| Text box text                              | `#000000`   | `#000000DE` |
| Text box, editing                          | `#FFFFFF`   | `#00000000` |
| Text box border, editing                   | `#FFFFFF`   | `#000000DE` |
| Text box, read-only                        | `#00000077` | `#0000002E` |
| Text caret                                 | `#000000`   | `#000000DE` |
| Check box and radio button                 | `#000000`   | `#FFFFFFBF` |
| Check box and radio button, disabled       | `#FFFFFF66` | `#00000000` |
| Check mark and radio dot                   | `#FFFFFF`   | `#000000DE` |
| Check mark and radio dot, disabled         | `#00000066` | `#0000004D` |
| Check box and radio button border          | `#FFFFFF`   | `#000000`   |
| Check box and radio button, pressed        | `#FFFFFF`   | `#00000000` |
| Check box and radio button border, pressed | `#FFFFFF`   | `#000000DE` |
| Text, low contrast                         | `#FFFFFF73` | `#00000040` |
| Text, mid contrast                         | `#FFFFFF99` | `#00000073` |
| Text, high contrast                        | `#FFFFFF`   | `#000000DE` |
| Dark theme opacity / light theme opacity   | 1 / 0       | 0 / 1       |

The accent colors:

| Accent         | Hex       | RGB          |
| -------------- | --------- | ------------ |
| blue (default) | `#1BA1E2` | 27, 161, 226 |
| brown          | `#A05000` |              |
| green          | `#339933` |              |
| lime           | `#A2C139` |              |
| magenta        | `#D80073` |              |
| orange         | `#F09609` |              |
| pink           | `#E671B8` |              |
| purple         | `#A200FF` |              |
| red            | `#E51400` |              |
| teal           | `#00ABA9` |              |

A carrier or maker may add one accent of its own, such as `#1080DD`, `#F7610A`, `#31AFE1` or `#4B4B4B`. An earlier shade of the set had magenta at `#FF0097` and lime at `#8CBF26`; overlake uses the later values above.

A context menu is opaque white with a black border on the dark theme, and opaque black with a white border on the light theme. Its text is in the background color.

---

## 6 Controls

| Control                   | Spec                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toggle switch             | Hit area 136 × 95. Track 89 × 34: a 3 outline in the foreground color, a 4 gap in the background color, and an accent fill under a 77 × 20 cover in the background color, which slides away when on. Thumb 28 × 38, taller than the track, in the foreground color, with 4 side borders in the background color and a margin of -4,0. Travel 69. Outer margin 12,5,36,42. Disabled: opacity 0.3, and the fill and thumb take the foreground color                                                                                           |
| List picker               | Background and border in the text box color, border 3, margin 12 (the touch overhang), rows at least 46 high, item padding 8,10. Open: background and border take the editing text box colors; the selected item's text is the accent. Disabled: transparent background, border and text in the disabled color. Header above, margin 0,0,0,8. More than 5 items opens a full page on the chrome color, with tilting items, list margin 24,12,0,0. The full page has done and cancel buttons, with check and cancel icons, hidden by default |
| Context menu              | Padding 0,18,0,28; item padding 25,10,0,10; disabled items at opacity 0.5; separators 3 high with margin 20,4; edge lines 2 high at top and bottom; colors as in section 5; the page behind shrinks to 0.94; opened by pressing and holding                                                                                                                                                                                                                                                                                                 |
| Message box               | Docked to the top, full width (480), on the chrome color, covering the status bar. Text margins 24 left and right (title 24,16,24,-6; caption 24,8,24,0; message 24,11,24,0). Two buttons of equal width at the bottom, margins 12,0,0,12 and 0,0,12,12. Text left-aligned. Buttons tilt                                                                                                                                                                                                                                                    |
| Date and time picker page | A full page on the chrome color, with 32 left for the status bar. Three looping selectors 148 wide; items 148 × 148 with a margin of 6 and a 2 border in the inactive color. The selected item is filled with the accent                                                                                                                                                                                                                                                                                                                    |
| Indeterminate progress    | See 1.8. Padding 12,0; takes no input                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Live tile                 | See 1.7                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Push button               | Transparent fill, 3 border in the foreground color, square corners, semibold 25.333 text, padding 10,3,10,5, 12 of invisible touch overhang. Pressed: it inverts, the fill taking the foreground color and the text the background color. Disabled: border and text in the disabled color                                                                                                                                                                                                                                                   |
| Text box                  | Filled with the text box color, with a 3 border of the same color. Editing: the editing background and border. Text in the text box text color                                                                                                                                                                                                                                                                                                                                                                                              |
| Check box, radio button   | A 32 box or circle with a 3 border, 12 of overhang. The check mark or dot is in the check mark color; pressed, the box fills with the pressed color                                                                                                                                                                                                                                                                                                                                                                                         |
| Slider                    | A 12 track: the accent fills it up to the value, over the foreground at 20%. The thumb is a plain 12 × 24 block, not a knob                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Progress bar              | 4 high: the accent over the accent at 20%                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Casing                    | Page, pivot and panorama titles are lowercase. The application title above a page title is small, semibold and uppercase. Pivot headers, application bar labels, menu items and buttons are lowercase. Text is aligned left                                                                                                                                                                                                                                                                                                                 |

How the controls are used:

| Control         | Use                                                                                                                                                                                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button          | Rectangular. A label of one or two words, usually a verb. Show one or two at a time. States: normal, disabled, pressed                                                                                                                                                                      |
| Check box       | States: rest, pressed and disabled, each checked and unchecked. The label keeps to one or two lines. No indeterminate state. Keyboard focus shows as an accent outline                                                                                                                      |
| Radio buttons   | Two to seven choices; more than that is a list. Labels at least 12 tall                                                                                                                                                                                                                     |
| Slider          | A straight track and a thumb that slides along it. The thumb keeps its size. Fewer than four positions should be radio buttons. Disabling a slider disables its labels                                                                                                                      |
| Text box        | A fixed-height rectangle of editable text. Disabling it disables its labels, instructions and buttons                                                                                                                                                                                       |
| Password box    | Shows each character for a moment, then a bullet                                                                                                                                                                                                                                            |
| Progress bar    | Labeled with an -ing verb while it moves and a past participle once stopped. Progress that matters sits at the top of the screen                                                                                                                                                            |
| Application bar | See section 4. No back, home or close buttons inside an application, and no floating buttons                                                                                                                                                                                                |
| Panorama        | Wraps from last to first. Its application bar stays minimized. No pivot, and nothing else that scrolls or pans sideways, inside it. The title moves slower than the content and slower than the background. Section titles are plain text. The background is dark, soft and low in contrast |
| Pivot           | Pans and flicks sideways                                                                                                                                                                                                                                                                    |
| Settings pages  | Changes apply at once, with no confirmation. No more than two pages                                                                                                                                                                                                                         |
| Tiles           | Small, medium and wide; medium and wide are the same height. No gradients, bevels, shadows, rounded corners, three-dimensional type, or black or white backgrounds. The foreground icon is white. A count uses the system typeface and the accent                                           |

---

## 7 Principles and voice

These are the ideas the numbers above serve.

**The content is the interface.** A screen is undecorated: no title bars, cards, borders, shadows or ornament. Empty space is used freely, because it makes things clear. Hierarchy comes from the size, weight and color of type, not from rules or boxes. Graphics are used sparingly, and nothing is there only to decorate.

**Clean, light, open and fast.** Screens are uncluttered and respond at once. Controls have room around them. Labels are short. Typing is kept to a minimum: a form asks for as little as it can.

**Motion carries meaning.** Every animation says something about where you went or what happened, then gets out of the way. Things arriving decelerate to a gentle stop; things leaving accelerate away; larger moves across the screen can ease at both ends. All animation belongs to one system, and none stands out from the rest. Motion happens in two and a half dimensions: flat planes turning in space, not full three-dimensional scenes. Something that expands pushes the page below it down, visibly. Tilt is the main response to touch, and it makes plain what can be pressed and what is static.

**Type does the work.** Type is the information and the decoration at once. Large type is light, small type is regular or semibold, and the contrast between them is the layout.

**Honest to the screen.** An interface is made of pixels, so it does not imitate materials: no shading, gloss or texture standing in for real objects.

**Only what is necessary.** Show the user what they need and nothing more. Use as few controls as possible, each clearly labeled.

**One way to do each thing.** Interaction is the same within an application and across applications.

**Your own colors, our shapes.** An application brings its own color scheme and good visual material, within the same clean forms. The default is the dark theme with the blue accent; there are two backgrounds, dark and light, and a set of accents. Loud colors are used sparingly. When in doubt, use neutral or single-hue tones, in quiet combinations with high contrast.

**Information comes to the user.** New information appears without being asked for, through live tiles and notifications.

Rules for words:

| Rule                                                                                              |
| ------------------------------------------------------------------------------------------------- |
| Button labels are at most two words, short, and usually a verb                                    |
| Application bar hints are one short word, not a full description: "flip", not "flip horizontally" |
| No text is smaller than 15 points; hierarchy comes from size, color and weight, never borders     |
| Graphics are sparing; content and type carry the visual appeal; nothing is purely decorative      |
| Labels are written lowercase: "done", "cancel"                                                    |
| Headers are lowercase; the application title is uppercase                                         |
