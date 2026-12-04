# overlake

A component library for [`@atom.io/spa`](https://www.npmjs.com/package/@atom.io/spa)
in the Windows Phone 7 design language, written to the Lasertag conventions.

Overlake is a codename, and may change. The longer plan is a cluster of
packages: one set of module stylesheets, checked continuously against
component implementations in several frameworks. This package is the first of
those, for SPA, and for now the stylesheets live in it beside the components.

This package is an evaluation: can Lasertag carry a whole component library?
The short answer is yes. The findings are [at the end](#what-the-evaluation-found).

- [docs/style-guide.md](docs/style-guide.md) is the design language, restated
  for the web.
- [docs/wp7-reference-digest.md](docs/wp7-reference-digest.md) is the evidence:
  every duration, curve and dimension, with where it was read.

## Try it

```bash
pnpm --filter overlake storybook
```

Storybook is a React application and the library is not, so each story mounts
an SPA view inside a small React host (`stories/SpaStage.ts`). The toolbar's
accent control moves the whole page around the Colorclock, and its palette
control swaps the Colorclock for one of the fixed palettes below.

```bash
pnpm --filter overlake run check:types
```

```bash
pnpm --filter overlake run check:lasertag
```

```bash
pnpm --filter overlake run check:eslint
```

## Use it

```tsx
import "overlake/globals.css"

import { render } from "@atom.io/spa"
import { PageHeader, StartTile, TileGrid } from "overlake"

function StartScreen() {
	return (
		<start-screen>
			<PageHeader application="My phone" title="start" />
			<TileGrid>
				<StartTile title="Mail" count={3} />
				<StartTile title="Music" hue="orange" />
			</TileGrid>
		</start-screen>
	)
}

render(StartScreen, document.body)
```

The package exports TypeScript and CSS Modules as source. The application's
bundler needs the SPA Vite plugin and CSS Modules; there is no build step here
yet.

State that more than one component cares about lives in atom.io atoms, which
the package exports beside the components. For example, any component can
move a `TurnstileView` or raise a toast:

```ts
setState(turnstileAtoms, "settings", turnstileForward("theme"))
setState(toastAtom, raiseToast("Messaging", "Ana: are we still on for six?"))
```

An application that uses its own atom.io store, rather than the implicit one,
must install these atoms into it.

### Typeface

`globals.css` brings Brahmin with it. To set everything in another typeface,
say so once, after the import:

```css
@import "overlake/globals.css";

:root {
	--font-family: "Inter", system-ui, sans-serif;
	/* Metro's four weights, as your typeface has them. */
	--font-weight-light: 300;
	--font-weight-semilight: 300;
	--font-weight-normal: 400;
	--font-weight-semibold: 600;
}
```

Every component takes its family and weights from these five tokens. Give
`--font-weight-light` a true light if the typeface has one: the large type is
most of the look. If you never want Brahmin's files in your bundle, import
`overlake/base.css` instead, which is `globals.css` without them;
`overlake/brahmin.css` is the typeface by itself. The Storybook toolbar
has a Typeface switch that does exactly this.

### Form controls

`TextBox`, `CheckBox`, `RadioButton`, `ToggleSwitch` and `RangeSlider` each
take a starting value (`defaultValue`, `defaultChecked`) or a driven one
(`value`, `checked`). A driven control stays where the prop says, as
`@atom.io/spa` restores any edit the prop does not agree with, so keep its
value in an atom and update that from `onInput` or `onChange`. For a control
that should simply start somewhere and then be the person's, use the
`default` prop.

## What is in it

| Group      | Components                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| Type       | `TextBlock`, `PageHeader`, `MetroIcon`                                                                                      |
| Tiles      | `StartTile`, `LiveTile`, `TileGrid`                                                                                         |
| Navigation | `TurnstileView`, `FeatherGroup`, `PivotView`, `PanoramaView`, `PanoramaItem`, `AppBar`                                      |
| Controls   | `PushButton`, `IconButton`, `LinkButton`, `TextBox`, `CheckBox`, `RadioButton`, `ToggleSwitch`, `RangeSlider`, `ListPicker` |
| Feedback   | `ProgressBar`, `MessageBox`, `ToastBanner`, `ContextMenu`                                                                   |
| Lists      | `ListRow`, `LongList`, `GroupHeader`, `ExpanderView`, `CountBadge`, `ContactAvatar`                                         |

## Coming from shadcn/ui

The aim is parity with what shadcn's core set lets you build, not a
one-for-one copy. Metro answers several of the same needs with a different
shape.

| shadcn/ui                   | Here                                     | Note                                                 |
| --------------------------- | ---------------------------------------- | ---------------------------------------------------- |
| Button                      | `PushButton`, `IconButton`, `LinkButton` |                                                      |
| Input, Textarea, Label      | `TextBox`                                | the header is the label; `multiline` for a text area |
| Checkbox, Toggle            | `CheckBox`                               |                                                      |
| Radio Group                 | `RadioButton`                            | group by `name`                                      |
| Switch                      | `ToggleSwitch`                           |                                                      |
| Slider                      | `RangeSlider`                            |                                                      |
| Select                      | `ListPicker`                             | unfolds in place; no floating list                   |
| Tabs                        | `PivotView`                              |                                                      |
| Carousel                    | `PanoramaView`                           |                                                      |
| Card                        | `StartTile`, `LiveTile`                  | a tile is always a door, so always a button          |
| Dialog, Alert Dialog        | `MessageBox`                             | docked to the top of the screen                      |
| Sonner, Toast, Alert        | `ToastBanner`                            | one toast at a time                                  |
| Dropdown Menu, Context Menu | `ContextMenu`                            | `trigger="press"` for a dropdown                     |
| Menubar, Sheet, Drawer      | `AppBar`                                 | four icons and a menu                                |
| Accordion, Collapsible      | `ExpanderView`                           |                                                      |
| Progress, Spinner, Skeleton | `ProgressBar`                            | five dots when the length is unknown                 |
| Avatar                      | `ContactAvatar`                          | square                                               |
| Badge                       | `CountBadge`                             |                                                      |
| Scroll Area, Table          | `LongList`, `ListRow`                    | grouped rows with pinned headers                     |
| Typography                  | `TextBlock`, `PageHeader`                |                                                      |

Left out on purpose, because the language has no place for them:

- **Separator.** Space and type size separate things.
- **Tooltip, Hover Card, Popover.** Nothing here responds to hover.
- **Breadcrumb, Pagination, Navigation Menu, Sidebar.** Depth is a turnstile;
  breadth is a pivot or a panorama.
- **Aspect Ratio, Resizable.** Layout utilities, not Metro controls.

Not built yet, and worth building: a date and time picker (the phone's
looping selectors), a full-page list picker for long lists, an autocomplete
box, and a data table.

## Palettes

With nothing set, color comes from the Colorclock and `data-accent` picks the
hue. Put `data-palette` on any element and everything inside it takes a fixed
palette instead:

```html
<html data-palette="kim-orange"></html>
```

| Name           | Page      | Tiles     | Ink on tiles | From                                    |
| -------------- | --------- | --------- | ------------ | --------------------------------------- |
| `wp-blue`      | black     | `#1ba1e2` | white        | Windows Phone 7, dark theme, blue       |
| `wp-green`     | black     | `#339933` | white        | Windows Phone 7, dark theme, green      |
| `kim-grey`     | `#bcbcbc` | `#dcdcdc` | black        | Andrew Kim, "The Next Microsoft" (2012) |
| `kim-charcoal` | black     | `#262626` | white        | the same                                |
| `kim-orange`   | black     | `#ff420a` | white        | the same                                |
| `kim-lime`     | `#bcbcbc` | `#cbff00` | black        | the same                                |
| `kim-cyan`     | black     | `#7bddea` | white        | the same                                |
| `kim-navy`     | black     | `#14285b` | white        | the same                                |

A palette is four colors in `src/palettes.ts`: page, ink, tile and ink on
tile. `pnpm --filter overlake run tokens` works every other token out from
those four, into `src/tokens/palettes.css`. `PALETTES` and `PALETTE_NAMES` are
exported for building a picker.

Two palettes are light, so components no longer assume a dark page. Three
pairs of tokens carry what "accent" used to do alone:

- `--color-tile` and `--color-on-tile`: tiles, avatars, group headers, toasts.
- `--color-fill` and `--color-on-fill`: the "on" part of a control, such as a
  switch, a slider, a progress bar or an accent button. It is the tile color,
  or the ink when the tiles are grey.
- `--bg-wash-1` to `--bg-wash-3`: the page color stepped toward the tile
  color, for large quiet surfaces behind content such as `DitherBackdrop`
  (experimental). The step is the same in every palette and under every
  Colorclock accent, and the generator fails if second-line text would fall
  under 4.5 to 1 on the strongest.
- `--grain-blend`, `--grain-opacity` and their `--grain-ground-*` pair: how
  `NoiseGrain` (experimental) lays its noise on. The blend depends on how
  light the page is, because soft light does nothing to black or white.
  Grain belongs to a surface, so each `NoiseGrain` has its own. A `StartTile`
  carries one that shows only inside an element with `data-grain`.
- `--color-accent`: text and outlines on the page. It is the tile color when
  that reads on the page at 4.5 to 1, and otherwise the same hue made lighter
  or darker until it does.

A palette is the whole scheme, so inside one the `hue` props and nested
`data-accent` scopes do nothing. Palettes can nest: a dark panel on a light
page is `data-palette="kim-charcoal"` on the panel.

Kim's deck gives no values. The colors were sampled from his slide, and the
rules above for text and controls are this library's, not his. He drew
`kim-cyan` with white ink on pale cyan, which is about 1.6 to 1; it is kept as
drawn.

## What the evaluation found

**It works.** Thirty components, one CSS Module each, and `lasertag check`
reports no dead CSS with a single suppression in the whole package.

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
  it was: `ExpanderView` and `LongList` take `items` rather than `children`
  and wrap each in their own `<li>`. That is sound, but it bends the API, and
  a library of staggered motion will meet this often. The feathered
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
- **Theming sits outside the analysis.** The Colorclock tokens and the
  `[data-accent]` and `[data-palette]` scopes are global CSS. Lasertag has
  nothing to say about them, for or against.

What SPA made easier or harder:

- Hyphenated tags are typed out of the box, so Lasertag's custom roots needed
  no declarations.
- There are no portals. Overlays use `<dialog>` and the top layer instead,
  which turned out to be the better design.
- Under `exactOptionalPropertyTypes`, forwarding an optional prop from one
  component to another needs `| undefined` on the receiving side.
- `@atom.io/spa` is at 0.0.14. Its API may move under this package.

What was not evaluated:

- **Tests.** There are none. The checks are the type checker, Lasertag,
  ESLint, and screenshots of every story in headless Chromium.
- **Other browsers and real touch.** Only desktop Chromium was run. The
  panorama parallax uses scroll-driven animations; a browser without them
  holds the panorama's title and backdrop still. The pivot's header strip
  uses the Web Animations API. The feathered turnstile did too, until mobile
  Safari was seen leaving parts stuck part of the way through; it now sets
  each part's pose from script once a frame. The author confirmed the cure
  on a phone; no WebKit browser was available to test it here. The pivot's drag and flick were exercised
  with synthetic pointer events, not a finger.
  `LongList` and `PivotView` do not yet offer their rows and headers to a
  feathered turnstile.
- **Assistive technology.** Roles, labels and focus outlines are in place, but
  nothing was run through a screen reader.
- **Publishing.** No build and no emitted declarations. Brahmin's font
  files are meant to ship with the package, by the author's decision; the
  license they ship under is not yet written down here.
