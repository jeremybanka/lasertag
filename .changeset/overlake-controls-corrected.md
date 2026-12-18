---
"overlake": minor
---

✨ Every sky has its own `--color-error`, `--color-warning` and `--color-success`, each as near red, orange and green as reads on that page as text does. The fixed colors read on none.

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
