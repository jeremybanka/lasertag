# What overlake does not say yet

The book asks one thing of itself: that a designer who has never used overlake can read it and design a screen that belongs. This is a list of where that designer would be stuck, as of 23 December 2026. It covers the book, the guides, the README, the components and the five templates.

What is marked **tried** was seen to happen in a running template. The rest was read in the code and the documents. Screen readers and high contrast were not tried.

## Mended since

Four faults were found while making this list, and are mended: a number box that changed what was typed, a search that said all was done when it found nothing, a letter from "yesterday ago", and a README that named a part which is not in the package. The book had also run together undo, back and no. They are now three things, with a rule of their own: `z` undoes, Escape goes back, and `c` says no.

## What the book hardly discusses

The book is made of rules about behavior, so a thing that is not a behavior has no place in it. This is how often each is mentioned in the text of its nine chapters, and what is known elsewhere.

| Element                        | In the book  | What is decided already, and where it is                                                                           | What nobody has said                                                                   |
| ------------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| **Sigils**                     | one line     | for people and documents, never an icon; one name has one shape; small and in a corner on glass (README)           | whether one may stand without its name; what to do when a name changes                 |
| **Windows onto the sky**       | two lines    | one to a screen; it touches no edge, one, or two that are opposite, and never a corner; type keeps off it (README) | what a window is for, and which screens should have none                               |
| **Tiles**                      | in passing   | they are windows and never take the accent (guide)                                                                 | what belongs on one, which size, and when a row is better                              |
| **The bar, pins and palette**  | in passing   | how each works (README, at length)                                                                                 | which commands to name on the bar, and which to leave to the palette                   |
| **The ground**                 | nothing      | one texture to a screen; contours are on flat ground and never in a window; grain is on the glass (README)         | when a screen should have a texture, and when it is better plain                       |
| **The twenty skies**           | the idea     | how each is made (guide)                                                                                           | how to design for all of them: which three to look at before calling it done           |
| **Pivot, panorama, turnstile** | their motion | one line on when to use each (guide); a panorama has five sections at most and no pivot in it (principles)         | how many views a pivot can hold, how deep a turnstile goes, and what each is on a desk |
| **Charts and tables**          | nothing      | the colors of a series, and why red and green are left out (README)                                                | which to choose, and what a chart must show                                            |
| **Live lists**                 | the rules    | the map, the column of errors and the lines home are only in Signal box                                            | that they are ours to use again, and when                                              |
| **Icons**                      | in passing   | a glyph is for a button, a pixel icon is for a margin (code comments)                                              | the one meaning of each, and how to draw another                                       |
| **The small controls**         | nothing      | stars, count badges, menus and wheels work, and have a story each                                                  | when any of them is the right one                                                      |

Two things stand out. The first is that the most recognizable parts of overlake, its sigils, its windows and its tiles, are the least discussed. The second is that much of the middle column was settled long ago and never reached the book, so it needs writing and not deciding.

> **Proposal:** a second part of the book, **elements**, with a page for each. A page says what the thing is, shows its parts, shows where it goes and where it never goes, and sets it beside whatever it is mistaken for. Sigils first, then windows and tiles.

## Questions with no answer

A designer has to decide each of these, and for most of them nothing says how. They are in order of how often they would come up. The first two are settled, or partly so. Each of the others has a rule to argue with.

### 1. What does a page say when there is nothing to show?

**Settled**, as two rules of the book. The page is whole from the start: a fallback of the right type stands in for whatever has not come, and is drawn faint until the real value takes its place. A place that is really empty, which should be rare, says why.

Ridership does this, from a blank report. The other templates are handed all their records at once, and have never had to. A list of records has no way to be told that it is still asking, so it would say "No issues yet" in the meantime.

### 2. How does a form behave?

**Settled in part.** A wrong value is stopped or explained, and is never quietly changed. It is stopped where a hand or a key is moving it, and explained where it was typed. A date and a number that are typed past their limits are still moved inside them without a word.

Nothing says yet what is required, when a value is checked, where the save button goes, or what Enter does.

### 3. How far does back go?

Back is Escape, and it leaves what is open. That much is settled. No view or open record has an address, so none can be linked to or reopened. On a phone, opening a record covers the list but gives the browser nothing to go back to, so the back button leaves the application. **Tried**, in Dispatch.

**Settled**, as a rule of the book: deeper is a step to come back from, and sideways is not. None of it is built. An address and a step back are two things, and need two answers. If every open record were a step, somebody who read down a list with `j` would press back forty times to leave it.

- **The address says where you are.** It has the view, its filters and the open record in it, and is kept right without adding a step.
- **A step back is added only when what you were looking at is covered.** The book has this distinction already, in motion: deeper is a turnstile, sideways is a pivot. Deeper adds a step, and sideways does not.
- **So the same act can differ by width.** On a phone a record covers the list, and back returns to it. On a desk the record opens beside the list, nothing is covered, and there is no step. The next record takes the place of the last in both.
- **What only floats has no address.** A palette, a menu or a question is closed by back, and cannot be linked to.
- **Back never undoes.** A record that was thrown out does not return because somebody went back.
- **From a link, the two backs differ.** Escape goes to the list the record is in. The browser's own back goes to wherever the link was.

### 4. What is dangerous, what is a warning, and what is neither?

**Red is settled.** It is for what has gone wrong, and for what would be a catastrophe if it were neglected, so an urgent issue is red. Dispatch's mark for it is the example to follow: it is small, its shape says the same without the color, and it leaves the rest of the list alone.

What earns yellow is not settled, and the templates differ:

| What it is         | Where      | Now            |
| ------------------ | ---------- | -------------- |
| an urgent issue    | Dispatch   | a red square   |
| an issue past due  | Dispatch   | bold, no color |
| none left in stock | Goods yard | red            |
| few left in stock  | Goods yard | yellow         |
| our server failed  | Signal box | red            |
| a request refused  | Signal box | yellow         |
| a slow request     | Signal box | yellow         |

Past due is the odd one: the book's own example has a late train in yellow. Green is defined, and no component or template uses it.

> **Rule:** Yellow is about to go wrong, or is late.

### 5. When is a change saved?

An issue's status is saved as it is pressed. A good's price waits for `keep`. Both are right, and nothing says why.

> **Rule:** One fact is saved at once. Facts that only make sense together wait for keep.

### 6. How is something lost for good?

The book says to ask only where there is no undo. A sent letter is its example, and Post room sends without asking. The desk has no red button, and its question cannot mark an answer as dangerous. The two dialogs also disagree: Enter never gives the dangerous answer in `MessageBox`, and always starts on confirm in `DeskMessage`.

> **Rule:** What cannot be undone once it has left is held for a few seconds, with undo beside it. If it cannot be held, ask, and never let Enter be the answer that loses something.

### 7. What does someone hear who cannot see it?

The book covers contrast, motion and color. It has nothing on names, on what is announced, or on high contrast. In the code, "selected" means picked in Dispatch, and open in Post room and Signal box. The cursor, what is open and what is picked are all drawn with a background or a shadow, and high contrast removes both.

> **Rule:** Every rule about what is seen says what is heard as well.

### 8. How is a figure written?

Money has no separator for thousands. Large numbers are `12.3k` in one place and `10K` in another. A missing value is a dash, `none`, `no day`, or nothing. Signal box shows every time in UTC, and says so only on an open request. Nothing says when to use a table, a chart or one large number, or whether an axis starts at zero.

This belongs with charts and tables, on a page of its own.

### 9. What does each icon mean?

One thing means one thing, except here. A check is a status, being on time, being done, and letting a review through. A pencil is setting a state and writing an answer. An arrow around is trying again and doing again. How to draw a new one is written only in the code.

> **Rule:** An icon has one meaning, and there is a list of them.

### 10. Which word do we use?

We say `picked` in the book and `selected` on the bar. `put back` returns a letter in one template and throws away edits in another. One command is `move on` on the bar and `ship it` on its button.

> **Rule:** One act has one word, and there is a list of them.

### 11. Is it only in English?

Months and plurals are written in English in the code, and the layouts run from left to right. Two words at most, all in lowercase, may not survive German. If English is all we mean to support for now, one sentence would say so.

### 12. The rest

Being signed out, a record that may be seen and not changed, a first visit, a settings page, and when news should be a count, a toast or a tile. Also illustration, sound, and a phone held sideways. "No illustrations and no sound" would be a good answer, if it is ours.

## Where two of our documents disagree

These settle an argument the wrong way, or both ways.

| About             | One says                                             | Another says                                               |
| ----------------- | ---------------------------------------------------- | ---------------------------------------------------------- |
| tiles             | "always solid accent" (style guide)                  | windows onto the sky that never take it (same guide, book) |
| a company's color | "An application brings its own color" (style guide)  | the accent is the person's (book)                          |
| accents           | ten, with red, and blue to begin with (principles)   | eleven, no red, and the moon's to begin with (everywhere)  |
| finger height     | everything is at least 72 (style guide)              | buttons are 48 (same guide, and the code)                  |
| the smallest text | 20 (principles)                                      | 18.7 (its own table), and as small as 12 in the code       |
| icons on the bar  | four (style guide)                                   | three, then the palette (same guide). It is two bars       |
| date pickers      | a page that fills the screen (README, code comments) | a sheet, with the page in view (style guide, and the code) |
| toasts            | for what asks for action (style guide)               | a press only puts it away (the code)                       |

Most of the left column is in the two older guides. `principles.md` says that overlake holds every number in it, and much of its color and control sections describe the phone instead.

## What exists and is hard to find

- **The basic color tokens.** No document names `--bg-color`, `--fg-color`, `--fg-soft-*`, `--fg-faint` or `--border-*`. Someone making their own part cannot tell which is the page, the ink, or the ink of something that is off.
- **Which one to choose.** Nothing compares `ListPicker` with radio buttons between three and five choices, where both fit. Nothing compares `DataTable`, `LedgerTable`, `LongList` and `ListRow`, or `MessageBox`, `DeskMessage` and a toast.
- **How to set a `ListPicker`.** It has no `value`. Its choice is set through `listPickerAtoms`, which neither the README nor the component says. Eleven more families of state are as quiet about it.
- **Pickers in a form.** They take a `name`, and put nothing in the form that is submitted.
- **Storybook has no words.** No story has a description or a list of what can be set.
- **The table of components** lists all 79 by name, and says nothing of what each is for.
- **The commands in the README** are said to be the first, second and last of a list that has since grown, so two of the three are wrong.
- **The book.** The README does not mention it.

## Where we break our own rules

Beyond the gaps the book admits to:

- **News moves the list.** Post room's README tells people to put a new letter at the top as it comes.
- **The accent is on more than what is live or chosen.** It is on every fact that can be pressed, and on Ridership's lines and bars.
- **Other people's words are changed.** An open record's heading is put in lowercase, and in Signal box that heading is a path, where case matters.
- **Names are cut short** in several lists. That may be right for a row, if the open record has the whole of it. The book does not allow it.

## In what order

1. Write the pages on sigils, windows and tiles. Most of it is decided.
2. Settle the two older guides. Fold the style guide into the book, and cut `principles.md` down to numbers that are true. That ends most of the disagreements at once.
3. Settle how far back goes, and the rest of how a form behaves. Let a list of records say that it is still asking.
4. Add the page on charts and tables, and the lists of icons and of words.
5. Look at it with a screen reader and in high contrast before writing that part. It would be guesswork now.
