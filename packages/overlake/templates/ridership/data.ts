/** What can be charted: the first two are counts; the rest are averages. */
export const METRICS = [`journeys`, `riders`, `minutes`, `on time`] as const
export type Metric = (typeof METRICS)[number]

/** The spans a report can cover. */
export type Range = `7 days` | `30 days` | `today` | `year`

/** How the network is divided: what a report can be narrowed to one of. */
export const PARTS = [`line`, `station`, `ticket`] as const
export type Part = (typeof PARTS)[number]

/** What a report is asked for: a range, and what it is narrowed to. */
export type Question = {
	range: Range
	/** Only this line, station or ticket, by name. */
	only: Readonly<Partial<Record<Part, string>>>
}

/** One point of a chart: a label and the value there. */
export type Point = { label: string; value: number }

/** The answer: everything on the page but who is riding now. */
export type Report = {
	/** Each metric's points in the range, and in the range before it. */
	charts: Readonly<Record<Metric, { now: Point[]; before: Point[] }>>
	/** Each metric's one figure for the range, and for the range before it. */
	figures: Readonly<Record<Metric, { now: number; before: number }>>
	/** How the journeys divide, the most first. */
	parts: Readonly<Record<Part, { name: string; value: number }[]>>
}

/** A figure, as a report prints it: short, in thousands past ten thousand. */
export function figureOf(metric: Metric, value: number): string {
	if (metric === `minutes`) return `${value.toFixed(1)} min`
	if (metric === `on time`) return `${value.toFixed(1)}%`
	if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}m`
	if (value >= 10_000) return `${(value / 1000).toFixed(1)}k`
	return Math.round(value).toLocaleString(`en-GB`)
}
