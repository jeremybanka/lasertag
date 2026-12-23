import type { IconName } from "overlake"

/** What the application is called. What a person pins is kept under it. */
export const TITLE = `ridership`

/** What can be charted, in the order the figures are in. */
export type Metric = `journeys` | `minutes` | `on time` | `riders`

/** How each metric is written, all in one place. */
export const METRICS: Record<
	Metric,
	{
		/** Its name. It is on a button, so it has two words at most. */
		label: string
		/** Its button, on a phone's bar. */
		icon: IconName
		/** A value of it, as short as it can be. */
		say: (value: number) => string
		/** What it is a number of, said after a value in the chart. */
		unit?: string
		/** The change from the range before. */
		change: (now: number, before: number) => string
	}
> = {
	journeys: {
		label: `journeys`,
		icon: `train`,
		say: thousands,
		unit: `journeys`,
		change: share,
	},
	riders: {
		label: `riders`,
		icon: `people`,
		say: thousands,
		unit: `riders`,
		change: share,
	},
	minutes: {
		label: `minutes`,
		icon: `clock`,
		say: (value) => `${value.toFixed(1)} min`,
		change: (now, before) => `${signed(now - before, 1)} min`,
	},
	"on time": {
		label: `on time`,
		icon: `check`,
		say: (value) => `${value.toFixed(1)}%`,
		change: (now, before) => `${signed(now - before, 1)} points`,
	},
}
export const METRIC_NAMES = Object.keys(METRICS) as Metric[]

/** The spans a report can cover, and what each is cut into. */
export const RANGES = {
	today: `hour`,
	"7 days": `day`,
	"30 days": `day`,
	year: `month`,
}
export type Range = keyof typeof RANGES

/**
 * How the network is divided: what a report can be narrowed to one of. Each has
 * the title of its list. The key is the name of its filter.
 */
export const PARTS = {
	line: `lines`,
	station: `stations`,
	ticket: `tickets`,
}
export type Part = keyof typeof PARTS
export const PART_NAMES = Object.keys(PARTS) as Part[]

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
	/**
	 * Each metric's points in the range and in the range before it, the oldest
	 * first. Percentages are from 0 to 100.
	 */
	charts: Readonly<Record<Metric, { now: Point[]; before: Point[] }>>
	/**
	 * Each metric's one figure for the range, and for the range before it. It is
	 * yours to work out: the average of a chart's averages is seldom right.
	 */
	figures: Readonly<Record<Metric, { now: number; before: number }>>
	/**
	 * How the journeys divide, the most first. Of a part that the question is
	 * narrowed in, only the one that was asked for. The rest may be cut short:
	 * a share is of all the journeys, not of those that are listed.
	 */
	parts: Readonly<Record<Part, { name: string; value: number }[]>>
}

const each = <T>(value: T): Record<Metric, T> => ({
	journeys: value,
	riders: value,
	minutes: value,
	"on time": value,
})
/** Seven rows of nothing. Only the length of a name is seen, as a bar. */
const BLANK_ROWS = [
	`a long name`,
	`a name`,
	`a longer name`,
	`a short one`,
	`the longest name`,
	`one name`,
	`another name`,
].map((name) => ({ name, value: 0 }))
const BLANK_POINTS = Array.from({ length: 30 }, () => ({
	label: `–`,
	value: 0,
}))

/**
 * What stands in for a report until the first one comes. It is a report like any
 * other, so nothing that draws one has to ask whether there is one.
 */
export const BLANK_REPORT: Report & { range: Range } = {
	range: `30 days`,
	charts: each({ now: BLANK_POINTS, before: [] }),
	figures: each({ now: 0, before: 0 }),
	parts: { line: BLANK_ROWS, station: BLANK_ROWS, ticket: BLANK_ROWS },
}

/** A count: short, in thousands past ten thousand. */
function thousands(value: number): string {
	if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}m`
	if (value >= 10_000) return `${(value / 1000).toFixed(1)}k`
	return Math.round(value).toLocaleString(`en-GB`)
}

/** How much more or less it is, as a share of what it was. */
function share(now: number, before: number): string {
	return before === 0 ? `` : `${signed(((now - before) / before) * 100, 0)}%`
}

function signed(value: number, places: number): string {
	return `${value >= 0 ? `+` : `−`}${Math.abs(value).toFixed(places)}`
}
