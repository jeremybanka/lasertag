import { atom, atomFamily, getState, selector, setState } from "atom.io"

import type { Issue, Label, Priority, Status } from "./dispatch-data.ts"
import {
	LABELS,
	makeIssues,
	PEOPLE,
	PRIORITIES,
	STATUSES,
	TODAY,
} from "./dispatch-data.ts"

export const FACETS = {
	status: [`any`, ...STATUSES],
	priority: [`any`, ...PRIORITIES],
	who: [`anyone`, `nobody`, ...PEOPLE],
	label: [`any`, ...LABELS],
} as const

export type FacetName = keyof typeof FACETS
export type Filters = Record<FacetName, string>
export const FACET_NAMES = Object.keys(FACETS) as FacetName[]

const ANY: Filters = {
	status: `any`,
	priority: `any`,
	who: `anyone`,
	label: `any`,
}

/** Whose desk this is: "mine" is theirs. */
const ME = `Lin Wei`

/**
 * The saved views. `open` leaves out what is done; the others narrow it
 * further. Each keeps its filters as they were last left.
 */
const VIEWS: Record<string, Partial<Filters> & { done?: boolean }> = {
	open: {},
	mine: { who: ME },
	urgent: { priority: `urgent` },
	backlog: { status: `backlog` },
	all: { done: true },
}
export const VIEW_NAMES = Object.keys(VIEWS)

export const dispatchViewAtom = atom<string>({
	key: `dispatchView`,
	default: `open`,
})

const dispatchFiltersAtoms = atomFamily<Filters, string>({
	key: `dispatchFilters`,
	default: (view) => {
		const { done: _, ...filters } = VIEWS[view] ?? {}
		return { ...ANY, ...filters }
	},
})

export const viewFiltersSelector = selector<Filters>({
	key: `dispatchViewFilters`,
	get: ({ get }) => get(dispatchFiltersAtoms, get(dispatchViewAtom)),
})

export const issuesAtom = atom<Issue[]>({ key: `dispatchIssues`, default: [] })

/** A list grouped by status, or a board with a column for each. */
export const dispatchLayoutAtom = atom<`board` | `list`>({
	key: `dispatchLayout`,
	default: `list`,
})

export const dispatchCursorAtom = atom<{
	id: string | undefined
	by: `keys` | `pointer`
}>({
	key: `dispatchCursor`,
	default: { id: undefined, by: `keys` },
})

export const dispatchSelectionAtom = atom<string[]>({
	key: `dispatchSelection`,
	default: [],
})

export const dispatchOpenAtom = atom<string | undefined>({
	key: `dispatchOpen`,
	default: undefined,
})

/** Words typed in the bar to find an issue by, and whether it is open. */
export const dispatchFindAtom = atom<{
	open: boolean
	typing: string
	kept: string
}>({
	key: `dispatchFind`,
	default: { open: false, typing: ``, kept: `` },
})

/** A title being written for a new issue, while the bar is asking for one. */
export const dispatchNewAtom = atom<string | undefined>({
	key: `dispatchNew`,
	default: undefined,
})

export type Field = `priority` | `status` | `who`

/** The choice the bar is offering, if any: which field, for which issues. */
export const dispatchChoiceAtom = atom<
	{ field: Field; ids: string[] } | undefined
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

function passes(
	issue: Issue,
	filters: Filters,
	done: boolean,
	words: string[],
): boolean {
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
	if (
		filters.label !== `any` &&
		!issue.labels.includes(filters.label as Label)
	) {
		return false
	}
	const said = `${issue.id} ${issue.title}`.toLowerCase()
	return words.every((word) => said.includes(word))
}

const RANK: Record<Priority, number> = {
	urgent: 0,
	high: 1,
	medium: 2,
	low: 3,
	none: 4,
}

/** The issues in view, by status and then by how pressing they are. */
export const shownIssuesSelector = selector<Issue[]>({
	key: `dispatchShown`,
	get: ({ get }) => {
		const view = get(dispatchViewAtom)
		const filters = get(dispatchFiltersAtoms, view)
		const find = get(dispatchFindAtom)
		const words = (find.open ? find.typing : find.kept)
			.toLowerCase()
			.split(/\s+/)
			.filter(Boolean)
		const done = VIEWS[view]?.done === true
		return get(issuesAtom)
			.filter((issue) => passes(issue, filters, done, words))
			.sort(
				(a, b) =>
					STATUSES.indexOf(b.status) - STATUSES.indexOf(a.status) ||
					RANK[a.priority] - RANK[b.priority] ||
					b.changed - a.changed,
			)
	},
})

/** The statuses that have a place in view, in the order the work goes. */
export function groupsShown(): Status[] {
	const view = getState(dispatchViewAtom)
	const status = getState(viewFiltersSelector).status
	if (status !== `any`) return [status as Status]
	const done = VIEWS[view]?.done === true
	return [...STATUSES].reverse().filter((each) => done || each !== `done`)
}

export function resetDispatch(): void {
	const issues = makeIssues()
	setState(issuesAtom, issues)
	setState(dispatchViewAtom, `open`)
	for (const view of VIEW_NAMES) {
		const { done: _, ...filters } = VIEWS[view] ?? {}
		setState(dispatchFiltersAtoms, view, { ...ANY, ...filters })
	}
	setState(dispatchLayoutAtom, `list`)
	setState(dispatchSelectionAtom, [])
	setState(dispatchOpenAtom, undefined)
	setState(dispatchFindAtom, { open: false, typing: ``, kept: `` })
	setState(dispatchChoiceAtom, undefined)
	setState(dispatchNewAtom, undefined)
	setState(dispatchCursorAtom, {
		id: getState(shownIssuesSelector)[0]?.id,
		by: `keys`,
	})
}

/** The cursor is on something in view: the first, if its own has gone. */
function keepCursor(): void {
	const shown = getState(shownIssuesSelector)
	const { id } = getState(dispatchCursorAtom)
	if (shown.some((each) => each.id === id)) return
	setState(dispatchCursorAtom, { id: shown[0]?.id, by: `keys` })
}

/** Turn to a saved view, which has filters of its own. */
export function showView(view: string): void {
	setState(dispatchViewAtom, view)
	keepCursor()
}

export function setFacet(name: FacetName, value: string): void {
	setState(dispatchFiltersAtoms, getState(dispatchViewAtom), (now) => ({
		...now,
		[name]: value,
	}))
	keepCursor()
}

export function clearFilters(): void {
	setState(dispatchFiltersAtoms, getState(dispatchViewAtom), { ...ANY })
	keepCursor()
}

/** The issues in view, in the order the cursor walks them in this layout. */
function walk(): Issue[][] {
	const shown = getState(shownIssuesSelector)
	return groupsShown().map((status) =>
		shown.filter((issue) => issue.status === status),
	)
}

/**
 * Move the cursor. In a list, up and down go through every group in turn;
 * on a board, up and down stay in a column and left and right go across,
 * to the nearest row of the next column that has any.
 */
export function moveCursor(way: `down` | `left` | `right` | `up`): void {
	const groups = walk()
	const id = getState(dispatchCursorAtom).id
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
		setCursor(next?.id)
		return
	} else {
		return
	}
	setCursor(groups[column]?.[row]?.id)
}

function setCursor(id: string | undefined): void {
	if (id === undefined) return
	setState(dispatchCursorAtom, { id, by: `keys` })
	if (getState(dispatchOpenAtom) !== undefined) setState(dispatchOpenAtom, id)
}

export function toggleSelected(id: string): void {
	setState(dispatchSelectionAtom, (now) =>
		now.includes(id) ? now.filter((each) => each !== id) : [...now, id],
	)
}

/** Ask the bar to offer a field's choices, for the selection or the cursor. */
export function offer(field: Field): void {
	const selected = getState(dispatchSelectionAtom)
	const cursor = getState(dispatchCursorAtom).id
	const ids =
		selected.length > 0 ? [...selected] : cursor === undefined ? [] : [cursor]
	if (ids.length > 0) setState(dispatchChoiceAtom, { field, ids })
}

/** Set a field of every issue the bar was offering for, and say so. */
export function choose(value: string): void {
	const choice = getState(dispatchChoiceAtom)
	setState(dispatchChoiceAtom, undefined)
	if (choice === undefined) return
	setState(issuesAtom, (issues) =>
		issues.map((issue) => {
			if (!choice.ids.includes(issue.id)) return issue
			const said =
				choice.field === `who`
					? value === `nobody`
						? `took it back`
						: `gave it to ${value}`
					: `set ${choice.field} to ${value}`
			return {
				...issue,
				[choice.field]:
					choice.field === `who` && value === `nobody` ? undefined : value,
				changed: TODAY,
				history: [...issue.history, { day: TODAY, who: ME, what: said }],
			}
		}),
	)
	setState(dispatchSelectionAtom, [])
}

let made = 0
/** Write a new issue to the top of what is to do, and put the cursor on it. */
export function addIssue(title: string): void {
	const id = `DSP-${901 + made++}`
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
	setState(issuesAtom, (issues) => [issue, ...issues])
	setState(dispatchCursorAtom, { id, by: `keys` })
}
