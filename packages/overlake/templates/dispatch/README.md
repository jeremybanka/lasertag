# Dispatch

A team's issues, to sort, hand out and move along: a list grouped by status, or a
board, with the open issue beside it. Take it for any record that has a state, an
owner and a priority: tickets, repairs, applicants, orders to pack.

Start in [Dispatch.tsx](Dispatch.tsx). For how to copy it and what a project
needs, see [the templates' README](https://github.com/jeremybanka/lasertag/blob/main/packages/overlake/templates/README.md).

## Put your own data in

1. In `data.ts`, make `Issue` your record, and `STATUSES`, `PRIORITIES` and `LABELS`
   your words for them. The order of `STATUSES` is the order the work goes, and
   `DONE` is the one that is out of view until it is asked for, if there is one.
   `PRIORITY_MARKS` is how each priority is drawn on a row.
2. Set the three atoms, wherever your application starts:

   ```ts
   import { setState } from "atom.io"

   import { issuesAtom, meAtom, peopleAtom } from "./dispatch/state.ts"

   setState(peopleAtom, [`Ana Ferreira`, `Kofi Mensah`])
   setState(meAtom, `Ana Ferreira`)
   setState(issuesAtom, await fetchIssues())
   ```

3. Delete `sample.ts`, and the call to `openSample`.

Every `at`, `due` and `changed` is in milliseconds since the epoch. If your API
gives dates as text, `Date.parse` them as they come in. A day with no time is read as
midnight in London, which may be the day before where you are: parse
`` `${day}T00:00:00` ``.

## Change it

- **What a row shows:** `DispatchRow.tsx`. Its columns are in
  `DispatchList.module.css`, one set for a wide list and one for under 30rem, and
  `DispatchRow.module.css` says what is left out of the narrow one.
- **What the open issue shows:** the `facts` in `DispatchSheet.tsx`.
- **Something else to do to an issue:** a function in `state.ts` beside `choose`,
  which makes its change in `dispatchDeeds.done` so that it can be undone, and a
  command in `Dispatch.tsx`.
- **The filters and the views:** `dispatchViews` in `state.ts`.
- **What a new issue begins as:** `addIssueTransaction` in `state.ts`: its number, its
  state and who has it. The bar asks for its title and no more. If your server gives
  it its number, send the title and set the atom from the answer. If it needs more
  than a line, open a form instead, as `GoodSheet` in Goods yard does.
- **Nobody is signed in:** leave `meAtom` alone and take out the view called `mine`.
- **No history:** take `history` out of `data.ts`, and TypeScript points at the two
  places that write it and the one that shows it.
- **No board:** delete `DispatchBoard.tsx`, `dispatchLayoutAtom`, `stepAcross`, and
  the commands that use them.
