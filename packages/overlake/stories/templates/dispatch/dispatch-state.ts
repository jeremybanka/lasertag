import {
	atom,
	getState,
	runTransaction,
	selector,
	setState,
	transaction,
} from "atom.io"

import { finder, findLine } from "../kit/find-line.ts"
import { recordList } from "../../../src/desk/record-list.ts"
import { savedViews } from "../kit/saved-views.ts"
import type { Issue, Label, Priority, Status } from "./dispatch-data.ts"
import {
	LABELS,
	makeIssues,
	PEOPLE,
	PRIORITIES,
	STATUSES,
	TODAY,
} from "./dispatch-data.ts"

/** Whose desk this is: "mine" is theirs. */
const ME = `Lin Wei`

/**
 * The saved views. `all` has what is done as well; the others leave it out,
 * unless that is what they are narrowed to.
 */
export const dispatchViews = savedViews({
	key: `dispatch`,
	views: {
		open: {},
		mine: { who: ME },
		urgent: { priority: `urgent` },
		backlog: { status: `backlog` },
		all: {},
	},
	facets: {
		status: [`any`, ...STATUSES],
		priority: [`any`, ...PRIORITIES],
		who: [`anyone`, `nobody`, ...PEOPLE],
		label: [`any`, ...LABELS],
	},
	onChange: () => {
		issueList.keep()
	},
})
type Filters = Record<`label` | `priority` | `status` | `who`, string>

export const issueFind = findLine({
	key: `dispatch`,
	title: `find issues`,
	placeholder: `words, or an issue's number`,
	group: `list`,
	onEnd: () => {
		issueList.keep()
	},
})

export const issuesAtom = atom<Issue[]>({ key: `issues`, default: [] })

/** A list grouped by status, or a board with a column for each. */
export const dispatchLayoutAtom = atom<`board` | `list`>({
	key: `dispatchLayout`,
	default: `list`,
})

/** A title being written for a new issue, while the bar is asking for one. */
export const dispatchNewAtom = atom<string | undefined>({
	key: `dispatchNew`,
	default: undefined,
})

export type Field = `priority` | `status` | `who`

/** The choice the bar is offering, if any: which field, for which issues. */
export const dispatchChoiceAtom = atom<
	{ field: Field; ids: readonly string[] } | undefined
>({
	key: `dispatchChoice`,
	default: undefined,
})

/** What each field can be set to, in the order the bar offers them. */
export const CHOICES: Record<Field, readonly string[]> = {
	status: STATUSES,
	priority: PRIORITIES,
	who: [...PEOPLE, `nobody`],
}

function passes(issue: Issue, filters: Filters, done: boolean): boolean {
	if (!done && filters.status === `any` && issue.status === `done`) return false
	if (filters.status !== `any` && issue.status !== filters.status) return false
	if (filters.priority !== `any` && issue.priority !== filters.priority)
		return false
	if (filters.who === `nobody` && issue.who !== undefined) return false
	if (
		filters.who !== `anyone` &&
		filters.who !== `nobody` &&
		issue.who !== filters.who
	) {
		return false
	}
	return (
		filters.label === `any` || issue.labels.includes(filters.label as Label)
	)
}

const RANK: Record<Priority, number> = {
	urgent: 0,
	high: 1,
	medium: 2,
	low: 3,
	none: 4,
}

/** The issues in view, by status and then by how pressing they are. */
const shownIssuesSelector = selector<Issue[]>({
	key: `shownIssues`,
	get: ({ get }) => {
		const filters = get(dispatchViews.filters)
		const done = get(dispatchViews.view) === `all`
		const found = finder(get(issueFind.text))
		return get(issuesAtom)
			.filter(
				(issue) =>
					passes(issue, filters, done) && found(`${issue.id} ${issue.title}`),
			)
			.sort(
				(a, b) =>
					STATUSES.indexOf(b.status) - STATUSES.indexOf(a.status) ||
					RANK[a.priority] - RANK[b.priority] ||
					b.changed - a.changed,
			)
	},
})

export const issueList = recordList<Issue>({
	key: `dispatch`,
	shown: shownIssuesSelector,
})

/** The issue that is open, which may have been narrowed out of view since. */
export const openIssueSelector = selector<Issue | undefined>({
	key: `openIssue`,
	get: ({ get }) => {
		const id = get(issueList.opened)
		return get(issuesAtom).find((issue) => issue.id === id)
	},
})

/**
 * The issues in view by the status each has, in the order the work goes: a
 * group for every status that has a place in view, whether or not it has any.
 * The cursor walks them in this order.
 */
export const issueGroupsSelector = selector<
	{ status: Status; issues: Issue[] }[]
>({
	key: `issueGroups`,
	get: ({ get }) => {
		const { status } = get(dispatchViews.filters)
		const done = get(dispatchViews.view) === `all`
		const shown = get(shownIssuesSelector)
		const statuses =
			status === `any`
				? [...STATUSES].reverse().filter((each) => done || each !== `done`)
				: [status as Status]
		return statuses.map((each) => ({
			status: each,
			issues: shown.filter((issue) => issue.status === each),
		}))
	},
})

const resetDispatchTransaction = transaction<
	(layout: `board` | `list`) => void
>({
	key: `resetDispatch`,
	do: ({ reset, run, set }, layout) => {
		set(issuesAtom, makeIssues())
		run(dispatchViews.resetTransaction)()
		reset(issueFind.state)
		set(dispatchLayoutAtom, layout)
		reset(dispatchChoiceAtom)
		reset(dispatchNewAtom)
	},
})
export function resetDispatch(layout: `board` | `list` = `list`): void {
	runTransaction(resetDispatchTransaction)(layout)
	issueList.reset()
}

export function moveCursor(way: `down` | `left` | `right` | `up`): void {
	const groups = getState(issueGroupsSelector).map(({ issues }) => issues)
	const id = getState(issueList.cursor).id
	const board = getState(dispatchLayoutAtom) === `board`
	let column = groups.findIndex((group) =>
		group.some((issue) => issue.id === id),
	)
	let row =
		column === -1
			? -1
			: (groups[column] ?? []).findIndex((issue) => issue.id === id)
	if (column === -1) {
		column = groups.findIndex((group) => group.length > 0)
		row = 0
	} else if (board && (way === `left` || way === `right`)) {
		const step = way === `left` ? -1 : 1
		let next = column + step
		while (
			next >= 0 &&
			next < groups.length &&
			(groups[next]?.length ?? 0) === 0
		) {
			next += step
		}
		if (next < 0 || next >= groups.length) return
		column = next
		row = Math.min(row, (groups[next]?.length ?? 1) - 1)
	} else if (way === `up` || way === `down`) {
		const flat = board ? (groups[column] ?? []) : groups.flat()
		const at = flat.findIndex((issue) => issue.id === id)
		const next =
			flat[Math.max(0, Math.min(flat.length - 1, at + (way === `up` ? -1 : 1)))]
		if (next !== undefined) issueList.put(next.id)
		return
	} else {
		return
	}
	const next = groups[column]?.[row]
	if (next !== undefined) issueList.put(next.id)
}

/**
 * Ask the bar to offer a field's choices, for some issues: those a command is
 * done to, unless others are given.
 */
export function offer(field: Field, ids = issueList.acted()): void {
	if (ids.length > 0) setState(dispatchChoiceAtom, { field, ids })
}

/** Set a field of every issue the bar was offering for, and say so. */
const chooseTransaction = transaction<(value: string) => void>({
	key: `choose`,
	do: ({ get, set }, value) => {
		const choice = get(dispatchChoiceAtom)
		if (choice === undefined) return
		const { field, ids } = choice
		const nobody = field === `who` && value === `nobody`
		const what =
			field !== `who`
				? `set ${field} to ${value}`
				: nobody
					? `took it back`
					: `gave it to ${value}`
		set(dispatchChoiceAtom, undefined)
		set(issuesAtom, (issues) =>
			issues.map((issue) =>
				ids.includes(issue.id)
					? {
							...issue,
							[field]: nobody ? undefined : value,
							changed: TODAY,
							history: [...issue.history, { day: TODAY, who: ME, what }],
						}
					: issue,
			),
		)
		set(issueList.picked, [])
	},
})
export function choose(value: string): void {
	runTransaction(chooseTransaction)(value)
}

let made = 0
/** Write a new issue to the top of what is to do, and put the cursor on it. */
const addIssueTransaction = transaction<(id: string, title: string) => void>({
	key: `addIssue`,
	do: ({ run, set }, id, title) => {
		const issue: Issue = {
			id,
			title,
			about: ``,
			status: `todo`,
			priority: `none`,
			labels: [],
			who: ME,
			due: undefined,
			changed: TODAY,
			history: [{ day: TODAY, who: ME, what: `opened it` }],
		}
		set(issuesAtom, (issues) => [issue, ...issues])
		run(issueList.putTransaction)(id)
	},
})
export function addIssue(title: string): void {
	runTransaction(addIssueTransaction)(`DSP-${901 + made++}`, title)
}
