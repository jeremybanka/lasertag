import type { SpaElement } from "@atom.io/spa"
import { SigilMark } from "overlake"
import { spokenDay, useRow } from "overlake/desk"

import type { Issue } from "./data.ts"
import { DONE, isLate, PRIORITY_MARKS } from "./data.ts"
import css from "./DispatchRow.module.css"
import { issueList } from "./state.ts"

/**
 * One issue, as a line of a timetable: how pressing it is, its number, what
 * it is, what kind of work, whose it is and when it is due.
 *
 * How pressing it is, is a mark of three rising bars, as many of them
 * filled as it is pressing; an urgent one is a solid square of the danger
 * color, the only color an issue's row is ever given besides the accent of
 * a selection. Whose it is, is their seal, the same one in every list.
 *
 * On a board, where a column is narrow, the line breaks in two: what it
 * is on the first, and the rest under it, with the seal at the end.
 */
export function DispatchRow(props: {
	issue: Issue
	board?: boolean
}): SpaElement {
	const { isCursor, isOpen, isPicked } = useRow(issueList, props.issue.id)
	return (
		<dispatch-row
			class={css.class}
			role="option"
			id={`issue-${props.issue.id}`}
			aria-selected={isPicked()}
			data-id={props.issue.id}
			data-board={props.board ? `` : undefined}
			data-open={isOpen() ? `` : undefined}
			data-cursor={isCursor() ? `` : undefined}
			data-tint={
				props.issue.status !== DONE &&
				PRIORITY_MARKS[props.issue.priority] === `alarm`
					? `danger`
					: isLate(props.issue)
						? `pest`
						: undefined
			}
			data-done={props.issue.status === DONE ? `` : undefined}
		>
			<i
				data-mark={PRIORITY_MARKS[props.issue.priority]}
				title={`priority: ${props.issue.priority}`}
			/>
			<small>{props.issue.id}</small>
			<strong>{props.issue.title}</strong>
			<span>{props.issue.labels.join(` · `)}</span>
			<row-seal title={props.issue.who ?? `nobody`}>
				{props.issue.who === undefined ? null : (
					<SigilMark
						name={props.issue.who}
						look="ink"
						width="100%"
						strength={0.65}
					/>
				)}
			</row-seal>
			<time data-late={isLate(props.issue) ? `` : undefined}>
				{props.issue.due === undefined ? `` : spokenDay(props.issue.due)}
			</time>
		</dispatch-row>
	)
}
