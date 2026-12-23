import type { SpaElement } from "@atom.io/spa"
import type { RecordFact } from "overlake/desk"
import { RecordSheet, SigilName, spokenDay, useRecords } from "overlake/desk"

import type { Issue } from "./data.ts"
import type { Field } from "./state.ts"
import { issueList, offer } from "./state.ts"

/**
 * One issue, opened beside the list: what it is, what it is about, where it
 * stands, and what has happened to it.
 *
 * Each value that can be changed is a word to press, and pressing it offers
 * the choices over the bar, as its key does (t, r and g), but always for this
 * issue, wherever the cursor is and whatever is picked. While others are
 * picked the keys are theirs, and the words do not claim them.
 */
export function DispatchSheet(props: { issue: Issue }): SpaElement {
	const { isActed } = useRecords(issueList)
	const change = (field: Field, key: string): RecordFact[2] => ({
		key: isActed(props.issue.id) ? key : undefined,
		run: () => offer(field, [props.issue.id]),
	})
	const facts = (): RecordFact[] => {
		const { status, priority, who, labels, due } = props.issue
		return [
			[`status`, status, change(`status`, `t`)],
			[`priority`, priority, change(`priority`, `r`)],
			[
				`who`,
				who === undefined ? `nobody` : <SigilName name={who} />,
				change(`who`, `g`),
			],
			[`kind`, labels.length === 0 ? `none` : labels.join(`, `)],
			[`due`, due === undefined ? `no day` : spokenDay(due)],
		]
	}
	return (
		<RecordSheet
			title={props.issue.title}
			lead={props.issue.about || undefined}
			facts={facts()}
			parts={[
				{
					heading: `what happened`,
					facts: props.issue.history.map(({ at, who, what }) => [
						spokenDay(at),
						<span>
							<b>{who}</b> {what}
						</span>,
					]),
				},
			]}
		/>
	)
}
