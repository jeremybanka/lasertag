import type { SpaElement } from "@atom.io/spa"

import { SigilMark } from "../../src/SigilMark.tsx"
import { useRow } from "../templates/kit/record-list.ts"
import type { DeskColumnState } from "./desk.ts"
import type { DeskRowLine } from "./desk-list.ts"
import css from "./DeskRow.module.css"

/**
 * One line of a timetable: a figure, a name, a remark and a figure, each in
 * its own column so a whole list reads down as well as across.
 *
 * It has the desktop's four states and no others. The cursor lifts its text
 * to full strength and marks its edge; selection bars both edges with the
 * accent and washes the row with it. A flag is a small square of the accent,
 * and an unread row is heavier.
 *
 * Someone's name has their seal before it, the same one in every list, so a
 * person can be found down a column, or across three, without reading.
 *
 * Zoomed out, the words give way to bars of their own length.
 *
 * A `ghost` is a row of the page beside the one that is showing, drawn
 * while a swipe carries the two past. It is only to be looked at, so it
 * has no id for anything to find it by.
 */
export function DeskRow(props: {
	row: DeskRowLine
	/** The column it is in; a ghost, which is only to be looked at, has none. */
	in?: { state: DeskColumnState; isFocused: () => boolean }
	/** Whether a ghost is selected. A row knows for itself. */
	selected?: boolean
}): SpaElement {
	const state = props.in?.state
	const own = state && useRow(state.records, props.row.id)
	return (
		<desk-row
			class={css.class}
			role="option"
			id={state?.rowId(props.row.id)}
			aria-selected={own?.isPicked() ?? props.selected ?? false}
			data-cursor={own?.isCursor() && props.in?.isFocused() ? `` : undefined}
			data-flagged={props.row.flagged ? `` : undefined}
			data-unread={props.row.unread ? `` : undefined}
			data-id={props.row.id}
		>
			<row-mark />
			<row-lead>{props.row.lead}</row-lead>
			{props.row.someone ? (
				<row-seal>
					<SigilMark
						name={props.row.primary}
						look="ink"
						width="100%"
						strength={0.65}
					/>
				</row-seal>
			) : null}
			<strong>{props.row.primary}</strong>
			<span>{props.row.secondary}</span>
			<small>{props.row.tail}</small>
		</desk-row>
	)
}
