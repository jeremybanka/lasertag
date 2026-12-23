import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import type { BarCommand } from "overlake/desk"
import { DeskFrame, FrameColumn, turning } from "overlake/desk"

import { METRIC_NAMES, METRICS, TITLE } from "./data.ts"
import { RideBoard } from "./RideBoard.tsx"
import {
	askAgain,
	compare,
	reportStandingAtom,
	RIDE_HOTBAR,
	rideCompareSelector,
	rideMetricAtom,
	rideReadingAtom,
	rideViews,
	ridingAtom,
	stepReading,
	turnRange,
} from "./state.ts"

/**
 * Ridership: how many ride the network, when, on which lines, from which
 * stations and on which tickets.
 *
 * This file is where to start. It has all that can be done, as one list of
 * commands. `RideBoard.tsx` sets out the report, `data.ts` says what is in one,
 * `state.ts` asks for it, and the README how to answer with your own.
 *
 * Based on the behavior of Plausible's dashboard (the figures that also
 * choose the chart, the period before drawn under it, and a breakdown row
 * that narrows the whole report when pressed), drawn with the plainness of
 * the dashboards of shadcn/ui and Tremor. Drawn in Overlake: the ranges are
 * a pivot's headers, what the report is narrowed to is the line of filters,
 * and the breakdowns are whole columns, as many as there is room for.
 *
 * - 1 to 4 chart a figure, until a person pins something else there.
 * - The keys that move left and right read along the chart; Escape stops.
 * - A press on a breakdown's row narrows the report to it; b compares it
 *   with the range before, or stops.
 */
export function Ridership(): SpaElement {
	const getMetric = useGetter(rideMetricAtom)
	const setMetric = useSetter(rideMetricAtom)
	const getReading = useGetter(rideReadingAtom)
	const setReading = useSetter(rideReadingAtom)
	const getCompare = useGetter(rideCompareSelector)
	const getRiding = useGetter(ridingAtom)
	const getStanding = useGetter(reportStandingAtom)

	const commands = (): BarCommand[] => [
		...METRIC_NAMES.map((metric) => ({
			id: `chart:${metric}`,
			label: METRICS[metric].label,
			title: `chart ${METRICS[metric].label}`,
			icon: METRICS[metric].icon,
			group: `chart`,
			on: getMetric() === metric,
			run: () => {
				setMetric(metric)
			},
		})),
		{
			id: `read-before`,
			label: `point before`,
			title: `read the point before`,
			group: `chart`,
			role: `left`,
			run: () => stepReading(-1),
		},
		{
			id: `read-next`,
			label: `next point`,
			title: `read the next point`,
			group: `chart`,
			role: `right`,
			run: () => stepReading(1),
		},
		{
			id: `stop-reading`,
			label: `stop reading`,
			group: `chart`,
			role: `back`,
			off: getReading() === undefined && `nothing is being read`,
			run: () => {
				setReading(undefined)
			},
		},
		{
			id: `compare`,
			label: getCompare() ? `compare off` : `compare`,
			title: getCompare() ? `stop comparing` : `compare with the one before`,
			group: `chart`,
			keys: [`b`],
			icon: `overview`,
			on: getCompare(),
			words: [`against`, `before`, `previous`],
			run: compare,
		},
		{
			id: `try-again`,
			label: `try again`,
			title: `ask for the report again`,
			group: `range`,
			keys: [`r`],
			icon: `redo`,
			off: getStanding() !== `failed` && `it has loaded`,
			run: askAgain,
		},
		{
			id: `shorter`,
			label: `shorter`,
			title: `a shorter range`,
			group: `range`,
			icon: `skip-back`,
			run: () => turnRange(-1),
		},
		{
			id: `longer`,
			label: `longer`,
			title: `a longer range`,
			group: `range`,
			icon: `skip-forward`,
			run: () => turnRange(1),
		},
	]
	const said = (): SpaElement => (
		<>
			{getRiding() === undefined ? null : (
				<span>{getRiding()?.toLocaleString(`en-GB`)} riding now</span>
			)}
			{getStanding() === `failed` ? <b>could not load</b> : null}
		</>
	)

	return (
		<DeskFrame
			title={TITLE}
			views={rideViews}
			said={said()}
			busy={getStanding() === `asked` ? `loading the report` : undefined}
			commands={commands()}
			hints={[
				turning(`range`),
				{ of: [`read-before`, `read-next`], say: `read` },
				`compare`,
				...(getStanding() === `failed` ? [`try-again`] : []),
			]}
			acts={[
				`shorter`,
				getStanding() === `failed` ? `try-again` : `compare`,
				`longer`,
			]}
			hotbar={RIDE_HOTBAR}
		>
			<FrameColumn label="Report">
				<RideBoard />
			</FrameColumn>
		</DeskFrame>
	)
}
