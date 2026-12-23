# Signal box

A log of requests, to watch live and to search back through. Take it for anything
that keeps arriving and is read later: requests, events, readings, an audit trail.
It is the most ambitious of the templates. If your records do not arrive while they
are being read, begin from [Dispatch](../dispatch/README.md).

Start in [SignalBox.tsx](SignalBox.tsx). For how to copy it and what a project
needs, see [the templates' README](../README.md).

## Put your own data in

1. In `data.ts`, make `Signal` your own, and make `HOSTS` your services. They are the
   rows of the board and the lanes of the map.
2. Open the log with what there is, oldest first, and hand it each one that comes:

   ```ts
   import { arrive, openLog } from "./signal-box/page.ts"

   openLog(await fetchRequests())

   const source = new EventSource(`/api/requests`)
   source.onmessage = ({ data }) => arrive(JSON.parse(data))
   ```

3. Delete `sample.ts`, and the call to `openSample`.

Each has an `id` that no other has, and an `at` in milliseconds since the epoch. The
log keeps the last forty minutes (`SPAN` in `state.ts`), and lets go of older ones
ten minutes at a time. Times are written in UTC: `CLOCK` in `data.ts` says so.

## It is two things

A log to read, and a board to watch. The log does without the board.

| File       | What it is                                                      | Needed         |
| ---------- | --------------------------------------------------------------- | -------------- |
| `state.ts` | The log, the filters, the query and the list                    | yes            |
| `page.ts`  | How the log is read a page at a time, and stays still meanwhile | yes            |
| `watch.ts` | The board, the map and the errors                               | for those only |

To leave a part out, delete it from `SignalLog.tsx`, then delete its file:
`SignalBoard.tsx`, `SignalMap.tsx` or `SignalErrors.tsx`. The lines from the errors
lead to the map, so without the map leave out the errors too. Without any of the
three, delete `watch.ts` and the `next-error` command as well.

## Change it

- **What a line shows:** `SignalRow.tsx`, and the names over it in `SignalPage.tsx`.
- **The filters and the views:** `FACETS` and `signalViews` in `state.ts`. What can be
  filtered can be typed in the query too: `region:fra`.
- **What the open request shows:** the `facts` in `SignalSheet.tsx`.
