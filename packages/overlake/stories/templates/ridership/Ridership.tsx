import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter, useSetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { keyOf, turn } from "../../../src/foundations/index.ts"
import { FilterLine } from "../kit/FilterLine.tsx"
import { FrameColumn } from "../kit/FrameColumn.tsx"
import { TemplateFrame } from "../kit/TemplateFrame.tsx"
import type { Range } from "./ride-data.ts"
import {
	LINES,
	METRICS,
	RANGES,
	ridingNow,
	STATIONS,
	TICKETS,
} from "./ride-data.ts"
import { RideBoard } from "./RideBoard.tsx"
import type { Part } from "./ride-state.ts"
import {
	narrowTo,
	resetRidership,
	rideCompareAtom,
	rideMetricAtom,
	rideRangeAtom,
	rideReadingAtom,
	rideSliceAtom,
	rideTickAtom,
	stepReading,
	turnRange,
} from "./ride-state.ts"

const AGAINST = [`the one before`, `nothing`]

/**
 * Ridership: how many ride the network, when, on which lines, from which
 * stations and on which tickets.
 *
 * Based on the behavior of Plausible's dashboard (the figures that also
 * choose the chart, the period before drawn under it, and a breakdown row
 * that narrows the whole report when pressed), drawn with the plainness of
 * the dashboards of shadcn/ui and Tremor. Drawn in Overlake: the ranges are
 * a pivot's headers, what the report is narrowed to is the line of filters,
 * and the breakdowns are whole columns, as many as there is room for.
 *
 * - q and e turn the range; 1 to 4 chart a figure.
 * - h and l (or the arrows) read along the chart; Escape stops reading.
 * - a press on a breakdown's row narrows the report to it; p turns the
 *   comparison with the range before on and off.
 */
export function Ridership(props: { range?: Range }): SpaElement {
	resetRidership(props.range)

	const getRange = useGetter(rideRangeAtom)
	const setRange = useSetter(rideRangeAtom)
	const getSlice = useGetter(rideSliceAtom)
	const getCompare = useGetter(rideCompareAtom)
	const setCompare = useSetter(rideCompareAtom)
	const getTick = useGetter(rideTickAtom)

	const timer = setInterval(() => {
		setState(rideTickAtom, (tick) => tick + 1)
	}, 4000)
	onCleanup(() => {
		clearInterval(timer)
	})

	const facet = (part: Part, name: string, list: [string, number][]) => ({
		name,
		value: getSlice()[part] ?? `any`,
		options: [`any`, ...list.map(([each]) => each)],
		onChoose: (option: string) => {
			narrowTo(part, option === `any` ? undefined : option)
		},
	})

	return (
		<TemplateFrame
			title="ridership"
			views={[...RANGES]}
			view={getRange()}
			onView={(range) => {
				setRange(range as Range)
				setState(rideReadingAtom, undefined)
			}}
			filters={
				<FilterLine
					facets={[
						facet(`line`, `line`, LINES),
						facet(`station`, `station`, STATIONS),
						facet(`ticket`, `ticket`, TICKETS),
						{
							name: `against`,
							value: getCompare() ? AGAINST[0]! : AGAINST[1]!,
							options: AGAINST,
							onChoose: (option) => {
								setCompare(option === AGAINST[0])
							},
						},
					]}
					onClear={() => {
						setState(rideSliceAtom, {})
						setCompare(true)
					}}
				/>
			}
			said={
				<>
					<b>{getRange()}</b>
					<span>{ridingNow(getTick()).toLocaleString(`en-GB`)} riding now</span>
				</>
			}
			keys={[
				[`q e`, `range`],
				[`1–4`, `chart`],
				[`h l`, `read`],
				[`p`, getCompare() ? `compare off` : `compare`],
			]}
			acts={[
				{ icon: `skip-back`, label: `shorter range`, run: () => turnRange(-1) },
				{
					icon: `overview`,
					label: getCompare() ? `compare off` : `compare`,
					pressed: getCompare(),
					run: () => setCompare((on) => !on),
				},
				{
					icon: `skip-forward`,
					label: `longer range`,
					run: () => turnRange(1),
				},
			]}
			onKey={(event) => {
				const key = keyOf(event)
				if (key === undefined) return
				const page = turn(key, `desk`)
				const metric = METRICS[Number.parseInt(key, 10) - 1]
				if (page !== undefined) turnRange(page)
				else if (metric !== undefined) setState(rideMetricAtom, metric)
				else if (key === `h` || key === `ArrowLeft`) stepReading(-1)
				else if (key === `l` || key === `ArrowRight`) stepReading(1)
				else if (key === `Escape`) setState(rideReadingAtom, undefined)
				else if (key === `p`) setCompare((on) => !on)
				else return
				event.preventDefault()
			}}
		>
			<FrameColumn label="Report" front>
				<RideBoard />
			</FrameColumn>
		</TemplateFrame>
	)
}
