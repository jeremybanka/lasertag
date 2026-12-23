import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { useFigures } from "overlake/desk"

import type { Metric } from "./data.ts"
import { figureOf, METRICS } from "./data.ts"
import css from "./RideFigures.module.css"
import {
	reportAtom,
	RIDE_HOTBAR,
	rideCompareSelector,
	rideMetricAtom,
} from "./state.ts"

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
	const keyOf = useFigures(`ridership`, RIDE_HOTBAR)
	const getReport = useGetter(reportAtom)
	const figures = () =>
		METRICS.map((metric) => ({
			metric,
			...getReport().figures[metric],
			/** The key that charts it, while that is what is pinned there. */
			key: keyOf(`chart:${metric}`),
		}))
	const getMetric = useGetter(rideMetricAtom)
	const setMetric = useSetter(rideMetricAtom)
	const getCompare = useGetter(rideCompareSelector)
	return (
		<ride-figures class={css.class} role="group" aria-label="What to chart">
			{figures().map((figure) => (
				<button
					key={figure.metric}
					type="button"
					data-content=""
					tabIndex={-1}
					aria-pressed={getMetric() === figure.metric}
					aria-keyshortcuts={figure.key}
					onClick={() => {
						setMetric(figure.metric)
					}}
				>
					<small>
						{figure.key === undefined ? null : <kbd>{figure.key}</kbd>}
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
