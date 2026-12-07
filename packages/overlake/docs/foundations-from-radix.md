<!-- cspell:ignore activedescendant alertdialog closedby commandfor dismissable focusgroup interestfor keyshortcuts labelledby describedby radiogroup tabbable typeahead valuetext Kashey chaance labelled animationcancel animationend chakra exitcomplete focusin focusout pointerdown pointermove WAAPI Konva -->

# Foundations: what to take from Radix

A dossier, written in December 2026, for building `overlake/foundations`: the
layer of behavior under the components. It asks what Radix Primitives worked
out about focus, dismissal, presence, keyboard navigation, positioning and
forms, and which of it overlake should take, leave, or get from the browser
instead.

It rests on three pieces of evidence, gathered the same day:

- Radix's source on `main` (radix-ui 1.8.2), with Base UI, React Aria and
  Zag.js for comparison. Claims are tied to files in the
  [sources](#sources); a few marked _inferred_ are readings of what code
  implies rather than what it says.
- A read-only audit of every interactive component in `src` and
  `stories/desk`, with file and line references. Three of its findings were
  checked by hand; the rest are as the audit reported them.
- The status of the browser features that now do some of Radix's work.

## The short answer

Radix's value is not its components. It is about a dozen small modules under
them (a focus scope, a dismissable layer, presence, roving focus, a collection,
typeahead, a popper, hidden form inputs), each of which encodes edge cases that
were learned one bug report at a time. Overlake has none of them. Each
component hand-rolls a part of each, differently: focus moves into an overlay
in five different ways and comes back in four; arrow keys walk items through
`querySelectorAll` in five places and through a roving tabindex in two; only
two overlays animate their exit. The shadcn comparison put "foundations" as the
widest gap between the two libraries, and the audit says why.

Three things change the recipe for overlake:

1. **The browser does more of it now.** `showModal()` gives the top layer,
   modality, an inert page and focus containment; `popover` gives light
   dismissal; CSS anchor positioning is in every engine. Radix declined native
   `<dialog>` and still does it all in script. Overlake already uses
   `<dialog>`, and should lean further on the platform.
2. **SPA already has the hooks.** `@atom.io/spa` has capabilities: behavior
   attached to an element through namespaced attributes, with an `exit()` the
   renderer waits on before removing a node. Its `floating:*` capability is
   Radix's Popper, and `motion:exit` is its Presence. Overlake uses neither in
   `src`.
3. **Overlake is not React.** Half of Radix's code works around React:
   portals, synthetic events that bubble through them, effect timing. The
   mechanisms carry over; the shapes do not.

So: build `overlake/foundations` as plain DOM attachments, each
`attach(element, options)` returning `{ update, dispose }`, called from a
component's `ref` and `onCleanup`. Keep the state in atoms, as now. Express
state to CSS through `data-*` attributes, as Radix does. Use the platform
first, and script only where it falls short.

## Where overlake stands

From the audit:

- **No shared layer.** The only shared behavior is motion (`tilt`, `feather`,
  `easing`, `slide-in`, `pivot-motion`) and the picker shell (`PickerField`
  and `PickerPage`). Floating UI is used only by the desk.
- **Copied blocks.** The "dispose the atom if the component was not named"
  block appears thirteen times; the "close if open" setter eleven times; the
  keep, leave and open-with-draft logic of a picker four times.
- **Focus.** Only the two native modal dialogs trap focus. `PickerPage`, the
  list picker's page and the long list's jump list declare `aria-modal` but
  leave the page behind them focusable. Focus comes back through four
  different paths, and `AppBar` and `TurnstileView` do not bring it back at
  all.
- **Dismissal.** Six components close on blur; one checks where focus went.
  Two detect a backdrop click by comparing targets. None takes part in the
  back button.
- **Exit.** Ten overlays are always mounted and hidden with `visibility`;
  only `MessageBox` and `DeskMessage` animate out, each with its own copy of
  the same `animationend` handler.
- **Reduced motion** is honored three ways: through the duration tokens, in
  about twenty `@media` blocks, and with `matchMedia` in script. Two WAAPI
  animations check nothing.
- **Drag** is implemented four times, and the wheel is counted three ways.
- **State.** `name` means the atom's key in most components, the form field's
  name in the five native controls, and both in six. `open` is an initial value, a seed,
  a controlled prop or absent, depending on the component. Change callbacks
  have eight names.
- **Forms.** Only the native controls submit. No picker, rating or choice
  takes part in a `<form>`, and nothing restores on reset.

[Defects the audit found](#defects-the-audit-found) lists the individual bugs.

## Mechanism by mechanism

Each section says what Radix does, what overlake does now, what the platform
offers, and what foundations should do.

### Layers and dismissal

**Radix** (`DismissableLayer`) keeps a module-wide, ordered set of open
layers. Only the topmost listens for Escape, on the document, in the capture
phase, ignoring IME composition (Safari sends Escape after composing with
`keyCode` 229). An outside press is listened for from the next tick, so the
press that opened the layer does not close it. A dialog can defer dismissal
from `pointerdown` to `click`, which cancels it when the press turns into a
scroll, a drag or a long press, and cancels it when a browser extension
swallows the events in between. Right-click and Ctrl+click outside a modal do
nothing. Every outcome is a non-bubbling, cancelable event carrying the
original one, so a consumer can veto it with `preventDefault()`. Branches mark
outside elements as inside (a toast viewport, a nested popover). Menus close
when the window loses focus.

**Overlake** has no stack. Escape comes from the native dialog's `cancel` in
two places and from per-component `keydown` handlers elsewhere; outside
presses are a `target === currentTarget` check on two backdrops, and blur
closes six components without asking where focus went. `AppBar` has no
Escape at all.

**The platform** covers the simple cases. A `popover="auto"` element is
light-dismissed by Escape and an outside press, and nested popovers stack.
`<dialog closedby="any">` would close a dialog on an outside press, but Safari
does not support it yet. `commandfor` and `command` (all engines since Safari
26.2) let a button open and close a dialog or popover with no script.
`popover="hint"` and `interestfor` are not in Safari.

**Foundations:** one `layers` module. It registers each open layer with its
parent, found by DOM containment as Zag does, since there is no framework tree
to bubble through. Only the top layer handles Escape. Outside presses wait a
tick, ignore secondary buttons, and can wait for `click`. Every dismissal goes
through one cancelable path that carries a reason, as Base UI's
`onOpenChange(open, { reason })` does: `escape`, `outside-press`,
`focus-out`, `back`. Where `popover` does the job, it is used, and the module
only fills the gaps.

### Focus scope

**Radix** (`FocusScope`) traps focus with `focusin` and `focusout` on the
document, ignoring a `focusout` with no `relatedTarget` (the window lost focus,
and refocusing a removed node pegs Chrome's CPU). A `MutationObserver` catches
the focused node being removed. Tabbable elements are found with a
`TreeWalker` on `tabIndex >= 0`, filtered with `checkVisibility()`; positive
tabindex order is ignored on purpose. On mount it focuses the first tabbable
element that is not a link, with `preventScroll`, unless a cancelable
`autoFocusOnMount` event is prevented; on unmount it returns focus to where
it was, unless `autoFocusOnUnmount` is prevented. Scopes form a stack: a new
scope pauses the one below. Since 1.7.0, scopes accept branches, so a popover
inside a modal can take focus. Focus guards at the ends of `<body>` keep focus
events catchable when content is portalled.

**Overlake** traps focus only through `showModal()`. Focus goes into an
overlay through a `querySelector` in `onCommit` in five places and comes back
through `PickerField`, `LongList`, `StatusLine` or the browser.

**The platform:** `showModal()` makes everything outside the dialog inert, so
focus cannot leave it, and closing returns focus to what had it. That covers
`MessageBox`, `ContextMenu` and `DeskMessage` today. It does not cover the
page overlays, which are not dialogs. `inert` (Baseline since 2023) covers
them: set it on everything but the open page.

**Foundations:** a `focus` module with three parts. `focusFirst(container)`
uses Radix's tabbable walk and skips links, with `preventScroll`. `returnFocus()`
records what had focus on open and restores it on close, unless it is gone or
the user has since clicked elsewhere. `contain(container)` traps only where
neither `showModal()` nor `inert` is in play, with Radix's
`relatedTarget === null` and removal cases. Make the page overlays real
modals (see [open questions](#open-questions)), so the trap is the browser's.
When `TurnstileView` turns a page, it should move focus to the new page's
heading or first control, never let it fall to `<body>`.

### Modality: hiding the rest, locking scroll

**Radix** hides everything outside a modal from screen readers with its fork
of the `aria-hidden` package: it walks `<body>`, sets `aria-hidden` on every
sibling branch, counts references so modals can nest, leaves existing
`aria-hidden` alone, and keeps `aria-live` regions visible. It does not set
`aria-modal`, calling `hideOthers` the better-supported equivalent. It takes
one snapshot, so nodes added while the modal is open are not hidden; React
Aria's version keeps a `MutationObserver` and can use `inert` instead. Scroll
is locked by `react-remove-scroll`: `overflow: hidden` on the body, a margin
for the lost scrollbar, and non-passive wheel and touch listeners for iOS.
Pointer events outside are blocked by setting `pointer-events: none` on the
body, at the cost of a second click outside.

**Overlake** relies on `showModal()` for the dialogs and on nothing for the
pages, which say `aria-modal` while the page behind is still live. No scroll
is locked.

**The platform:** `showModal()` and `inert` both remove the rest of the page
from the accessibility tree and from pointer and focus, so foundations needs
none of the `aria-hidden` walk or the body pointer hack. A modal dialog does
not lock scrolling by itself.

**Foundations:** use `showModal()` for every modal surface, or `inert` on its
siblings where it cannot be a dialog, and never claim `aria-modal` without one
of them. Add a small scroll lock with `scrollbar-gutter: stable` (as Base UI
and React Aria do) and the iOS touch case, and test it on a phone.

### Presence

**Radix** (`Presence`) keeps an element mounted while it animates out. When
`present` turns false it reads the computed `animation-name`; if it changed,
an exit animation has started and removal waits for the `animationend` (or
`animationcancel`) of that name on that element. Consequences: the exit
keyframes must be named differently from the enter keyframes, CSS transitions
are not seen at all, and animations on descendants do not count. It sets
`animation-fill-mode: forwards` before removal to avoid a last-frame flash.
Components switch their behavior off when `open` turns false, not when the
element is removed: "closed !== unmounted when animating out". Base UI goes
further: it waits on `element.getAnimations()` and each animation's
`finished`, which covers transitions, keyframes and the Web Animations API
alike, and re-queries when an animation is replaced. Zag unmounts at once when
the document is hidden.

**Overlake** animates the exit of two dialogs, through two copies of
`data-state` plus an `animationend` handler that calls `close()`. Everything
else hides at once. SPA's `motion:exit` and its presence coordinator are
unused.

**The platform:** a top-layer element can animate its exit with
`@starting-style` and `transition-behavior: allow-discrete` on `display` and
`overlay`, without script. `@starting-style` and `allow-discrete` are Baseline;
the `overlay` property was not confirmed outside Chromium for this dossier.

**Foundations:** a `presence` module built on Base UI's approach, because
overlake's motion is storyboards run as transitions, keyframes and WAAPI, and
Radix's name-diffing sees only one of the three. `settled(element)` resolves
when every animation on the element and its subtree has finished, ignores
cancelled ones that were replaced, and resolves at once under reduced motion
or a hidden document. Overlays set `data-state="closed"`, switch off their
trap, layer and pointer handling at once, and close or unmount when
`settled()` resolves. Where SPA removes a node, the same function backs a
capability's `exit()`, which SPA honors today only on a root that installs
Motion (see [who owns what](#who-owns-what-overlake-or-spa)). Reduced motion goes through one path, the duration
tokens, so script and CSS agree.

### Roving focus and collections

**Radix** (`RovingFocusGroup`) keeps one item at `tabIndex=0`. Entering the
group by keyboard focuses the active item, then the last focused one, then the
first; entering by click does not (Safari does not focus buttons on click).
While Shift+Tab is held the group gives up its stop, so focus can leave
backwards. Arrows follow `orientation`, swap in right-to-left text, and do
nothing with a modifier; Home and PageUp go to the first item, End and
PageDown to the last; `loop` wraps; disabled items stay rendered but are
skipped. The `Collection` orders items by their position in the document,
and its newer version re-sorts on `childList` mutations.

**Overlake** has a true roving tabindex in `PivotView` and the desk's
`JumpList`. Five other places walk a `querySelectorAll` from the focused
index, and three keep the active item in state without telling assistive
technology (`aria-activedescendant` only in `AutoCompleteBox`).

**The platform:** `focusgroup` would do this declaratively. It shipped in
Chrome in 2026, but it is not in the HTML standard and Firefox has deferred
it. Not yet.

**Foundations:** a `roving` module with Radix's rules, items ordered by
`compareDocumentPosition`, and a choice per widget between moving DOM focus
(tabs, menus, the jump grid) and `aria-activedescendant` (a combobox, where
focus stays in the input). The listbox-like widgets (`LoopingSelector`, the
in-place `ListPicker`, the desk's `FormChoice` and its rows) need one or the
other; today they expose neither.

### Typeahead

**Radix** gives menus and selects typeahead: printable keys without Ctrl, Alt
or Meta go into a buffer that clears a second after the last key; a repeated
letter cycles through the items that start with it; the search starts after
the current item and wraps; matching is a case-insensitive `startsWith` on the
item's trimmed text; disabled items are skipped; and while a search is under
way Space is a letter, not a selection.

**Overlake** has none, except the desk's letter jump in `JumpList`.

**Foundations:** a `typeahead(items, current, key)` function on those rules,
used by `ListPicker`'s page, the jump list, `ContextMenu` and the wheels. It
is a pure function and needs a unit test, not a browser.

### Pointer modality and menus

**Radix** tracks whether the user is on the keyboard with a document
`keydown` listener, reset by the next `pointerdown` or `pointermove`. A menu
opened by keyboard focuses its first item; one opened by mouse does not. Menu
items take focus on `pointermove`, so a wiggle hands focus back to the
pointer. Press, drag and release selects. A submenu stays open while the
pointer travels toward it through a "grace" polygon from the exit point to
the submenu's far edge, for 300 ms. `Select` opens on `pointerdown` for a
mouse and on `click` for touch and pen, so a scroll does not open it.
Tooltips ignore touch.

**Overlake**'s `ContextMenu` opens on a 500 ms hold with no movement
threshold of its own: it relies on the browser cancelling the pointer when a
scroll starts, so a finger that drifts without scrolling still opens it. Its
items have no `menu` roles, no arrows and no typeahead.

**Foundations:** a `modality` module (keyboard, mouse, touch, pen) that the
focus rules consult, and a `press` helper that unifies the four drag
implementations: one slop, pointer capture, a hold with a movement threshold,
and the pivot's flick. The grace polygon waits until overlake has a submenu.

### Positioning

**Radix** (`Popper`) wraps Floating UI with a fixed strategy and the
middleware in a deliberate order (offset, shift, flip, size, arrow, transform
origin, hide). It writes the placement after flipping to `data-side` and
`data-align`, writes the available size and the anchor's size to CSS
variables, hides content whose anchor has scrolled away, and holds animations
back until the first position is known. It inserts a wrapper element and
copies the content's `z-index` to it, which overlake's one-root rule forbids
and the top layer makes unnecessary.

**Overlake** positions `ContextMenu` by hand once, without clamping the right
edge or following scroll. The desk uses SPA's `floating:*` attributes, with
the same middleware written out several times, and `DeskMessage` calls
Floating UI once without updating.

**The platform:** CSS anchor positioning became Baseline in January 2026, with
`position-try` fallbacks for flipping.

**Foundations:** position with anchor positioning first, and set `data-side`
from the fallback that won, so CSS can choose the right entrance. Keep SPA's
`floating:*` capability, with one shared middleware list, for what anchor
positioning cannot do yet, and for engines that lag.

### State, control and change

**Radix** (`useControllableState`) treats a prop as controlling when it is
not `undefined`, and calls `onChange` only when the value differs. Each
component names its callbacks `on<Thing>Change`. Base UI adds the reason for
every change and a way to cancel it.

**Overlake** keeps state in atom families keyed by `name`, which already
gives what Radix needed context for: any component can read or drive another.
What it lacks is one convention.

**Foundations:** settle the convention rather than build a helper. A
component's state lives in its atom, keyed by `name` or its own id. `value` or
`open` drives it when given; `defaultValue` or `defaultOpen` seeds it.
`on<Thing>Change(next, { reason })` fires on every change the user causes,
and never for a change the props made. The atom-disposal block becomes one
function. Whether `name` should go on meaning both the atom key and the form
name is an [open question](#open-questions).

### Form participation

**Radix** puts a hidden native control behind each custom one. `Select`
mirrors its items into a visually hidden `<select>` (not `display: none`,
which defeats Safari's autofill) with `name`, `required`, `autocomplete`,
`disabled` and `form`; sets its value with the native setter and dispatches
`change`, which bubbles only for changes the user made; and restores the
starting value on the form's `reset`. `Slider` keeps one input per thumb,
never `type="hidden"`, so `FormData` sees it. `Checkbox` ignores Enter, as the
pattern says.

**Overlake**'s native controls submit; its pickers, `StarRating`,
`ListPicker` and the desk's choice and date fields do not.

**Foundations:** a `formValue(element, { name, value, form })` attachment
that keeps a hidden `<input>` in step with the atom, dispatches `input` and
`change` for user changes, restores on `reset`, and reports validity. The
platform's form-associated custom elements (`ElementInternals`) are the
alternative, but overlake's roots are not custom element classes.

### Names, descriptions and ids

**Radix** links every part by id: a dialog's title through
`aria-labelledby`, every description through `aria-describedby`, a trigger to
its content through `aria-controls` while it is open. Since 1.6.0 it no
longer warns about a missing title. `AlertDialog` is a dialog with
`role="alertdialog"` that an outside press never closes and that focuses
Cancel first, the least destructive answer. React Aria adds visually hidden
dismiss buttons at the edges of popovers for screen reader users on phones,
who have no Escape key.

**Overlake** names few of its parts. `MessageBox` and `ContextMenu` have no
accessible name; `TextBox` does not link its description or error;
`PickerField`'s header is not part of its button's name; `PivotView`'s tabs
and panels are not linked.

**Foundations:** nothing new to build, only a rule: every surface has a name,
every part that explains another is linked with `useId`, and `MessageBox`
takes Radix's alert dialog behavior when it asks a destructive question.

### The styling contract

**Radix** says its state to CSS through attributes: `data-state` (`open` and
`closed`, `checked` and `unchecked`, `active` and `inactive`), empty flags
such as `data-disabled` and `data-highlighted`, `data-orientation`,
`data-side`, `data-align`, and namespaced CSS variables. Stylesheets target
the attributes, not class names.

**Overlake** already works this way (`data-state` on pivots, turnstiles and
dialogs; `data-open` on overlays), but with two vocabularies for one idea.

**Foundations:** adopt one vocabulary, Radix's, and write it into the style
guide. It suits CSS Modules and Lasertag well: the module keeps its one class
and styles `&[data-state="closed"]`.

## What not to copy

- **`Slot` and `asChild`.** A Radix part can merge its props into a child the
  caller supplies. Overlake components own their root, and Lasertag forbids
  styling another component's root, so behavior attaches to an element the
  component renders.
- **Portals, focus guards and the copied `z-index`.** The top layer replaces
  all three.
- **The `aria-hidden` walk and the body pointer-events hack.** `showModal()`
  and `inert` do both properly.
- **Deciding "inside" through React's synthetic events,** which bubble
  through portals. In the DOM, containment and the layer registry decide it.
- **Workarounds for React's scheduling:** the `setTimeout` around focus moves
  and unmounts, `flushSync`, effect-order choices around hydration, and
  `Select`'s detached fragment that keeps closed items registered.
- **"`undefined` means uncontrolled"** and context scopes. Atoms replace
  both.

## What the others add

- **Base UI** (by Radix's and Floating UI's authors, and since July 2026 the
  default for new shadcn projects): typed reasons on every change; waiting on
  `getAnimations()` for exits; `data-starting-style` and `data-ending-style`
  while a transition runs; a dialog that can trap focus without locking scroll;
  outside presses that are "intentional" (on click, and only when the press
  began while open) or "sloppy" (on pointer down).
- **React Aria:** a tree of focus scopes rather than a stack; hiding the rest
  of the page with a live `MutationObserver` and optionally `inert`; dismiss
  buttons for mobile screen readers; scroll locking that keeps focused inputs
  in the visual viewport on iOS. shadcn added it as a third base in July 2026.
- **Zag.js** is the nearest architecture to what overlake wants: framework-free
  state machines with adapters for each framework, including plain DOM. Its
  layer stack links parents by DOM containment; its presence machine unmounts
  at once when the page is hidden and emits an `exitcomplete` event.

Radix itself is maintained and released (1.8.2 on 4 December 2026), but
almost all of its commits since January 2025 come from one maintainer, and the
request to use native `<dialog>` was closed as not planned in June 2026
without a reason given.

## Who owns what: overlake or SPA

SPA draws the line itself. Its README's floating section says "keyboard
behavior, focus management, dismissal, and top-layer mounting remain
application responsibilities", and its exit section leaves "presence wrappers"
out of scope. Its client runtime is budgeted at 5,500 bytes, and everything
past that is an entrypoint the host opts into, each adapting an engine from
outside: Motion, Floating UI, Konva, Three.js. Many of its users draw scenes
or hydrate Astro islands and will never open a dialog. And overlake plans
implementations in several frameworks over one set of stylesheets; nothing
that lives in SPA can be shared with them.

So SPA owns only what a renderer alone can do. Overlake owns the behavior, in
a part that does not depend on SPA: the mechanisms, and Metro's choices about
them, once for the phone and once for the desk.

| What                                                                                     | Owner                                  | Why                                                |
| ---------------------------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------- |
| Keeping a removed node until its exit has played                                         | SPA                                    | only the reconciler knows that a node was removed  |
| Ids, ownership and disposal, refs, event normalization                                   | SPA, already                           | they are the renderer                              |
| Anchoring an overlay from script                                                         | SPA's `floating:*`, already            | it adapts Floating UI, as `motion:*` adapts Motion |
| Layers and dismissal, focus, roving focus, typeahead, press, modality, keys, form values | `overlake/foundations`                 | DOM behavior, not rendering; SPA disclaims it      |
| The back button, hold and flick thresholds, the desk's keys, motion sized to the input   | `overlake/foundations`, phone and desk | every framework's components need the same ones    |
| Which ARIA pattern each component follows, `data-state`, storyboards                     | the components and their stylesheets   | the design language                                |

**Presence splits in two.** Overlays stay mounted and close: they set
`data-state="closed"`, wait for their animations and then hide, which is also
how `<dialog>` and `popover` behave. That needs nothing from SPA. Things that
leave the tree, such as a toast an application removes, a deleted row or an
unpinned tile, need the renderer to hold the node. Until SPA 0.0.16 it did
that only through Motion. Its presence coordinator was created by
`motionCapability` alone (`src/motion.ts`) and was not exported, and a root
takes one coordinator (`spa: multiple presence coordinators`, `src/core.ts`).
Any capability with an `exit()` took part once a coordinator existed, so a CSS
exit could be held only on a root that also installed Motion. The fix belonged
in SPA, and 0.0.16 made it: `cssPresenceCapability`, from
`@atom.io/spa/css-presence`, brings the same coordinator without Motion. Its
`css:exit` marks a leaving node `data-spa-exit` and holds it until the CSS
animations and transitions that the marker started have finished.

**One contract between them:** focus moves when an overlay closes, not when
its node is removed. During an exit SPA blurs focus inside the subtree and
does not restore it, so a focus module that waited for removal would drop
focus on `<body>`.

**Where the code lives for now.** In `src/foundations/`, exported at
`overlake/foundations`, and a lint rule keeps `@atom.io/spa` out of it. It
becomes a package of its own when a second framework implementation needs it,
or when SPA wants a capability over it, since a renderer should not depend on
a design system. The CSS exit capability that waited here for SPA,
`src/foundations/spa.ts`, went once SPA had its own, so no file in
foundations knows about SPA.

## A shape for overlake/foundations

_Proposed here, then built; [what was built](#what-foundations-has-now) says
what came of it._

Plain modules in `src/foundations/`, exported at `overlake/foundations`, with
no dependency on SPA, so the framework implementations the README plans can
share them:

| Module      | Gives                                                             | Replaces                                                |
| ----------- | ----------------------------------------------------------------- | ------------------------------------------------------- |
| `layers`    | the open-layer stack, Escape, outside press, reasons, back button | per-component Escape, backdrop checks, close on blur    |
| `focus`     | focus first, return focus, contain where the platform does not    | five ways in, four ways out                             |
| `presence`  | `settled(element)`, `data-state`, reduced motion in one place     | two `animationend` copies, ten overlays that never exit |
| `roving`    | roving tabindex or active descendant, document order, orientation | five `querySelectorAll` walks                           |
| `typeahead` | the search rules, as a pure function                              | nothing; overlake has none                              |
| `press`     | pointer capture, slop, hold with a threshold, flick, wheel steps  | four drags, three wheel counts, the context menu's hold |
| `modality`  | keyboard, mouse, touch or pen, for focus rules                    | nothing                                                 |
| `formValue` | a hidden input in step with the atom, reset, validity             | nothing; pickers do not submit                          |
| `keys`      | key normalization, modifier guards, the desk's shared key maps    | nine copies of the same two lines, five copied maps     |

Each attachment has one shape, the core of an SPA capability binding:

```ts
type Binding<Options> = {
	update(options: Options): void
	dispose(): void
}

function layer(
	element: HTMLElement,
	options: LayerOptions,
): Binding<LayerOptions>
```

A component calls it from `ref` and disposes it in `onCleanup`, so an
application needs no setup, unlike SPA's capabilities, which the host has to
install. A thin capability over the same functions can follow if attributes
read better in markup.

### Order of work

1. **`layers`, `focus` and the page overlays as real modals.** This fixes the
   most serious problems: three overlays that claim to be modal and are not,
   focus lost on every turnstile turn, `AppBar` and `ContextMenu` without
   Escape or names.
2. **`presence`.** Every overlay gets the storyboard's exit, and reduced
   motion has one path.
3. **`roving`, `typeahead` and `keys`.** The context menu becomes a menu; the
   wheels, the list picker and the desk's choices expose their active item.
4. **`press` and `modality`.** One drag, one hold, one wheel.
5. **`formValue`.** Pickers, the rating and the desk's fields submit.
6. **Positioning** through anchor positioning, starting with `ContextMenu`.

The first four are done, with the exceptions listed under
[not yet](#not-yet).

### How to know it works

Radix's correctness came from users filing bugs. Overlake cannot wait for
that, so each module needs the checks that would have caught them:

- a browser spec per WAI-ARIA pattern a component claims (dialog, menu
  button, listbox, combobox, tabs, slider), driving it with keys only;
- unit tests for the pure parts (`typeahead`, the tabbable walk, key
  normalization);
- a run in WebKit, where several of Radix's bugs lived and where this package
  has never been tested;
- one pass with real screen readers, VoiceOver on iOS and macOS and NVDA on
  Windows, before any of it is called done.

So far there are 20 unit tests on the pure parts (`tests/unit/foundations.test.ts`)
and a browser spec for what the components gained
(`tests/stories/foundations.spec.ts`), both run in Chromium only. The WebKit
run and the screen readers are still to do.

## What foundations has now

Ten modules in `src/foundations/`, besides the shared types in `surface.ts`.
Each attachment has the shape above: made
in a component's `ref`, updated from `onCommit`, disposed in `onCleanup`.
Where Metro's two premises differ, it takes `surface: "phone" | "desk"`, and
each choice is a named constant (`DESK_DIRECTIONS`, `DESK_REST`,
`DESK_WHEEL`, …) rather than a number inside a component.

### The phone and the desk

On the phone, a finger touches what it means and the back button goes back.
On the desk the keys come first, a letter is a command, the pointer moves the
same cursor the keys do, and motion is sized to the input that caused it.

| Module          | On the phone                                                                                                   | On the desk                                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `keys`          | the arrows; PageUp and PageDown turn; Escape cancels, and Enter confirms unless it is on a control of its own  | WASD, HJKL and the arrows; `q`, `[` and PageUp turn back, `e`, `]` and PageDown on; `c` cancels and `v` confirms too |
| `typeahead`     | typing an item's first letters goes to it, and one letter again goes on to the next                            | a letter is a command, so a picker narrows its list as it is typed into, and after `g` a letter is a place to go     |
| `modality`      | touch, pen or keys                                                                                             | keys, pointer or gesture, with a keystroke's motion at 0.48 of the pointer's (`DESK_MOTION`)                         |
| `wheel`         | a notch is 100 px                                                                                              | a notch is 50 px, and a trackpad's swipe is one step once it has gone a notch, however long it coasts                |
| `press`, `hold` | a finger held 500 ms within 10 px, and the click after it is swallowed                                         | nothing is held: the pointer resting 650 ms asks; the keys resting 450 ms is the desk's world's to time              |
| `press`, `drag` | 10 px before a press is a drag, a fast release flicks, and an inertial drag glides on until a press catches it | 3 px, and a mouse's release never flicks or glides                                                                   |
| `focus`         | the first control that is not a link takes the keys, and they go back when it closes                           | the same, and `keepKeys`: a press of the pointer does not carry the keys off                                         |
| `presence`      | `settled()` waits out the storyboard; reduced motion does not wait                                             | the same, with the shorter durations of keys coming from `DESK_MOTION` in the stylesheet                             |
| `layers`        | the back button and Escape put a layer away as `back`; a press outside counts once it is a click               | Escape puts it away as `escape`, and a press outside at once                                                         |
| `roving`        | the arrows, Home, End and typeahead                                                                            | the desk's directions; the pointer moves the same cursor; active descendant for a field that keeps its caret         |
| `formValue`     | the same on both: a form is a form                                                                             | the same                                                                                                             |

`hold` also hears the mouse's other button, the menu key and Shift+F10 on
both, except in a field typed into, whose own menu has its copy and paste.
A wheel's click is a step on both, and an event that carries several clicks
(its old measure, 120 to a click, says how many) is that many steps. A press
outside waits for the click on the phone because a finger that goes on to
scroll never clicks. The back button comes through `CloseWatcher` where the
browser has one.

An inertial drag is the toolkit's `LoopingSelector` flick, from
`Common/PhysicsConstants.cs`. Let go, the thing goes on at the speed it was
let go at, which falls to a fifth each second; it stops once it is under 80
of the toolkit's pixels a second, and it never starts above 4000. The
toolkit played this as an `ExponentialEase` in `EaseIn` mode whose exponent
is the stop time times `ln 0.2`, which is the motion itself, and so does
`glideProgress`. A glide that has to come to rest on a stop (an item, for a
wheel) is played as the glide some other release would have made to reach
exactly that stop. The toolkit scaled the time by a ratio of positions
instead, which drifts the longer a wheel is used. A press during a glide
catches it where it is, and is not a tap. The glide's frames come to the
component through the drag's own `onMove`, and `onMove` returning false
(at a wheel's gap) stops it.

It does not use `@atom.io/spa/motion`. That integration animates declared
targets with Motion's springs and timed curves, and a root has to install it and
Motion. A glide has to turn a wheel one item at a time as it goes and stop
wherever a press catches it, which is a loop of frames over the drag, not a
target. The physics needs nothing past the toolkit's two formulas.

### Where it is used

| Component                | Uses                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------- |
| `PickerPage`             | `layers`, modal; `answer`, so Enter on the cancel button cancels                       |
| `PickerField`            | gives the keys back once the page has let go of the rest                               |
| `ListPicker`             | `layers`, modal, for its page; `roving` with typeahead                                 |
| `LongList`               | `layers`, modal, for its jump list                                                     |
| `ContextMenu`            | `hold`; `layers`; `roving` over a `menu` of `menuitem`s that comes round at the ends   |
| `AppBar`                 | `layers`; the keys go back to the ellipsis                                             |
| `MessageBox`             | `layers`; `presence` closes the dialog once it has swivelled away                      |
| `TurnstileView`          | `settled` and `focusFirst`: the keys go to the page that arrives                       |
| `PivotView`              | `drag`, sideways only: a flick or a third of its width turns it                        |
| `LoopingSelector`        | `drag` with inertia, coming to rest on an item; the `WheelReader` for a wheel's clicks |
| `StarRating`             | `drag`, along the row only, so up and down still scrolls the page                      |
| the desk's `DeskWorld`   | `keys`, `wheel`, `trackInput`, `hold` for the rest and the menu, and `keepKeys`        |
| the desk's `DeskSpace`   | `drag`, sideways, for the gutters between its columns                                  |
| the desk's `DeskMessage` | `layers`, `presence`, `focusFirst`, `returnFocus` and the desk's answers               |
| the desk's `JumpList`    | the desk's turns and jump key; `layers`, put away when the keys leave it               |
| the desk's `FormPicker`  | `narrow`; `roving` with active descendant, following the pointer                       |

The browser spec found one bug in `layers` on the way: an outside press was
armed by a `setTimeout(0)`, which a click 5 ms after opening beat. It now
compares the event's own time with when the layer was laid. It found one in
`drag` too: the pointer was captured only once a press had gone the slop, so
a mouse that left the desk's narrow gutter before then lost the drag, and a
release outside the element was never heard. A press is now followed at the
document until it is a drag. The gutters had also measured a drag against
the whole row, gutters and margins included, so a column moved 56 px for
60; they now measure against the width the columns share.

### Not yet

- `formValue` is used nowhere. The desk's form sheet is not a `<form>`, and the
  phone's pickers wait on the `name` question below. It does not do validity.
- `contain` is built and unused: every overlay so far is a modal dialog or
  makes the rest inert, which keeps the keys in already.
- A glide has run only under a scripted mouse, never under a finger, and its
  feel has not been set against a phone.
- Nothing that leaves the tree plays an exit yet. SPA's `css:exit` would hold
  it, and no component uses it.
- `CloseWatcher` has not been tried on a phone, and nothing has run outside
  Chromium.
- Positioning, the sixth step, has not started.

## Open questions

- **Should the page overlays be dialogs?** `PickerPage`, the list picker's
  page and the jump list would get the browser's modality and focus
  containment from `showModal()`. Their swivel and turnstile entrances would
  then run in the top layer, and their exits need `overlay` to animate, which
  was not confirmed outside Chromium. For now they are modal without it:
  `layers` makes the rest of the page inert and stops it scrolling.
- **Should `name` keep two meanings?** It is the atom's key for a picker and
  the form field's name for a text box. If pickers submit, one prop doing both
  is convenient until a form needs two pickers bound to one atom.
- **Package or subpath?** Settled: a subpath for now. See
  [who owns what](#who-owns-what-overlake-or-spa).
- **How should the back button take part?** Base UI reports a `close-watcher`
  reason, which suggests it uses the CloseWatcher API; support for it outside
  Chromium was not checked for this dossier. `layers` now uses one where the
  browser has it and reports `back`; on a phone it is untried.

## Defects the audit found

Each is a file and line in this package as of this dossier. The first three
were checked by hand. The last column says what foundations has done about it.

| Where                                                          | What                                                                                                | Now                                                              |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `src/PickerPage.tsx:49`                                        | Enter anywhere in the page keeps the draft, so Enter on the cancel button keeps it too.             | fixed: `answer`                                                  |
| `src/TurnstileView.tsx:96-101`                                 | The page being left turns `inert` while it may hold focus, so focus falls to `<body>`.              | fixed: `settled`, `focusFirst`                                   |
| `src/DataTable.tsx:156`                                        | `aria-selected` on the rows of a plain table, where it has no meaning.                              | open                                                             |
| `src/PickerPage.tsx`, `src/ListPicker.tsx`, `src/LongList.tsx` | `aria-modal` with the page behind still focusable and not inert.                                    | fixed: `layers`, modal                                           |
| `src/ContextMenu.tsx:52-70`                                    | Positioned once, never clamped on the right, not updated on scroll or resize.                       | open                                                             |
| `src/ContextMenu.tsx:81-97`                                    | The hold has no movement threshold, so a finger that drifts without scrolling still opens the menu. | fixed: `hold`                                                    |
| `src/ContextMenu.tsx`                                          | No `menu` or `menuitem` roles, no arrows or typeahead, no name, no `aria-haspopup` on the trigger.  | roles, arrows and typeahead fixed; name and `aria-haspopup` open |
| `src/MessageBox.tsx`                                           | The dialog is not labelled by its caption.                                                          | open                                                             |
| `src/AppBar.tsx`                                               | No Escape, no outside dismissal, no `aria-controls`.                                                | Escape and outside press fixed; `aria-controls` open             |
| `src/PivotView.tsx`                                            | Tabs and panels are not linked; Home and End do nothing; the snap-back ignores reduced motion.      | open                                                             |
| `src/ListPicker.tsx`                                           | In place, `aria-expanded` sits on a `listbox` and the active option is not exposed.                 | open                                                             |
| `src/LoopingSelector.tsx`                                      | The wheel does not expose its active option.                                                        | open                                                             |
| `src/TextBox.tsx:134-147`                                      | The description and the error are not linked with `aria-describedby`.                               | open                                                             |
| `src/PickerField.tsx:34-48`                                    | The header is not part of the button's name.                                                        | open                                                             |
| `src/StatusBar.tsx:95-105`                                     | Clickable, but has no role and no keyboard access.                                                  | open                                                             |
| `src/ToastBanner.tsx`                                          | Does not pause on hover or focus, and Escape does not dismiss it.                                   | open                                                             |
| `stories/desk`                                                 | The hint plates are `menuitem`s that cannot be focused; no `aria-keyshortcuts` beside printed keys. | fixed: buttons with `aria-keyshortcuts`                          |

## Sources

Radix Primitives, `main` on 4 December 2026, at
[github.com/radix-ui/primitives](https://github.com/radix-ui/primitives):
`packages/react/focus-scope`, `dismissable-layer`, `presence`, `portal`,
`roving-focus`, `collection`, `menu`, `select`, `popper`, `slot`,
`use-controllable-state`, `dialog`, `alert-dialog`, `checkbox`, `slider`,
`focus-guards`, and `packages/core/primitive/src/aria-hidden.ts`. The
decision on native dialog is
[issue 2857](https://github.com/radix-ui/primitives/issues/2857). The
accessibility claims are on
[radix-ui.com](https://www.radix-ui.com/primitives/docs/overview/accessibility).

Base UI at [github.com/mui/base-ui](https://github.com/mui/base-ui)
(`internals/useAnimationsFinished.ts`, `utils/popups/interactions/useDismiss.ts`,
`utils/src/useScrollLock.ts`). React Aria at
[github.com/adobe/react-spectrum](https://github.com/adobe/react-spectrum)
(`overlays/ariaHideOutside.ts`, `focus/FocusScope.tsx`). Zag.js at
[github.com/chakra-ui/zag](https://github.com/chakra-ui/zag)
(`utilities/dismissable`, `machines/presence`, `machines/dialog`). shadcn's
change of default:
[ui.shadcn.com](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default).

The patterns: the [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/).

The platform:
[`closedby`](https://web-platform-dx.github.io/web-features-explorer/features/dialog-closedby),
[anchor positioning](https://web.dev/blog/web-platform-01-2026),
[`focusgroup`](https://developer.chrome.com/blog/focusgroup-rfc) and
[its status](https://adrianroselli.com/2026/07/focusgroup-tests.html),
[invoker commands](https://caniuse.com/wf-invoker-commands),
[interest invokers](https://caniuse.com/wf-interest-invokers),
[customizable select](https://caniuse.com/wf-customizable-select),
[`popover="hint"`](https://caniuse.com/wf-popover-hint).
