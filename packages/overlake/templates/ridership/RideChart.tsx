import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import type { Point } from "./data.ts"
import { figureOf } from "./data.ts"
import css from "./RideChart.module.css"
import {
	reportAtom,
	rideCompareSelector,
	rideMetricAtom,
	rideReadingAtom,
	rideViews,
} from "./state.ts"

/** The drawing's own units: the chart is stretched to its box. */
const WIDE = 1000
const HIGH = 300

function pathOf(points: Point[], top: number, count: number): string {
	return points
		.map((point, index) => {
			const x = count <= 1 ? 0 : (index / (count - 1)) * WIDE
			const y = HIGH - (point.value / top) * HIGH
			return `${index === 0 ? `M` : `L`}${x.toFixed(1)},${y.toFixed(1)}`
		})
		.join(` `)
}

/** A round number a little over the highest point, for the top of the chart. */
function ceilingOf(value: number): number {
	if (value <= 0) return 1
	const step = 10 ** Math.floor(Math.log10(value))
	return Math.ceil((value * 1.05) / step) * step
}

/**
 * The charted metric over the range: a line in the accent over a wash of
 * it, and, for comparison, the range before as a dashed line in soft ink.
 *
 * No grid: the top is named at its left, the start, the middle and the end
 * of the range under it, and that is all. The point being read, by the
 * pointer or by the keys, is a hairline across and a dot, and what it
 * says is said above the chart, where the eye already is, not in a box
 * over the lines.
 */
export function RideChart(): SpaElement {
	const getReport = useGetter(reportAtom)
	const getMetric = useGetter(rideMetricAtom)
	const getRange = useGetter(rideViews.view)
	const getCompare = useGetter(rideCompareSelector)
	const getSeries = (): { now: Point[]; before: Point[] } => {
		const { now, before } = getReport().charts[getMetric()]
		return { now, before: getCompare() ? before : [] }
	}
	const getReading = useGetter(rideReadingAtom)
	const setReading = useSetter(rideReadingAtom)

	const top = (): number =>
		ceilingOf(
			Math.max(
				...getSeries().now.map((point) => point.value),
				...getSeries().before.map((point) => point.value),
			),
		)
	// The range before is drawn on the same span, however many points it has.
	const count = (): number =>
		Math.max(getSeries().now.length, getSeries().before.length)
	const area = (): string => {
		const now = getSeries().now
		const last = count() <= 1 ? 0 : ((now.length - 1) / (count() - 1)) * WIDE
		return `${pathOf(now, top(), count())} L${last.toFixed(1)},${HIGH} L0,${HIGH} Z`
	}
	const reading = ():
		| { at: number; point: Point; before?: Point | undefined }
		| undefined => {
		const at = getReading()
		const point = at === undefined ? undefined : getSeries().now[at]
		if (at === undefined || point === undefined) return undefined
		return { at, point, before: getSeries().before[at] }
	}
	const said = (): string => {
		const read = reading()
		if (read === undefined) {
			return getRange() === `today`
				? `today, by the hour`
				: `${getRange()}, by the ${getRange() === `year` ? `month` : `day`}`
		}
		const metric = getMetric()
		const now =
			`${read.point.label}: ${figureOf(metric, read.point.value)} ${metric === `journeys` || metric === `riders` ? metric : ``}`.trim()
		if (read.before === undefined) return now
		return `${now}, against ${figureOf(metric, read.before.value)}`
	}
	// Named from the longer of the two, which is the span the chart covers.
	const labels = (): string[] => {
		const { now, before } = getSeries()
		const span = before.length > now.length ? before : now
		if (span.length === 0) return []
		const middle = span[Math.floor((span.length - 1) / 2)]?.label ?? ``
		return [span[0]?.label ?? ``, middle, span[span.length - 1]?.label ?? ``]
	}

	return (
		<ride-chart class={css.class}>
			<p aria-live="polite">{said()}</p>
			<chart-plot
				onPointerDown={(event) => {
					// A finger here reads along the chart, and does not turn the page.
					event.stopPropagation()
				}}
				onPointerMove={(event) => {
					const box = event.currentTarget.getBoundingClientRect()
					const share = (event.clientX - box.left) / box.width
					const index = Math.round(share * (count() - 1))
					if (index < getSeries().now.length) setReading(Math.max(0, index))
				}}
				onPointerLeave={() => {
					setReading(undefined)
				}}
			>
				<small>{figureOf(getMetric(), top())}</small>
				<svg
					viewBox={`0 0 ${WIDE} ${HIGH}`}
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					<path data-of="area" d={area()} />
					{getSeries().before.length === 0 ? null : (
						<path
							data-of="before"
							d={pathOf(getSeries().before, top(), count())}
						/>
					)}
					<path data-of="now" d={pathOf(getSeries().now, top(), count())} />
				</svg>
				{reading() === undefined ? null : (
					<chart-reading
						style={{
							"--x": (reading()?.at ?? 0) / Math.max(1, count() - 1),
							"--y": (reading()?.point.value ?? 0) / top(),
						}}
					/>
				)}
			</chart-plot>
			<chart-labels aria-hidden="true">
				{labels().map((label, index) => (
					<small key={index}>{label}</small>
				))}
			</chart-labels>
		</ride-chart>
	)
}
