import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter } from "@atom.io/spa"
import { atom, setState } from "atom.io"

import {
	dispatchCursorAtom,
	dispatchOpenAtom,
	dispatchSelectionAtom,
	groupsShown,
	shownIssuesSelector,
} from "./dispatch-state.ts"
import css from "./DispatchBoard.module.css"
import { DispatchRow } from "./DispatchRow.tsx"
import { rowEvents } from "./row-events.ts"

/** How many whole columns the board has room for, from its own width. */
const boardRoomAtom = atom<number>({ key: `dispatchBoardRoom`, default: 4 })

/** The widths, in rem, at which one more column fits: the Room's own steps. */
const STEPS = [41, 60, 79]

/**
 * The same issues as the list, as a board: a column for each place the work
 * can be, side by side, so it can be seen at once how much is where.
 *
 * It shows as many whole columns as its own width has room for, and never
 * part of one. The cursor's column is always among them: moving it to a
 * column out of view brings that column in, at whichever side it was, as
 * the pair of columns on the desk does.
 */
export function DispatchBoard(): SpaElement {
	const getShown = useGetter(shownIssuesSelector)
	const getCursor = useGetter(dispatchCursorAtom)
	const getOpen = useGetter(dispatchOpenAtom)
	const getSelection = useGetter(dispatchSelectionAtom)
	const getRoom = useGetter(boardRoomAtom)
	const rows = rowEvents()
	let observer: ResizeObserver | undefined
	onCleanup(() => {
		observer?.disconnect()
	})

	let lead = 0
	const columns = (): string[] => {
		const all = groupsShown()
		getShown()
		const room = Math.min(getRoom(), all.length)
		const cursor = getShown().find((issue) => issue.id === getCursor().id)
		const at = cursor === undefined ? lead : all.indexOf(cursor.status)
		if (at < lead) lead = at
		else if (at >= lead + room) lead = at - room + 1
		lead = Math.max(0, Math.min(lead, all.length - room))
		return all.slice(lead, lead + room)
	}

	return (
		<dispatch-board
			class={css.class}
			ref={(element) => {
				rows.attach(element)
				if (element === null || observer !== undefined) return
				observer = new ResizeObserver(([entry]) => {
					const rem = Number.parseFloat(
						getComputedStyle(document.documentElement).fontSize,
					)
					const width = (entry?.contentRect.width ?? 0) / rem
					setState(
						boardRoomAtom,
						1 + STEPS.filter((step) => width >= step).length,
					)
				})
				observer.observe(element)
			}}
			onPointerOver={rows.onPointerOver}
			onClick={rows.onClick}
		>
			{columns().map((status) => (
				<section key={status} aria-label={status}>
					<h3>
						<b>{status}</b>
						<span>
							{getShown().filter((issue) => issue.status === status).length}
						</span>
					</h3>
					<ol role="listbox" aria-label={status} aria-multiselectable="true">
						{getShown()
							.filter((issue) => issue.status === status)
							.map((issue) => (
								<DispatchRow
									key={issue.id}
									issue={issue}
									board
									cursor={getCursor().id === issue.id}
									open={getOpen() === issue.id}
									selected={getSelection().includes(issue.id)}
								/>
							))}
					</ol>
				</section>
			))}
		</dispatch-board>
	)
}
