# Ridership

A report on how many ride a network: four figures, a chart of one of them, and
lists that narrow all of it when pressed. Take it for numbers over time that divide
into parts: visits, sales, usage.

Start in [Ridership.tsx](Ridership.tsx). For how to copy it and what a project
needs, see [the templates' README](../README.md).

## Put your own data in

The page asks one question and shows the answer. The question is a range and what
the report is narrowed to; the answer is a `Report`, with everything on the page.

1. In `data.ts`, make `METRICS`, `Range` and `PARTS` your own, and see what is in a
   `Report`. `figureOf` is how each metric is written.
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

`divisionsAtom` is what the filters offer. If you know how many are riding now, keep
`ridingAtom` up to date and the bar says so; otherwise leave it alone.

## Change it

- **What is charted:** `METRICS` in `data.ts`, and its icon in `Ridership.tsx`.
- **The ranges:** `Range` in `data.ts`, and the views of `rideViews` in `state.ts`.
- **What the report divides into:** `PARTS`, and a facet for each in `rideViews`.
- **How a change is written:** `changeOf` in `RideFigures.tsx`.
- **The layout:** `RideBoard.tsx` and its stylesheet.
