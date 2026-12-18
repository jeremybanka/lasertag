---
"overlake": minor
---

📐 One left edge. `PageHeader` no longer indents itself: the application's name starts on the left edge of whatever holds the header, as the page under it does, and a `PanoramaItem`'s header and content share an edge too. A title too long for a phone is set a size smaller, and heavier to keep its strokes, so that it is never cut off. The name stands clear of the title under it, there and over a `PivotView`.

🖱️ A mouse drags a `PanoramaView`. On letting go it settles on the nearest section, or the next one after a flick.

🔲 `LiveTile` always shows its name in its lower left corner, as a `StartTile` does. While the title block is half way over, the artwork draws back whole into the half it leaves. A long title is set smaller, not cut. A count on a tile's sign does not move it: the sign is cut away around the count. Over a picture the sign is in the upper-left corner, out of a count's way. A count no longer takes the shadow of a name over a picture.

⌨️ A feathered `TurnstileView` gives the keys to the page that arrives, as a plain one does, and going back gives them to the control the page was left by.

🗂️ `LongList` pins only a header's square: there is no band behind it. `GroupHeader` is a window onto the sky, as a tile is. The jump list is a `PickerPage`, a sheet with the list in view around it: every letter at once, five across, outlined as a button is where there is a group, filled for the group it came from, and barely there where there is none. Groups named in words are set as a `ListPicker`'s items are. `ListRow` takes `trailing`, for a count at the row's far end.

✏️ `TextBlock`'s `title-3` is strong, so that it leads the text it heads, and stands clear of what comes before it. The delete, skip, undo and redo glyphs no longer fill in at bar size, and there are two new ones, `command` and `overview`.
