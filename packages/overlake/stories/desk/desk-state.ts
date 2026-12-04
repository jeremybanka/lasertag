import {
	atom,
	atomFamily,
	getState,
	resetState,
	selector,
	setState,
} from "atom.io"

import type { DeskPivot, DeskRowData } from "./desk-data.ts"
import { DESK_ACROSS, DESK_LISTS, DESK_SPACES } from "./desk-data.ts"
import type { HintLayout } from "./hint-placement.ts"

/**
 * Where the desk is looking. `zoom` is `in` on one place or `out` over all of
 * them. `input` is whatever the person last used, because motion is sized to
 * it: a keystroke gets less than a click, and a gesture is followed.
 */
export type DeskView = {
	zoom: `in` | `out`
	space: number
	input: `gesture` | `keys` | `pointer`
}

export const deskViewAtom = atom<DeskView>({
	key: `deskView`,
	default: { zoom: `in`, space: 0, input: `pointer` },
})

/** Which column of a place has the cursor, and how wide each column is. */
export type DeskSpaceState = { column: number; weights: number[] }

function planOf(space: number): (typeof DESK_SPACES)[number] {
	return DESK_SPACES[space] ?? (DESK_SPACES[0] as (typeof DESK_SPACES)[number])
}

export const deskSpaceAtoms = atomFamily<DeskSpaceState, number>({
	key: `deskSpace`,
	default: (space) => ({
		column: 0,
		weights: planOf(space).columns.map((column) => column.weight),
	}),
})

/** The view a column is turned to, how it got there, and its cursor row. */
export type DeskColumnState = {
	pivot: number
	direction: `backward` | `forward`
	row: number
}

export const deskColumnAtoms = atomFamily<DeskColumnState, string>({
	key: `deskColumn`,
	default: { pivot: 0, direction: `forward`, row: 0 },
})

export function columnKey(space: number, column: number): string {
	return `${space}/${column}`
}

export const deskListsAtom = atom<Record<string, DeskRowData[]>>({
	key: `deskLists`,
	default: DESK_LISTS,
})

/** The ids of the rows that are selected. */
export const deskSelectionAtom = atom<string[]>({
	key: `deskSelection`,
	default: [],
})

/** Whether the desk offers hints unasked. `?` turns them on and off. */
export const deskHintsAtom = atom<boolean>({
	key: `deskHints`,
	default: true,
})

/**
 * The hints that are showing, and where. They have two surfaces:
 *
 * - `fan`: at the pointer, at `x` and `y` in the window, arranged by `layout`.
 * - `rail`: hung off the row whose element id is `anchor`.
 */
export type DeskHint = {
	surface: `fan` | `none` | `rail`
	x: number
	y: number
	layout: HintLayout | undefined
	anchor: string
}

export const deskHintAtom = atom<DeskHint>({
	key: `deskHint`,
	default: { surface: `none`, x: 0, y: 0, layout: undefined, anchor: `` },
})

/** The last thing that happened, said once in the status line. */
export const deskStatusAtom = atom<string>({
	key: `deskStatus`,
	default: ``,
})

export type DeskCommandLine = { open: boolean; query: string; index: number }

export const deskCommandAtom = atom<DeskCommandLine>({
	key: `deskCommand`,
	default: { open: false, query: ``, index: 0 },
})

/** The rows a view shows: its list, or the marked part of it. */
export function shownRows(
	lists: Record<string, DeskRowData[]>,
	pivot: DeskPivot | undefined,
): DeskRowData[] {
	if (pivot === undefined) return []
	const rows = lists[pivot.list] ?? []
	if (pivot.only === undefined) return rows
	const only = pivot.only
	return rows.filter((row) => row[only])
}

type Snapshot = { lists: Record<string, DeskRowData[]>; selection: string[] }
const history: Snapshot[] = []
let copies = 0

/** Everything about where the cursor is, read at once. */
function here(): {
	view: DeskView
	space: DeskSpaceState
	column: DeskColumnState
	key: string
	pivot: DeskPivot | undefined
	rows: DeskRowData[]
	row: number
} {
	const view = getState(deskViewAtom)
	const space = getState(deskSpaceAtoms, view.space)
	const key = columnKey(view.space, space.column)
	const column = getState(deskColumnAtoms, key)
	const pivot = planOf(view.space).columns[space.column]?.pivots[column.pivot]
	const rows = shownRows(getState(deskListsAtom), pivot)
	const row = Math.max(0, Math.min(column.row, rows.length - 1))
	return { view, space, column, key, pivot, rows, row }
}

export function noteInput(input: DeskView[`input`]): void {
	setState(deskViewAtom, (view) =>
		view.input === input ? view : { ...view, input },
	)
}

export function closeHint(): void {
	setState(deskHintAtom, (hint): DeskHint =>
		hint.surface === `none` ? hint : { ...hint, surface: `none` },
	)
}

export function openFan(x: number, y: number, layout: HintLayout): void {
	setState(deskHintAtom, (hint): DeskHint => ({
		...hint,
		surface: `fan`,
		x,
		y,
		layout,
	}))
}

export function openRail(anchor: string): void {
	setState(deskHintAtom, (hint): DeskHint => ({
		...hint,
		surface: `rail`,
		anchor,
	}))
}

/** Turn hints on or off, and say which. Returns whether they are now on. */
export function toggleHints(): boolean {
	const on = !getState(deskHintsAtom)
	setState(deskHintsAtom, on)
	setState(deskStatusAtom, on ? `hints on` : `hints off`)
	if (!on) closeHint()
	return on
}

export type Direction = `down` | `left` | `right` | `up`

/** WASD under the left hand, HJKL under the right, and the arrows. */
export const DIRECTION_KEYS: Record<string, Direction> = {
	w: `up`,
	a: `left`,
	s: `down`,
	d: `right`,
	k: `up`,
	h: `left`,
	j: `down`,
	l: `right`,
	ArrowUp: `up`,
	ArrowLeft: `left`,
	ArrowDown: `down`,
	ArrowRight: `right`,
}

/** The place next to `space` that way, or `undefined` at the edge. */
function neighbor(space: number, direction: Direction): number | undefined {
	const across = space % DESK_ACROSS
	const down = Math.floor(space / DESK_ACROSS)
	const rows = Math.ceil(DESK_SPACES.length / DESK_ACROSS)
	let next: number
	switch (direction) {
		case `left`:
			if (across === 0) return undefined
			next = space - 1
			break
		case `right`:
			if (across === DESK_ACROSS - 1) return undefined
			next = space + 1
			break
		case `up`:
			if (down === 0) return undefined
			next = space - DESK_ACROSS
			break
		case `down`:
			if (down === rows - 1) return undefined
			next = space + DESK_ACROSS
			break
	}
	return next < DESK_SPACES.length ? next : undefined
}

export function goToSpace(space: number): void {
	if (space < 0 || space >= DESK_SPACES.length) return
	closeHint()
	setState(deskViewAtom, (view) =>
		view.space === space ? view : { ...view, space },
	)
}

/** Slide the whole view to the place next door. */
export function panSpace(direction: Direction): void {
	const next = neighbor(getState(deskViewAtom).space, direction)
	if (next !== undefined) goToSpace(next)
}

/**
 * Move the cursor one step. Zoomed out, a step is a place. Zoomed in, it is a
 * row or a column, and stepping off the side of a place lands in the one
 * beside it.
 */
export function moveCursor(direction: Direction): void {
	closeHint()
	const { view, space, key, rows, row } = here()
	if (view.zoom === `out`) {
		panSpace(direction)
		return
	}
	if (direction === `up` || direction === `down`) {
		const next = row + (direction === `down` ? 1 : -1)
		if (next < 0 || next >= rows.length) return
		setState(deskColumnAtoms, key, (column) => ({ ...column, row: next }))
		return
	}
	const step = direction === `right` ? 1 : -1
	const column = space.column + step
	const count = planOf(view.space).columns.length
	if (column >= 0 && column < count) {
		setState(deskSpaceAtoms, view.space, (now) => ({ ...now, column }))
		return
	}
	const next = neighbor(view.space, direction)
	if (next === undefined) return
	const landing = step > 0 ? 0 : planOf(next).columns.length - 1
	setState(deskSpaceAtoms, next, (now) => ({ ...now, column: landing }))
	goToSpace(next)
}

/** Put the cursor on a row, as the pointer does when it moves over one. */
export function pointAt(space: number, column: number, row: number): void {
	const view = getState(deskViewAtom)
	if (view.space !== space) setState(deskViewAtom, { ...view, space })
	setState(deskSpaceAtoms, space, (now) =>
		now.column === column ? now : { ...now, column },
	)
	setState(deskColumnAtoms, columnKey(space, column), (now) =>
		now.row === row ? now : { ...now, row },
	)
}

/** Turn a column to its next view or the one before. A pivot is a wheel. */
export function turnPivot(
	delta: -1 | 1,
	space = getState(deskViewAtom).space,
	column = getState(deskSpaceAtoms, space).column,
): void {
	const count = planOf(space).columns[column]?.pivots.length ?? 0
	if (count < 2) return
	closeHint()
	setState(
		deskColumnAtoms,
		columnKey(space, column),
		(now): DeskColumnState => ({
			pivot: (now.pivot + delta + count) % count,
			direction: delta > 0 ? `forward` : `backward`,
			row: 0,
		}),
	)
}

export function turnPivotTo(
	space: number,
	column: number,
	pivot: number,
): void {
	closeHint()
	setState(deskColumnAtoms, columnKey(space, column), (now): DeskColumnState =>
		now.pivot === pivot
			? now
			: {
					pivot,
					direction: pivot > now.pivot ? `forward` : `backward`,
					row: 0,
				},
	)
}

export function setZoom(zoom: DeskView[`zoom`], space?: number): void {
	closeHint()
	setState(deskViewAtom, (view) => {
		const next = space ?? view.space
		return view.zoom === zoom && view.space === next
			? view
			: { ...view, zoom, space: next }
	})
}

export function toggleZoom(): void {
	setZoom(getState(deskViewAtom).zoom === `in` ? `out` : `in`)
}

function resetColumns(): void {
	const space = getState(deskViewAtom).space
	setState(deskSpaceAtoms, space, (now) => ({
		...now,
		weights: planOf(space).columns.map((column) => column.weight),
	}))
	setState(deskStatusAtom, `columns reset`)
}

/** The rows an action applies to: the selection if the cursor is in it. */
function targets(): { list: string; ids: string[] } | undefined {
	const { pivot, rows, row } = here()
	const cursor = rows[row]
	if (pivot === undefined || cursor === undefined) return undefined
	const selection = getState(deskSelectionAtom)
	if (!selection.includes(cursor.id))
		return { list: pivot.list, ids: [cursor.id] }
	const ids = rows.filter((each) => selection.includes(each.id))
	return { list: pivot.list, ids: ids.map((each) => each.id) }
}

function remember(): void {
	history.push({
		lists: getState(deskListsAtom),
		selection: [...getState(deskSelectionAtom)],
	})
	if (history.length > 50) history.shift()
}

function count(ids: string[]): string {
	return ids.length === 1 ? `1 row` : `${ids.length} rows`
}

type DeskAction = `delete` | `duplicate` | `flag` | `read` | `select`

/** Do something to the row under the cursor, or to the selection it is in. */
function act(action: DeskAction): void {
	const target = targets()
	if (target === undefined) return
	const { list, ids } = target
	const rows = getState(deskListsAtom)[list] ?? []
	const hit = (row: DeskRowData): boolean => ids.includes(row.id)
	const write = (next: DeskRowData[]): void => {
		setState(deskListsAtom, (lists) => ({ ...lists, [list]: next }))
	}
	switch (action) {
		case `select`:
			setState(deskSelectionAtom, (selection) =>
				ids.every((id) => selection.includes(id))
					? selection.filter((id) => !ids.includes(id))
					: [...new Set([...selection, ...ids])],
			)
			return
		case `delete`:
			remember()
			write(rows.filter((row) => !hit(row)))
			setState(deskSelectionAtom, (selection) =>
				selection.filter((id) => !ids.includes(id)),
			)
			setState(deskStatusAtom, `deleted ${count(ids)}`)
			break
		case `duplicate`:
			remember()
			write(
				rows.flatMap((row) =>
					hit(row) ? [row, { ...row, id: `${row.id}+${++copies}` }] : [row],
				),
			)
			setState(deskStatusAtom, `duplicated ${count(ids)}`)
			break
		case `flag`:
		case `read`: {
			remember()
			const field = action === `flag` ? `flagged` : `unread`
			const value = !rows.filter(hit).every((row) => row[field])
			write(rows.map((row) => (hit(row) ? { ...row, [field]: value } : row)))
			const done =
				action === `flag`
					? value
						? `flagged`
						: `unflagged`
					: value
						? `marked unread`
						: `marked read`
			setState(deskStatusAtom, `${done} ${count(ids)}`)
			break
		}
	}
	closeHint()
}

function undo(): void {
	const before = history.pop()
	closeHint()
	if (before === undefined) {
		setState(deskStatusAtom, `nothing to undo`)
		return
	}
	setState(deskListsAtom, before.lists)
	setState(deskSelectionAtom, before.selection)
	setState(deskStatusAtom, `undone`)
}

/** A click on a row: alone, with Ctrl or Command, or with Shift. */
export function clickRow(id: string, mode: `only` | `range` | `toggle`): void {
	const { rows, row } = here()
	setState(deskSelectionAtom, (selection) => {
		if (mode === `toggle`) {
			return selection.includes(id)
				? selection.filter((each) => each !== id)
				: [...selection, id]
		}
		if (mode === `only`) {
			return selection.length === 1 && selection[0] === id ? [] : [id]
		}
		const last = rows.findIndex((each) => each.id === selection.at(-1))
		const from = last === -1 ? row : last
		const to = rows.findIndex((each) => each.id === id)
		const span = rows.slice(Math.min(from, to), Math.max(from, to) + 1)
		return [...new Set([...selection, ...span.map((each) => each.id)])]
	})
}

/** Where the cursor is, in words, for the status line. */
export type DeskPlace = { space: string; view: string; position: string }

export const deskPlaceSelector = selector<DeskPlace>({
	key: `deskPlace`,
	get: ({ get }) => {
		const view = get(deskViewAtom)
		const plan = planOf(view.space)
		if (view.zoom === `out`) {
			return { space: plan.name, view: `all places`, position: `` }
		}
		const space = get(deskSpaceAtoms, view.space)
		const column = get(deskColumnAtoms, columnKey(view.space, space.column))
		const pivot = plan.columns[space.column]?.pivots[column.pivot]
		const rows = shownRows(get(deskListsAtom), pivot)
		const row = Math.max(0, Math.min(column.row, rows.length - 1))
		return {
			space: plan.name,
			view: pivot?.name ?? ``,
			position: rows.length === 0 ? `empty` : `${row + 1} of ${rows.length}`,
		}
	},
})

/** The element id of the row under the cursor. */
export function cursorRowId(): string | undefined {
	const { key, rows, row } = here()
	const cursor = rows[row]
	return cursor ? rowElementId(key, cursor.id) : undefined
}

export function rowElementId(key: string, id: string): string {
	return `desk-${key.replace(`/`, `-`)}-${id}`
}

/**
 * One thing the desk can do. Every command has a name, and most have a key:
 * the pointer, the key and the name are three routes to the same command.
 */
export type DeskCommand = {
	key: string
	label: string
	run: () => void
}

/** What a row can have done to it, in the order its hints are laid out. */
export const ROW_COMMANDS: DeskCommand[] = [
	{ key: `x`, label: `delete`, run: () => act(`delete`) },
	{ key: `c`, label: `duplicate`, run: () => act(`duplicate`) },
	{ key: `v`, label: `select`, run: () => act(`select`) },
	{ key: `f`, label: `flag`, run: () => act(`flag`) },
	{ key: `r`, label: `read`, run: () => act(`read`) },
	{ key: `z`, label: `undo`, run: undo },
]

export const DESK_COMMANDS: DeskCommand[] = [
	...ROW_COMMANDS,
	{ key: `q`, label: `turn to the view before`, run: () => turnPivot(-1) },
	{ key: `e`, label: `turn to the next view`, run: () => turnPivot(1) },
	{ key: `space`, label: `zoom out or in`, run: toggleZoom },
	{ key: `?`, label: `show or hide hints`, run: toggleHints },
	...DESK_SPACES.map((space, index) => ({
		key: String(index + 1),
		label: `go to ${space.name}`,
		run: () => {
			setZoom(`in`, index)
		},
	})),
	{ key: ``, label: `reset the columns`, run: resetColumns },
]

/** Put the desk back as it began, zoomed in or out. */
export function resetDesk(zoom: DeskView[`zoom`] = `in`): void {
	history.length = 0
	resetState(deskListsAtom)
	resetState(deskSelectionAtom)
	resetState(deskHintAtom)
	resetState(deskHintsAtom)
	resetState(deskStatusAtom)
	resetState(deskCommandAtom)
	setState(deskViewAtom, { zoom, space: 0, input: `pointer` })
	DESK_SPACES.forEach((space, index) => {
		resetState(deskSpaceAtoms, index)
		space.columns.forEach((_, column) => {
			resetState(deskColumnAtoms, columnKey(index, column))
		})
	})
}
