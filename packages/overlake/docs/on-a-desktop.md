# overlake on a whole desktop

What came up when overlake's language was used for a whole computer desktop: the bar at the side of the screen, panels, notifications, settings, a calendar, messages, a password prompt, and the edges of every window. It was built in GTK 4 and Rust on Linux, so it uses overlake's typeface, icons, sigils, curves and rules, and none of its components.

It is a report and not a proposal to change a rule. Each line is something overlake does not say, says for a page only, or says otherwise. Take what is useful to the book, and leave the rest. It was written against the book, the guides and the README as of 26 December 2026.

**How much it is worth:** one person has used it for two days, on one laptop, in dark mode. Light mode was checked by its contrast alone. Nothing was tried with a screen reader.

In the tables, **for a page** says whether it seems to hold for overlake as it is, and not only for a desktop:

- **yes**: nothing in it is about a desktop
- **perhaps**: it depends on what overlake wants to be
- **no**: it is only here so that the picture is whole

![A calendar's week beside the desktop's side bar. One band crosses the top of both.](on-a-desktop/calendar.webp)

The pictures are of what was built, not drawings of it. They were taken on a test desktop, at a text size of 11 points, and the names, events and addresses in them are made up. The colors are one person's theme, and the sky is a night one, so it is faint.

## Answers to questions in gaps.md

These touch what [gaps.md](gaps.md) lists as open, so they come first.

| The gap                              | What we settled on                                                                                                                                                                                                                                   | For a page |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Which commands to name on the bar    | The ones that work now, for what is chosen now. Moving comes first, then what Enter does, then the rest; Escape always stays. A button in sight wears its own key and is then not on the bar as well.                                                | yes        |
| The same                             | Enter is named by what it will do to the chosen thing: "open", "mute", "turn off". It is never "press" or "select". With no good word it is left out.                                                                                                | yes        |
| Names are cut short (rules we break) | A line of small facts that does not fit loses whole facts, at its commas, and never half a word: the application's own name first, then from the end. Only words that other people wrote take an ellipsis, and at least twelve letters of them stay. | yes        |
| The same                             | A web address is cut at its front, because its end says whose site it is.                                                                                                                                                                            | yes        |
| 6. How is something lost for good?   | Where there is no undo, a key asks first, as a slip of a finger is easy. A click on the word "delete" is the answer already, and does it.                                                                                                            | perhaps    |
| 9. What does each icon mean?         | One list of them, with one meaning each. Where one drawing had come to mean two things, one of the two got another name and another drawing.                                                                                                         | yes        |
| 12. A settings page                  | What one moves among is the row. Left and right change it, Enter does what a click on it does, and moving alone never changes a thing. The palette finds every setting by its name, and goes there without changing it.                              | yes        |

## Keys

![The calendar's palette. Each command has its key, and one that cannot be done says why.](on-a-desktop/commands.webp)

overlake's keys were kept as they are. These were added beside them.

| What we settled on                                                                                                                      | overlake                 | For a page |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------- |
| `y` and `n` answer a question as well as `v` and `c`. The buttons go on showing `v` and `c`: the other two are what people try unasked. | `v` and `c`              | yes        |
| `g g` and `G` go to the first and the last, Ctrl+`d` and Ctrl+`u` half a page, `0` and `$` to the ends of a row, `i` starts writing.    | not said                 | perhaps    |
| `/` puts the cursor in the page's own search field. It opens the palette only where there is none.                                      | `/` opens the palette    | perhaps    |
| In a list that finds as you type, Ctrl with HJKL moves, since the letters are taken.                                                    | not said                 | yes        |
| `?` hides and shows the names of keys in every application at once, and is remembered.                                                  | `?`, for one desk        | no         |
| Escape never closes a window that one leaves open. It closes what came up over the work.                                                | back leaves what is open | perhaps    |
| What goes out to other people has no letter. Accepting an invitation is a button, or a name in the palette.                             | not said                 | perhaps    |

## Words, and being answered

![Three notifications in a panel on the right. An invitation has accept, maybe and decline as buttons.](on-a-desktop/notifications.webp)

| What we settled on                                                                                                                                                                                                                                              | overlake                                         | For a page               |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------ |
| A button whose work takes more than about 300 ms changes its own word to what it is doing, "checking", with a loading mark, and keeps its size and place. A second press does nothing. At the end the page says what came of it, even if that is "nothing new". | what is under way says what it is doing          | yes                      |
| Small facts on one line are parted by commas, not by dots or bars.                                                                                                                                                                                              | not said                                         | yes                      |
| Leaving a form with something typed asks "throw this away?" and keeps nothing.                                                                                                                                                                                  | what is half written is kept                     | no: overlake's is kinder |
| An invitation is three buttons in sight, not a menu of three.                                                                                                                                                                                                   | not said                                         | yes                      |
| A person's own calendar rules: the first day of the week, and the hour as they write it. "In 45 min" is never the part that is cut.                                                                                                                             | gaps, 11                                         | yes                      |
| Five sizes of type, each with a plain and a strong weight out of Segnavia's named ones, because some programs draw only the named weights.                                                                                                                      | eight sizes, with weights between the named ones | no                       |

## Motion

| What we settled on                                                                                                                                                                                          | overlake                                 | For a page |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ---------- |
| A panel arrives as one sheet: its ground and its words turn together, as if printed on it, and only the sky behind stays still. With the words turning apart from their ground, the two were seen to fight. | parts turn one after another             | perhaps    |
| Many parts still follow one another by 40 ms, but the last one starts within 160 ms, however many there are. A panel is opened fifty times a day.                                                           | the last part waits its turn             | yes        |
| Inside a window that one reads, a change of view takes about twice the time, and nothing turns: the old fades and drifts away, and the new drifts in. 350 ms was called jarring there.                      | 350 in, 250 out                          | perhaps    |
| A new window takes twice as long, and starts gently as well as stopping gently, because it is large.                                                                                                        | 350 in                                   | no         |
| A panel is hinged where it belongs: on the bar that opened it, or on the edge it lives behind.                                                                                                              | the page's left edge                     | perhaps    |
| One more way to change a page: slats, for going into a page of settings and back.                                                                                                                           | not said                                 | perhaps    |
| A key moves things in the same time as a click.                                                                                                                                                             | faster from a key                        | perhaps    |
| The new page takes keys and clicks from its first frame, while it is still arriving.                                                                                                                        | neither page takes input in a transition | yes        |
| A menu opens in 240 ms.                                                                                                                                                                                     | 420 ms                                   | perhaps    |

## Sky, ground and color

![The network doctor. The route a request takes runs down the left, broken at the tunnel, with what is known and what can be done beside it.](on-a-desktop/network-doctor-path.webp)

The band has the sky and says what is wrong. What one works on is on flat ground, and red is only on the part that is broken. The same fault as a list of checks, each with its last hour:

![A list of network checks with a row of cells for the last hour. The one that fails is open, with its evidence under it.](on-a-desktop/network-doctor-ladder.webp)

And a week of one Wi-Fi unit, where a mark's shape says what happened as well as its color:

![A week of joining Wi-Fi as marks on a line, and each failure in words below.](on-a-desktop/network-doctor-wifi.webp)

| What we settled on                                                                                                                                                          | overlake                                                                         | For a page |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------- |
| The colors are the person's theme, and the sky is drawn in them. Soft ink, danger as text and the opening under a pointer are worked out from it until they read.           | palettes come from the sky                                                       | no         |
| The weather is only in one band across the top of a window or a panel. What one works on is on flat ground below.                                                           | what stands in front of the page is a skylight                                   | perhaps    |
| Two bands that meet are parted by shade and not by a line: one has the darker half of the sky's range, the other the lighter, about 1.3 to 1 apart.                         | not said                                                                         | perhaps    |
| What stays on the screen is paper, and what comes and goes is glass.                                                                                                        | nearly the same                                                                  | no         |
| The sky comes to rest. In a panel it moves for ten seconds after opening, and in the bar at the side for two seconds as the minute turns. A sky at rest asks for no frames. | see [#774](https://github.com/jeremybanka/lasertag/pull/774), which goes further | yes        |
| The weather belongs to the desktop. Taking the weather's own tile away changes nothing else.                                                                                | not said                                                                         | no         |

On the laptop, a band that moved at 30 frames a second added roughly 5 W to about 12 W. At 12 frames a second it added about 1.4 W. Both are rough, from one afternoon.

## Icons for applications

![Sixty-four applications, each a white drawing on a flat square.](on-a-desktop/app-icons.webp)

overlake has no brands, on purpose. A desktop has to show other people's applications, so this is how they were made to belong.

| What we settled on                                                                                                                                                                                        | For a page |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| An application is a flat square in a color of its own, with a white drawing at 4.5 to 1 or better. It looks the same wherever it is shown, and is never dimmed or bared to say something about its state. | perhaps    |
| One that is known by its looks has a drawing of ours in overlake's lines, and not its logo.                                                                                                               | perhaps    |
| One without a drawing keeps its own icon, at two thirds of a neutral square, so that a new one never looks broken.                                                                                        | perhaps    |
| Kinds share a color: documents olive, sound teal, places and people blue. None is near the accent, the yellow or the red.                                                                                 | perhaps    |
| At 20 pixels, some drawings have a second one with fewer lines.                                                                                                                                           | yes        |
| Which one is in use is a ring in the accent around the icon.                                                                                                                                              | perhaps    |

## The frame of a desktop

![A small window that asks which browser opens a link, over a dimmed desktop. Each browser is a tile with a figure for its key.](on-a-desktop/browser-picker.webp)

None of this is about a page. It is what overlake's "no bars, no borders, no shadows" came to when there were windows.

| What we settled on                                                                                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every band at the top of the screen ends on one line, 56 pixels down at a text size of 11 points, and all their words stand on one baseline with the clock's.                                  |
| A band says what this is and how it is now: "traffic is passing", "3 notifications". That may be worth having on a page too.                                                                   |
| Windows touch each other and the edges of the screen, and have no title bars.                                                                                                                  |
| The window in use has a line of 2 pixels in the accent. The others have a quiet grey one, 3 to 1 around a window that floats and 1.5 to 1 around one that does not.                            |
| **What opens over something else needs an edge**: a line, or a ground that differs. With no border and no shadow, a dark window over a dark window could not be found. This was learned twice. |
| What stands along the right edge of the screen has one width.                                                                                                                                  |

## What went wrong

- Movements were judged from still pictures, and turned out too fast or at odds with each other. They need to be seen at their real speed.
- "Cut it with an ellipsis" gave words cut in half. A rule about length has to be tried on real lengths.
- Words that a comment was about were hidden on the comment, since they were marked in the text. The mark was far out of sight. What is elsewhere on the page is not in view.
- A menu of our own passed for overlake's for a day. Nothing compares the menus, so nothing said it was wrong.
