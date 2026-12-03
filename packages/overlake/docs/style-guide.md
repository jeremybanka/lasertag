# Metro for the web: style guide

This is the guide the library follows. It restates the Windows Phone 7 design
language for a browser, and says where it departs from the phone and why.
Every number here traces to [wp7-reference-digest.md](wp7-reference-digest.md),
which records where each one was read.

## What Metro is

Microsoft's
[General design principles for Windows Phone](https://learn.microsoft.com/en-us/previous-versions/visualstudio/hh202906(v=vs.105))
is the reference for what the language is trying to do. It describes Metro as
"typified by clean, uncluttered application screens that operate quickly,
minimize typing, and surface new information automatically." It gives eight
principles. Six of them bear on a component library:

| Principle                                 | In Microsoft's words                                                                                                  | What it means here                                                                                      |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Be modern**                             | "undecorated, free of chrome elements, and minimally designed" and "the content is the interface"                     | No title bars, cards, borders, shadows or dividers. "Make ample use of empty space."                    |
| **Be clean**                              | "Use space around controls and content and make labels succinct."                                                     | Everything pressable is at least 72 reference pixels tall. Labels are a word or two.                    |
| **Be in motion**                          | "screens should feel light to the touch and animations should subtly inform the user about navigation and operations" | Motion says where you went: deeper is a turnstile, sideways is a pivot. It is never decoration.         |
| **Be simple, readable, and minimalistic** | "Present to the user only what is absolutely necessary."                                                              | Four application bar buttons. Five menu items. Five list picker items. A message box asks one question. |
| **Be consistent**                         | "the manner of interaction needs to be consistent within and across applications"                                     | One way to do each thing. There is one dialog, one menu and one kind of tab.                            |
| **Be authentic**                          | "employ its own color scheme and high-quality visual elements"                                                        | The accent and its chord are yours to choose. The shapes are not.                                       |

The same page asks that it be "obvious what is 'tappable' and what is
static." Pressable things here invert or tilt the moment they are touched;
static text never does.

The other two principles, _be "on the go" capable_ and _be innovative_, are
about what an application should do rather than how its controls look. One
line of the first is worth keeping in mind when building forms: "Place a
minimal amount of data entry on any form that you require."

The language's designers also described it in five phrases, which are the
ones most often quoted: clean, light, open and fast; alive in motion;
celebrate typography ("Type is information, type is beautiful"); content, not
chrome; authentically digital.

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

Microsoft's design library is specific about wording, and the components
assume you follow it.

- **Buttons** "should never include more than two words." The text "should be
  concise and typically be a verb." Show one or two buttons at a time.
- **Application bar hints** are one short word: "Instead of 'flip
  horizontally,' 'flip' would be sufficient."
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

Windows Phone 7 had one screen: 480 by 800. Every measurement in the reference
is in those pixels. The library keeps them as a unit:

```css
--wp: 0.05rem;
```

`PhoneFontSizeNormal` is 20, so `calc(20 * var(--wp))` is 1rem: body text lands
on the reader's own font size, and everything else keeps its proportion to it.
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

The typeface is Brahmin, eight weights, in place of Segoe WP. It is a
default, not a requirement: `--font-family` and the four weight tokens below
change the typeface everywhere, and the README shows how. The system's four
weights map onto Brahmin like this:

| Windows Phone | Token                     | Brahmin weight |
| ------------- | ------------------------- | -------------- |
| Light         | `--font-weight-light`     | 200            |
| SemiLight     | `--font-weight-semilight` | 300            |
| Normal        | `--font-weight-normal`    | 400            |
| SemiBold      | `--font-weight-semibold`  | 600            |

The sizes are the phone's own, as `--font-size-*`:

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

Microsoft's theme guidance reaches the same place from the other side: "Use
loud colors sparingly, and if you can't decide on a color, default to neutral
or monochromatic tones." The phone's default was a dark background with a blue
accent, and so is this library's.

Semantic colors are fixed hues, not part of the chord: red for error, orange
for warning, green for success.

### Fixed palettes

The Colorclock is the default, not the only scheme. `data-palette` on any
element replaces it with one of eight fixed palettes: two from the phone
(`wp-blue`, `wp-green`: its black page with its blue and green accents), and
the six themes Andrew Kim drew on the "New palette" slide of "The Next
Microsoft" in 2012 (`kim-grey`, `kim-charcoal`, `kim-orange`, `kim-lime`,
`kim-cyan`, `kim-navy`).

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
  black on a light one, black text either way.
- **White on pale cyan.** He drew `kim-cyan` with white ink on its tiles,
  about 1.6 to 1. It is kept as he drew it.

An image that sits under text, as a panorama's does, has to suit the page it
is on. The library cannot repaint a photograph, so that choice stays with the
application.

## Motion

Motion is where the phone's character lived, so every curve here is the
original, reproduced exactly.

Silverlight's easing functions are not cubic Béziers and cannot be written as
one. The library computes each from its definition and emits it as a CSS
`linear()` function, accurate to 0.15% of the range:

```
EaseIn(t)  = (e^(a·t) − 1) / (e^a − 1)        ExponentialEase, exponent a
EaseOut(t) = 1 − EaseIn(1 − t)
```

| Token                                                 | Curve                        | Used for                             |
| ----------------------------------------------------- | ---------------------------- | ------------------------------------ |
| `--ease-enter`                                        | ExponentialEase EaseOut, 6   | anything arriving: 350ms             |
| `--ease-exit`                                         | ExponentialEase EaseIn, 6    | anything leaving: 250ms              |
| `--ease-out-exponential-5`                            | ExponentialEase EaseOut, 5   | panorama flick and entrance: 800ms   |
| `--ease-in-out-exponential-4`                         | ExponentialEase EaseInOut, 4 | list picker: 200ms                   |
| `--ease-in-out-exponential-2`                         | ExponentialEase EaseInOut, 2 | the dim behind a context menu: 420ms |
| `--ease-out-exponential-1`, `--ease-in-exponential-1` | Exponent 1                   | progress dots                        |
| `--ease-out-quartic`                                  | QuarticEase EaseOut          | pivot: 500ms header, 250ms content   |
| `--ease-out-cubic`                                    | CubicEase EaseOut            | live tiles: 850ms                    |
| `--ease-out-quadratic`                                | QuadraticEase EaseOut        | expander items                       |

Microsoft's own motion guidance names three kinds of easing and gives no
numbers for them. They line up with the curves found in the source:

| Microsoft's name | Its description                                                        | Token                        |
| ---------------- | ---------------------------------------------------------------------- | ---------------------------- |
| Logarithmic      | entering the screen, "sliding to a nice, easy stop"                    | `--ease-enter`               |
| Exponential      | leaving, it "builds tension and then quickly flies the object off"     | `--ease-exit`                |
| SCurve           | for "larger moves on the screen", when Logarithmic "feels too jarring" | the `--ease-in-out-*` curves |

The same guidance sets the limits: "Make sure motion serves a purpose." "Each
animation serves a purpose, and gets out of the way quickly." "No animation
should stand out as different." Animations are "2.5 dimensions, not 3-D", with
no textures, lighting or extrusion. And when something grows, "it should expand
the page downward in an animated way", which is why the list picker pushes the
page rather than covering it.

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
  new one arrives from the other side in 250ms on QuarticEase. The header
  strip takes 500ms to bring the selected header to the left, then sends the
  old one round to the far end. Past the last item is the first again, in
  both directions. Pressing a header always turns forward. `PivotView`.
- **Swivel.** A dialog tips in around its horizontal centerline from 45
  degrees, and tips out to 60 the other way. `MessageBox`.
- **Tilt.** A pressed tile or button leans away from the finger, up to 0.3
  radians, and sinks 25 pixels. It tilts at once and returns over 100ms after
  a 200ms wait. Spread `tilt` onto any button.
- **Parallax.** A panorama's sections, backdrop and title pan at three speeds.

CSS rotates the opposite way to Silverlight's `PlaneProjection` on both axes,
so the stylesheets negate every angle taken from the reference.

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
| Segoe WP                                                     | Brahmin                                                                  | the brief                                      |
| `#000` ground, grey chrome `#1F1F1F`                         | black and chrome tinted by the ink hue                                   | Sound & Vision                                 |
| Ten standard accent colors                                   | twelve Colorclock hues                                                   | Sound & Vision                                 |
| Wide tile 356 across                                         | 358, two tiles and a gutter                                              | it lines up with the grid; the phone's did not |
| Flicking a panorama settles on the 800ms curve               | the browser's own scroll snapping; the arrow keys use the original curve | scroll position belongs to the browser         |
| Context menu shrinks the page behind it to 94%               | the page only dims                                                       | a web page is not a bitmap the control owns    |
| Context menu opens on tap-and-hold                           | on hold, on right-click, or on press if asked                            | there are mice                                 |
| No visible keyboard focus                                    | an accent outline on `:focus-visible`                                    | there are keyboards                            |
| List picker opens a full page past five items                | always opens in place                                                    | keep to five                                   |
| Tile icons are always white                                  | black on yellow, orange and lime                                         | white on those hues is unreadable              |
| The application bar can be translucent (opacity 0, 0.5 or 1) | always opaque                                                            | not built yet                                  |
| Toast shows the application's icon                           | shows a glyph from the icon set, if given one                            | there is no application icon on the web        |
| A pivot turns only by touch                                  | also by dragging with a mouse and with the arrow keys                    | there are mice and keyboards                   |

## What was not verified

Two pieces of motion rest on memory rather than a source. **The pressed part
leaving last** in a feathered turnstile is how the phone's Start screen and
lists are remembered; the toolkit's effect does not do it, and nothing read
says how long the pressed part lingered, so it simply takes the last turn.
**What counts as a flick** on a pivot was decided by the phone's platform,
not the control; this library calls a release faster than 0.3 pixels a
millisecond a flick.

The motion in this library was read from Microsoft's own source and a
decompiled system assembly. The principles and the wording rules above were
read from Microsoft's archived design library. The static dimensions of the
built-in controls are not in either.

The design library's pages for the button, check box, radio button, slider,
text box, password box and progress bar were all read for this purpose. They
describe behavior and wording and give no sizes; the only dimensions the
library states are the application bar's (72 tall, 48 by 48 buttons, a 26 by
26 glyph) and the status bar's (32 tall). The numbers that would settle the
rest are in the phone SDK's default control templates and the original UI
Design and Interaction Guide PDF, neither of which could be obtained.

So these are from secondary sources or memory, and are the first things to
check against a real device:

- check box and radio button size (32) and their marks
- slider track thickness and thumb
- the determinate progress bar's thickness
- text box padding
- application bar menu type size, and how fast the bar rises
- the toast's height and motion (it was drawn by the system, not by any
  control library)
- the tile counter: the design library says it takes the user's accent color,
  which cannot be told apart from an accent tile, so this library draws it in
  black
