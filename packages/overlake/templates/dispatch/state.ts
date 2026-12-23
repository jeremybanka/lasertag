import {
	atom,
	getState,
	runTransaction,
	selector,
	setState,
	transaction,
} from "atom.io"
import {
	deedLog,
	finder,
	findLine,
	passing,
	recordList,
	savedViews,
	spokenCount,
} from "overlake/desk"

import type { Issue, Label, Status } from "./data.ts"
import { DONE, LABELS, PRIORITIES, STATUSES } from "./data.ts"

// The records. Put your own in these: see the README.

export const issuesAtom = atom<Issue[]>({ key: `issues`, default: [] })

/** Everyone an issue can be given to, by name. */
export const peopleAtom = atom<string[]>({ key: `people`, default: [] })

/** Whose desk this is, by name, if it is known: "me", among the filters. */
export const meAtom = atom<string>({ key: `me`, default: `` })

// What is in view

const whoSelector = selector<string[]>({
	key: `who`,
	get: ({ get }) => [
		`anyone`,
		...(get(meAtom) === `` ? [] : [`me`]),
		`nobody`,
		...get(peopleAtom),
	],
})

/** The saved views: each is a name for a set of filters. */
export const dispatchViews = savedViews({
	key: `dispatch`,
	views: {
		open: {},
		mine: { who: `me` },
		urgent: { priority: `urgent` },
		backlog: { status: `backlog` },
		all: {},
	},
	facets: {
		status: [`any`, ...STATUSES],
		priority: [`any`, ...PRIORITIES],
		who: whoSelector,
		label: [`any`, ...LABELS],
	},
})

export const dispatchFind = findLine({
	key: `dispatch`,
	title: `find issues`,
	placeholder: `words, or an issue's number`,
	group: `list`,
})

/**
 * Whether what is done is in view: in the view called `all`, or where the
 * filters ask for it.
 */
const doneInViewSelector = selector<boolean>({
	key: `doneInView`,
	get: ({ get }) =>
		get(dispatchViews.view) === `all` ||
		get(dispatchViews.filters).status === DONE,
})

/** The issues in view, by status and then by how pressing they are. */
const shownIssuesSelector = selector<Issue[]>({
	key: `shownIssues`,
	get: ({ get }) => {
		const me = get(meAtom)
		const done = get(doneInViewSelector)
		const found = finder(get(dispatchFind.text))
		const passes = passing<Issue>(get(dispatchViews.filters), {
			status: (issue, status) => issue.status === status,
			priority: (issue, priority) => issue.priority === priority,
			who: (issue, who) =>
				issue.who === (who === `nobody` ? undefined : who === `me` ? me : who),
			label: (issue, label) => issue.labels.includes(label as Label),
		})
		return get(issuesAtom)
			.filter(
				(issue) =>
					(done || issue.status !== DONE) &&
					passes(issue) &&
					found(`${issue.id} ${issue.title}`),
			)
			.sort(
				(a, b) =>
					STATUSES.indexOf(b.status) - STATUSES.indexOf(a.status) ||
					PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority) ||
					b.changed - a.changed,
			)
	},
})

/** The list of them: its cursor, and what is open and picked. */
export const issueList = recordList<Issue>({
	key: `dispatch`,
	one: `issue`,
	records: issuesAtom,
	shown: shownIssuesSelector,
	narrowedBy: [dispatchViews, dispatchFind],
	picks: true,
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
		const done = get(doneInViewSelector)
		const shown = get(shownIssuesSelector)
		const statuses =
			status === undefined
				? [...STATUSES].reverse().filter((each) => done || each !== DONE)
				: [status as Status]
		return statuses.map((each) => ({
			status: each,
			issues: shown.filter((issue) => issue.status === each),
		}))
	},
})

/** A list grouped by status, or a board with a column for each. */
export const dispatchLayoutAtom = atom<`board` | `list`>({
	key: `dispatchLayout`,
	default: `list`,
})

/** Move the cursor to the column before on the board, or to the next. */
export function stepAcross(way: -1 | 1): void {
	const { id } = getState(issueList.cursor)
	const columns = getState(issueGroupsSelector)
		.map(({ issues }) => issues)
		.filter((issues) => issues.length > 0)
	const at = columns.findIndex((issues) =>
		issues.some((issue) => issue.id === id),
	)
	const next = columns[at + way]
	if (at === -1 || next === undefined) return
	const row = columns[at]!.findIndex((issue) => issue.id === id)
	issueList.put(next[Math.min(row, next.length - 1)]?.id)
}

// What can be done

export type Field = `priority` | `status` | `who`

/** The choice the bar is offering, if any: which field, for which issues. */
export const dispatchChoiceAtom = atom<
	{ field: Field; ids: readonly string[] } | undefined
>({
	key: `dispatchChoice`,
	default: undefined,
})

/** What each field can be set to, in the order the bar offers them. */
export const choicesSelector = selector<Record<Field, readonly string[]>>({
	key: `choices`,
	get: ({ get }) => ({
		status: STATUSES,
		priority: PRIORITIES,
		who: [...get(peopleAtom), `nobody`],
	}),
})

/**
 * Ask the bar to offer a field's choices, for some issues: those a command is
 * done to, unless others are given.
 */
export function offer(field: Field, ids = issueList.acted()): void {
	if (ids.length > 0) setState(dispatchChoiceAtom, { field, ids })
}

/** What has been done to the issues, to be undone. */
export const dispatchDeeds = deedLog({
	key: `dispatch`,
	group: `list`,
	of: [issuesAtom],
})

/** Set a field of every issue the bar was offering for, and say so. */
const chooseTransaction = transaction<(value: string) => void>({
	key: `choose`,
	do: (tools, value) => {
		const { get, set } = tools
		const choice = get(dispatchChoiceAtom)
		if (choice === undefined) return
		const { field, ids } = choice
		const me = get(meAtom)
		const now = Date.now()
		const nobody = field === `who` && value === `nobody`
		const what =
			field !== `who`
				? `set ${field} to ${value}`
				: nobody
					? `took it back`
					: `gave it to ${value}`
		set(dispatchChoiceAtom, undefined)
		const which = ids.length === 1 ? ids[0] : spokenCount(ids.length, `issue`)
		dispatchDeeds.done(tools, `${which}: ${what}`, () => {
			set(issuesAtom, (issues) =>
				issues.map((issue) =>
					ids.includes(issue.id)
						? {
								...issue,
								[field]: nobody ? undefined : value,
								changed: now,
								history: [...issue.history, { at: now, who: me, what }],
							}
						: issue,
				),
			)
		})
		set(issueList.picked, [])
	},
})
export function choose(value: string): void {
	runTransaction(chooseTransaction)(value)
}

/** The title of a new issue: it is kept if the bar is left before it is done. */
export const dispatchNewAtom = atom<string>({ key: `dispatchNew`, default: `` })
/** Whether the bar is asking for it. */
export const dispatchWritingAtom = atom<boolean>({
	key: `dispatchWriting`,
	default: false,
})

/** Write a new issue to the top of what is to do, and put the cursor on it. */
const addIssueTransaction = transaction<(title: string) => void>({
	key: `addIssue`,
	do: (tools, title) => {
		const { get, run, set } = tools
		const me = get(meAtom)
		const now = Date.now()
		const numbers = get(issuesAtom).map(({ id }) =>
			Number(/\d+$/.exec(id)?.[0] ?? 0),
		)
		const issue: Issue = {
			id: `DSP-${Math.max(100, ...numbers) + 1}`,
			title,
			about: ``,
			status: `todo`,
			priority: `none`,
			labels: [],
			who: me === `` ? undefined : me,
			due: undefined,
			changed: now,
			history: [{ at: now, who: me, what: `opened it` }],
		}
		dispatchDeeds.done(tools, `${issue.id} opened`, () => {
			set(issuesAtom, (issues) => [issue, ...issues])
		})
		run(issueList.putTransaction)(issue.id)
	},
})
export function addIssue(title: string): void {
	runTransaction(addIssueTransaction)(title)
}
