<!-- Written by galley.md from README.mdx. Edit that, then run pnpm --filter overlake run docs:write. -->

# overlake

A component library for [`@atom.io/spa`](https://www.npmjs.com/package/@atom.io/spa),
written to the Lasertag conventions. overlake is inspired by the Metro design
language of the early 2010s, and is a functional extension of the principles
set forth by it.

The longer plan for overlake is a cluster of packages: one set of module stylesheets, checked continuously against
component implementations in several frameworks. This package is the first of
those, for SPA, and for now the stylesheets live in it beside the components.

This package is an evaluation: can Lasertag carry a whole component library?
The short answer is yes. The findings are [at the end](#what-the-evaluation-found).

- [docs/style-guide.md](docs/style-guide.md) is overlake's design language,
  for the web.
- [docs/principles.md](docs/principles.md) is overlake's principles: every
  duration, curve and dimension the components hold to.
- [docs/foundations-from-radix.md](docs/foundations-from-radix.md) is the case
  for a shared layer of behavior under the components, and what to take from
  Radix to build it.

## Try it

```bash
pnpm --filter overlake storybook
```

It runs Storybook's HTML framework, and each story mounts an SPA view with
SPA's own `stage`, from `@atom.io/spa/storybook` (`stories/SpaStage.ts`); no
React is involved. The toolbar's
palette control starts on the sky, which its weather and time controls set
("now" reads this computer's clock and system scheme, with the sun up from
seven to seven). "live sky" runs the real sky service instead, which asks
where you are. The control can also swap the sky for one of the fixed
palettes below.

```bash
pnpm --filter overlake run check:types
```

```bash
pnpm --filter overlake run check:lasertag
```

```bash
pnpm --filter overlake run check:eslint
```

```bash
pnpm --filter overlake run test
```

```bash
pnpm --filter overlake run test:stories
```

```bash
pnpm --filter overlake run docs:write
```

The first runs the unit tests in `tests/unit` under Node's own test runner.
They never reach the network. What the sky service asks Open-Meteo is
recorded with [varmint](https://www.npmjs.com/package/varmint) in
`tests/.varmint` and replayed; a request with no recording fails, and
`fetch` itself throws while the tests run. After changing what the service
asks, `pnpm --filter overlake run test:record` asks the real service and
records its answers again, for review alongside the change.
The second drives the stories in `tests/stories` with Playwright, in Chromium:
it uses a Storybook already running on port 6006, or builds one and serves it.
It needs a browser, which `pnpm --filter overlake exec playwright install
chromium` installs once.

The last writes this README from `README.mdx` with
[galley.md](https://www.npmjs.com/package/galley.md). The count of
components, their table and the bundle sizes are worked out from the source
each time, and `check:docs` fails when the README is out of date. The
groups in the table are in `scripts/readme.ts`; a new component has to be
put in one before the README will write.

## Use it

```bash
pnpm add overlake @atom.io/spa atom.io
```

```tsx
import "overlake/globals.css"
import "overlake/components.css"

import { render } from "@atom.io/spa"
import { PageHeader, StartTile, TileGrid } from "overlake"

function StartScreen() {
	return (
		<start-screen>
			<PageHeader application="My phone" title="start" />
			<TileGrid>
				<StartTile title="Mail" count={3} />
				<StartTile title="Music" />
			</TileGrid>
		</start-screen>
	)
}

render(StartScreen, document.body)
```

The components ship compiled by SPA, so the application compiles only its own
views. Their styles are in `components.css`, which nothing imports for you:
import it once, after `globals.css` or `base.css`. The JavaScript itself
imports no CSS, so it loads under SSR as well.

State that more than one component cares about lives in atom.io atoms, which
the package exports beside the components. For example, any component can
move a `TurnstileView` or raise a toast:

```ts
setState(turnstileAtoms, "settings", turnstileForward("theme"))
setState(toastAtom, raiseToast("Messaging", "Ana: are we still on for six?"))
```

An application may keep its state in a store of its own, a `Silo`, in place of
atom.io's. Install overlake's states in it, and draw with it: every component
reads and writes the store of the root it is in. `overlakeStates` is all of
them; `deskStates`, from `overlake/desk`, is all of the desk's.

```tsx
const silo = new Silo({
	name: "app",
	lifespan: "ephemeral",
	isProduction: true,
})
silo.install([...overlakeStates, ...deskStates])

const mail = desk({ key: "mail", store: silo, places })
followTheSky({ store: silo })

render(
	() => (
		<Root store={silo.store}>
			<DeskWorld of={mail} />
		</Root>
	),
	document.body,
)
```

On a phone, give the page the whole screen, so that what stands on its edges
can keep its own room there. The `AppBar`, a picker's sheet and a
`MessageBox` on the bottom edge let a home bar have the bottom and run their
sky on under it; the `AppBar` and a picker also stand clear of a notch.

```html
<meta
	name="viewport"
	content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content"
/>
```

### Behavior on its own

`overlake/foundations` is the behavior under the components, as plain DOM
functions that know nothing of SPA: layers that go away on Escape, the back
button or a press outside; focus that goes in and comes back; one cursor over
a set of items; typeahead; holds, drags that can glide on, and wheels; and the keys. Each takes a
`surface`, `"phone"` or `"desk"`, and makes Metro's choice for it.
[docs/foundations-from-radix.md](docs/foundations-from-radix.md#what-foundations-has-now)
says what each does on each surface.

```ts
import { layer } from "overlake/foundations"

const layered = layer(sheet, {
	open: true,
	surface: "desk",
	onDismiss: (reason) => close(reason),
})
// Later: layered.update({ ...options, open: false }), then layered.dispose().
```

### Typeface

`globals.css` brings Segnavia with it, from `@librefonts/segnavia`. To set everything in another typeface,
say so once, after the import:

```css
@import "overlake/globals.css";

:root {
	--font-family: "Inter", system-ui, sans-serif;
}
```

Every component takes its family from this token. Its weight comes with its
size: `--font-weight-<size>` for plain type and `--font-strong-<size>` for
type that stands out, solved so that strokes stay about as thick at every
size. A typeface with fewer weights shows the nearest it has, which is
usually right; set the sixteen tokens again if it is not. If you never want Segnavia's files in your bundle, import
`overlake/base.css` instead, which is `globals.css` without them;
`overlake/segnavia.css` is the typeface by itself. The Storybook toolbar
has a Typeface switch that does exactly this.

### Form controls

`TextBox`, `CheckBox`, `RadioButton`, `ToggleSwitch` and `RangeSlider` each
take a starting value (`defaultValue`, `defaultChecked`) or a driven one
(`value`, `checked`). A driven control stays where the prop says, as
`@atom.io/spa` restores any edit the prop does not agree with, so keep its
value in an atom and update that from `onInput` or `onChange`. For a control
that should simply start somewhere and then be the person's, use the
`default` prop.

`TextBox` also carries what Metro's text box added: a `description`
under it, an `invalid` message in its place, a count against `maxLength`
while it has focus, and an `action` glyph at its end, such as a search,
which is handed the text, as Enter is. `AutoCompleteBox` is a text box whose
matching items drop down under it as the letters go in; it matches the start
of an item, anywhere in it, or the start of any word, as `filter` says.

`DatePicker` is Metro's: a slab that shows the date in words and opens a
sheet with three wheels, for the month, the day and the year, each of which
goes around forever. A tick keeps the date and a cross leaves the old one.
The wheels drag, and a flicked wheel spins on and slows to rest on an item,
unless a touch catches it first. They turn
under a mouse wheel, take a tap on any item, and answer the arrow keys;
turning the month or the year keeps the day, pulled back if
the month is too short for it. The date is kept in `datePickerAtoms` as
`2026-12-04`, under the picker's `name`. `LoopingSelector` is one wheel on its
own and keeps no state, and `dates.ts` has the calendar arithmetic both date
pickers use (`addDays`, `addMonths`, `isoWeek`, `monthWeeks` and the rest).

`TimePicker` is the same slab and sheet with a wheel for the hour and one for
the minute, and on a 12-hour clock a third for AM and PM, which does not go
around. `clock` is 12 or 24, and the locale's if it is left out; the time is
kept in `timePickerAtoms` as `18:30` either way.

`TimeSpanPicker` picks a length of time on wheels for the hours, the minutes
and, unless `seconds` is false, the seconds, and keeps it in
`timeSpanPickerAtoms` as a count of seconds. `RecurringDaysPicker` says the
days an alarm goes off the way Metro does (`weekdays`, `weekends`,
`every day`, `only once`, or `Mon, Wed, Fri`) and opens a sheet with a check
box for each day. Every one of these pickers is a `PickerField`, the slab,
and a `PickerPage`, the sheet with the tick and the cross, which sets wheels
side by side or, with `form="list"`, runs its contents down the sheet. It
lies over the page and leaves the page in view: on a phone it stands on the
bottom edge, near the thumb, and on a wider screen in the middle. A touch
beside it leaves.

`StarRating` is a rating: accent stars up to the rating and grey ones past
it. A touch or a drag along the row sets it, as do the arrow keys,
Home and End, while a drag up or down on it still scrolls the page; `half`
stops on halves, and `readOnly` draws a small picture of a rating.

`ListPicker` unfolds in place with five items or fewer. With more, it opens a
sheet, the way Metro picks a ringtone: the items one to a line in large light
type, a bar beside the chosen one, and a touch on one takes it. `mode`
overrides the count. A `LongList`'s jump list opens on the same sheet: letters
to go to are outlined, as buttons are, and the one the list is at is filled.

### Chrome

`StatusBar` is Metro's status bar: 32 pixels across the top of the page
with the clock at its right. The signal, network, Wi-Fi and battery stay out
of sight until it is tapped, then slide in for eight seconds; `pinned` keeps
them out. With `progress` it is also the progress indicator, a line of
text with a small mark turning beside it, or a thin bar for a known share
along its top. It
keeps the local time itself unless it is given a `time`.

`PivotView` takes `locked` to hold it on the item it is showing, as a pivot
is held while a list on it is in selection mode: the other headers go and a
swipe stays put.

### Motion

`TurnstileView` changes pages through Metro's transitions, the turnstile by
default; `transition` picks `slide-up`, `slide-left`, `swivel`,
`swivel-full-screen` or `rotate` instead, each with the durations and curves
in [docs/principles.md](docs/principles.md), and each running one way going
forward and the other going back.
`rotate` turns a quarter; set `--rotate-angle: 180deg` for the half turn.
As a pivot item arrives, its lines come in on a slant: each line marked
with `slideIn` starts 50 pixels further out than the one above it. A `ListRow` marks its two lines itself.

### Data

Metro had no table or chart of its own, so these two are drawn in its terms:
no rules or boxes, square marks, and words in the page's own type.
`DataTable` sorts on a touch of a column header, up and then down; with
`search` it narrows its rows to those that say every word typed, and with
`selectable` each row gets a check box, and checked rows take the accent
color. `DataChart` draws columns or lines over a row of categories and reads
out one category's figures above the plot, values first: the last at rest,
and whichever the pointer or the arrow keys reach. Its numbers button
shows every figure as a `DataTable`. Up to five series take their own
colors, the same five in the same order every time, checked for color-blind
separation and contrast on the dark pages and the grey light ones; red,
orange and green are left out, being danger, near to a pest, and success.

## What is in it

| Group                            | Components                                                                                                                                                                                                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type                             | `TextBlock`, `PageHeader`, `MetroIcon`, `PixelIcon`                                                                                                                                                                                                                                               |
| Tiles                            | `StartTile`, `LiveTile`, `TileGrid`                                                                                                                                                                                                                                                               |
| Navigation                       | `TurnstileView`, `FeatherGroup`, `PivotView`, `PanoramaView`, `PanoramaItem`, `AppBar`, `StatusBar`                                                                                                                                                                                               |
| Controls                         | `PushButton`, `IconButton`, `LinkButton`, `TextBox`, `AutoCompleteBox`, `CheckBox`, `RadioButton`, `ToggleSwitch`, `RangeSlider`, `StarRating`, `ListPicker`, `DatePicker`, `TimePicker`, `TimeSpanPicker`, `RecurringDaysPicker`, `LoopingSelector`, `AccentPicker`, `PickerField`, `PickerPage` |
| Feedback                         | `ProgressBar`, `LoadingBand`, `LoadingMark`, `ReconnectMark`, `LoadingText`, `MessageBox`, `ToastBanner`, `ContextMenu`                                                                                                                                                                           |
| Lists                            | `ListRow`, `LongList`, `MultiselectList`, `GroupHeader`, `ExpanderView`, `CountBadge`, `ContactAvatar`                                                                                                                                                                                            |
| Data                             | `DataTable`, `DataChart`                                                                                                                                                                                                                                                                          |
| An application (`overlake/desk`) | `DeskFrame`, `FrameColumn`, `LedgerTable`, `RecordSheet`, `FilterLine`, `SigilName`                                                                                                                                                                                                               |
| Desk (`overlake/desk`)           | `DeskWorld`, `FormSheet`, `FormColumn`, `FormRow`, `FormPair`, `FormButton`, `FormCheck`, `FormChoice`, `FormDate`, `FormField`, `FormNumber`, `FormPicker`, `FormSlider`, `FormSwitch`, `DeskFold`, `DeskMessage`, `JumpList`, `HintPlate`, `KeyFan`                                             |
| Experimental                     | `NoiseGrain`, `PageGround`, `SkyPicture`, `SkyWindow`, `SkyLight`, `ContourBackdrop`, `SigilMark`, `SigilAlias`, `CrossMarks`                                                                                                                                                                     |

## Bundle size

Package export sizes include complete runtime export surfaces.

Usage example sizes bundle their entry files and tree-shake unused exports.

Sizes are exact minified and level-9 gzip JavaScript byte counts. Declarations, source maps, CSS, and other assets are excluded. Peer dependencies stay external, and shared modules are counted once per bundle.

### Package exports

| Import                 | Minified JS |  Gzip JS |
| ---------------------- | ----------: | -------: |
| `overlake`             |   220,711 B | 83,777 B |
| `overlake/desk`        |   215,145 B | 83,094 B |
| `overlake/foundations` |    24,145 B |  9,137 B |

### Usage examples

| Recipe       | Entry                       | Minified JS |  Gzip JS |
| ------------ | --------------------------- | ----------: | -------: |
| start screen | `examples/start-screen.tsx` |    97,809 B | 38,446 B |
| a desk       | `examples/music-desk.tsx`   |   161,122 B | 63,546 B |

Report maintained with [tonnage](https://github.com/jeremybanka/tonnage).

## Coming from shadcn/ui

The aim is parity with what shadcn's core set lets you build, not a
one-for-one copy. Metro answers several of the same needs with a different
shape.

| shadcn/ui                   | Here                                         | Note                                                   |
| --------------------------- | -------------------------------------------- | ------------------------------------------------------ |
| Button                      | `PushButton`, `IconButton`, `LinkButton`     |                                                        |
| Button Group                | `AppBar`                                     | up to four icon buttons in a row, the rest in its menu |
| Input, Textarea, Label      | `TextBox`                                    | the header is the label; `multiline` for a text area   |
| Field, Input Group          | `TextBox`                                    | `description`, `invalid`, `maxLength`, `action`        |
| Combobox, Command           | `AutoCompleteBox`                            | suggestions drop under the field as you type           |
| Checkbox, Toggle            | `CheckBox`                                   |                                                        |
| Toggle Group                | `CheckBox`, `RadioButton`                    | several choices, or one of several                     |
| Radio Group                 | `RadioButton`                                | group by `name`                                        |
| Switch                      | `ToggleSwitch`                               |                                                        |
| Slider                      | `RangeSlider`                                |                                                        |
| Select, Native Select       | `ListPicker`                                 | unfolds in place, or a page of its own past five       |
| Calendar, Date Picker       | `DatePicker`, `TimePicker`, `TimeSpanPicker` | wheels on a page of their own; no grid                 |
| Tabs                        | `PivotView`                                  |                                                        |
| Carousel                    | `PanoramaView`                               |                                                        |
| Card                        | `StartTile`, `LiveTile`                      | a tile is always a door, so always a button            |
| Dialog, Alert Dialog        | `MessageBox`                                 | docked to the bottom of a phone, the top when wider    |
| Sonner, Toast, Alert        | `ToastBanner`                                | one toast at a time                                    |
| Dropdown Menu, Context Menu | `ContextMenu`                                | `trigger="press"` for a dropdown                       |
| Menubar, Sheet, Drawer      | `AppBar`                                     | four icons and a menu                                  |
| Accordion, Collapsible      | `ExpanderView`                               |                                                        |
| Progress, Spinner           | `ProgressBar`, `LoadingMark`, `LoadingBand`  | each has a resting state, still and grey               |
| Skeleton                    | `LoadingText`                                | the fallback itself, faint or as bars                  |
| Avatar                      | `ContactAvatar`                              | square; a picture, or the sigil for the name           |
| Badge                       | `CountBadge`                                 |                                                        |
| Item                        | `ListRow`                                    | a line or two of large type, with art beside it        |
| Scroll Area                 | `LongList`, `ListRow`                        | pinned headers, and a jump list from any of them       |
| Table, Data Table           | `DataTable`                                  | sort, search and check rows; no pages, it scrolls      |
| Chart                       | `DataChart`                                  | columns or lines, up to five series                    |
| List row selection          | `MultiselectList`                            | a touch on a row's left edge checks it                 |
| Typography                  | `TextBlock`, `PageHeader`                    |                                                        |
| Empty                       | `TextBlock`                                  | an empty view says so in a subtle sentence             |

Left out on purpose, because the language has no place for them:

- **Separator.** Space and type size separate things.
- **Tooltip, Hover Card, Popover.** Nothing here waits on hover: what a
  tooltip would hold is on the page already, as the chart's readout is. At a
  desk what is under the mouse is drawn differently, and that is all.
- **Breadcrumb, Pagination, Navigation Menu, Sidebar.** Depth is a turnstile;
  breadth is a pivot or a panorama.
- **Aspect Ratio, Resizable.** Layout utilities, not Metro controls.
- **Kbd, Input OTP.** A phone has no keys to name, and a code is a
  `TextBox` with `type="tel"` and a `maxLength`.

## Metro's controls

The controls Metro is known for, and where each one is here.

| Metro                                 | Here                                          |
| ------------------------------------- | --------------------------------------------- |
| Auto-complete box                     | `AutoCompleteBox`                             |
| Context menu                          | `ContextMenu`                                 |
| Message box                           | `MessageBox`                                  |
| Date and time pickers, looping wheel  | `DatePicker`, `TimePicker`, `LoopingSelector` |
| Expander                              | `ExpanderView`                                |
| Live tile                             | `LiveTile`                                    |
| List picker                           | `ListPicker`                                  |
| Lockable pivot                        | `PivotView` with `locked`                     |
| Long list with a jump list            | `LongList`                                    |
| Multiselect list                      | `MultiselectList`                             |
| Indeterminate progress                | `ProgressBar`, as five crosses                |
| Text box with a hint, count or action | `TextBox`                                     |
| Rating                                | `StarRating`                                  |
| Recurring days picker                 | `RecurringDaysPicker`                         |
| Slide-in                              | `slideIn`, on a `PivotView`                   |
| System tray, progress indicator       | `StatusBar`                                   |
| Tilt                                  | `tilt`                                        |
| Time span picker                      | `TimeSpanPicker`                              |
| Toggle switch                         | `ToggleSwitch`                                |
| Feathered turnstile                   | `FeatherGroup`, `featherTurnstile`            |
| Page transitions                      | `TurnstileView` with `transition`             |

Left out: the roll transition, which has no arriving half to pair it with;
maps and raw gestures, which belong to a platform rather than the language;
and a wrap panel, which is CSS's `flex-wrap`.

## Palettes

The palettes are the sky's (see [Skies](#skies)), and they are the default:
with nothing set, the page is `cloudy-night`, or `cloudy-day` when the system
prefers light, until the sky service knows the hour and the weather. Put
`data-palette` on any element and everything inside it takes another palette
instead:

```html
<html data-palette="rain-dusk"></html>
```

A palette is four colors in `src/palettes.ts`: page, ink, tile and ink on
tile. `pnpm --filter overlake run tokens` works every other token out from
those four, into `src/tokens/palettes.css`. `PALETTES` and `PALETTE_NAMES` are
exported for building a picker.

Half of the skies are light, so components do not assume a dark page. These
pairs of tokens carry what "accent" used to do alone:

- `--color-tile` and `--color-on-tile`: tiles, avatars, group headers, toasts.
- `--color-sky-tile` and `--color-on-sky-tile`: a tile with the sky in it. On
  a light page they are the sky's ground and the ink, and on a dark one the
  same as the pair above.
- `--color-fill` and `--color-on-fill`: the "on" part of a control, such as a
  switch, a slider, a progress bar or an accent button. It is the tile color,
  unless there is an [accent](#accents).
  What is pressed is the ink, so a press shows on either.
- `--bg-tint-1` to `3` are progressively lighter than the page, and
  `--bg-shade-1` to `3` progressively darker, in either scheme. Hard and soft
  name the same grounds by the scheme: `--bg-hard-*` steps away from the
  ink, the tints of a light page and the shades of a dark one, for surfaces
  that stand forward, such as a menu or the inside of a check box;
  `--bg-soft-*` steps toward it, the shades of a light page and the tints of
  a dark one, for bars, pressed states and anything that recedes. Toward the
  ink they are the ink laid on the page; away from it they step evenly to
  the lightest surface there is, short of white, or to a little under half
  the page's lightness.
- `--bg-sky`: the ground of a surface the sky shows through. It matches `--bg-hard-1` for now, as
  its own token so it can be tuned apart from the surfaces.
- `--bg-wash-1` to `--bg-wash-3`: the page color moved toward the tile
  color, for large quiet surfaces behind content. Each stands a mild, fixed contrast from
  the page, 1.15, 1.3 and 1.5 to 1, the same in every palette. A wash steps toward the tile's lightness where it can
  reach that without turning white, and away otherwise. The generator fails
  if second-line text would fall under 4.5 to 1 on the strongest.
- `--color-danger-faint` and `--color-pest-faint`: the same two colors, see-through, to lay over
  the row, card or field that has the danger or the pest, on whatever ground it has already. Each
  is multiplied into a light page, and only darkens it, or screened onto a dark one, and only lightens it. It takes a light page 2.6 hundredths of Oklab from itself and a dark one 4.8, since a step is harder to see there. The sum is worked out beforehand, so lay it on as it is, with no blend mode. Where a thing has
  both, danger wins. Red or yellow type on one is mixed with a tenth of the ink.
- `--grain-step`, `--grain-glass-step` and `--grain-tile-step`: how much
  noise `NoiseGrain` (experimental) puts on the page, on glass and on a tile.
  It adds one half of the noise and takes away the other, so a surface gets
  texture and keeps its own color. The generator solves each step for the
  same spread of Oklab lightness in every palette: 1.8 hundredths on light
  pages and 2.8 on dark ones, where it is harder to see, 2.6 on glass and 2.2
  on tiles. Grain belongs to a surface, so each `NoiseGrain` has its own. A
  `StartTile` carries one, which `data-grain="off"` on any element around it
  cleans, and which steps aside for the glass's own where the tile is a skylight.
  Grounds carry grain and marks do not. A ground is something else lies on:
  the page, a sheet, glass, a tile, a field, a popup, a bar. A mark is what
  lies there: type, an icon, a sigil, a cross, a picture, the fill of a button
  or a switch, a selection. So a text field and a context menu are grained,
  and the words in them are not.
  The page is the application's, so its grain is asked for: `PageGround`
  (experimental), first in a page, lies behind everything else there.
  The noise is drawn once to a picture, which every grain then copies, since
  a filter is worked out again on each frame where there is no graphics card
  to do it. A screen too dense for a picture of 1280 pixels keeps the filter.
- `--color-accent`: text and outlines on the page. It is the tile color when
  that reads on the page at 4.5 to 1, and otherwise the same hue made lighter
  or darker until it does. An accent takes its place too.

A palette is the whole scheme: every tile is the palette's tile color.
Palettes can nest: a dark panel on a light page is
`data-palette="cloudy-night"` on the panel.

### Accents

The sky belongs to the weather, and the accent to the person. It colors the
"on" part of controls, accent buttons, focus outlines and accent text. Tiles,
washes and bars stay the sky's.

`data-accent` on any element sets it, beside `data-palette` or not. A person
can have:

- **the moon's**, which is the default. Its color goes by its phase, through
  the four stages of the alchemists' work and in their order: nigredo is grey,
  from the last quarter to the new moon, then albedo blue, citrinitas gold and
  rubedo pink, from the full moon on. There are four colors and no drift
  between them.
- **none**, which leaves it to the sky's own tile color.
- **one of eleven hues**: the Colorclock's but for red, which means
  danger. Pink, the hue nearest it, is turned toward magenta and has its color
  held down, so that it is never taken for one.

`followTheSky()` puts it on the page with the sky. `followTheAccent()` does it
alone, for a page that names its own palette. `AccentPicker` is where a person
chooses, and the choice is kept between visits:

```tsx
import { AccentPicker } from "overlake"

export const Theme = () => <AccentPicker header="Accent color" />
```

| State               | What it holds                                                 |
| ------------------- | ------------------------------------------------------------- |
| `accentChoiceAtom`  | `moon`, `none` or a hue, as the person chose it               |
| `accentSelector`    | the accent to paint with now: the choice, or the moon's stage |
| `moonPhaseSelector` | the phase of the moon, by `skyClockAtom`                      |

An accent is cast in the sky as every color is, so it is duller under cloud, and
at night it has no blue: a blue one is silver there, and a pink one keeps its
red. Then it is made as light or dark as it takes to be read. Each sky has all
of them, worked out by `scripts/accents.ts` and checked by the generator:
`--accent-<name>` for text, `--accent-<name>-fill` for a fill, and
`--accent-<name>-hard` for text on a pale field. Use the `--color-` tokens
above, which are whichever was chosen; `--color-accent-true` is the color
itself, in no light at all.

The moon's phase is worked out from the date, with no network and no location:
`moonPhase(time)`, `moonAge(time)` and `moonStage(time)`.

### Color principles

Four rules hold for every color overlake puts on a page:

- **Contrast is sufficient.** Body text stands 7 to 1 from the page. Every
  other text, from second lines to the ink on a tile, stands 4.5 to 1 from
  whatever it sits on. Tiles and the "on" part of a control stand 3 to 1 from
  the page, so they read as things. Disabled text is exempt, as WCAG exempts
  it.
- **No blue at night.** Every color in a night palette, its white included,
  sits on the warm side of Oklab's blue-yellow axis.
- **No white backgrounds.** No surface is lighter than 0.93 in Oklab
  lightness: not the page, its tints and shades, the washes, the text fields
  or the tiles. White is for text.
- **Quiet surfaces are mildly distinct.** The three washes
  stand 1.15, 1.3 and 1.5 to 1 from the
  page: enough to see, never enough to compete with text.

They live in `scripts/principles.ts`. `pnpm tokens` checks every palette it
derives against them and refuses to write one that breaks them, and the unit
tests check the stylesheet it wrote. Some of the derived tokens changed to
keep them. A text field being edited, and the lightest tint of a light page, are now
the page's own hue just short of white, not white. Soft text is the ink at
the phone's opacities, or as much more as it takes to read on the page and
on the strongest wash.

### Skies

There is a palette for each weather condition at each part of the day,
so the screen can take on the light outside: `clear`, `partly-cloudy`,
`cloudy`, `rain` and `snow`, each at `dawn`, `day`, `dusk` and
`night`, named `rain-dusk` and so on. Dawn and day are light; dusk and night
are dark. The page carries the sky only as a cast, and the tiles carry the
rest.

Night has no blue, and no colored sky either: every night page is grey, only
just on the warm side, and the moving sky is drawn in grey too, lit from below
by a faint warm pink, the glow of a city's lamps. The night's color is in its
tiles: the deep red of an observatory when it is clear, warmer greys under
cloud. Its text is a warm white, never `#ffffff`. Rain by day is cyan and
blue-grey slate.

Each sky is written as intent in `scripts/solve-skies.node.ts`: the page, the
ink, and the hue and chroma of the tiles, in Oklch. `pnpm skies` solves each
tile's lightness so its text and its edge both clear their contrast with a
margin, taking the tile nearest the page, and keeps only part of the chroma
asked for, so tiles sit close to the sky rather than standing out from it. It
writes the table in `src/sky.ts`.

#### Following the sky

`followTheSky()` keeps the page's palette in step with the person, the hour
and the weather, and returns a function that stops it:

```ts
import { followTheSky } from "overlake"

const stop = followTheSky({ locate: true })
```

It decides in this order:

1. **Dark by default.** Knowing nothing, the page is `cloudy-night`.
2. **The person's preference overrules everything.** It follows
   `prefers-color-scheme` as it changes. Light gets the light palettes,
   dawn and day; dark gets dusk and night. The sun never flips the scheme.
3. **Where they are gives the weather and the sun.** With `locate: true` it
   asks the browser for the location, once, and the browser asks the person.
   Open-Meteo, which is free and needs no key, gives the weather and the
   times of sunrise and sunset. It asks again every half hour.
4. **The hour picks between the scheme's two palettes.** In dark, dusk while
   the sun is up and for an hour after it sets, then night until sunrise. In
   light, dawn from sunset until an hour after sunrise, then day. Without sun
   times, dark is night and light is day.

When it changes palette, every color fades over `--duration-sky` (1.6
seconds), or at once under `prefers-reduced-motion`.

It is atom.io state, in `src/state/sky.ts`: atoms for what can be known, and
selectors for everything derived from them. A native shell that knows
the location sets `locationAtom` instead of asking, and a test fixes the hour
with `skyClockAtom`. Everything below the weather is loadable too, so it is
pending while the weather is asked for again; `followTheSky` leaves the page
as it is until it settles, so a refresh never flashes back to cloudy. A
failed request counts as no report.

| State                  | What it holds                                                        |
| ---------------------- | -------------------------------------------------------------------- |
| `schemePreferenceAtom` | `light`, `dark`, or `null` when the system says nothing              |
| `skySchemeSelector`    | the preference, or dark                                              |
| `locationAtom`         | latitude and longitude, once known                                   |
| `skyClockAtom`         | the time the sky is painted for; `followTheSky` ticks it each minute |
| `skyReportAtoms`       | loadable: Open-Meteo's report for a place; reset one to ask again    |
| `weatherSelector`      | loadable: the report for the location, or `null` without one         |
| `sunTimesSelector`     | loadable: sunrise and sunset, yesterday through tomorrow, or `null`  |
| `skyConditionSelector` | loadable: the weather condition, or `null`                           |
| `isDarkSelector`       | loadable: whether the sun is down, or `null` without sun times       |
| `skyDaypartSelector`   | loadable: the part of the day to paint, by the rules above           |
| `skyPaletteSelector`   | loadable: the palette name, as `followTheSky` puts it on the page    |

Every request goes through `openMeteo.request`, which takes a URL and returns
Open-Meteo's raw answer, its status and body, before anything judges it.
That is the one place the service touches the network, so it is where a test
puts a recording, or an application its own proxy.

The rules are also plain functions: `skyDaypart(scheme, now, sunTimes)`,
`isDarkAt(now, sunTimes)`, `skyConditionOf(weatherCode)` and
`skyPalette(condition, daypart)`. `SKY_CONDITIONS`, `DAYPARTS` and `SKIES`
are exported for building a picker.

#### The sky, moving (experimental)

The weather is drawn with a glow where the sun is, stars at night, in the
clear and wherever cloud parts, cloud that is solid only where it is thick and
frays into wisps at its edges, lit from the sun's side, with cirrus streaking
high above it, rain falling gently beyond the glass while water on it gathers
into beads and runs down in drops, and snow falling in three layers. It shows
through skylights, the surfaces that stand forward, and never behind a page. It
reads the sky from the nearest `data-palette`, so on a page `followTheSky`
keeps it follows along, and it takes the new weather when the palette changes.

The preview and every skylight use one WebGL 2 weather renderer. It
interpolates cloud layers, simulates water moving on glass and draws falling
snow. A final pass maps the completed image into the page's three
washes when text needs a quiet surface. It draws up to 30 frames a second
after interaction and drops to 15 for rain or 12 otherwise after five
seconds. Rain keeps its resolution. Hidden pages and offscreen canvases
suspend drawing. Skylights have a second way to show the sky, from pictures,
which is under [Low power](#low-power-experimental).
`paintSky(canvas, { scene })` is the same renderer without a skylight.

#### Pictures

A photograph is cast in the sky it is under, so that it belongs to the page,
and it stays cheerful there: under cloud, rain and snow, and early in the
morning, it keeps most of its color, and by day its white is brighter than the
page. A picture at dusk or by night is dimmer, and at night it has no blue.

`ContactAvatar`, `StartTile` and `LiveTile` do this with their pictures. For
your own there is `SkyPicture`, which is as large as you make it:

```tsx
import { SkyPicture } from "overlake"

export function Harbor() {
	return <SkyPicture src="/harbor.webp" alt="The harbor at seven" />
}
```

The image keeps its address. What is seen is cast over it as soon as it has
loaded, and again when the sky changes. A picture from another origin has to be
shared with your page
([CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)), or it
is shown as it was taken. Use a plain `img` where the exact colors matter, as
they do for something on sale, or for a picture that moves.

#### Skylights (experimental)

A skylight is an opening onto the sky. There are two components: `SkyWindow`
is the ground of a surface that stands forward, and `SkyLight`, below, is the
page's own.

The surfaces that stand forward carry a `SkyWindow`: the tiles (`StartTile`,
both faces of `LiveTile`), the
`AppBar`, a picker's sheet, the `MessageBox`, and a
`PushButton` while a mouse is on it. The weather shows through them and the page
between them stays plain. `data-sky-windows="off"` on an element, the root
included, closes the ones inside it. `data-sky-windows="still"` shows them at low power, below. The desk carries them in the
same places: the bar and the palette, the head of the calendar, the
list popover, the letters of the jump grid, the question and the foot of a
form.

A surface that should show the sky only in part sets `--sky-window-inset`,
as the desktop question does to stay clear over the row it is about.

Every skylight in a palette scope looks onto the same sky, so
the clouds run on unbroken from a tile to the bar under it, and stay where they
are as the page is scrolled. The sky is
drawn into a canvas the size of the window that is never shown, and each
skylight copies the part of it that lies behind it. That reaches surfaces a
mask on the page cannot, such as a dialog in the top layer, and it is drawn
only while some skylight is in view.

It comes in four depths. All of them are the sky in its own colors, and three
hold its light to where their text can be read: under a ceiling for light
ink, over a floor for dark, with a soft knee, so a sunset dims and is still a
sunset. A `SkyWindow` names one with `depth`:

- `quiet`, the default, is for small text. The ink stands 7 to 1 from the
  brightest or darkest the sky can get there, and second-line text 4.5. The
  bars, pickers and dialogs use it: until the sky is drawn they show
  `--bg-sky`, from `--sky-window-ground`, which the scope sets.
- `type` is for a few large words, such as the time on a lock screen. The ink
  stands 4.5 to 1.
- `tile` keeps a tile's own text at 4.5 to 1. On a light page that text is
  the ink, so the sky stays as bright as it is outside; under white text it
  would have to be so dark that its clouds were lost. A tile's color comes
  from `--sky-window-tile` and `--sky-window-on-tile`, which the scope sets.
  On a dark page the text is the tile's own, and the skylight also keeps
  the darkest sky a mild 1.5 to 1 from the page, so a tile is still a tile
  on a clear night.
- `deep` is the weather as it is. Keep text off that opening.

What is on the glass belongs to the surface, not to the sky: the drops, the
frost and the grain. They travel with a tile as it is scrolled, while the
clouds, the rain and the snow beyond stay behind it. The drops and the frost
fall behind their tile very slowly, 8 pixels in every 100, which gives the
glass some depth. The water is out of focus
at every depth, as the sky is. `data-grain="off"` cleans
it. Storybook's "Sky shows" toolbar picks the moving sky, the still one, or
neither.

#### Low power (experimental)

A sky that moves keeps the graphics processor at work for as long as it is in
view. `data-sky-windows="still"`, on the root or on any element, shows the same
skies from pictures instead:

```ts
document.documentElement.dataset.skyWindows = saving ? "still" : ""
```

No renderer is started, and nothing is drawn while the page is at rest. The
pictures are drawn again only when a surface moves, or the palette changes. In
rain there are drops standing on the glass, and none that run or fall. In snow
there is frost on it, and no flakes. The text stands as far from the sky as it
does over the moving one, at every depth.

Each sky was rendered in three shapes, wide, square and tall, and a screen has
the nearest one, cut to fill it. A picture is loaded when it is first shown:
one sky is 4 to 44 kB, and the glass 12 or 32 kB more.

It is up to the application when to ask for this, as no browser reliably says
that a battery is low. Someone who asks for less motion has the still sky
without being asked, and so does a browser without WebGL 2. It also suits a
page with many skylights or with several skies, as a sky that moves costs a
renderer for each palette in view.

#### A page's own skylight (experimental)

`SkyLight` cuts one plain opening in the flat ground of a screen. `x` and `y`
are where it starts and ends, in shares of the screen, so
`<SkyLight x={[0.62, 0.82]} />` is a strip from the top edge to the bottom
one, and `lean={0.36}` slants it into a parallelogram.

It touches no edge of the screen, or one edge, or two that are opposite, and
never a corner. Between opposite edges it sits best.
Keep type off it unless its `depth` is `type`, use one to a screen, and leave it plain: in the moodboard
that settled this, steps, folds, sashes, louvers and thick walls all lost.

#### Texture for flat ground (experimental)

`ContourBackdrop` draws the contours of land that is nowhere. The same `seed`
is always the same land. It levels off around anything marked `data-clear`
(or whatever `clear` selects), so the lines bend round type rather than run
under it. `relief={reliefToward("corner")}` raises the land only toward the
far edges, `hill` raises it under the pointer, and `form` draws it as `lines`
or `ticks`.

It is the ink, faintly, and it belongs on flat ground, not in a skylight. One
texture to a screen, with or without a skylight. Skylights in Storybook shows the
combinations that work.

#### Icons

`MetroIcon` draws an icon from its name. Some three hundred names are always
there, the weather among them, and some nineteen hundred more icons wait in
`overlake/icons`, which adds to your bundle only those you import. Both are in
Storybook, under Icon Set and Icon Library Set. Look there first, and use one
for what it is already used for. If you know an icon by its name in Radix Icons
or in Lucide, `docs/icon-names.md` in this package's repository says what it is
called here.

An icon from the library, or one of your own, is registered before the first of
them is drawn:

```ts
// icons.ts, which your application imports first
import { registerIcons } from "overlake"
import { anchor, cloudCheck } from "overlake/icons"

const icons = registerIcons({
	anchor,
	"cloud-check": cloudCheck,
	kite: `M13 3l8 8-8 12-8-12z`,
})

declare module "overlake" {
	interface CustomIcons extends Record<keyof typeof icons, string> {}
}
```

`kite` is then an icon like any of ours, and goes wherever a name does:
`<IconButton icon="kite" label="Fly" />`, a command's `icon`, a toast. Without
the second part it is still drawn, but TypeScript does not know the name.

Draw it as ours are drawn: strokes 2.25 wide on a square of 26, with square
ends. Leave 1.8 clear between two strokes that do not touch, and look at it at
20 pixels before you keep it.

#### Pixel icons

`PixelIcon` is for a mark in a margin or beside a word, where a `MetroIcon`
would be a blur: seven cells by seven, melted together at the corners as a
sigil is. There is an `error`, a `pest`, a `success` and a `presence`. It
takes the color of the text around it, and is seven pixels square: a cell is one
pixel, or whatever `--pixel` says.

#### Sigils (experimental)

`SigilMark` draws a sigil, a square mark, from a name:
`<SigilMark name="sheet 14" />` is always the same one. Capitals do not count,
and any number of spaces is one, so `John  SMITH` is drawn from `john smith`;
`condensedName` says what a name comes to. It is a picture of an
id, for telling documents and people without photos apart at a glance. It is
not for places, devices or days. It means nothing, so it is never an
application's icon or a button's. A name is drawn one way,
on eleven cells, at every size and in every component, so that a sigil learned
in a list is known on a page. Two people can still share one, though rarely,
so it proves nothing either. In a list give it 22 pixels, which is two to a cell.

A sigil is its name, and nothing else is behind it. Someone may still have it
drawn from an alias, their own or one a friend gave them: `SigilName`,
`ContactAvatar` and a desk list's rows take an `alias` beside the name, and
for `SigilMark` or a tile's `sign` give the alias as the name. When a name is
saved over, `renamed(person, name)` keeps the old one as the alias, so nobody
loses the sigil they look for. `SigilAlias`, beside the field, says so and
offers the new one. Drop the alias in its `onAccept`.

For a reversible mark, supply `uuid` or binary `bits` to `SigilMark` instead
of a name. These encode public identifiers. Anyone with the intact grid
can recover them. Keep the actual identifier and a label for actions.
The component chooses a grid from the payload and defaults to two CSS
pixels per cell with a 24 px minimum. Explicit width scales the same art.

For odd side n, let m = (n + 1) / 2. There are m(m + 1) / 2 independent
cells. Three bits select among eight drawings for visual balance and one
marks the start of the payload, preserving leading zeroes. `sigilCapacity`
reports the usable bits and `sigilSize` finds the smallest fitting side.
For example 32 bits fit 15 × 15, while a complete UUID fits 31 × 31.
`sigilToken(uuidBits(id))` builds a grid and `readSigilToken(grid)` recovers
the binary string. The decoder expects intact cells and offers no error
correction or authentication. A scaled preview may lose details.

Each sigil of a name is folded into one eighth of its square, so it
is the same in every mirror and no pinwheel can come up. Sigils with empty
corners are passed over, as four flared arms by themselves are somebody
else's medal, and so are those closed all the way round.

`look` is `ink` on the page, in the accent color. `hue` gives it one of the
colorclock's twelve instead: the color a person chose, or one chosen for a
document. Each sky casts that hue, as `--cast-red` and the rest, so it stays
legible on every page; at night a blue one goes grey, since there is no blue
at night. Over a skylight start with `ground`: it wipes the
grain off and takes the glass one even step darker, the same on every sky,
with a fine edge. It softens by itself as it gets bigger, so a large one and
a small one match. `polished` is cut into the glass and tinted with the page's
own color. `frosted` stands on the glass, soft and grained, with light along
its top and shadow along its foot; it is for small ones. Keep one small in a corner
of the skylight, or a few close together; centered and large is for a screen
with nothing else on it, such as a lock screen. `arriving` is for waiting:
a drop of ink lands in the middle, runs out along the strokes and draws in to
the sigil, which rests, loosens and runs back. When the wait is over it flows
on from wherever it is until it is whole.

`melts` is for a sigil whose own name changes in front of someone, as
`SigilName` has it beside a field. It runs together and draws out into the new
one in just under a second, and what the two have in common stays where it is. It
can be turned to another name halfway. Leave it off in a list, where a row is
given another person and nothing should move. `pattern` draws cells that have no
name behind them, for a logo.

`ContactAvatar` uses one for a person without a picture, and takes their
`hue`. `StartTile` takes `sign`, a name: with no picture the sigil is the
tile's face, half the tile across in its upper-right corner, and over a
picture it is tiny and white in the same corner.

#### Crosses (experimental)

`CrossMarks` puts small crosses where lines would meet, and leaves the lines
out. It marks the nearest positioned ancestor: `columns={3} rows={3}` stands
at the corners of four equal parts, and `columns={2} rows={1}` at the two ends
of a band. `pitch={64}` makes a field instead, that many pixels apart, for a
skylight; give it `look="frosted"`. They are decoration, so spacing
has to show the same grouping without them.

## Templates

Five whole applications, to copy and make your own. Each is a folder in
`templates`, which the package has in it. They are drawn with `overlake` and
`overlake/desk` and import nothing that you cannot.

| Template                                     | For                                          |
| -------------------------------------------- | -------------------------------------------- |
| [Dispatch](templates/dispatch/README.md)     | work to sort, hand out and move along        |
| [Post room](templates/post-room/README.md)   | what arrives, to read and be done with       |
| [Goods yard](templates/goods-yard/README.md) | several kinds of record that refer to others |
| [Ridership](templates/ridership/README.md)   | figures over time, and what they divide into |
| [Signal box](templates/signal-box/README.md) | a log that never stops                       |

```bash
cp -r node_modules/overlake/templates/dispatch src/dispatch
```

[templates/README.md](templates/README.md) says how to choose one, what a
project needs, and how all five are laid out.

## The desk

`overlake/desk` is the same language for a mouse, a keyboard and a trackpad:
Desktop in Storybook. It needs one more package, Floating UI, which places
what hangs from a row or a field. There is nothing to register for it.

There are two ways to set a desk out. `DeskFrame` is one application, from a
phone to a wall, whose columns you draw yourself; the
[templates](#templates) are made with it. `DeskWorld` is several places side by
side, of lists it draws for you, and is what the rest of this section is about.

```bash
pnpm add @floating-ui/dom
```

```tsx
import "overlake/globals.css"
import "overlake/components.css"

import { render } from "@atom.io/spa"
import { atom } from "atom.io"
import { desk, deskList, DeskWorld, mark, remove } from "overlake/desk"

type Song = { id: string; title: string; artist: string; loved: boolean }

const songsAtom = atom<Song[]>({
	key: `songs`,
	default: [
		{ id: `1`, title: `Night Bus`, artist: `The Platforms`, loved: true },
		{ id: `2`, title: `Slow Signal`, artist: `Quiet Cars`, loved: false },
	],
})

const songs = deskList({
	rows: songsAtom,
	line: (song) => ({
		primary: song.title,
		secondary: song.artist,
		flagged: song.loved,
	}),
	commands: [
		remove(songsAtom),
		mark(songsAtom, {
			id: `love`,
			label: `love`,
			keys: [`t`],
			field: `loved`,
			said: [`loved`, `not loved`],
		}),
	],
})

const music = desk({
	key: `music`,
	places: [
		{
			name: `library`,
			columns: [{ views: { songs, loved: songs.only((song) => song.loved) } }],
		},
	],
})

render(() => <DeskWorld of={music} />, document.body)
```

- **The records are the application's own.** `deskList` takes the atom they
  are in, how to write one as a line, and what can be done to them. `only`
  narrows a list to another view of it. `desk` sets lists out in places, and
  `DeskWorld` shows them. The desk keeps nothing but what the reader is doing.
- **A command is given records and changes the atom.** It is given the
  selected ones that are in view, or the cursor's when none are, and returns
  what to say on the row. `remove`, `duplicate` and `mark` are the usual ones.
  One of your own is `act(rows, store)`: set the atom with the `setState` it
  is given, and it works in whichever store the desk is in.
  Whatever a command changes in the lists on the desk can be undone, with
  nothing more to write.
- **A form keeps no values.** Every control takes `value` and `onChange`.
  `FormSheet` takes its `columns`, each a title and a view, as `PivotView`
  takes its items.

How it behaves:

- **One plane of places.** Each place is a panorama with the window opened
  wide enough to see all of it: its sections are columns, and the bars
  between them drag. Alt and one notch of the wheel, a pinch, or Space pulls
  back to see every place at once, each reduced to its name and a sketch of
  its rows. Only the plane moves while it does: the rows change to their
  sketch at once instead of fading there one by one, and the far view's
  ground is drawn after the plane has arrived, so the move keeps its frames.

- **A timetable.** Rows are 34 units tall, 27 pixels at a mouse's
  density, and set on shared columns. The
  only structure is type and alignment. Somebody's name has their sigil
  before it, the same one in every list.

- **Any window.** A place shows as many whole columns as it has room for,
  measured from its own box and not the window's, so a desk in part of a
  window behaves as one in all of it. A list's column is never narrower than
  288 pixels: one in a phone's room, two from 656, three from 960. Two are the
  cursor's column and one beside it, and the pair moves only when the cursor
  leaves it; the place's header names every column, for the one out of
  view. A form's column needs 320, so a form has two from 704 and three from
  1040\. Under 1264 pixels a row folds in two, with what it is about under who
  it is from, so nothing is dropped to save room, and a list keeps the row
  being read when its rows change height. The desk is the window's height,
  however short, and keeps clear of a notch and a home bar. Keys there is no
  room for along the bottom are left out, the last first. How tall a row is,
  and whether keys are named at all, follow the device and not the room: a
  finger gets taller rows and no keys. Past 1888 pixels the columns stop
  growing, and the room left over opens onto the sky.

- **Pivots that peek.** A column's views are a pivot at a third of the phone
  surface's size, cut off by the column's edge. The wheel turns them when the pointer is
  on them, and a mark says so. A sideways swipe on a trackpad turns them from
  anywhere in the column.

- **One cursor.** The pointer and the keys move the same cursor. WASD, HJKL
  and the arrows all move it; with Shift they slide the window to the next
  place, and 1 to 9 go straight to one, unless something else is pinned to
  that figure.

- **Keys under the left hand.** `x` deletes, `c` duplicates, `v` selects, `f`
  flags, `r` marks read, `z` undoes and Shift+`z` redoes, `q` and `e` turn
  the pivot. There is no mode to enter.

- **Hints, hung off what they are about.** `?` turns them off and on. They
  have no glow and take no color of their own, and they are the same size
  wherever they are: small type beside a key drawn as a key, an upright
  rectangle 14 by 18 pixels, square at the corners, with its letter on it.
  The key has no ground either; it is set off the way the type is. Only what
  acts on the thing a hint hangs off is hinted there: undo and redo act on
  the whole desk, so their keys are along the bottom with the others.
  - _On a row: the action rail._ A row is a small thing to point at, so its
    hints belong to it and not to the pointer. Rest the pointer on a row,
    right-click it, let the keys rest, or press Tab or the menu key, and the
    row hangs a rail under itself: a line of type with no ground, cut out of
    the rows beneath by a hard line of the page's color round every letter. No
    row moves or fades for it. It holds on to its own row by four pixels; it
    is never wider than its row, and at the bottom of a
    list it goes over the row instead. Floating UI places it,
    through `@atom.io/spa/floating`.

    Each hint is a button as well, which does what its key does and leaves
    the rail out, as the key does. A press of it does not take the keys from
    the desk. However the rail was asked for, the pointer can reach it: one
    the keys put out stays while the pointer heads for it, and the rows the
    pointer crosses on the way do not take the cursor. Once the pointer turns
    away, it has the cursor again.
  - _On a canvas: at the pointer._ Hints sprung from the pointer are only for
    a target big enough to be inside of, where no edge is near enough to hang
    anything from and the pointer is the only thing that says which part is
    meant. The canvas in Storybook is one, under Desktop, Pointer Hints: its
    keys act where the pointer is, and a rest or a right-click springs their hints out there, from three o'clock
    clockwise to six. They are type with no ground, lifted off the sheet by a
    second copy set off in the ground color; packed, with two pixels between
    one key and the next; below the pointer and to its right only, and never
    more than three deep. `KeyFan` draws them, and `HintPlate` is each one.
    Near an edge they do not turn around; `placeHints` changes their shape instead, from a bow to a block, a row or a column,
    and then cuts each hint down to its key.

- **A wheel clicks and a trackpad carries.** One click of a mouse wheel is
  one step, wherever the wheel steps something: Alt and one click pulls back
  or comes in, and one click over a column's headers turns its view. Fingers
  on a trackpad are not clicks. Going sideways over a column they carry its
  page with them, with the next view's page beside it, the way a finger
  carries a pivot on the phone surface. Past the middle the page turns; let go a
  fifth of the way along it turns too, and short of that it goes back. One
  swipe turns one page, however long it coasts. No browser says which of the
  two it is hearing, so the desk goes by what each sends: a wheel's old
  measure of 120 to the click, a first event that is a jump, or a small one
  that nothing follows.

- **Nothing is said from the edge of the window.** A desk has no toasts and
  no line of news. Whatever is done to a row is said on that row: `RowNote`
  sets a word on its upper edge, which goes by itself after a moment, and a
  form's row says it in its own remark. The bar at the bottom only says
  where the cursor is and which keys to start with.

- **Everything by name.** The backtick, `/` or `p` opens a palette of all that
  can be done, found by typing, with each command's key beside it. From
  there a command can be pinned to a figure, or to Shift and a figure: it is
  then a segment of the bar, and that key does it. Holding Shift shows the
  ten pinned to Shift. On a phone the bar is undo, redo, zoom and the palette.

- **Two keys left and right, two keys no and yes.** `q` and `e` go left and
  right wherever there is a before and an after: a pivot, a month, a group of a
  list. Under them, `c` cancels and `v` confirms in every question. On the
  timetable the same two keys still duplicate and select a row, which is not
  yet settled.

- **Motion sized to the input.** A keystroke gets less than a click.

- **The controls, on a sheet of rows.** Control Set is a form set like the
  timetable: a name, a control and a remark on shared tracks, one row tall.
  Tab goes on, and so do W and S, J and K and the arrows unless a letter is
  being typed; A and D, H and L and the sideways arrows change the row they
  are on. What each phone-surface control became:

  | Phone                  | Desk         | What changed                                               |
  | ---------------------- | ------------ | ---------------------------------------------------------- |
  | `TextBox`              | `FormField`  | one row tall; the name sits beside it, not above           |
  | `ListPicker`           | `FormPicker` | type to narrow; the list floats and never moves the rows   |
  | `RadioButton`          | `FormChoice` | every option in view on one line, like a pivot             |
  | `CheckBox`             | `FormCheck`  | a 16 pixel box; Space ticks it                             |
  | `ToggleSwitch`         | `FormSwitch` | small enough for a row; left and right set it              |
  | `RangeSlider`          | `FormSlider` | a hairline with its figure; the wheel steps it             |
  |                        | `FormNumber` | a figure to type, or a short sum; drag across it to run it |
  | `PushButton`           | `FormButton` | one row tall; it can print its key                         |
  | `DatePicker`           | `FormDate`   | see below                                                  |
  | `PageHeader`, `AppBar` | `FormSheet`  | a heading above and a line of keys below                   |

- **A date you type or walk.** The desk's date field shows `2026-12-04` and
  takes eight digits straight into it, each replacing the figure it stands
  on. Enter drops a month under it, set like a page of the timetable: seven
  columns of days and one of week numbers, under a heading set like a pivot's
  with the months to come beside it. The cursor keys walk the days, a week at
  a time up and down; `q` and `e` turn the month, with Shift the year; `t` is
  today; one click of the wheel or one swipe turns the month. Floating UI places it.

- **A long list with its letters in the margin.** Lists and Folds has
  `JumpList`, the desk's `LongList`. No row is spent on a group heading: each
  group's letter hangs in the margin beside its first row and stays at the top
  while the group passes. `q` and `e` go a group back and a group on. The
  phone surface's jump list, a sheet with every letter, is here a small
  block of tiles that drops from the letter it was asked from. `g` brings it
  out, or a click on a letter in the margin; then a letter is a place to go
  and not a command, so `g` then `k` is two keystrokes to anything under K.
  The arrows walk the tiles and Enter goes to the lit one. Letters with
  nothing under them are dim. The list is one Tab stop, and Tab leaves it.

- **Rows filed under rows.** `DeskFold` is the desk's `ExpanderView`: a row
  one row tall that says what is inside it while it is shut. Open, its rows
  hang from a rule on the column's own tracks, so the controls inside line up
  with the ones outside. Right opens it and left shuts it, as they set a
  switch; Enter, Space or a click turns it over; the cursor skips what a shut
  fold holds. The rows arrive together from a few pixels up, not one after
  another from 150 as they do on the phone surface.

- **A question, asked where you are looking.** `DeskMessage` is the desk's
  `MessageBox`, but it is not docked to the top of the window as the phone
  surface's is. It hangs off the row or button that had the keys when it was asked, as
  wide as that row, as though the row had opened downward. The rest of the
  page is washed back and that row is not. Its answers lie in the order of
  their keys, `c` to cancel on the left and `v` to confirm on the right,
  and each prints its key. Enter gives the one the keys are on, which is
  confirm to begin with; the arrows and Tab go between them, and Escape
  cancels. It is a native modal `<dialog>`, so the page behind takes no keys
  until it is answered, and the keys go back to the row afterwards.

## What the evaluation found

**It works.** The package exports 84 components, one CSS Module
each, and `lasertag check` reports no dead CSS.

What Lasertag made easier:

- One root tag and one class per component left no naming to do. Metro's parts
  (`tile-art`, `switch-thumb`, `panorama-track`) became tags, and the
  stylesheets read like the markup.
- The ownership checks caught real mistakes. Twice a component styled an
  element sitting beside `{children}`, which would have leaked onto whatever a
  caller passed in. Both were fixed by giving the caller's content its own
  slot.
- `header-main-footer-as-group` and the other lint rules needed no exceptions.
- State as `data-*` attributes fed from atoms styled cleanly with `&[data-…]`.

Where it pushed back:

- **A parent cannot choreograph children it does not own.** A feathered
  turnstile staggers the tiles in a `TileGrid` and the rows of a page, none
  of which the turnstile renders. In CSS that means selecting `> *` across an
  ownership boundary, and the first version did, under the package's one
  `@lasertag-disable`. Where the stagger could be kept inside the component,
  it was: `ExpanderView` and `LongList` took `items` rather than `children`
  and wrapped each in their own `<li>`. That was sound, but it bent the API.
  SPA's `mapChildren` now lets `ExpanderView` take children and wrap each
  one; `LongList` keeps its rows as data, which its jump list groups. The feathered
  `TurnstileView` now goes a third way: a `FeatherGroup` (or a `TileGrid`
  with `feather`) marks whose children take part, and script animates them
  (`feather.ts`), because it has to measure which parts are on screen and
  which one was pressed anyway. The package now has no `@lasertag-disable`,
  but only because the choreography left CSS, where Lasertag has nothing to
  say about it, for better and worse.
- **Callers cannot restyle a component's root**, so every layout variation a
  caller might want has to be a prop. `PushButton` grew `stretch` for exactly
  this reason. Expect a component library on Lasertag to carry more props
  than a utility-class one.
- **Theming sits outside the analysis.** The palette tokens and the
  `[data-palette]` scopes are global CSS. Lasertag has
  nothing to say about them, for or against.

What SPA made easier or harder:

- Hyphenated tags are typed out of the box, so Lasertag's custom roots needed
  no declarations.
- There are no portals. Overlays use `<dialog>` and the top layer instead,
  which turned out to be the better design.
- Under `exactOptionalPropertyTypes`, forwarding an optional prop from one
  component to another needed `| undefined` on the receiving side. Every component with an
  optional prop now takes its props through SPA's `ForwardableProps`, so an
  application can pass `undefined` through to any of them, as it would leave
  the prop out.
- `@atom.io/spa` is alpha software, and this package needs 0.0.19 or later. Its
  API may move under this package, as it did in 0.0.16, when `style` went from a
  CSS string to an object. So the oldest version that will do may move up too.

What was not evaluated:

- **Some of it, by a test.** The unit tests cover the calendar and clock
  arithmetic, the data table's sorting and search, the chart's axis, and the
  placing of the desk's hints. The browser specs drive the pickers, the text
  boxes, the rating, the status bar, the long and multiselect lists, the
  pivot, the page transitions, the data table and chart, and the desk, with
  real keys and a real pointer. The components no spec drives, among them
  the tiles, the panorama, the app bar, the message box, the toast, the
  context menu and the expander, have only the type checker, Lasertag,
  ESLint, and screenshots of their stories in headless Chromium.
- **Other browsers and real touch.** Only desktop Chromium was run. The
  panorama parallax uses scroll-driven animations; a browser without them
  holds the panorama's title and backdrop still. The pivot's header strip
  uses the Web Animations API. The feathered turnstile did too, until mobile
  Safari was seen leaving parts stuck part of the way through; it now sets
  each part's pose from script once a frame. The author confirmed the cure
  on a phone; no WebKit browser was available to test it here. The pivot's drag and flick, and a
  wheel's glide, were exercised with synthetic pointer events, not a finger.
  `LongList` and `PivotView` do not yet offer their rows and headers to a
  feathered turnstile.
- **Assistive technology.** Roles, labels and focus outlines are in place, but
  nothing was run through a screen reader.
- **Publishing.** `pnpm --filter overlake build` writes `dist` with
  `vp pack`: the components compiled by SPA's own plugin, their types, one
  `components.css` with classes named `overlake-…`, and the global
  stylesheets and tokens as they are. Segnavia is a dependency, which the
  stylesheet imports by its name, so an application needs a bundler that
  follows such an import, as Vite does.
