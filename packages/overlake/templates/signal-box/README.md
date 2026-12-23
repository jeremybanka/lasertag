# Signal box

A log of requests, to watch live and to search back through. Take it for anything
that keeps arriving and is read later: requests, events, readings, an audit trail.
It is the most ambitious of the templates. If your records do not arrive while they
are being read, begin from [Dispatch](https://github.com/jeremybanka/lasertag/blob/main/packages/overlake/templates/dispatch/README.md).

Start in [SignalBox.tsx](SignalBox.tsx). For how to copy it and what a project
needs, see [the templates' README](https://github.com/jeremybanka/lasertag/blob/main/packages/overlake/templates/README.md).

## Put your own data in

1. In `data.ts`, make `Signal` your own, and make `HOSTS` your services. They are the
   rows of the board and the lanes of the map.
   `troubleOf` is what counts as an error or a warning, wherever one is drawn,
   `isSlow` is what counts as slow (the `slow` view in `state.ts` says it too), and
   `kindOf` is which errors are counted as one.
2. Open the log with what there is, oldest first, and hand it each one that comes:

   ```ts
   import type { Signal } from "./signal-box/data.ts"
   import { arrive, openLog } from "./signal-box/page.ts"

   /** One of yours, as the log has it. */
   const signalOf = (row: Row): Signal => ({
   	...row,
   	at: Date.parse(row.time),
   })

   openLog((await fetchRequests()).map(signalOf))

   const source = new EventSource(`/api/requests`)
   source.onmessage = ({ data }) => arrive(signalOf(JSON.parse(data)))
   ```

3. Delete `sample.ts`, and the call to `openSample`.

Each has an `id` that no other has, and an `at` in milliseconds since the epoch.
Times are written in UTC: `CLOCK` in `data.ts` says so.

- **It is in the order things came.** One that comes late is put last, and its `at` is
  then just after the one before it. If yours can be late, keep when it happened in a
  field of its own and show that.
- **It has the last 30 to 40 minutes.** It lets go of the oldest ten minutes at a time,
  and `openLog` drops what is older than that. For a slow feed make `SPAN` in
  `state.ts` longer.

## It is two things

A log to read, and what is watched beside it. The log does without the rest.

| Part       | Its files                                        | To leave it out                                                    |
| ---------- | ------------------------------------------------ | ------------------------------------------------------------------ |
| The page   | `state.ts`, `page.ts`, `SignalPage`, `SignalRow` | It is the log.                                                     |
| The board  | `board.ts`, `SignalBoard`                        | Take it out of `SignalLog.tsx`.                                    |
| The errors | `errors.ts`, `SignalErrors`                      | The same, and the `next-error` command. The board counts them too. |
| The map    | `map.ts`, `SignalMap`                            | The same. The errors have lines to it, so they go with it.         |

Then delete its files, the stylesheets too. `SignalWaterfall`, where a request's time
went, is one of the `parts` in `SignalSheet.tsx`.

## Change it

- **What a line shows:** `SignalRow.tsx`, and the names over it in `SignalPage.tsx`. The
  columns are `--columns` in `SignalPage.module.css`, once for a wide page and once for
  under 30rem. What is left out of the narrow one is in both of their stylesheets.
- **The filters and the views:** `FACETS` and `signalViews` in `state.ts`. What can be
  filtered can be typed in the query too, if it has no spaces: `region:fra`.
- **What the open request shows:** the `facts` in `SignalSheet.tsx`.
