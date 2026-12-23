# overlake

## 0.1.0

### Minor Changes

- ba524ba: `ContactAvatar` shows a person's picture, or the sigil for their name when there is none. It no longer cuts a name down to initials, so `fallback` is gone. `StartTile` takes `image`, a photograph that fills the tile with the title over its corner, for a person pinned to Start.
- ba524ba: 🎨 The page at dawn is pastel blue under a clear or a partly cloudy sky, where it was apricot and rose. Their tiles keep the colors of the sunrise.
- ba524ba: 🎨 A clear day keeps all of every color cast in it, and a partly cloudy day and the two brightest dawns keep nearly all. `--cast-*` are truer there.
- ba524ba: ✨ Every sky has its own `--color-error`, `--color-warning` and `--color-success`, each as near red, orange and green as reads on that page as text does. The fixed colors read on none.

  ✨ `ProgressBar` takes `captioned`, which writes its label and how far along it is, and `stopped`, `paused` or `failed`. What is left to do is a hairline along the foot of the bar, so the two are told apart by thickness on every sky.

  ✨ `DataTable` folds each row in two where it is too narrow for its columns, instead of scrolling sideways, and its header folds the same way, so each name still stands over its column. With a mouse its rows are 34 units high, and 40 with check boxes. A selected row keeps its ink and gets an accent bar, headers hold still when a search matches nothing, and the search has its own clear.

  ✨ `DataChart` takes its series colors from the sky's casts, draws square line ends and a square point, and names a line at its end or in a legend, never both.

  ✨ Text boxes, the autocomplete box, picker fields and the in-place `ListPicker` are grained, as every ground is.

  ✨ `ToastBanner` is a window onto the sky, as a tile is, with its glyph and text centered. It and `MessageBox` stop short of both sides of the screen and are no wider than a phone, and on a phone `MessageBox` stands on the bottom edge, near the thumb.

  ✨ `ContextMenu` hangs from what it is for and lines up with it, whatever asked for it, and never covers it. Only a target taller than a third of the window has it at the pointer instead. It stays on the screen, giving up width before its place, and is grained.

  ✨ Pickers no longer cover the screen. `PickerPage`, which the date, time, span and days pickers and a `ListPicker` with many items open, is a sheet as tall as what is in it, with the page in view around it: on the bottom edge of a phone, and in the middle of anything wider. A touch beside it leaves. All of it is one window onto the sky, as a `MessageBox` is, and without `onKeep` it has no tick. `ListPicker` marks its chosen item with a bar and heavier type.

  ✨ `PushButton` opens onto the sky while a mouse is on it.

  ✨ `StatusBar` takes focus, and shows its indicators when it does.

  🐛 `MessageBox` no longer puts the focus on a `danger` action when it opens.

  🐛 `IconButton` shows one focus ring, and its ring lines up with its neighbors' whether or not it has a label.

  🐛 `TimeSpanPicker` says "1 hour", and writes a length without seconds as `1 h 30 min`, which `1:30` could not tell from a minute and a half.

  🐛 `StarRating`'s empty stars stand clear of its filled ones.
- ba524ba: A tile with the sky in it has dark text on a light page, so the sky keeps its clouds and its brightness by day and at dawn. Dusk and night are as they were, and so is a tile with no sky in it. The two colors are new tokens, `--color-sky-tile` and `--color-on-sky-tile`; a component of your own with a `tile` window should read them through `--sky-window-tile` and `--sky-window-on-tile`. A palette set further in than `data-sky-windows` now gives its windows its own colors.
- 2de21e9: ✨ `overlake/desk` has what the templates are made with: `DeskFrame`, `FrameColumn`, `LedgerTable`, `RecordSheet`, `FilterLine` and `SigilName`, over `recordList`, `savedViews` and `findLine`.
- ba524ba: ✨ `overlake/desk` is overlake for a mouse, a keyboard and a trackpad. `desk` and `deskList` take an application's own records, and `DeskWorld` shows them as a timetable of places and columns, with one cursor, a key for everything, undo, and a palette that finds any command by name and pins it to a figure. `FormSheet` and the `Form*` controls are a page of controls one row tall, each with `value` and `onChange`. `JumpList`, `DeskFold` and `DeskMessage` are its long list, its fold and its question; `HintPlate` and `KeyFan` teach the keys of a canvas.

  `@floating-ui/dom` is an optional peer dependency. Only `overlake/desk` needs it.
- ba524ba: Grain, type and seals now keep one measure on every sky, as settled in the moodboard's sixth round. `NoiseGrain` adds texture without changing a surface's color, at a step solved for each palette; its `blend` loses `ground`, which is the default, and `--grain-image` gives way to the two images of `grainHalves`. Windows onto the sky keep the sky's own colors and hold its light to where their text reads, with a new `type` depth for large words. `SigilMark`'s `ground` look is an even step darker than the glass. Clouds drift at a quarter of their old speed.
- ba524ba: `--color-fill` is the tile color in every palette. On `cloudy-dusk`, `cloudy-night` and `snow-night` it was the ink, which is also the color of a thing pressed, so pressing a highlighted row or an accent button there showed nothing.
- ba524ba: Commands are one list in `overlake/foundations`. A `Command` has a `label`, the word or two every button for it says, and a `title` where there is more to say, as in the palette. While it is `off` it does nothing and says why; `off` can be written as `empty && "nothing is here"`. `titleOf`, `whyOff` and `runCommand` read one the same way everywhere.

  The keys that mean one thing in every application are given by a command's `role`: WASD, HJKL and the arrows move, `q` and `e` turn the view, `z` undoes and with Shift does it again, `x` takes away, `c` copies, `v` picks, and the backtick or `p` opens the palette.

  `checkCommands` says what is wrong with a list: a key of a role on a command without it, a label of more than two words, or an id used twice.

  A `Hotbar` has twenty slots: ten for the figures and ten for Shift and each. Given one, `commandFor` finds what is pinned to a figure before anything else. `slotFor` knows a figure by its place on the keyboard, so it is found on one that types figures only with Shift, and `slotKey` names a slot's key. A hotbar kept with ten slots is still read.

  Shift and `z` no longer undoes where there is nothing to do again.

  `sideways` reads a press to the left or the right as a step back or on, and leaves chords to the browser. `WheelReader` has `carry`, for what a trackpad carries along, such as a slider: a click of a wheel is one step, and fingers go as far as they go.
- ba524ba: 📐 One left edge. `PageHeader` no longer indents itself: the application's name starts on the left edge of whatever holds the header, as the page under it does, and a `PanoramaItem`'s header and content share an edge too. A title too long for a phone is set a size smaller, and heavier to keep its strokes, so that it is never cut off. The name stands clear of the title under it, there and over a `PivotView`.

  🖱️ A mouse drags a `PanoramaView`. On letting go it settles on the nearest section, or the next one after a flick.

  🔲 `LiveTile` always shows its name in its lower left corner, as a `StartTile` does. While the title block is half way over, the artwork draws back whole into the half it leaves. A long title is set smaller, not cut. A count on a tile's sign does not move it: the sign is cut away around the count. Over a picture the sign is in the upper-left corner, out of a count's way. A count no longer takes the shadow of a name over a picture.

  ⌨️ A feathered `TurnstileView` gives the keys to the page that arrives, as a plain one does, and going back gives them to the control the page was left by.

  🗂️ `LongList` pins only a header's square: there is no band behind it. `GroupHeader` is a window onto the sky, as a tile is. The jump list is a `PickerPage`, a sheet with the list in view around it: every letter at once, five across, outlined as a button is where there is a group, filled for the group it came from, and barely there where there is none. Groups named in words are set as a `ListPicker`'s items are. `ListRow` takes `trailing`, for a count at the row's far end.

  ✏️ `TextBlock`'s `title-3` is strong, so that it leads the text it heads, and stands clear of what comes before it. The delete, skip, undo and redo glyphs no longer fill in at bar size, and there are two new ones, `command` and `overview`.
- ba524ba: Grain and windows onto the sky are on by default. Tiles, bars, pickers and dialogs show the weather without being asked, and tiles carry grain; `data-sky-windows="off"` and `data-grain="off"` on any element turn them off inside it. `SigilMark`'s `polished` and `frosted` looks are drawn again after the moodboard's fifth round, and `CrossMarks` sets small crosses where lines would meet.
- ba524ba: Overlake works in an application's own atom.io store. `overlakeStates`, and `deskStates` from `overlake/desk`, are every state there is to install in a `Silo`; some that components needed were not exported before. `desk` and `followTheSky` take the `store`, and a desk command's `act` is given it beside its rows.
- ba524ba: `PageGround` gives a page its own grain: put one first in a page and it lies behind everything else there, in the page color.
- ba524ba: 🎞️ `PanoramaView`'s backdrop is now its slowest layer. It pans the way the title does, a third as far, and is only that much wider than the window, so no edge of it can come into view. `--panorama-backdrop-rate` sets another share of the title's travel, and `--panorama-backdrop-width` still sets a width outright. `--backdrop-travel` is gone: the travel is always the width less the window's.
- ba524ba: `LiveTile` takes several pictures as its `image` and goes through them, each drifting slowly. A number standing where an icon would, like the day on a calendar tile, is semibold, to match the strokes of the icons beside it. The `mail` and `delete` glyphs no longer show the ends of their strokes past the corners, and there are three new ones: `undo`, `redo` and `pause`.
- ba524ba: `PixelIcon` is an icon as small as one can be: seven cells by seven, melted together at the corners as a sigil is, for a mark in a margin or beside a word. The first four are `error`, `warning`, `success` and `presence`.
- ba524ba: Rain has the same rich cloud deck at dawn, dusk and night as by day, each in its own colors, a cloudy night has more shape to its clouds, and drops on the glass are softer and out of focus. Drops run once they reach one critical size, leave trails as wide as themselves, join when they all but touch, move into the drops they take in, and no longer stand in a wet trail.
- ba524ba: A name now has one sigil at every size and in every place. `SigilMark` draws a `name` on eleven cells, and `family`, `cells` and `ink` apply only to a sign dealt from a `seed`; `namedSigil(name)` gives the same options to `sigilPath`. Names get new signs. The application bar stands in from both sides of the screen, in line with the page's margins, and runs off the bottom alone.
- ba524ba: 🧹 Breaking: `DitherBackdrop` is gone, with `ditherPattern` and `ditherMask`. The ground behind a page is `PageGround` or `ContourBackdrop`, and the sky shows through windows, never behind a page.
- ba524ba: Segnavia, the successor to Brahmin, is the default typeface, from `@librefonts/segnavia`, which overlake now depends on in place of shipping font files of its own. `overlake/brahmin.css` is now `overlake/segnavia.css`. Segnavia numbers its weights lower, so `--font-weight-normal` is 350 and `--font-weight-semibold` is 500, and both look as they did. If you set `--font-family` yourself, set these two as well: 400 and 600 suit most typefaces. Segnavia also has an italic.
- ba524ba: 🎨 A sign on paper is the accent color, or a `hue` of its own: `SigilMark` and `ContactAvatar` take one of the colorclock's twelve, and every sky casts it as `--cast-<hue>`. `StartTile` takes `sign`, the name of the person or document it is. `ContactAvatar`'s small size is 55 units, four pixels to a cell of its sign.
- ba524ba: `--color-error`, `--color-warning` and `--color-success` are graded to each atmosphere, as `--cast-*` colors are. They were the pigments themselves, moved only as far as made them legible, so an error was the one thing on a page that was not in its light. How much color each has is held between a least and a most, so none is lost under a dull sky or shouts under a clear one.
- ba524ba: Make the sky the default palette, and add the pieces that draw it. Breaking: `data-accent` scopes and the `hue` prop on tiles and `ContactAvatar` no longer do anything; set `data-palette` on any element instead, to one of the skies. The fixed palettes, `metro-*` and `kim-*`, are gone: every palette is a sky now. New: `followTheSky` chooses the palette from the hour and the weather; `SkyWindow` and `SkyLight` draw the sky through a page; `ContourBackdrop` draws the ground; and `SigilMark` makes a square sign from a name, which `ContactAvatar` can show in place of initials with `fallback="sigil"`.
- 7baa2bb: Lists of people and documents cost much less to draw. A `SigilMark` is worked out once for each name and size, however many rows have it, and one observer watches the size of them all; drawn again with nothing changed, it does nothing. `useCommands` gains `commandsById()`, for looking up several commands at once, and the command bar uses it.
- 2de21e9: ✨ The five templates are in the package, each a folder to copy: `cp -r node_modules/overlake/templates/dispatch src/dispatch`. They import only what an application can, have the same files, and each has a README that says where to start and how to put in your own data.
- ba524ba: `IconButton` takes `pressed` when it turns something on and off, and its ring stays inverted while that is on. There are three new glyphs: `skip-back`, `skip-forward` and `subtitles`.
- ba524ba: A `train` icon: the front of one, on its rails.
- ba524ba: 💥 A weight goes with each size of type. `--font-weight-<size>` and `--font-strong-<size>` replace `--font-weight-light`, `--font-weight-semilight` and `--font-weight-semibold`, and `--font-weight-normal` is now 400. Strokes stay about as thick at every size: text is 400, a page title 200, and only `huge` is 100.

### Patch Changes

- ba524ba: The style guide now tells a command from content: a command names an act, in one or two words, and content shows a thing, in as many as that takes. A `<button>` that is content has `data-content`, as the rows, tiles, fields, folds and toasts do.
- ba524ba: 🚀 Grain is drawn once to a picture and copied from then on. On a machine that paints without a graphics card, a page with `PageGround` took twice as long for every frame; now it costs nothing to measure.
- ba524ba: A swipe on a trackpad turns one step even when a slow frame holds its events back. `WheelReader` used to take the first of them for a click and then count the rest as a second turn.

  A drag that pauses before it is let go stays where it is, instead of gliding on at the speed it had before the pause.
- ba524ba: 🐛 `PivotView` no longer scrolls itself sideways when an arrow key moves to another header.
- ba524ba: 📱 The `AppBar`, a picker's sheet and a `MessageBox` on the bottom edge keep clear of a phone's home bar and run their sky on under it, and the `AppBar` and a picker stand clear of a notch. Give the page `viewport-fit=cover` for these to apply.
- ba524ba: 🔏 Seals and crosses are sharper and show by day. `SigilMark`'s `polished` and `frosted` looks were tinted with the page, which by day is nearly the color of the glass; there they are now tinted with paper nearer to white, and stand clear of it. A sigil is drawn at whole pixels to a cell and `CrossMarks` puts every stroke on a whole pixel, so neither has soft edges at small sizes. With `hill`, `ContourBackdrop`'s land stays level under the type wherever the pointer goes, and the backdrop finds its screen through a wrapper that has no box of its own.
- ba524ba: On a machine too slow to draw the sky smoothly, such as one without a graphics card, the sky now draws less often and leaves the rest of the time to the page. Grain in a panorama's backdrop has the page color under it, where it used to turn black.
- ba524ba: Share the adaptive WebGL 2 renderer across skylights, tiles and backdrops, refine the sky palettes and grain for each surface, and add reversible sigil grids sized from public UUID or binary payloads. Browsers without WebGL 2 retain the static palette.

## 0.0.1

### Patch Changes

- 9187b04: Refine project identity.
