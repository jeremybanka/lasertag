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

- The ground is the sky's: pale by day and dark at night, or black or white
  where a fixed palette is asked for. Text is as near black or white as reads
  on it. One accent color marks what is live or chosen.
- Corners are square. The only round things are the rings of icon buttons,
  radio buttons, and counts, which are a circle or a pill. Where a count lies
  on a sign, the sign leaves out the cells it would touch, each of them whole,
  so that no curve grazes a straight edge.
- Hierarchy comes from the size and weight of type, never from rules or
  boxes.
- Titles, headers and button labels are lowercase. The application's name,
  above a page title, is uppercase and small.
- Content is aligned to the left edge and allowed to run off the right. A
  pivot header or a panorama title cut off by the screen is correct: it tells
  you there is more that way.
- Nothing waits on hover: what can be done, and what a thing is, is on the page
  without it. Controls respond to being pressed, by inverting or by tilting. A
  mouse is also shown what it is over, by a skylight or a line under
  the words, never by a grey. The skylight opens in the empty part of a control:
  the box of a check box, the inside of a switch around its cross, the rest of a
  slider. What is filled with the accent stays filled, with
  the sky in the gap between it and its outline.

## Words

overlake is specific about wording, and the components assume you follow it.

- **Commands** never have more than two words, and content has as many as it
  needs. [Commands and content](#commands-and-content) tells them apart.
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

## Commands and content

Whatever can be pressed is one of two things. To tell which, ask: **if it
could not be pressed, would it still be worth reading?**

- **Content** would be. It shows a thing, and a press opens, picks or unfolds
  that thing: a row, a tile, a field with its value, a toast, a column's
  heading, an error in a log. Its words come from what it shows, so they are as
  many as that takes.
- **A command** would not be. It is there to be pressed, and it names an act:
  `send`, `throw out`, `read all`. Its words are the application's own, so
  they are one or two, and usually a verb. Show one or two at a time. What it
  acts on is said around it, and its `title` has the whole sentence, for the
  palette, a resting pointer and a screen reader.

| Pressed, it                                | is      | for example                             |
| ------------------------------------------ | ------- | --------------------------------------- |
| opens or shows what it describes           | content | `503 media 16:28 service unavailable`   |
| picks what it describes, or narrows to it  | content | a line in a breakdown, a figure to plot |
| shows a value, and lets it be changed      | content | `4 December 2026`                       |
| changes, sends, makes or removes something | command | `read all`                              |
| takes you on, and shows nothing itself     | command | `next page`                             |

Three things follow.

- Content never acts on what it shows. To throw a message out is a command
  beside the message, or in its menu, and is not what pressing the message does.
- A command is not content for being long. If two words will not do, the page
  around it has not said enough.
- Content does not look like a command: it has no outline and no ring, which
  are for `PushButton` and `IconButton`.

A button that is content says so, with `data-content`. overlake's rows, tiles,
fields and toasts have it already; put it on a `<button>` of your own that is
content. Any without it is taken for a command, and overlake's tests hold every
one of those in Storybook to two words. A menu's items are commands with room
to spare, and have the length given above.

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

## Room

A layout asks how much room it has, and asks its own box, not the window: a
container query on the element that holds it. Only the device's own facts are
asked of the window and the pointer: whether there are keys to name, and
whether a finger needs taller rows.

Where columns stand side by side, a window shows as many whole ones as fit at
the least width they read at, and never part of one. The widths follow from
that rule, so the same few recur:

| Width       | Pixels | What changes                                             |
| ----------- | ------ | -------------------------------------------------------- |
| under 30rem | 480    | the very narrow: tighter gaps in a table or a header     |
| 41rem       | 656    | a phone's room ends: two list columns, margins come back |
| 44rem       | 704    | two form columns, which need 320 pixels to a list's 288  |
| 60rem       | 960    | three list columns                                       |
| 65rem       | 1040   | three form columns                                       |
| 79rem       | 1264   | a row's two lines go on one                              |
| 118rem      | 1888   | columns stop growing, and the rest opens onto the sky    |

A layout is the window's height, however short: `100dvh`, with a phone's bars
and keyboard out of it, and no least height that would push its own bar off
the screen. Its edges keep clear of a notch and a screen's corners, and a bar
on the bottom edge runs its sky on under a home bar.

On a phone, nothing to press is in the top half of the screen, where a thumb
does not reach: filters, buttons and a palette are over the bar. A pivot's
headers are the exception, since a swipe anywhere on the page turns them, and
so is the content itself.

## Keys

Some keys mean one thing in every application. They are given by a command's
`role`, in `overlake/foundations`, and no application gives one another
meaning. A template that does will not start: `checkCommands` finds it, and a
label of more than two words as well, since a label is a command's.

| Keys                    | What they do                                        |
| ----------------------- | --------------------------------------------------- |
| WASD, HJKL, the arrows  | move                                                |
| `q` `e`                 | turn the view, left and right                       |
| `z`, and with Shift     | undo, and do again                                  |
| Escape                  | back: out of what is open, with nothing changed     |
| `x`                     | takes the thing away, as cut does                   |
| `c`                     | makes another of it, as copy does; no to a question |
| `v`                     | picks it; yes to a question                         |
| the backtick, or `p`    | opens the palette, which finds any command by name  |
| the figures, `1` to `0` | whatever a person pins to them                      |
| Shift and a figure      | ten more, on the bar while Shift is held            |

Every other key is the application's own. The keys worth knowing are named on
the bar, and each name there is a button. A command that cannot be done now is
still in the palette, and says why.

Undo, back and no are three things. Undo changes what was done. Back only
leaves where you are. No answers a question, or leaves a choice unmade. When a
question is open, no and back come to the same, so Escape says no as well.

## Undo

Whatever a person changes, they can undo with `z`, so nothing asks them
first whether they are sure. The bar says what was done, and names undo for as
long as there is something to undo. What the application does by itself is not
theirs to undo.

Leaving is not throwing away. Escape puts away the place to write, and keeps
the words for when they are back. Only sending them, or putting them back by
name, ends a draft, and undo returns even that.

## Type

The default typeface is Segnavia, a variable font with one axis: weight, from
100 to 700. It is a default, not a requirement: `--font-family` changes the
typeface everywhere, and the README shows how.

Weight is not a style here. It is spent on keeping strokes about as thick as
the text's own at every size, so a weight goes with each size and has its
name. Three are given: text is 400, a page's title is 200, and only `huge` is
100, the lightest the typeface has. Every size between takes the weight that
puts its stroke on a line between those. Type that stands out, a button or a
label, is half again as thick as plain type of its size.

| Size                | Plain, `--font-weight-*` | Strong, `--font-strong-*` |
| ------------------- | ------------------------ | ------------------------- |
| `small`             | 440                      | 645                       |
| `normal`            | 400                      | 605                       |
| `medium`            | 380                      | 560                       |
| `medium-large`      | 365                      | 525                       |
| `large`             | 335                      | 435                       |
| `extra-large`       | 305                      | 365                       |
| `extra-extra-large` | 200                      | 300                       |
| `huge`              | 100                      | 185                       |

`scripts/weights.ts` solves these from Segnavia's measured stems, and a test
keeps the tokens to it. A size between two of these takes a weight between
theirs, and a size under `small` takes `small`'s.

A number standing where an icon would, like the day on a calendar tile, is
`--font-weight-figure`, 500. Its stems are then as thick as the strokes of
the glyphs around it.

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

Set a size and its weight together, never one alone. A page title is 72 at
200. A list row's name is 42.667 at 305, with a 20-pixel line in the subtle
color under it. Reach for `TextBlock`, `PageHeader` and `ListRow`
before setting type by hand.

### Tracking is banned

**Spacing belongs to the font. Tracking adjustment is banned. `letter-spacing`
is banned.** The ban covers every size, weight, case, typeface and value, `0`
and `normal` included, in the library and in everything made with it. There
are no exceptions.

When a line does not fit, change its size, its words or the layout.

The font's designer has already spaced every pair of letters. Segnavia also
draws and spaces runs of capitals itself, with Adaptive Caps, and browsers can
switch that off wherever `letter-spacing` is set.

## Color

The palette is built on the reasoning of
[Sound & Vision](http://jeremybanka.com/sound-and-vision), which treats color
the way music treats pitch.

- **Hue is pitch.** Twelve hues sit a semitone apart on the Colorclock: yellow,
  orange, red, pink, magenta, violet, indigo, blue, cyan, teal, green, lime.
- **Darkness is octave.** Each hue steps through 10, 20, 30, 40, 60, 80 and K.
- **Loudness is volume.** Each of those comes loud, drab (half) or muted
  (a quarter).

Every one is a token: `--chroma-cyan` is the hue at its truest, and
`--chroma-cyan-muted-80` is one of its 21 variations. The values were sampled
from the essay's own figures. `pnpm tokens` regenerates them.

These swatches are the raw material. The page itself is a sky (below), so
loud color is used sparingly, and the skylights carry it.

Three colors say how something is. Each sky has its own of each, as near the
color itself as reads on that sky's page as text does:

- **Danger is red**, `--color-danger`: something is wrong, or is about to be
  lost. An error is one kind of danger, so `--color-error` is the same color. An urgent issue is danger as well: neglecting it would be
  a catastrophe. What is only important is not.
- **A pest is yellow**, `--color-pest`: a chore that nags until somebody does it,
  as a date gone by or a shelf nearly bare. It is meant to annoy. If leaving it
  would be a catastrophe, it is a danger and not a pest. It is a quarter tone,
  halfway between the Colorclock's yellow and its orange. Yellow is not kept for
  pests, as red is for danger, so a pest stands clear of the accent: it is orange
  when the accent is yellow or the moon's gold, and yellower when the accent is
  orange.
- **Success is green**, `--color-success`.

**A danger or a pest tints the thing that has it.** An urgent issue is not only a
red mark: its whole row, or its card, is faintly red. Ask what it is that has the
status, and whether that has a box of its own. If it has, lay `--color-danger-faint` or
`--color-pest-faint` over the box, on whatever ground it has already, so that a row with
the cursor is still seen to have it. If it has not, as a mark on a map has not, the
color stays on the mark. Never tint the page, whose light is the sky's, or a list for
the sake of one row. Where a thing has both, danger wins. A tint shades a light page,
as ink does paper, and lights a dark one, as a lamp does a room. That is already in the
tokens, so they need no blend mode. They are solved to be as faint on every sky, and
red or yellow type on one takes a tenth of the ink.

The Colorclock once also drew whole pages: a black ground tinted by a trine
of the accent's hue, and a `hue` prop on each tile. The skies replaced it, and
the swatches remain, to choose an accent from.

A palette is a whole screen, not an accent: it sets the page, the ink, the
tiles and the ink on the tiles. Everything else is worked out from those four:

- **Text in the tile color.** Focus outlines and accent text use the
  tile color only if it reads on the page at 4.5 to 1. Where it does not, the
  same hue is made lighter or darker until it does.
- **Controls.** The "on" part of a switch, slider or progress bar is the tile
  color.
- **Chrome and soft text.** The ink laid over the page at the phone's own
  opacities: 12, 20 and 30 percent for chrome, 60 percent for subtle text, 40
  for disabled.
- **Text boxes.** The phone's: 75 percent white on a dark page, 15 percent
  black on a light one, black text either way. While one is edited it turns
  the page's own hue just short of white, where the phone turned it white.

### Accents

The sky is the weather's, and the accent is the person's. A page with nothing
chosen has the moon's: grey, blue, gold or pink, by its phase. A person can
have one hue instead, or none, and then the sky's own tile color stands in.

- **It marks what is live or chosen**, and nothing else: the "on" part of a
  control, the one primary button, a focus outline, a word. Tiles are skylights and never take it.
- **It is in the same light as everything else.** An accent is cast in each
  sky: duller under cloud, warm at dusk. At night there is no blue, for the
  sake of sleep, so a blue accent is silver.
- **It is never red.** Red means danger. Pink is as near as it goes,
  turned toward magenta, and it is the one hue whose color is held down.
- **A choice is shown as it will look**, in the sky that is on the page, with
  its dark and its bright, and a little of the color itself.

![The accent picker under a clear sky by day, at dusk and by night.](accent-picker.webp)

The four stages of the alchemists' work, black, white, yellow and red, are an
old scheme. Which phase of the moon has which is not, as far as we know: that is
ours, after lunacycle. The dark of the moon is in the black, from the last
quarter to the new moon, and the full moon is in the red.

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
4. **Quiet surfaces are mildly distinct.** The washes behind content
   stand 1.15, 1.3 and 1.5 to 1 from the page in
   every palette: there to be seen, never loud enough to compete with text.

### Skies

The sky is where every palette comes from: one for each of five weather conditions
(clear, partly cloudy, cloudy, rain, snow) at dawn, by day, at dusk and
by night. Dawn and day are light pages, and dusk and night dark ones. The weather sets the hue and how much of it
there is: a clear sky is powder blue with the sunrise in its tiles, then open blue, then ember under violet, then
a grey night with observatory-red tiles; cloud takes color away until
overcast is nearly grey; rain is cyan and blue-grey slate; snow is the
brightest by day. Every night is a grey page, its sky lit from below by a
faint warm glow, with the color left to the tiles.

None of it is a picture of weather. The page holds only a cast of the sky,
little enough that it reads as paper or as dark until it sits beside another,
and the tiles carry the color, as an accent does. One sky fades into the next
over 1.6 seconds, because the light outside does not switch.

Light and dark belong to the person, not the sun. Someone who prefers dark
gets the dark half of the day: dusk while the sun is up and for an hour after
it sets, then night. Someone who prefers light gets the light half: dawn
from sunset until an hour after sunrise, then day. So a light page at
midnight is dawn, quiet and warm, and a dark page at noon is dusk.

Knowing nothing, the page is dark and overcast: a cloudy night, the sky of
nowhere in particular. `followTheSky` fills in the rest as it learns the
preference, the place, the weather and the hour.

A photograph is in the same light as the page. It keeps its hues, and it is
let keep more color than a flat color is, so that food and faces stay cheerful
under cloud, rain and snow and early in the morning. By day its white is
brighter than the page and a little warm. At dawn it is the page's own, since
dawn is also the evening for someone who prefers light, and at night there is
no blue in it.

An image that sits under text, as a panorama's does, still has to suit the
page it is on. That choice stays with the application.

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
| `--ease-out-exponential-1`, `--ease-in-exponential-1` | exponent 1                 | the five dots of the phone           |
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
  always a skylight and never the accent. The book has a page on them.
- **Skylights** are the ground of whatever stands in front of the page, and a
  page can have one plain one of its own. The book has a page on them too.
- **Live tiles** move by themselves, one at a time, never in unison.
- **Pivot** is for several views of the same thing. **Panorama** is for a
  place you wander around in. **Turnstile** is for going deeper.
- **The application bar** holds at most four icons. Anything else goes in its
  menu, or does not belong on this page. It stands in from both sides, in line
  with the page's margins, and runs off the bottom alone.
- **Sigils** are reference points. A name has one sigil, the same at every size
  and in every place, so nothing may choose how finely it is drawn. Capitals and
  extra spaces do not count. When a name changes the old one stays as an alias,
  and the new sigil is offered, never pressed on anyone. The book has a page on
  them.
- **A modal on a phone** stands on the bottom edge, near the thumb, is no
  taller than it has to be, and leaves the page in view around it. All of it
  is one pane of the sky. A picker, a jump list and a message box are alike.
- **A message box** is a band across that edge, or across the top of a wider
  screen, never a card in the middle of it.
- **A list picker** opens in place and pushes the page down. One with more
  than five items opens a sheet, as the date and time pickers do.
- **What is loading** is drawn from its first moment, from a fallback: made-up
  data of the right type, handled like any other. While it is loading it is
  faint, a "0.0" or a dash, or a gently pulsing bar for each line of words.
  Nothing appears and nothing moves; the real value takes the place that was held
  for it. `LoadingText` draws both. It is not read aloud, and nothing made up can
  be pressed.
- **Progress** of unknown length is drawn from the cross. Beside a line of text
  it is `LoadingMark`, and across a panel it is the five crosses of
  `ProgressBar`. Values that are faint until they come say that they are
  loading, and need no loader as well. Say what is under way only if it is not
  plain already, and then plainly: "loading", never "one moment".
- **`LoadingBand`, along the very top of a page, is rare.** Keep it for when the
  whole page is waiting and nothing on it can show that. No template has it.
- **At rest** a loader stays where it is, still and grey, so nothing moves when
  something begins to load. Color means that it is under way.
- **A connection** that is lost has `ReconnectMark`. After each try that fails
  it waits longer: one second, then two, four and eight.
- **What moves here never bounces.** It starts at once, eases home and stops.
- **Chrome is not text.** Anything you press, drag or hold, and the marks and
  headers that label it, cannot be selected: a press should tilt the control,
  not highlight its caption. Text you read can be.

## Where this departs from the phone

| The phone                                                    | Here                                                                     | Why                                            |
| ------------------------------------------------------------ | ------------------------------------------------------------------------ | ---------------------------------------------- |
| its own typeface                                             | Segnavia                                                                 | the brief                                      |
| `#000` ground, grey chrome `#1F1F1F`                         | a page tinted by the sky, chrome laid over it                            | the weather outside                            |
| Ten standard accent colors                                   | eleven hues, the moon's color, or the sky's own, in that sky's light     | the weather outside                            |
| Wide tile 356 across                                         | 358, two tiles and a gutter                                              | it lines up with the grid; the phone's did not |
| Flicking a panorama settles on the 800ms curve               | the browser's own scroll snapping; the arrow keys use the original curve | scroll position belongs to the browser         |
| Context menu shrinks the page behind it to 94%               | the page only dims                                                       | a web page is not a bitmap the control owns    |
| Context menu opens on tap-and-hold                           | on hold, on right-click, or on press if asked                            | there are mice                                 |
| No visible keyboard focus                                    | an accent outline on `:focus-visible`                                    | there are keyboards                            |
| The application bar can be translucent (opacity 0, 0.5 or 1) | always opaque                                                            | not built yet                                  |
| Toast shows the application's icon                           | shows a glyph from the icon set, if given one                            | there is no application icon on the web        |
| The application bar ends in an ellipsis                      | it ends in the palette, after three icons at the most                    | every command has a name to find it by         |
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
