import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter, useSetter } from "@atom.io/spa"
import type { ReadableToken } from "atom.io"

import type { DragOptions } from "../../src/foundations/press.ts"
import { drag } from "../../src/foundations/press.ts"
import type { Binding } from "../../src/foundations/surface.ts"
import type { Desk, Said } from "./desk.ts"
import { DeskColumn } from "./DeskColumn.tsx"
import css from "./DeskSpace.module.css"

/** Read what is said, whether it stands as it is or is kept in a state. */
function useSaid<T extends string[] | string>(said: Said<T>): () => T {
	if (typeof said === `string` || Array.isArray(said)) return () => said as T
	const getSaid = useGetter(said as ReadableToken<T>)
	return () => getSaid() as T
}

/**
 * The bar before column `right` of place `space`. Dragged sideways, it
 * makes the column on one side wider at the cost of the other.
 */
function DeskGutter(props: {
	of: Desk
	space: number
	right: number
}): SpaElement {
	const setSpace = useSetter(props.of.spaces[props.space]!)
	let gutter: HTMLElement | null = null
	let dragged: Binding<DragOptions> | undefined
	/** How wide each column was when the drag began, and the least one may be. */
	let start: number[] = []
	let least = 0

	const dragging = (): DragOptions => ({
		surface: `desk`,
		axis: `x`,
		onStart: () => {
			const columns = [
				...(gutter?.parentElement?.querySelectorAll(`:scope > desk-column`) ??
					[]),
			]
			start = columns.map((column) => column.getBoundingClientRect().width)
			const [first] = columns
			least = first ? Number.parseFloat(getComputedStyle(first).minWidth) : 0
		},
		onMove: ({ dx }) => {
			const left = start[props.right - 1]
			const right = start[props.right]
			if (left === undefined || right === undefined) return
			// It stops where either column would be too narrow to read.
			const shift = Math.max(
				Math.min(0, least - left),
				Math.min(dx, Math.max(0, right - least)),
			)
			// Widths are weights too, since a weight is only a share.
			setSpace((now) => ({
				...now,
				weights: start.map((width, index) =>
					index === props.right - 1
						? left + shift
						: index === props.right
							? right - shift
							: width,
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
 * In a window too narrow for all of them it shows as many whole columns as
 * fit, the one the cursor is in among them, and the place's header lists
 * the columns to turn to: nothing is cut by the window's edge, and nothing
 * scrolls sideways.
 *
 * A place has two levels of detail and is the same place in both. Zoomed in
 * it is its columns. Zoomed out it is its name, set very large, on one pane
 * of the window that `DeskWorld` opens onto the sky, with the columns still
 * there underneath, reduced to bars.
 */
export function DeskSpace(props: { of: Desk; index: number }): SpaElement {
	const { of } = props
	const place = of.places[props.index]!
	const columns = of.columns[props.index] ?? []
	const getSpace = useGetter(of.spaces[props.index]!)
	const setSpace = useSetter(of.spaces[props.index]!)
	const getView = useGetter(of.looking)
	const getCount = useSaid(place.count ?? ``)
	const getNews = useSaid(place.news ?? [])
	/**
	 * Where there is room for two columns, the first of the two. The pair
	 * moves only when the cursor leaves it, so a column already in view
	 * never jumps across to make way.
	 */
	let lead = 0
	const paired = (column: number): boolean => {
		const at = getSpace().column
		if (at < lead) lead = at
		else if (at > lead + 1) lead = at - 1
		lead = Math.max(0, Math.min(lead, columns.length - 2))
		return column === lead || column === lead + 1
	}

	return (
		<desk-space
			class={css.class}
			data-space={props.index}
			style={{ "--space-index": props.index }}
			data-current={getView().space === props.index ? `` : undefined}
		>
			<header>
				<small>{place.name}</small>
				<kbd>{props.index + 1}</kbd>
				{/* Each column goes by its first view, as a drawer by its first file. */}
				<nav aria-label="Columns">
					{columns.map((column, index) => (
						<button
							key={index}
							type="button"
							tabIndex={-1}
							aria-current={getSpace().column === index}
							onClick={() => {
								setSpace((now) => ({ ...now, column: index }))
							}}
						>
							{column.names[0]}
						</button>
					))}
				</nav>
			</header>
			<desk-columns>
				{columns.flatMap((state, column) => [
					column > 0 ? (
						<DeskGutter
							key={`gutter-${column}`}
							of={of}
							space={props.index}
							right={column}
						/>
					) : null,
					<DeskColumn
						key={`column-${column}`}
						of={of}
						state={state}
						space={props.index}
						column={column}
						weight={getSpace().weights[column] ?? 1}
						shown={getSpace().column === column}
						paired={paired(column)}
					/>,
				])}
			</desk-columns>
			<desk-digest aria-hidden="true">
				<kbd>{props.index + 1}</kbd>
				<strong>{place.name}</strong>
				<span>{getCount()}</span>
				<desk-news>
					<p>{getNews()[0]}</p>
					<p>{getNews()[1]}</p>
				</desk-news>
			</desk-digest>
		</desk-space>
	)
}
