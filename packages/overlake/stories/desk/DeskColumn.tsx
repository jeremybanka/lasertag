import type { SpaElement } from "@atom.io/spa"
import { onCommit, useGetter } from "@atom.io/spa"
import { getState } from "atom.io"

import { prefersReducedMotion } from "../../src/foundations/presence.ts"
import { tokenEasing } from "../../src/easing.ts"
import { DESK_SPACES } from "./desk-data.ts"
import {
	columnKey,
	deskColumnAtoms,
	deskListsAtom,
	deskSelectionAtom,
	deskSpaceAtoms,
	deskSwipeAtoms,
	deskViewAtom,
	shownRows,
	SWIPE_SETTLE,
	turnPivotTo,
} from "./desk-state.ts"
import css from "./DeskColumn.module.css"
import { DeskRow } from "./DeskRow.tsx"

/** A mouse with arrows either side of it: the wheel goes sideways here. */
const WHEEL_SIDEWAYS = `M9 3h8v20H9zM13 7v5M5 9l-4 4 4 4M21 9l4 4-4 4`

/**
 * One column of a place: a pivot with its list under it.
 *
 * The headers are the phone's pivot at a third of the size. The view that is
 * showing comes first at full strength, the others wait dimmed beside it, and
 * the column's edge cuts them off, which is what says there is more that way.
 * Point at the headers and a mark shows that the wheel turns them.
 *
 * Under the headers the list is a page. Fingers going sideways on a
 * trackpad carry it with them, with the next view's page beside it, and it
 * turns when it is carried past the middle or let go far enough along.
 */
export function DeskColumn(props: {
	space: number
	column: number
	weight: number
}): SpaElement {
	const key = columnKey(props.space, props.column)
	const pivots = DESK_SPACES[props.space]?.columns[props.column]?.pivots ?? []
	const getColumn = useGetter(deskColumnAtoms, key)
	const getSpace = useGetter(deskSpaceAtoms, props.space)
	const getView = useGetter(deskViewAtom)
	const getLists = useGetter(deskListsAtom)
	const getSelection = useGetter(deskSelectionAtom)
	const getSwipe = useGetter(deskSwipeAtoms, key)
	let nav: HTMLElement | null = null
	let list: HTMLElement | null = null
	let beside: HTMLElement | null = null
	let column: HTMLElement | null = null

	/** Brings the whole column into the window, if its edge cuts it. */
	const bringIn = (): void => {
		const row = column?.parentElement
		if (!column || !row) return
		const margin = Number.parseFloat(getComputedStyle(row).paddingLeft)
		const left = column.offsetLeft - margin
		const right = column.offsetLeft + column.offsetWidth + margin
		const to =
			left < row.scrollLeft
				? left
				: right > row.scrollLeft + row.clientWidth
					? right - row.clientWidth
					: undefined
		if (to === undefined) return
		row.scrollTo({
			left: to,
			behavior: prefersReducedMotion() ? `auto` : `smooth`,
		})
	}

	const rows = (): ReturnType<typeof shownRows> =>
		shownRows(getLists(), pivots[getColumn().pivot])
	/** The rows of the page beside this one, while a swipe has it in view. */
	const ghostRows = (): ReturnType<typeof shownRows> => {
		const ghost = getSwipe().ghost
		return ghost === undefined ? [] : shownRows(getLists(), pivots[ghost])
	}
	const focused = (): boolean =>
		getView().space === props.space && getSpace().column === props.column
	const cursor = (): number =>
		Math.max(0, Math.min(getColumn().row, rows().length - 1))
	/** The headers in wheel order, starting from the one that is showing. */
	const order = (): number[] =>
		pivots.map((_, index) => (getColumn().pivot + index) % pivots.length)

	// A turn slides the new view in from the side it came from.
	onCommit(
		() => getColumn().pivot,
		(_, before) => {
			if (before === undefined) return
			const { input } = getState(deskViewAtom)
			const from = getColumn().direction === `forward` ? 1 : -1
			// A page that was carried here is already moving; only the headers slide.
			const carried = getState(deskSwipeAtoms, key).ghost !== undefined
			for (const element of carried ? [nav] : [nav, list]) {
				if (element === null) continue
				element.animate(
					[
						{ transform: `translateX(${from * 28}px)`, opacity: 0.2 },
						{ transform: `translateX(0px)`, opacity: 1 },
					],
					{
						duration: input === `keys` ? 90 : 220,
						easing: tokenEasing(
							getComputedStyle(element),
							`--ease-out-quartic`,
							`cubic-bezier(0.25, 1, 0.5, 1)`,
						),
					},
				)
			}
			if (list === null) return
			// The page being left keeps its place as it goes; the new one starts at its top.
			if (carried && beside !== null) beside.scrollTop = list.scrollTop
			list.scrollTop = 0
		},
	)

	// The keys can go to a column the window cuts short; bring all of it in.
	onCommit(
		() => focused() && getView().input === `keys`,
		(here) => {
			if (here) bringIn()
		},
	)

	// The keys can move the cursor out of sight; bring its row back.
	onCommit(
		() => (focused() && getView().input === `keys` ? cursor() : -1),
		(index) => {
			const row = list?.children[index]
			if (list === null || !(row instanceof HTMLElement)) return
			const top = row.offsetTop
			const bottom = top + row.offsetHeight
			if (top < list.scrollTop) list.scrollTop = top
			else if (bottom > list.scrollTop + list.clientHeight) {
				list.scrollTop = bottom - list.clientHeight
			}
		},
	)

	return (
		<desk-column
			class={css.class}
			ref={(element) => {
				column = element
			}}
			// A press anywhere on a column that is cut short brings it in too.
			onClick={bringIn}
			style={{
				"flex-grow": props.weight,
				"--swipe-x": `${-getSwipe().offset}px`,
				"--swipe-side": getSwipe().side,
				"--swipe-settle": `${SWIPE_SETTLE}ms`,
			}}
			data-space={props.space}
			data-column={props.column}
			data-swiping={getSwipe().ghost === undefined ? undefined : ``}
			data-settling={getSwipe().settling ? `` : undefined}
		>
			<header>
				<nav
					aria-label="Views"
					ref={(element) => {
						nav = element
					}}
				>
					{order().map((index) => (
						<button
							key={index}
							type="button"
							tabIndex={-1}
							aria-current={index === getColumn().pivot}
							onClick={() => {
								turnPivotTo(props.space, props.column, index)
							}}
						>
							{pivots[index]?.name}
						</button>
					))}
				</nav>
				{pivots.length > 1 ? (
					<wheel-hint aria-hidden="true">
						<svg viewBox="0 0 26 26">
							<path d={WHEEL_SIDEWAYS} />
						</svg>
					</wheel-hint>
				) : null}
			</header>
			<desk-list
				role="listbox"
				aria-label={pivots[getColumn().pivot]?.name}
				aria-multiselectable="true"
				ref={(element) => {
					list = element
				}}
			>
				{rows().map((row, index) => (
					<DeskRow
						key={row.id}
						row={row}
						space={props.space}
						column={props.column}
						index={index}
						cursor={focused() && cursor() === index}
						selected={getSelection().includes(row.id)}
					/>
				))}
				{rows().length === 0 ? <p>nothing here</p> : null}
			</desk-list>
			<desk-list
				data-ghost=""
				aria-hidden="true"
				ref={(element) => {
					beside = element
				}}
			>
				{ghostRows().map((row, index) => (
					<DeskRow
						key={row.id}
						row={row}
						space={props.space}
						column={props.column}
						index={index}
						cursor={false}
						selected={getSelection().includes(row.id)}
						ghost
					/>
				))}
			</desk-list>
		</desk-column>
	)
}
