import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import {
	hotbarOf,
	keyShortcut,
	slotKey,
} from "../../../src/foundations/index.ts"
import { hotbarAtoms } from "../../../src/state/desk.ts"
import type { Metric } from "./ride-data.ts"
import { figureOf } from "./ride-data.ts"
import {
	figuresSelector,
	RIDE_HOTBAR,
	rideCompareAtom,
	rideMetricAtom,
} from "./ride-state.ts"
import css from "./RideFigures.module.css"

/** The change from the range before, in a few figures and a word. */
function changeOf(metric: Metric, now: number, before: number): string {
	if (before === 0) return ``
	if (metric === `minutes`) {
		const minutes = now - before
		return `${minutes >= 0 ? `+` : `−`}${Math.abs(minutes).toFixed(1)} min`
	}
	if (metric === `on time`) {
		const points = now - before
		return `${points >= 0 ? `+` : `−`}${Math.abs(points).toFixed(1)} points`
	}
	const share = Math.round(((now - before) / before) * 100)
	return `${share >= 0 ? `+` : `−`}${Math.abs(share)}%`
}

/**
 * The four figures of the range, side by side, each over its change from
 * the range before. They are also how the chart is chosen: the charted one
 * is in full ink, as the pivot item in view is, and a press or its number
 * key charts another.
 */
export function RideFigures(): SpaElement {
	const getPinned = useGetter(hotbarAtoms, `ridership`)
	const getHotbar = () => getPinned() ?? hotbarOf(RIDE_HOTBAR)
	/** The figure that charts it, for as long as that is what is pinned there. */
	const figureFor = (metric: Metric): string | undefined =>
		slotKey(getHotbar().indexOf(`chart:${metric}`))
	const getFigures = useGetter(figuresSelector)
	const getMetric = useGetter(rideMetricAtom)
	const setMetric = useSetter(rideMetricAtom)
	const getCompare = useGetter(rideCompareAtom)
	return (
		<ride-figures class={css.class} role="group" aria-label="What to chart">
			{getFigures().map((figure) => (
				<button
					key={figure.metric}
					type="button"
					data-content=""
					tabIndex={-1}
					aria-pressed={getMetric() === figure.metric}
					aria-keyshortcuts={
						keyShortcut(figureFor(figure.metric) ?? ``) || undefined
					}
					onMouseDown={(event) => {
						// The keys stay with the report, not the button.
						event.preventDefault()
					}}
					onClick={() => {
						setMetric(figure.metric)
					}}
				>
					<small>
						{figureFor(figure.metric) === undefined ? null : (
							<kbd>{figureFor(figure.metric)}</kbd>
						)}
						{figure.metric}
					</small>
					<b>{figureOf(figure.metric, figure.now)}</b>
					<span>
						{getCompare()
							? changeOf(figure.metric, figure.now, figure.before)
							: ``}
					</span>
				</button>
			))}
		</ride-figures>
	)
}
