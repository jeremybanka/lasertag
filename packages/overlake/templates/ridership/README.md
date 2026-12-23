# Ridership

A report on how many ride a network: four figures, a chart of one of them, and
lists that narrow all of it when pressed. Take it for numbers over time that divide
into parts: visits, sales, usage.

Start in [Ridership.tsx](Ridership.tsx). For how to copy it and what a project
needs, see [the templates' README](https://github.com/jeremybanka/lasertag/blob/main/packages/overlake/templates/README.md).

## Put your own data in

The page asks one question and shows the answer. The question is a range and what
the report is narrowed to; the answer is a `Report`, with everything on the page.

1. In `data.ts`, make `TITLE`, `METRICS`, `RANGES` and `PARTS` your own, and see what is
   in a `Report`. A metric has everything about it in one place: its name, its icon,
   and how a value and a change are written.
2. Give `openReports` a function that answers, wherever your application starts. It
   may take its time. The last report stays in view until the next one comes.

   ```ts
   import { setState } from "atom.io"

   import type { Question, Report } from "./ridership/data.ts"
   import { divisionsAtom, openReports } from "./ridership/state.ts"

   setState(divisionsAtom, {
   	line: [`Coast`, `Harbour`],
   	station: [`Central`, `Harbour East`],
   	ticket: [`season`, `single`],
   })

   openReports(async ({ range, only }: Question): Promise<Report> => {
   	const query = new URLSearchParams({ range, ...only })
   	const response = await fetch(`/api/report?${query}`)
   	if (!response.ok) throw new Error(response.statusText)
   	return response.json()
   })
   ```

3. Delete `sample.ts`, and the call to `openSample`.

If it throws, the page says that there was no answer and offers to try again, and the
last report stays in view. Before the first there are no figures, only dashes.

`divisionsAtom` is what the filters offer. If only your server knows the names, set it
from the first report that is not narrowed. If you know how many are riding now, keep
`ridingAtom` up to date and the bar says so; otherwise leave it alone.

## Change it

- **What is charted:** `METRICS` in `data.ts`. `Metric` is their keys, and the first in
  the list is the first figure. `rideMetricAtom` in `state.ts` is the one to begin with.
- **The ranges:** `RANGES` in `data.ts`, and the views of `rideViews` in `state.ts`, which
  has the one to begin with too.
- **What the report divides into:** `PARTS` in `data.ts`, and a facet for each in
  `rideViews`. A share is of the `journeys`: that is in `RideBoard.tsx`.
- **"riding now":** `said` in `Ridership.tsx`.
- **The layout:** `RideBoard.tsx` and its stylesheet.
