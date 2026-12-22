import type { SpaElement } from "@atom.io/spa"
import { onCommit, useGetter } from "@atom.io/spa"
import { getState } from "atom.io"

import { tokenEasing } from "../../src/easing.ts"
import { drawRows } from "../templates/kit/record-list.ts"
import { rowWindow } from "../templates/kit/row-window.ts"
import type { Desk, DeskColumnState } from "./desk.ts"
import { SWIPE_SETTLE } from "./desk.ts"
import type { DeskRowLine } from "./desk-list.ts"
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
	of: Desk
	/** Which column it is: the one at `space` and `column`. */
	state: DeskColumnState
	space: number
	column: number
	weight: number
	/** Whether it is the one a folded place shows. */
	shown: boolean
	/** Whether it is one of the two a place shows where two fit. */
	paired: boolean
}): SpaElement {
	const { of, state } = props
	const { names, records } = state
	const getTurned = useGetter(state.turned)
	const getSwipe = useGetter(state.swipe)
	const getShown = useGetter(state.shown)
	const getBeside = useGetter(state.beside)
	const getAt = useGetter(state.at)
	const getPicked = useGetter(records.picked)
	const getSpace = useGetter(of.spaces[props.space]!)
	const getView = useGetter(of.looking)
	let nav: HTMLElement | null = null
	let list: HTMLElement | null = null
	let beside: HTMLElement | null = null
	const rows = rowWindow(getShown)
	const ghosts = rowWindow(getBeside)

	const focused = (): boolean =>
		getView().space === props.space && getSpace().column === props.column
	const draw = drawRows(DeskRow, (row: DeskRowLine) => ({
		row,
		in: { state, isFocused: focused },
	}))
	/** The headers in wheel order, starting from the one that is showing. */
	const order = (): number[] =>
		names.map((_, index) => (getTurned().view + index) % names.length)

	// A turn slides the new view in from the side it came from.
	onCommit(
		() => getTurned().view,
		(_, before) => {
			if (before === undefined) return
			const { input } = getState(of.looking)
			const from = getTurned().way === `forward` ? 1 : -1
			// A page that was carried here is already moving; only the headers slide.
			const carried = getState(state.swipe).ghost !== undefined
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
			rows.goToTop()
		},
	)

	// The keys can move the cursor out of sight; bring its row back.
	onCommit(
		() =>
			focused() && getView().input === `keys`
				? getShown()[getAt()]?.id
				: undefined,
		(id) => {
			if (id !== undefined) rows.reveal(id)
		},
	)
	// When the cursor's row goes, it is on the one that has taken its place;
	// and it is on the first, until it is moved.
	onCommit(getShown, (_, before) => {
		if (before !== undefined) records.closeUp(before)
		records.keep()
	})

	return (
		<desk-column
			class={css.class}
			style={{
				"flex-grow": props.weight,
				"--swipe-x": `${-getSwipe().offset}px`,
				"--swipe-side": getSwipe().side,
				"--swipe-settle": `${SWIPE_SETTLE}ms`,
			}}
			data-space={props.space}
			data-column={props.column}
			data-shown={props.shown ? `` : undefined}
			data-paired={props.paired ? `` : undefined}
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
							aria-current={index === getTurned().view}
							onClick={() => {
								of.turnTo(state, index)
							}}
						>
							{names[index]}
						</button>
					))}
				</nav>
				{names.length > 1 ? (
					<wheel-hint aria-hidden="true">
						<svg viewBox="0 0 26 26">
							<path d={WHEEL_SIDEWAYS} />
						</svg>
					</wheel-hint>
				) : null}
			</header>
			<desk-list
				role="listbox"
				aria-label={names[getTurned().view]}
				aria-multiselectable="true"
				ref={(element) => {
					list = element
					rows.attach(element)
				}}
				onScroll={rows.onScroll}
			>
				<list-gap style={{ height: rows.before() }} />
				{rows.drawn().map(draw)}
				<list-gap style={{ height: rows.after() }} />
				{getShown().length === 0 ? <p>nothing here</p> : null}
			</desk-list>
			<desk-list
				data-ghost=""
				aria-hidden="true"
				ref={(element) => {
					beside = element
					ghosts.attach(element)
				}}
				onScroll={ghosts.onScroll}
			>
				<list-gap style={{ height: ghosts.before() }} />
				{ghosts.drawn().map((row) => (
					<DeskRow
						key={row.id}
						row={row}
						selected={getPicked().includes(row.id)}
					/>
				))}
				<list-gap style={{ height: ghosts.after() }} />
			</desk-list>
		</desk-column>
	)
}
