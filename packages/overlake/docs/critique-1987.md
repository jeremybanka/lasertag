# overlake against Apple's 1987 guidelines

In 1987 Apple published _Human Interface Guidelines: The Apple Desktop Interface_. Its first chapter sets out ten principles, and some advice that follows from them. This holds overlake up against each, as it stood on 23 December 2026: the library, the desk, and the five templates.

Each has one of three verdicts:

- **Holds.** We do what it asks.
- **Falls short.** We do not, and should.
- **Departs on purpose.** We do not, for a reason we are ready to defend.

What is said to happen was tried in the running templates, unless it says it was read in the code. It was tried with a keyboard and a mouse. Touch and screen readers were not tried, and need their own look.

The first three things on the list at the end have been done since. What was found is left as it was written, and says **Since** where it is no longer so.

## In short

| Principle                     | Verdict              | Why                                                               |
| ----------------------------- | -------------------- | ----------------------------------------------------------------- |
| Metaphors from the real world | Holds                | the sky is a place to work under, and asks for nothing            |
| Direct manipulation           | Falls short          | a board whose cards cannot be moved                               |
| See-and-point                 | Holds, with two gaps | every key is a button and a name; undo is not shown               |
| Consistency                   | Holds, with one gap  | a key means one thing everywhere, but undo is in one template     |
| WYSIWYG                       | Departs, and one gap | photos are in the light of the page; nothing is made for printing |
| User control                  | Falls short          | live tiles stop for nobody                                        |
| Feedback and dialog           | Falls short          | three issues can change, and nothing says so                      |
| Forgiveness                   | **Falls short most** | what a person has written can be lost in one press                |
| Perceived stability           | Holds, and departs   | nothing moves for news; commands leave the bar when they are off  |
| Aesthetic integrity           | Holds, with one gap  | a person has a color of their own, and no say in the rest         |

## The ten principles

### Metaphors from the real world: holds

> "Use concrete metaphors and make them plain."

The sky is where the work is done, as the desktop was, and not a tool. It says what hour it is and what the weather is, and nothing depends on anyone noticing. Apple says a metaphor "need not be taken to its logical extremes", and ours is not: nobody has to drag a cloud.

The templates' words are plain too: a letter is thrown out, a review is turned away, an order is moved on.

One thing is not quite true. Before the weather is known, the page is overcast, which is also how it looks when it _is_ overcast.

### Direct manipulation: falls short

> "People expect their physical actions to have physical results."

The canvas, the sliders, the wheels, the pivots and Signal box's map are all moved by hand, and follow it.

- **Dispatch's board does not let you move a card.** Columns of cards are the best-known picture there is of something to drag. A status is changed by a key, in the palette or in the open issue.
- **Tiles cannot be rearranged.** A start screen is the page most like Apple's desktop, whose objects stay where the person puts them.

### See-and-point: holds, with two gaps

> Keyboard equivalents must be "an alternative to the see-and-point approach — not a substitute for it."

This is the test the desk had most to fear, and it passes. Each key named on the bar is also a button. Every command is in the palette by name, with its key, and one that cannot be done says why. Apple asked for that reason to be given; few applications do.

- **Undo is not shown when it is wanted.** Finish a letter from Post room's list and the bar says `done`, but not that `z` takes it back. It is named only while a letter is open. **Since:** it is on the bar of every template that changes things, whenever there is something to take back.
- **`say` does not say what it opens.** It is the way to everything else, and a newcomer has no reason to press it. This one should be put to people before it is changed.

### Consistency: holds, with one gap

> "Consistency should be valued above idiosyncratic cleverness."

Move, turn, find, pick, remove and undo have the same keys in every template, and a command that takes one of those keys for something else is refused. Buttons have two words at most, everywhere, and a test holds them to it.

The gap is that `z` means undo everywhere, and does something in one template of five. **Since:** it does in the three that change things. Signal box and Ridership only show them.

### WYSIWYG: departs on purpose, with one gap

> "There should be no secrets from the user."

**Photos are not quite as they were taken.** They are in the light of the page, and at night have no blue. We keep this, because a bright photo on a night page is what it is there to prevent. An application where the colors are the point, such as a shop, should use a plain `img`, and the README says so.

**Nothing is made for printing.** Apple meant this principle for paper first. There are no print styles, and in print layout every template we tried is still one window tall, so the rest of the list is left out. It matters most for Ridership, which is a report.

### User control: falls short

> "The user, not the computer, initiates and controls all actions."

Signal box is our best answer. Lines arrive all the time, and nothing on the page moves until the person turns it. A count says how many are waiting.

- **Live tiles stop for nobody.** They turn by themselves whether or not a pointer or the keyboard is on them (read in `state/live-tiles.ts`). For someone who asks their computer for less motion they stop sliding, but still change. Only the application can still them.
- **A toast leaves after ten seconds**, even while someone is reading it with the pointer on it, and is then nowhere to be found (read in `ToastBanner.tsx`).

### Feedback and dialog: falls short

> "Keep the user informed. Provide immediate feedback."

Every press is answered at once, by a tilt or an inversion. Ridership says when it has no answer, and offers to ask again.

- **Dispatch and Goods yard do not say what was done.** Pick three issues and change their status: they go to another part of the list, the count goes, and nothing says what became of them, on the page or to a screen reader. The canvas says it on the row. Post room says it on the bar. **Since:** all three say it on the bar, in words a screen reader is given too. A phone's bar has no room for it, and says nothing yet.
- **A key that is off is silent.** The reason is written, and only the palette shows it.
- **No template shows a change that could not be saved.** The README's own example sends it and does not look at what comes back.

### Forgiveness: falls short most

> "Users make mistakes; forgive them. The user's actions are generally reversible…"

**Three places lose what a person has written.** These are the worst things in this document.

| Where      | What was done                                                  | What was lost                    |
| ---------- | -------------------------------------------------------------- | -------------------------------- |
| Post room  | wrote an answer, pressed Escape, pressed `answer` again        | the whole answer                 |
| Dispatch   | began a new issue, pressed Escape, pressed `new` again         | its title                        |
| Goods yard | changed one good without keeping it, then began to change next | the changes to the first, unsaid |

**Three templates change things and cannot undo.** Dispatch can change any number of issues at once. If they had different statuses before, no command puts them back. In Goods yard a review that is turned away can be let through after all, but not put back among those waiting. Post room and the canvas each have an undo, written separately.

**Since:** the words are kept in all three places, each answer with its letter and each good with its own changes, and the bar says which are waiting. They are kept while the page is open, and not between visits. The three templates share one undo, `deedLog`. The canvas keeps its own, which also puts the reader back where they were.

We ask nothing before any of this, and are right not to. Apple says frequent alerts mean "something is wrong with the program design". But that only works when there is a way back.

### Perceived stability: holds, and departs on purpose

> "Users should feel that they have a number of familiar 'landmarks' to count on."

"Nothing on screen moves because something else arrived" began in Signal box. It should be a law of the library: it is this principle, in our words.

**We depart on commands that cannot be done.** Apple keeps them and dims them. Our bar leaves them out, because it is a line of what can be done now, and the palette keeps every one with its reason. That is a fair trade for the bar. It is not one for undo, which people look for by its place.

### Aesthetic integrity: holds, with one gap

> "Good design must communicate, not just dazzle."

Hierarchy is made with type. Color is not used alone where it matters: priority has bars, a late date is bold, an item out of stock says `none`. Apple's "beware of blue" is about small blue details being hard to see. Ours is about night, and stricter.

The gap is Apple's third point: people "should be able to control the superficial appearance of their computer workplaces". A person can choose an accent and what is pinned, and both are kept. Whether the sky is drawn, whether there is grain and whether tiles move are left to each application, and nothing is offered for a person to choose them with.

## What follows from them

**Modes: holds.** Apple allows modes that last only while something is held down, and Shift's row of pins is one. Choosing a status is a mode too, and says what it is for on the bar.

**Users: falls short.** "The primary test of the user interface is its success with users." overlake has been judged by the people who make it, in eleven rounds. Nobody who had not seen it before has been watched using it. Apple says a few people are enough, and that they should come early.

**Disabled people: not judged.** Contrast and keyboard focus are tested. Nobody has used it with a screen reader for this critique.

## Where Metro and Apple disagree

| Question                         | Metro                            | Apple                                     | We follow                                                                                                                  |
| -------------------------------- | -------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| What should a screen be made of? | content, not chrome              | visible objects and visible commands      | **Metro**, with Apple's condition: anything taken off the screen is still named in one place that can be found by looking. |
| Should things move unasked?      | alive in motion                  | the person starts everything              | **Apple.** Motion answers someone, or stops when they come near.                                                           |
| Should it look like the world?   | authentically digital            | concrete metaphors                        | **Metro** for objects. The sky is real light and not a picture of a thing.                                                 |
| What of a command that is off?   | show only what is needed         | dim it, never remove it                   | **Both:** the bar leaves it out, and the palette keeps it. Undo always stays.                                              |
| Whose taste is it?               | the application brings its color | the person decides how their place looks  | **Apple** for color, light and motion. **Metro** for shapes and type, which are not for choosing.                          |
| How is a mistake prevented?      | ask little                       | let them do it, and let them take it back | **Apple.** This is where we have most to learn.                                                                            |

## What to do, in order

1. _Done._ **Never lose what someone has written.** Escape leaves the line and keeps the words. Goods yard keeps a draft for each good.
2. _Done._ **One undo for the desk**, in the library, that all the templates that change things use. The bar always names it once there is something to take back.
3. _Done, but for phones._ **Say what was done**, in every template, in the same place, beside undo.
4. **Live tiles and toasts wait** while a pointer or the keyboard is on them, and tiles are still for those who ask for less motion.
5. **Let a card be dragged** across Dispatch's board.
6. **A key that is off says why**, on the bar.
7. **A pattern for a change that could not be saved**, in the templates and their README.
8. **A few choices for the person:** the sky, the grain, and tiles that move.
9. **Print styles**, for Ridership first.
10. **Watch five people** who have never seen it use Dispatch, before the book is finished.

## Sources

- Apple Computer, _Human Interface Guidelines: The Apple Desktop Interface_, Addison-Wesley, 1987. Quotations are from chapter 1, in [a scan of the book](https://andymatuschak.org/files/papers/Apple%20Human%20Interface%20Guidelines%201987.pdf).
- Apple Computer, [_Macintosh Human Interface Guidelines_](https://archive.org/download/inside-macintosh-1992-1994/1992-human_interface_guidelines.pdf), 1992, which keeps the ten and adds an eleventh, on doing without modes.
