import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter, useSetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { FilterLine } from "../kit/FilterLine.tsx"
import { FrameColumn } from "../kit/FrameColumn.tsx"
import type { FrameCommand } from "../kit/TemplateFrame.tsx"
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

const AGAINST = [`previous`, `nothing`]

/** What the figures hold to begin with, and then Shift and each. */
const HOTBAR = [
	...METRICS.map((metric) => `chart:${metric}`),
	...Array.from({ length: 6 }, () => null),
	`shorter`,
	`longer`,
	`compare`,
]

const METRIC_ICONS = {
	journeys: `train`,
	riders: `people`,
	minutes: `clock`,
	"on time": `check`,
} as const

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
 * - 1 to 4 chart a figure, until a person pins something else there.
 * - The keys that move left and right read along the chart; Escape stops.
 * - A press on a breakdown's row narrows the report to it; b compares it
 *   with the range before, or stops.
 */
export function Ridership(props: { range?: Range }): SpaElement {
	resetRidership(props.range)

	const getRange = useGetter(rideRangeAtom)
	const setRange = useSetter(rideRangeAtom)
	const getSlice = useGetter(rideSliceAtom)
	const getCompare = useGetter(rideCompareAtom)
	const setCompare = useSetter(rideCompareAtom)
	const getMetric = useGetter(rideMetricAtom)
	const getReading = useGetter(rideReadingAtom)

	const commands = (): FrameCommand[] => [
		...METRICS.map((metric) => ({
			id: `chart:${metric}`,
			name: `chart ${metric}`,
			brief: metric,
			icon: METRIC_ICONS[metric],
			group: `chart`,
			on: getMetric() === metric,
			run: () => {
				setState(rideMetricAtom, metric)
			},
		})),
		{
			id: `read-before`,
			name: `read the point before`,
			brief: `point before`,
			group: `chart`,
			role: `left`,
			run: () => stepReading(-1),
		},
		{
			id: `read-next`,
			name: `read the next point`,
			brief: `next point`,
			group: `chart`,
			role: `right`,
			run: () => stepReading(1),
		},
		{
			id: `stop-reading`,
			name: `stop reading`,
			group: `chart`,
			keys: [`Escape`],
			off: getReading() === undefined ? `nothing is being read` : undefined,
			run: () => {
				setState(rideReadingAtom, undefined)
			},
		},
		{
			id: `compare`,
			name: getCompare() ? `stop comparing` : `compare with the one before`,
			brief: getCompare() ? `compare off` : `compare`,
			group: `chart`,
			keys: [`b`],
			icon: `overview`,
			on: getCompare(),
			words: [`against`, `before`, `previous`],
			run: () => setCompare((on) => !on),
		},
		{
			id: `shorter`,
			name: `a shorter range`,
			brief: `shorter`,
			group: `range`,
			icon: `skip-back`,
			run: () => turnRange(-1),
		},
		{
			id: `longer`,
			name: `a longer range`,
			brief: `longer`,
			group: `range`,
			icon: `skip-forward`,
			run: () => turnRange(1),
		},
	]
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
			commands={commands()}
			hints={[
				{ of: [`frame:view-before`, `frame:view-next`], say: `range` },
				{ of: [`read-before`, `read-next`], say: `read` },
				`compare`,
			]}
			acts={[`shorter`, `compare`, `longer`]}
			hotbar={HOTBAR}
		>
			<FrameColumn label="Report" front>
				<RideBoard />
			</FrameColumn>
		</TemplateFrame>
	)
}
