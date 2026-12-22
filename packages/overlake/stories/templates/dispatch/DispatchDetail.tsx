import type { SpaElement } from "@atom.io/spa"

import { SigilMark } from "../../../src/SigilMark.tsx"
import { useRecords } from "../../../src/desk/record-list.ts"
import type { Issue } from "./dispatch-data.ts"
import { dayOf } from "./dispatch-data.ts"
import css from "./DispatchDetail.module.css"
import type { Field } from "./dispatch-state.ts"
import { issueList, offer } from "./dispatch-state.ts"

function kindOf(issue: Issue): string {
	return issue.labels.length === 0 ? `none` : issue.labels.join(`, `)
}

function dueOf(issue: Issue): string {
	return issue.due === undefined ? `no day` : dayOf(issue.due)
}

/**
 * One issue, opened beside the list: what it is, what it is about, where
 * it stands, and what has happened to it.
 *
 * Where it stands is a list of names and values that reads down. Each value
 * that can be changed is a word to press, and pressing it offers the choices
 * over the bar, as its key does (t, r and g), but always for this issue,
 * wherever the cursor is and whatever is selected. While others are
 * selected the keys are theirs, and the words do not claim them.
 */
export function DispatchDetail(props: { issue: Issue }): SpaElement {
	const change = (field: Field): void => {
		offer(field, [props.issue.id])
	}
	const { isActed } = useRecords(issueList)
	const key = (name: string): string | undefined =>
		isActed(props.issue.id) ? name : undefined
	return (
		<dispatch-detail class={css.class}>
			<h2>{props.issue.title}</h2>
			{props.issue.about === `` ? null : <p>{props.issue.about}</p>}
			<dl>
				<dt>status</dt>
				<dd>
					<button
						type="button"
						data-content=""
						aria-keyshortcuts={key(`T`)}
						onClick={() => {
							change(`status`)
						}}
					>
						{props.issue.status}
					</button>
				</dd>
				<dt>priority</dt>
				<dd>
					<button
						type="button"
						data-content=""
						aria-keyshortcuts={key(`R`)}
						onClick={() => {
							change(`priority`)
						}}
					>
						{props.issue.priority}
					</button>
				</dd>
				<dt>who</dt>
				<dd>
					{props.issue.who === undefined ? null : (
						<detail-seal>
							<SigilMark
								name={props.issue.who}
								look="ink"
								width="100%"
								strength={0.65}
							/>
						</detail-seal>
					)}
					<button
						type="button"
						data-content=""
						aria-keyshortcuts={key(`G`)}
						onClick={() => {
							change(`who`)
						}}
					>
						{props.issue.who ?? `nobody`}
					</button>
				</dd>
				<dt>kind</dt>
				<dd>{kindOf(props.issue)}</dd>
				<dt>due</dt>
				<dd>{dueOf(props.issue)}</dd>
			</dl>
			<h3>what happened</h3>
			<ol>
				{props.issue.history.map((happening, index) => (
					<li key={index}>
						<time>{dayOf(happening.day)}</time>
						<span>
							<b>{happening.who}</b> {happening.what}
						</span>
					</li>
				))}
			</ol>
		</dispatch-detail>
	)
}
