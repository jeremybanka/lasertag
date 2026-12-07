import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter, useSetter } from "@atom.io/spa"
import { getState } from "atom.io"

import { DitherBackdrop } from "../../src/DitherBackdrop.tsx"
import type { DragOptions } from "../../src/foundations/press.ts"
import { drag } from "../../src/foundations/press.ts"
import type { Binding } from "../../src/foundations/surface.ts"
import { NoiseGrain } from "../../src/NoiseGrain.tsx"
import { DESK_SPACES } from "./desk-data.ts"
import { deskSpaceAtoms, deskViewAtom } from "./desk-state.ts"
import { DeskColumn } from "./DeskColumn.tsx"
import css from "./DeskSpace.module.css"

/** No column may be dragged narrower than this share of its place. */
const NARROWEST = 0.14

/**
 * The bar before column `right` of place `space`. Dragged sideways, it
 * makes the column on one side wider at the cost of the other.
 */
function DeskGutter(props: { space: number; right: number }): SpaElement {
	const setSpace = useSetter(deskSpaceAtoms, props.space)
	let gutter: HTMLElement | null = null
	let dragged: Binding<DragOptions> | undefined
	/**
	 * The width the columns share by their weights, without the gutters and
	 * the margins, and their weights, when the drag began.
	 */
	let width = 0
	let start: number[] = []

	const dragging = (): DragOptions => ({
		surface: `desk`,
		axis: `x`,
		onStart: () => {
			width = 0
			for (const column of gutter?.parentElement?.querySelectorAll(
				`:scope > desk-column`,
			) ?? []) {
				width += column.getBoundingClientRect().width
			}
			start = getState(deskSpaceAtoms, props.space).weights
		},
		onMove: ({ dx }) => {
			if (width === 0) return
			const total = start.reduce((sum, weight) => sum + weight, 0)
			const shift = (dx / width) * total
			const before = (start[props.right - 1] ?? 0) + shift
			const after = (start[props.right] ?? 0) - shift
			if (before < total * NARROWEST || after < total * NARROWEST) return
			setSpace((now) => ({
				...now,
				weights: start.map((weight, index) =>
					index === props.right - 1
						? before
						: index === props.right
							? after
							: weight,
				),
			}))
		},
		onEnd: () => {},
	})
	onCleanup(() => {
		dragged?.dispose()
	})

	return (
		<desk-gutter
			role="separator"
			aria-orientation="vertical"
			ref={(element) => {
				if (element === gutter) return
				dragged?.dispose()
				gutter = element
				dragged = element === null ? undefined : drag(element, dragging())
			}}
		/>
	)
}

/**
 * One place on the desk: a panorama with the window opened wide enough to see
 * all of it. Its sections are columns side by side, and the bars between them
 * drag to make one wider at its neighbor's cost.
 *
 * A place has two levels of detail and is the same place in both. Zoomed in
 * it is its columns. Zoomed out it is its name, set very large, over a
 * dithered field in its own color, with the columns still there underneath,
 * reduced to bars.
 */
export function DeskSpace(props: { index: number }): SpaElement {
	const plan = DESK_SPACES[props.index] ?? DESK_SPACES[0]
	const getSpace = useGetter(deskSpaceAtoms, props.index)
	const getView = useGetter(deskViewAtom)

	return (
		<desk-space
			class={css.class}
			data-accent={plan?.hue}
			data-space={props.index}
			style={{ "--space-index": props.index }}
			data-current={getView().space === props.index ? `` : undefined}
		>
			<space-ground aria-hidden="true">
				<DitherBackdrop
					level={2}
					cell={90}
					rows={4}
					swell={2}
					swellPeriod={16}
					seed={props.index}
				>
					<NoiseGrain strength={2} />
				</DitherBackdrop>
			</space-ground>
			<header>
				<small>{plan?.name}</small>
				<kbd>{props.index + 1}</kbd>
			</header>
			<desk-columns>
				{plan?.columns.flatMap((_, column) => [
					column > 0 ? (
						<DeskGutter
							key={`gutter-${column}`}
							space={props.index}
							right={column}
						/>
					) : null,
					<DeskColumn
						key={`column-${column}`}
						space={props.index}
						column={column}
						weight={getSpace().weights[column] ?? 1}
					/>,
				])}
			</desk-columns>
			<desk-digest aria-hidden="true">
				<kbd>{props.index + 1}</kbd>
				<strong>{plan?.name}</strong>
				<span>{plan?.count}</span>
				<desk-news>
					<p>{plan?.news[0]}</p>
					<p>{plan?.news[1]}</p>
				</desk-news>
			</desk-digest>
		</desk-space>
	)
}
