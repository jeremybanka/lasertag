import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import type { Status } from "./dispatch-data.ts"
import {
	dispatchCursorAtom,
	dispatchOpenAtom,
	dispatchSelectionAtom,
	groupsShown,
	shownIssuesSelector,
} from "./dispatch-state.ts"
import css from "./DispatchList.module.css"
import { DispatchRow } from "./DispatchRow.tsx"
import { rowEvents } from "./row-events.ts"

/**
 * The issues in view as one list, grouped by where the work has got to:
 * what is being looked over first, then what is being done, what is to do
 * and what is put by. Each group is headed with its name and how many it
 * holds, and the heading stays at the top while its group scrolls under it.
 */
export function DispatchList(): SpaElement {
	const getShown = useGetter(shownIssuesSelector)
	const getCursor = useGetter(dispatchCursorAtom)
	const getOpen = useGetter(dispatchOpenAtom)
	const getSelection = useGetter(dispatchSelectionAtom)
	const rows = rowEvents()
	const groups = (): [Status, number][] => {
		getShown()
		return groupsShown().map((status) => [
			status,
			getShown().filter((issue) => issue.status === status).length,
		])
	}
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
				{groups().map(([status, count]) => [
					<li key={`group-${status}`} role="presentation">
						<b>{status}</b>
						<span>{count}</span>
					</li>,
					...getShown()
						.filter((issue) => issue.status === status)
						.map((issue) => (
							<DispatchRow
								key={issue.id}
								issue={issue}
								cursor={getCursor().id === issue.id}
								open={getOpen() === issue.id}
								selected={getSelection().includes(issue.id)}
							/>
						)),
				])}
			</ol>
			{getShown().length === 0 ? (
				<p>Nothing matches. Take a filter off, or look in another view.</p>
			) : null}
		</dispatch-list>
	)
}
