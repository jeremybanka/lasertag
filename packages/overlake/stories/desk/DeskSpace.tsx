import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import type { JSX } from "@atom.io/spa/jsx-runtime"
import { getState } from "atom.io"

import { DitherBackdrop } from "../../src/DitherBackdrop.tsx"
import { NoiseGrain } from "../../src/NoiseGrain.tsx"
import { DESK_SPACES } from "./desk-data.ts"
import { deskSpaceAtoms, deskViewAtom } from "./desk-state.ts"
import { DeskColumn } from "./DeskColumn.tsx"
import css from "./DeskSpace.module.css"

/** No column may be dragged narrower than this share of its place. */
const NARROWEST = 0.14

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
	const setSpace = useSetter(deskSpaceAtoms, props.index)
	const getView = useGetter(deskViewAtom)

	const drag =
		(right: number): JSX.IntrinsicElements[`desk-gutter`][`onPointerDown`] =>
		(event) => {
			const gutter = event.currentTarget
			const width = gutter.parentElement?.getBoundingClientRect().width
			if (!width || event.button !== 0) return
			event.preventDefault()
			gutter.setPointerCapture(event.pointerId)
			const startX = event.clientX
			const start = getState(deskSpaceAtoms, props.index).weights
			const total = start.reduce((sum, weight) => sum + weight, 0)
			const move = (moved: PointerEvent): void => {
				const shift = ((moved.clientX - startX) / width) * total
				const before = (start[right - 1] ?? 0) + shift
				const after = (start[right] ?? 0) - shift
				if (before < total * NARROWEST || after < total * NARROWEST) return
				setSpace((now) => ({
					...now,
					weights: start.map((weight, index) =>
						index === right - 1 ? before : index === right ? after : weight,
					),
				}))
			}
			const stop = (): void => {
				gutter.removeEventListener(`pointermove`, move)
				gutter.removeEventListener(`pointerup`, stop)
				gutter.removeEventListener(`pointercancel`, stop)
			}
			gutter.addEventListener(`pointermove`, move)
			gutter.addEventListener(`pointerup`, stop)
			gutter.addEventListener(`pointercancel`, stop)
		}

	return (
		<desk-space
			class={css.class}
			data-accent={plan?.hue}
			data-space={props.index}
			style={`--space-index: ${props.index}`}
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
						<desk-gutter
							key={`gutter-${column}`}
							role="separator"
							aria-orientation="vertical"
							onPointerDown={drag(column)}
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
