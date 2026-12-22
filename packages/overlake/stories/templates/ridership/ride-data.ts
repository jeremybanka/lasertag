/* cspell:disable -- an invented network, its lines and its stations */

import { hash, noise } from "../../../src/random.ts"

/** The network's lines, each with the share of journeys it carries. */
export const LINES: [name: string, share: number][] = [
	[`Coast`, 0.27],
	[`Northfield`, 0.21],
	[`Harbour loop`, 0.17],
	[`Ashby branch`, 0.12],
	[`Fallow valley`, 0.1],
	[`Night mail`, 0.05],
	[`Saltings shuttle`, 0.08],
]

export const STATIONS: [name: string, share: number][] = [
	[`Central`, 0.19],
	[`Harbour East`, 0.12],
	[`Northfield`, 0.1],
	[`Ashby Junction`, 0.09],
	[`Kelso Road`, 0.08],
	[`Marrow Bridge`, 0.07],
	[`Saltings`, 0.07],
	[`Pell Street`, 0.06],
	[`Dunmere`, 0.06],
	[`Gorse Hill`, 0.05],
	[`Tollgate`, 0.06],
	[`Upper Wrenfold`, 0.05],
]

export const TICKETS: [name: string, share: number][] = [
	[`contactless`, 0.41],
	[`season`, 0.26],
	[`return`, 0.15],
	[`single`, 0.12],
	[`railcard`, 0.06],
]

/** What can be charted: the first is a count; the rest are averages. */
export const METRICS = [`journeys`, `riders`, `minutes`, `on time`] as const
export type Metric = (typeof METRICS)[number]

/** The spans a report can cover, and how each is cut up. */
export const RANGES = [`today`, `7 days`, `30 days`, `year`] as const
export type Range = (typeof RANGES)[number]

/** Now, for the stories: the 18th of December, a little before five. */
const NOW_HOUR = 16
const DAY_OF_YEAR = 351

type Slice = { line?: string; station?: string; ticket?: string }

function shareOf(list: [string, number][], name: string | undefined): number {
	if (name === undefined) return 1
	return list.find(([each]) => each === name)?.[1] ?? 0
}

/** The seed for a slice, so each line and station has its own wobble. */
function seedOf(slice: Slice): number {
	let seed = 17
	for (const part of [slice.line, slice.station, slice.ticket]) {
		for (const letter of part ?? ``)
			seed = (seed * 31 + letter.charCodeAt(0)) % 9973
	}
	return seed
}

/** How busy an hour of the day is, the rush hours the busiest. */
function hourly(hour: number, weekend: boolean): number {
	const morning = Math.exp(-((hour - 8) ** 2) / 2.2)
	const evening = Math.exp(-((hour - 17.5) ** 2) / 3)
	const day = hour >= 6 && hour <= 23 ? 0.28 : 0.04
	return weekend
		? day * 1.4 + 0.2 * Math.exp(-((hour - 14) ** 2) / 12)
		: day + morning + evening * 0.9
}

/** Journeys in one hour of one day of the year, in a slice of the network. */
function journeysAt(day: number, hour: number, slice: Slice): number {
	const weekday = (((day + 3) % 7) + 7) % 7
	const weekend = weekday >= 5
	const ofYear = ((day % 365) + 365) % 365
	// Fewer in summer and at Christmas; a little more each year.
	const season =
		1 - 0.12 * Math.cos(((ofYear - 20) / 365) * 2 * Math.PI) + day / 3000
	const holiday = ofYear > 354 || ofYear < 3 ? 0.6 : 1
	const wobble = 0.85 + 0.3 * noise(day / 3, hour / 5, seedOf(slice))
	const share =
		shareOf(LINES, slice.line) *
		shareOf(STATIONS, slice.station) *
		shareOf(TICKETS, slice.ticket)
	return 5200 * hourly(hour, weekend) * season * holiday * wobble * share
}

/** One point of a chart: a label and the value there. */
export type Point = { label: string; value: number }

const MONTHS = [
	`jan`,
	`feb`,
	`mar`,
	`apr`,
	`may`,
	`jun`,
	`jul`,
	`aug`,
	`sep`,
	`oct`,
	`nov`,
	`dec`,
]

function dateOf(day: number): string {
	const date = new Date(Date.UTC(2026, 0, 1 + day))
	return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`
}

/** How a metric is made from the journeys of a stretch of time. */
function measure(
	metric: Metric,
	journeys: number,
	day: number,
	slice: Slice,
): number {
	switch (metric) {
		case `journeys`:
			return journeys
		case `riders`:
			return journeys * (0.44 + 0.04 * noise(day / 9, 1, seedOf(slice)))
		case `minutes`:
			return (
				21 +
				8 * noise(day / 6, 2, seedOf(slice) + 1) +
				(slice.line === `Night mail` ? 30 : 0)
			)
		case `on time`:
			return (
				86 + 10 * noise(day / 4, 3, seedOf(slice) + 2) - (day > 340 ? 4 : 0)
			)
	}
}

/**
 * The chart of a metric over a range, `back` ranges ago: by the hour for
 * today, by the day for a week or a month, by the month for a year.
 */
export function seriesOf(
	metric: Metric,
	range: Range,
	slice: Slice,
	back = 0,
): Point[] {
	const points: Point[] = []
	if (range === `today`) {
		const day = DAY_OF_YEAR - (back === 0 ? 0 : 7)
		for (let hour = 0; hour <= 23; hour++) {
			if (back === 0 && hour > NOW_HOUR) break
			const journeys = journeysAt(day, hour, slice)
			points.push({
				label: `${String(hour).padStart(2, `0`)}:00`,
				value: measure(metric, journeys, day, slice),
			})
		}
		return points
	}
	if (range === `year`) {
		for (let month = 0; month < 12; month++) {
			let journeys = 0
			const from = month * 30.4 - back * 365
			for (let day = Math.floor(from); day < from + 30; day += 3) {
				for (let hour = 5; hour < 24; hour += 2)
					journeys += journeysAt(day, hour, slice) * 6
			}
			points.push({
				label: MONTHS[month] ?? ``,
				value: measure(metric, journeys, Math.floor(from), slice),
			})
		}
		return points
	}
	const days = range === `7 days` ? 7 : 30
	for (let n = days - 1; n >= 0; n--) {
		const day = DAY_OF_YEAR - n - back * days
		let journeys = 0
		for (let hour = 0; hour < 24; hour++)
			journeys += journeysAt(day, hour, slice)
		points.push({
			label: dateOf(day),
			value: measure(metric, journeys, day, slice),
		})
	}
	return points
}

/** One value for a whole range: a sum for counts, a mean for the rest. */
export function totalOf(metric: Metric, points: Point[]): number {
	const sum = points.reduce((all, point) => all + point.value, 0)
	if (metric === `journeys` || metric === `riders`) return sum
	return points.length === 0 ? 0 : sum / points.length
}

/** Riding right now, give or take: changes a little every few seconds. */
export function ridingNow(tick: number): number {
	return Math.round(1180 + 140 * noise(tick / 6, 0, 3) + hash(tick, 1, 3) * 30)
}

/** A figure, as a report prints it: short, in thousands past ten thousand. */
export function figureOf(metric: Metric, value: number): string {
	if (metric === `minutes`) return `${value.toFixed(1)} min`
	if (metric === `on time`) return `${value.toFixed(1)}%`
	if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}m`
	if (value >= 10_000) return `${(value / 1000).toFixed(1)}k`
	return Math.round(value).toLocaleString(`en-GB`)
}
