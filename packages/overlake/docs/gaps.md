# What overlake does not say yet

The book asks one thing of itself: that a designer who has never used overlake can read it and design a screen that belongs. This is a list of where that designer would be stuck, as of 23 December 2026. It covers the book, the guides, the README, the components and the five templates.

What is marked **tried** was seen to happen in a running template. The rest was read in the code and the documents. Screen readers and high contrast were not tried.

## Four things that are wrong today

These are faults, not gaps. The first two mislead whoever is using the page.

1. **A number box changes what was typed.** In Goods yard a price of 150 becomes 100 when the box is left, and so does a stock of 139. `FormNumber` has a maximum of 100 unless it is given one, and neither box gives one. **Tried.**
2. **A search that finds nothing says all is done.** In Post room, search for nonsense and the page says "Nothing left. Everything from the people who matter is dealt with." The letters are still there. **Tried.**
3. **A letter from yesterday says "yesterday ago".** **Tried.**
4. **The README shows `DeskCanvas`, which is not in the package.** It is only in the stories. The parts that are, `KeyFan` and `HintPlate`, are not mentioned.

## Questions with no answer

A designer has to decide each of these, and nothing says how. They are in order of how often they would come up. Each has a rule to argue with.

### 1. What does a page say when there is nothing to show?

There are six reasons for an empty page: it has not asked, it is asking, there are none, none match, all are done, or it could not ask. We have one line, in the README: an empty view "says so in a subtle sentence". A record list says "No issues yet" while the issues are still on their way. Only Ridership shows that it is asking, or that it failed.

> **Rule:** An empty page says why it is empty.

### 2. How does a form behave?

The book says which control to use, and stops there. Nothing says what is required, when a value is checked, where the save button goes, or what Enter does. A wrong value gets three answers: a text box explains it in red, a date is moved into range without a word, and a number is ignored and then changed.

> **Rule:** A wrong value is kept and explained, never quietly changed.

### 3. What does going back do?

No view or open record has an address, so none can be linked to or reopened. On a phone, opening a record covers the list but gives the browser nothing to go back to, so the back button leaves the application. **Tried**, in Dispatch. The guide says what a turnstile is for, and no template has one.

> **Rule:** Whatever can be opened has an address, and back closes the last thing opened.

### 4. What is dangerous, what is a warning, and what is neither?

Red and yellow now mean something. Which everyday things earn them is not settled, and the templates differ:

| What it is         | Where      | Now            |
| ------------------ | ---------- | -------------- |
| an urgent issue    | Dispatch   | a red square   |
| an issue past due  | Dispatch   | bold, no color |
| none left in stock | Goods yard | red            |
| few left in stock  | Goods yard | yellow         |
| our server failed  | Signal box | red            |
| a request refused  | Signal box | yellow         |
| a slow request     | Signal box | yellow         |

Urgent is the odd one. It is important, and nothing is wrong yet. Past due is the other: the book's own example has a late train in yellow. Green is defined, and no component or template uses it.

> **Rule:** Red has gone wrong, or will be lost. Yellow is about to go wrong, or is late. Importance is not a color.

### 5. When is a change saved?

An issue's status is saved as it is pressed. A good's price waits for `keep`. Both are right, and nothing says why.

> **Rule:** One fact is saved at once. Facts that only make sense together wait for keep.

### 6. How is something lost for good?

The book says to ask only where there is no way back. A sent letter is its example, and Post room sends without asking. The desk has no red button, and its question cannot mark an answer as dangerous. The two dialogs also disagree: Enter never gives the dangerous answer in `MessageBox`, and always starts on confirm in `DeskMessage`.

> **Rule:** What cannot be called back is held for a few seconds, with undo beside it. If it cannot be held, ask, and never let Enter be the answer that loses something.

### 7. What does someone hear who cannot see it?

The book covers contrast, motion and color. It has nothing on names, on what is announced, or on high contrast. In the code, "selected" means picked in Dispatch, and open in Post room and Signal box. The cursor, what is open and what is picked are all drawn with a background or a shadow, and high contrast removes both.

> **Rule:** Every rule about what is seen says what is heard as well.

### 8. How is a figure written?

Money has no separator for thousands. Large numbers are `12.3k` in one place and `10K` in another. A missing value is a dash, `none`, `no day`, or nothing. Signal box shows every time in UTC, and says so only on an open request. Nothing says when to use a table, a chart or one large number, or whether an axis starts at zero.

This is large enough to be a chapter, **figures**.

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

1. Mend the four faults.
2. Settle the two older guides. Fold the style guide into the book, and cut `principles.md` down to numbers that are true. That ends most of the disagreements at once.
3. Write what a page says when it is empty, how a form behaves, and what back does. Every application meets all three.
4. Add the chapter on figures, and the lists of icons and of words.
5. Look at it with a screen reader and in high contrast before writing that part. It would be guesswork now.
