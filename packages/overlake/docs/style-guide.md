# overlake style guide

This is the guide overlake follows. overlake is inspired by, and is a
functional extension of principles set forth by, the Metro design language of
the early 2010s. This guide states those principles as overlake's own, for a
browser, and says where overlake departs from Metro on the phone, and why.
Every duration, curve and dimension overlake holds to is in
[principles.md](principles.md).

## What Metro is

Metro asks for clean, uncluttered screens that work quickly, ask for as
little typing as they can, and bring new information up on their own. It is
commonly summed up in five phrases: clean, light, open and fast; alive in
motion; celebrate typography; content, not chrome; authentically digital.

overlake holds to six principles:

| Principle         | What it means here                                                                                                                |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Be modern**     | The content is the interface. No title bars, cards, borders, shadows or dividers. Empty space is used freely.                     |
| **Be clean**      | Controls and content have room around them. Everything pressable is at least 72 reference pixels tall. Labels are a word or two.  |
| **Be in motion**  | Motion is light, and says where you went: deeper is a turnstile, sideways is a pivot. It is never decoration.                     |
| **Be simple**     | Show only what is needed. Four application bar buttons. Five menu items. Five list picker items. A message box asks one question. |
| **Be consistent** | Interaction works the same way everywhere. One way to do each thing. There is one dialog, one menu and one kind of tab.           |
| **Be authentic**  | An application brings its own color. The accent and its chord are yours to choose. The shapes are not.                            |

It is always obvious what can be pressed and what is static. Pressable things
invert or tilt the moment they are touched; static text never does.

Forms ask for as little data entry as they can.

In practice:

- The ground is black. Text is white. One accent color marks what is live or
  chosen.
- Corners are square. The only circles are application bar buttons and count
  badges.
- Hierarchy comes from the size and weight of type, never from rules or
  boxes.
- Titles, headers and button labels are lowercase. The application's name,
  above a page title, is uppercase and small.
- Content is aligned to the left edge and allowed to run off the right. A
  pivot header or a panorama title cut off by the screen is correct: it tells
  you there is more that way.
- Nothing responds to hover. Controls respond to being pressed, by inverting
  or by tilting.

## Words

overlake is specific about wording, and the components assume you follow it.

- **Buttons** never have more than two words. The text is short, and usually
  a verb. Show one or two buttons at a time.
- **Application bar hints** are one short word: "flip", not "flip
  horizontally".
- **Application bar menu items** run to 14 to 20 characters at most, and
  there are never more than five.
- **Progress** in motion is labeled with an -ing verb: connecting,
  downloading, sending. Progress that has stopped is labeled with a past
  participle: paused, canceled, download failed.
- **Radio buttons** offer between two and seven choices. Past that, use a
  list. A slider with fewer than four positions should be radio buttons.
- **Check boxes** keep to one or two lines of text.
- **Toasts** have a bold title and a plain subtitle; anything longer is cut
  off. They are for things that ask for action, used sparingly.
- A disabled control disables its label too.

## The reference pixel

overlake measures in reference pixels, on a 480 × 800 reference screen. The
library keeps the reference pixel as a unit:

```css
--rpx: 0.05rem;
```

Normal body text is 20 reference pixels, so `calc(20 * var(--rpx))` is 1rem:
body text lands on the reader's own font size, and everything else keeps its
proportion to it.
A 480-unit column is 24rem wide. Strokes are the exception. `--stroke` is three
reference pixels, rounded to a whole device pixel and never thinner than two.

| Token              | Reference pixels | Use                                                 |
| ------------------ | ---------------- | --------------------------------------------------- |
| `--space-1`        | 12               | the base margin; tile gutter                        |
| `--space-2`        | 24               | page margin                                         |
| `--touch-target`   | 72               | least height of anything pressable; application bar |
| `--control-height` | 48               | text boxes, buttons, list picker rows               |
| `--tile-size`      | 173              | a medium tile                                       |
| `--tile-gap`       | 12               | between tiles                                       |

## Type

The default typeface is Brahmin, in eight weights. It is a default, not a
requirement: `--font-family` and the four weight tokens below change the
typeface everywhere, and the README shows how. overlake uses four weights,
and maps them onto Brahmin like this:

| Weight    | Token                     | Brahmin weight |
| --------- | ------------------------- | -------------- |
| Light     | `--font-weight-light`     | 200            |
| SemiLight | `--font-weight-semilight` | 300            |
| Normal    | `--font-weight-normal`    | 400            |
| SemiBold  | `--font-weight-semibold`  | 600            |

The sizes are tokens, as `--font-size-*`:

| Token               | Size    | Where it is used                                     |
| ------------------- | ------- | ---------------------------------------------------- |
| `small`             | 18.667  | fine print, validation messages                      |
| `normal`            | 20      | body text; second lines; control headers             |
| `medium`            | 22.667  | message box text, links                              |
| `medium-large`      | 25.333  | buttons, text boxes, check box labels                |
| `large`             | 32      | toggle switch values, menu items, group headers      |
| `extra-large`       | 42.667  | the first line of a list row                         |
| `extra-extra-large` | 72      | page titles, pivot headers, panorama section headers |
| `huge`              | 186.667 | panorama titles                                      |

Large sizes are light; small sizes are regular or semibold. A page title is 72
and light. A list row's name is 42.667 and semilight, with a 20-pixel line in
the subtle color under it. Reach for `TextBlock`, `PageHeader` and `ListRow`
before setting type by hand.

Never letter-space capitals. Brahmin has Adaptive Caps: where capitals stand
together it swaps in capitals drawn and spaced for that, through rules in its
`liga` feature. Browsers apply it on their own, but they switch ligature
features off on any text with `letter-spacing` set, and the capitals go back
to the ones meant for starting a word. The application name over a page title
is the place it shows most.

## Color

The palette is built on the reasoning of
[Sound & Vision](http://jeremybanka.com/sound-and-vision), which treats color
the way music treats pitch.

- **Hue is pitch.** Twelve hues sit a semitone apart on the Colorclock: flava,
  orange, red, pink, magenta, violet, indigo, blue, cyan, teal, green, lime.
- **Darkness is octave.** Each hue steps through 10, 20, 30, 40, 60, 80 and K.
- **Loudness is volume.** Each of those comes loud, drab (half) or muted
  (a quarter).

Every one is a token: `--chroma-cyan` is the hue at its truest, and
`--chroma-cyan-muted-80` is one of its 21 variations. The values were sampled
from the essay's own figures. `pnpm tokens` regenerates them.

A page uses the essay's **bold** mode: a black ground, one loud color in the
middle of the darkness scale, and quiet support. The support comes from a
**trine**, the three hues four steps apart, which is the essay's augmented
chord:

| Role   | Hue              | How it is used                                                |
| ------ | ---------------- | ------------------------------------------------------------- |
| accent | the hue you pick | at its truest, for tiles, fills and selection                 |
| ink    | accent + 4       | muted to K and mixed into black, for the ground and its tints |
| paper  | accent + 8       | muted to 10, 40 and 60, for the softer text colors            |

So with a cyan accent the black is very slightly yellow and the grey text is
very slightly magenta. Nobody will name those colors, but the page holds
together because they are a chord. This is the "inky" black: it is never
`#000` across the whole page, except behind controls (`--bg-shade-*`), which
stay pure black as they did on the phone's OLED screens.

Set the accent on any element with `data-accent="magenta"`. Everything inside
takes that hue's whole chord. `StartTile`, `LiveTile` and `ContactAvatar` take
a `hue` prop that does this for one tile. Yellow, orange and lime are light
enough that text on them (`--color-on-accent`) turns black. Inside a fixed
palette (below) neither does anything.

The essay's rule that neighboring colors sit at least 10K apart is why the
three soft text colors are 10, 40 and 60 rather than three adjacent steps.

overlake reaches the same place from the other side: loud color is used
sparingly, and where no color has been chosen, the tones are neutral. The
Colorclock's own default is a dark ground with a cyan accent, but a page that
names no palette is a clear sky.

Semantic colors are fixed hues, not part of the chord: red for error, orange
for warning, green for success.

### Fixed palettes

The default is a clear sky (below), and `data-palette="colorclock"` brings
the Colorclock back. `data-palette` on any element can also name one of eight
fixed palettes: two from the phone
(`metro-blue`, `metro-green`: its black page with its blue and green accents), and
the six themes Andrew Kim drew on the "New palette" slide of his 2012 brand
concept (`kim-grey`, `kim-charcoal`, `kim-orange`, `kim-lime`, `kim-cyan`,
`kim-navy`).

Kim's slide does three things the phone did not. Two of his six have no hue
at all. The ink turns black on the two light ones, page and tiles both. And in
every one the only full color on the screen is the photographs. So a palette
here is a whole screen, not an accent: it sets the page, the ink, the tiles
and the ink on the tiles, and it switches off the per-tile `hue`, because a
Start screen in one of these is one color.

His deck gives no values; these were sampled from the slide. What he did not
draw, this library had to decide:

- **Text in the tile color.** Links, focus outlines and accent text use the
  tile color only if it reads on the page at 4.5 to 1. Lime on grey and navy
  on black do not, so the same hue is darkened to `#405300` or lightened to
  `#5a74ae`. Where the tiles are grey, accent text is simply the ink.
- **Controls.** The "on" part of a switch, slider or progress bar is the tile
  color, as on the phone, or the ink where the tiles are grey.
- **Chrome and soft text.** The ink laid over the page at the phone's own
  opacities: 12, 20 and 30 percent for chrome, 60 percent for subtle text, 40
  for disabled.
- **Text boxes.** The phone's: 75 percent white on a dark page, 15 percent
  black on a light one, black text either way. While one is edited it turns
  the page's own hue just short of white, where the phone turned it white.
- **White on pale cyan.** He drew `kim-cyan` with white ink on its tiles,
  about 1.6 to 1. It is kept as he drew it.

### Principles

Four rules hold for every color on the page, and the token generator
refuses to write a palette that breaks one:

1. **Contrast is sufficient.** Body text at 7 to 1 on the page; every other
   text at 4.5 to 1 on whatever it sits on; tiles and controls at 3 to 1 from
   the page. Only disabled text is exempt.
2. **No blue at night.** A night palette has no color on the blue side of
   Oklab's blue-yellow axis, not even its white. Night is lit the way a room
   is lit at night: red, amber, olive and warm grey.
3. **No white backgrounds.** Nothing a page draws on is lighter than 0.93 in
   Oklab lightness. White is for text.
4. **Quiet surfaces are mildly distinct.** The washes behind content, and the
   dots of a dithered backdrop, stand 1.15, 1.3 and 1.5 to 1 from the page in
   every palette: there to be seen, never loud enough to compete with text.

The Colorclock and the Metro and Kim palettes predate these, and some of their
defining colors break the first: white on Metro's blue, or indigo on black.
The generator reports those rather than refusing them, until each is settled.

### Skies

The fixed palettes also include the sky: one for each of six weather
conditions (clear, partly cloudy, cloudy, rain, snow, smog) at dawn, by day,
at dusk and by night. Light follows the sun, so dawn and day are light pages
and dusk and night dark ones. The weather sets the hue and how much of it
there is: a clear sky is apricot, then blue, then ember under violet, then
the deep red of an observatory; cloud takes color away until overcast is
nearly grey; rain is wet slate, and olive by night; snow is the brightest by
day and keeps the night a warm grey; smog turns everything warm and brown,
and lights its nights with sodium.

None of it is a picture of weather. The page holds only a cast of the sky,
little enough that it reads as paper or as dark until it sits beside another,
and the tiles carry the color, as an accent does. One sky fades into the next
over 1.6 seconds, because the light outside does not switch.

A page that names no palette is a clear sky: by day, or by night when the
system is dark. An application that knows the weather and the hour names the
sky for them.

An image that sits under text, as a panorama's does, has to suit the page it
is on. The library cannot repaint a photograph, so that choice stays with the
application.

## Motion

Motion is where Metro's character lives, so overlake holds every curve
exactly.

overlake's curves are exponential eases. They are not cubic Béziers and cannot
be written as one. The library computes each from its definition and emits it
as a CSS `linear()` function, accurate to 0.15% of the range:

```
in(t)  = (e^(a·t) − 1) / (e^a − 1)        exponent a
out(t) = 1 − in(1 − t)
```

| Token                                                 | Curve                      | Used for                             |
| ----------------------------------------------------- | -------------------------- | ------------------------------------ |
| `--ease-enter`                                        | exponential ease-out, 6    | anything arriving: 350ms             |
| `--ease-exit`                                         | exponential ease-in, 6     | anything leaving: 250ms              |
| `--ease-out-exponential-5`                            | exponential ease-out, 5    | panorama flick and entrance: 800ms   |
| `--ease-in-out-exponential-4`                         | exponential ease-in-out, 4 | list picker: 200ms                   |
| `--ease-in-out-exponential-2`                         | exponential ease-in-out, 2 | the dim behind a context menu: 420ms |
| `--ease-out-exponential-1`, `--ease-in-exponential-1` | exponent 1                 | progress dots                        |
| `--ease-out-quartic`                                  | quartic ease-out           | pivot: 500ms header, 250ms content   |
| `--ease-out-cubic`                                    | cubic ease-out             | live tiles: 850ms                    |
| `--ease-out-quadratic`                                | quadratic ease-out         | expander items                       |

overlake has three kinds of easing:

| Kind        | What it is for                                                          | Token                        |
| ----------- | ----------------------------------------------------------------------- | ---------------------------- |
| Logarithmic | entering the screen, sliding to an easy stop                            | `--ease-enter`               |
| Exponential | leaving: it builds tension, then flies the object off quickly           | `--ease-exit`                |
| S-curve     | larger moves across the screen, where logarithmic would feel too abrupt | the `--ease-in-out-*` curves |

The limits: motion serves a purpose and gets out of the way quickly. No
animation stands out from the rest. Animation is two and a half dimensions,
not three, with no textures, lighting or extrusion. And when something grows,
it expands the page downward as it animates, which is why the list picker
pushes the page rather than covering it.

The rule that covers most cases: **things arrive in 350ms decelerating hard,
and leave in 250ms accelerating hard**, and the thing leaving finishes before
the thing arriving starts.

The named motions:

- **Turnstile.** A page hinges on its left edge like a revolving door. Going
  forward, the old page swings from 0 to 50 degrees and the new one arrives
  from −80. Going back, the angles swap. `TurnstileView`.
- **Feathered turnstile.** The same, but the page does not swing as one
  sheet. Its parts do, each following the one before it: the title, then
  every row of the list. Going forward they leave 50ms apart and arrive 40ms
  apart; going back, 40ms and 50ms. Each part hinges a fifth of its own width
  to its left, all of them share a vanishing point at the middle of the
  screen, and only the parts on screen take a turn, so a long list costs no
  more time than the rows you can see. Going forward, the part you pressed
  is the last to leave. The new page waits for the last part of the old one. `TurnstileView` with `feather`, around `FeatherGroup`s;
  `TileGrid` for Start.
- **Pivot.** A wheel of views. Drag it and the item follows the finger while
  the headers creep along with it; let go past a third of the width, or
  flick, and it turns. The old item leaves in 250ms with no easing and the
  new one arrives from the other side in 250ms on a quartic ease-out. The header
  strip takes 500ms to bring the selected header to the left, then sends the
  old one round to the far end. Past the last item is the first again, in
  both directions. Pressing a header always turns forward. `PivotView`.
- **Swivel.** A dialog tips in around its horizontal centerline from 45
  degrees, and tips out to 60 the other way. `MessageBox`.
- **Tilt.** A pressed tile or button leans away from the finger, up to 0.3
  radians, and sinks 25 pixels. It tilts at once and returns over 100ms after
  a 200ms wait. Spread `tilt` onto any button.
- **Parallax.** A panorama's sections, backdrop and title pan at three speeds.

The angles in this guide and in the motion tokens turn the opposite way to
CSS's `rotateX()` and `rotateY()` on both axes, so the stylesheets and scripts
negate each angle where they apply it.

Under `prefers-reduced-motion` the turns, slides and flips collapse to a
millisecond. Nothing is hidden; it just arrives.

## Components in one line each

- **Tiles** are doors. They are always buttons, always square or double-wide,
  always solid accent.
- **Live tiles** move by themselves, one at a time, never in unison.
- **Pivot** is for several views of the same thing. **Panorama** is for a
  place you wander around in. **Turnstile** is for going deeper.
- **The application bar** holds at most four icons. Anything else goes in its
  menu, or does not belong on this page.
- **A message box** is a band across the top of the screen, never a card in
  the middle of it.
- **A list picker** opens in place and pushes the page down. Nothing floats
  except the context menu, and that is opaque white.
- **Progress** of unknown length is five dots crossing the top of the page,
  not a spinner.
- **Chrome is not text.** Anything you press, drag or hold, and the marks and
  headers that label it, cannot be selected: a press should tilt the control,
  not highlight its caption. Text you read can be.

## Where this departs from the phone

| The phone                                                    | Here                                                                     | Why                                            |
| ------------------------------------------------------------ | ------------------------------------------------------------------------ | ---------------------------------------------- |
| its own typeface                                             | Brahmin                                                                  | the brief                                      |
| `#000` ground, grey chrome `#1F1F1F`                         | black and chrome tinted by the ink hue                                   | Sound & Vision                                 |
| Ten standard accent colors                                   | twelve Colorclock hues                                                   | Sound & Vision                                 |
| Wide tile 356 across                                         | 358, two tiles and a gutter                                              | it lines up with the grid; the phone's did not |
| Flicking a panorama settles on the 800ms curve               | the browser's own scroll snapping; the arrow keys use the original curve | scroll position belongs to the browser         |
| Context menu shrinks the page behind it to 94%               | the page only dims                                                       | a web page is not a bitmap the control owns    |
| Context menu opens on tap-and-hold                           | on hold, on right-click, or on press if asked                            | there are mice                                 |
| No visible keyboard focus                                    | an accent outline on `:focus-visible`                                    | there are keyboards                            |
| Tile icons are always white                                  | black on yellow, orange and lime                                         | white on those hues is unreadable              |
| The application bar can be translucent (opacity 0, 0.5 or 1) | always opaque                                                            | not built yet                                  |
| Toast shows the application's icon                           | shows a glyph from the icon set, if given one                            | there is no application icon on the web        |
| A pivot turns only by touch                                  | also by dragging with a mouse and with the arrow keys                    | there are mice and keyboards                   |

## What is still open

The motion is firm. Every duration, curve and angle in
[principles.md](principles.md) is held exactly. So are the application bar's
dimensions (72 tall, 48 by 48 buttons, a 26 by 26 glyph) and the status bar's
(32 tall).

Two pieces of motion are overlake's own choices. **The pressed part leaving
last** in a feathered turnstile has no set length of its own; it simply takes
the last turn. **What counts as a flick** on a pivot: overlake calls a release
faster than 0.3 pixels a millisecond a flick.

The static dimensions of the other controls are overlake's own values for the
web, and the first things to revisit:

- check box and radio button size (32) and their marks
- slider track thickness and thumb
- the determinate progress bar's thickness
- text box padding
- application bar menu type size, and how fast the bar rises
- the toast's height and motion
- the tile counter, which is drawn in black: in the accent color it could not
  be told apart from an accent tile
