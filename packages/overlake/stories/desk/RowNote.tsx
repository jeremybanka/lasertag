import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import type {} from "@atom.io/spa/floating"
import type { Middleware } from "@floating-ui/dom"
import { flip, offset, shift } from "@floating-ui/dom"
import { getState } from "atom.io"

import type { Desk } from "./desk.ts"
import css from "./RowNote.module.css"

/** How tall the note is, in CSS pixels. Less than the space between lines. */
const HEIGHT = 18

/**
 * What was just done, said on the row it was done to. A desk has no toast
 * and no line of news at the bottom of the window: the eyes are on the row,
 * so the row says it. For a deleted row, the row that took its place says
 * it, on the edge where the deleted one was.
 *
 * It is set like a hint, small type with no ground of its own, and it goes
 * by itself after a moment. Each note is a new element, so the same news
 * twice is said twice.
 */
export function RowNote(props: { of: Desk }): SpaElement {
	const { of } = props
	const getNote = useGetter(of.note)
	const getView = useGetter(of.looking)
	/** The row the last note was said on, so the next note can let it go. */
	let noted: HTMLElement | undefined

	/**
	 * On the row's upper edge, at its far end. The action rail hangs under the
	 * row from where it starts, so what was done and what can be done never lie
	 * on each other; and the far end of a row holds the least: a figure, which
	 * steps out while the note is said. Under the row only when there is no
	 * room above.
	 */
	const middleware = [
		offset(-HEIGHT / 2),
		flip({ fallbackPlacements: [`bottom-end`] }),
		shift({ padding: 6 }),
		{
			// Tells the row, whose figures step out of the note's way (`DeskRow`).
			name: `noted`,
			fn: ({ elements }) => {
				const row = elements.reference
				if (!(row instanceof HTMLElement)) return {}
				if (noted !== row) delete noted?.dataset[`noted`]
				noted = row
				const turn = getState(of.note).serial % 2 === 0 ? `a` : `b`
				if (row.dataset[`noted`] !== turn) row.dataset[`noted`] = turn
				return {}
			},
		},
	] satisfies Middleware[]

	const anchor = (): HTMLElement | null =>
		getNote().text !== `` && getView().zoom === `in`
			? document.getElementById(getNote().anchor)
			: null
	return (
		<row-note
			class={css.class}
			role="status"
			data-open={anchor() === null ? undefined : ``}
			style={{ "--note-height": `${HEIGHT}px` }}
			floating:reference={anchor()}
			floating:placement="top-end"
			floating:middleware={middleware}
		>
			{[getNote().serial].map((serial) => (
				<span key={serial}>{getNote().text}</span>
			))}
		</row-note>
	)
}
