import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { drawRows, useRecords, useRowEvents } from "overlake/desk"

import type { Issue } from "./data.ts"
import css from "./DispatchList.module.css"
import { DispatchRow } from "./DispatchRow.tsx"
import { issueGroupsSelector, issueList } from "./state.ts"

const draw = drawRows(DispatchRow, (issue: Issue) => ({ issue }))

/**
 * The issues in view as one list, grouped by where the work has got to:
 * what is being looked over first, then what is being done, what is to do
 * and what is put by. Each group is headed with its name and how many it
 * holds, and the heading stays at the top while its group scrolls under it.
 */
export function DispatchList(): SpaElement {
	const { getCursor, empty } = useRecords(issueList)
	const rows = useRowEvents(issueList)
	const getGroups = useGetter(issueGroupsSelector)
	return (
		<dispatch-list class={css.class}>
			<ol
				role="listbox"
				aria-label="Issues"
				aria-multiselectable="true"
				aria-activedescendant={
					getCursor().id === undefined ? undefined : `issue-${getCursor().id}`
				}
				ref={rows.attach}
				onPointerMove={rows.onPointerMove}
				onClick={rows.onClick}
			>
				{getGroups().map(({ status, issues }) => [
					<li key={`group-${status}`} role="presentation">
						<b>{status}</b>
						<span>{issues.length}</span>
					</li>,
					...issues.map(draw),
				])}
			</ol>
			{empty() === undefined ? null : <p>{empty()}</p>}
		</dispatch-list>
	)
}
