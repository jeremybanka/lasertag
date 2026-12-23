# Dispatch

A team's issues, to sort, hand out and move along: a list grouped by status, or a
board, with the open issue beside it. Take it for any record that has a state, an
owner and a priority: tickets, repairs, applicants, orders to pack.

Start in [Dispatch.tsx](Dispatch.tsx). For how to copy it and what a project
needs, see [the templates' README](../README.md).

## Put your own data in

1. In `data.ts`, make `Issue` your record, and `STATUSES`, `PRIORITIES` and `LABELS`
   your words for them. The order of `STATUSES` is the order the work goes, and
   `done` is the one that is out of view until it is asked for.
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
gives dates as text, `Date.parse` them as they come in.

## Change it

- **What a row shows:** `DispatchRow.tsx`, and the columns in its stylesheet.
- **What the open issue shows:** the `facts` in `DispatchSheet.tsx`.
- **Something else to do to an issue:** a function in `state.ts` beside `choose`, and
  a command in `Dispatch.tsx`.
- **The filters and the views:** `dispatchViews` in `state.ts`.
- **How a new issue is numbered:** `addIssueTransaction` in `state.ts`. If your
  server gives it its number, send the title and set the atom from the answer.
- **No board:** delete `DispatchBoard.tsx`, `dispatchLayoutAtom`, `stepAcross`, and
  the commands that use them.
