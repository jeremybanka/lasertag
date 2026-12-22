import type { Command } from "../../src/foundations/index.ts"
import { commandKeys } from "../../src/foundations/index.ts"
import {
	atom,
	atomFamily,
	getState,
	resetState,
	selector,
	setState,
} from "atom.io"

import type { Direction } from "../../src/foundations/keys.ts"
import type { DeskPivot, DeskRowData } from "./desk-data.ts"
import { DESK_ACROSS, DESK_LISTS, DESK_SPACES } from "./desk-data.ts"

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
 * A row's hints: whether they are out, the element id of the row they are
 * hung from, and what asked for them. A row is a small thing to point at,
 * so its hints belong to it and not to the pointer, however they were asked
 * for; what asked says how long they stay when the pointer moves.
 */
export type DeskHint = {
	open: boolean
	anchor: string
	by: `keys` | `pointer`
}

export const deskHintAtom = atom<DeskHint>({
	key: `deskHint`,
	default: { open: false, anchor: ``, by: `pointer` },
})

/**
 * The last thing that was done, said on the row it was done to: `anchor` is
 * that row's element id. `serial` counts them, so the same news twice is
 * said twice.
 */
export type DeskNote = { anchor: string; text: string; serial: number }

export const deskNoteAtom = atom<DeskNote>({
	key: `deskNote`,
	default: { anchor: ``, text: ``, serial: 0 },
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
/** What was undone, latest last, until something new is done. */
const undone: Snapshot[] = []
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
		hint.open ? { ...hint, open: false } : hint,
	)
}

export function openRail(anchor: string, by: DeskHint[`by`]): void {
	setState(deskHintAtom, { open: true, anchor, by })
}

/** Turn hints on or off. Returns whether they are now on. */
export function toggleHints(): boolean {
	const on = !getState(deskHintsAtom)
	setState(deskHintsAtom, on)
	if (!on) closeHint()
	return on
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

/**
 * A column's page while a trackpad carries it sideways, the way a finger
 * carries a pivot on the phone.
 *
 * - `offset`: how far the page has been carried, in CSS pixels. Positive is
 *   on, toward the next view.
 * - `ghost`: the view drawn beside the one that is showing. While the page
 *   is carried it is the one being carried to; once the column has turned,
 *   it is the one being left.
 * - `side`: which side of the page the ghost is on.
 * - `settling`: whether the fingers have let go and the page is coming to
 *   rest by itself.
 */
export type DeskSwipe = {
	offset: number
	ghost: number | undefined
	side: -1 | 1
	settling: boolean
}

const AT_REST: DeskSwipe = {
	offset: 0,
	ghost: undefined,
	side: 1,
	settling: false,
}

export const deskSwipeAtoms = atomFamily<DeskSwipe, string>({
	key: `deskSwipe`,
	default: AT_REST,
})

/** How far across the page a swipe turns it without waiting to be let go. */
const TURN_AT = 0.5
/** How far across the page a swipe must be to turn it once it is let go. */
const TURN_WHEN_LET_GO = 0.2
/** How long a swipe is quiet before it counts as let go. */
const LET_GO = 90
/** How long a swipe that turned its page goes on being ignored as it coasts. */
const COAST = 140
/** How long the page takes to come to rest. The stylesheet uses it too. */
export const SWIPE_SETTLE = 240

const letGo = new Map<string, ReturnType<typeof setTimeout>>()
const coast = new Map<string, ReturnType<typeof setTimeout>>()
const settling = new Set<string>()

/** Bring the page to rest from wherever it was let go, then put the ghost away. */
function settleSwipe(key: string): void {
	settling.add(key)
	// Two frames: the page is drawn where it was let go before it moves on.
	requestAnimationFrame(() => {
		requestAnimationFrame(() => {
			setState(deskSwipeAtoms, key, (now) => ({
				...now,
				offset: 0,
				settling: true,
			}))
			setTimeout(() => {
				settling.delete(key)
				setState(deskSwipeAtoms, key, AT_REST)
			}, SWIPE_SETTLE)
		})
	})
}

/**
 * Turn the column to the view its page was being carried to. The new view
 * is drawn where its ghost was and the old one becomes the ghost, so
 * nothing jumps; then both come to rest.
 */
function turnSwipe(space: number, column: number, width: number): void {
	const key = columnKey(space, column)
	const { offset, side } = getState(deskSwipeAtoms, key)
	const before = getState(deskColumnAtoms, key).pivot
	// The rest of this swipe is its coasting, and turns nothing more.
	coast.set(
		key,
		setTimeout(() => coast.delete(key), COAST),
	)
	turnPivot(side, space, column)
	setState(deskSwipeAtoms, key, {
		offset: offset - side * width,
		ghost: before,
		side: side === 1 ? -1 : 1,
		settling: false,
	})
	settleSwipe(key)
}

/**
 * Carry a column's page `delta` pixels sideways with the fingers on a
 * trackpad. `width` is how wide the page is.
 *
 * The page follows the fingers, with the view it is going to beside it. Past
 * the middle it turns. Let go short of that, it turns if it was carried a
 * fifth of the way and goes back if it was not. One swipe turns one page,
 * however long it coasts.
 */
export function carryPivot(
	space: number,
	column: number,
	delta: number,
	width: number,
): void {
	const count = planOf(space).columns[column]?.pivots.length ?? 0
	if (count < 2 || width <= 0) return
	const key = columnKey(space, column)
	if (coast.has(key)) {
		clearTimeout(coast.get(key))
		coast.set(
			key,
			setTimeout(() => coast.delete(key), COAST),
		)
		return
	}
	if (settling.has(key)) return
	clearTimeout(letGo.get(key))
	closeHint()
	const carried = getState(deskSwipeAtoms, key).offset + delta
	const offset = Math.max(-width, Math.min(width, carried))
	const side = offset < 0 ? -1 : 1
	const pivot = getState(deskColumnAtoms, key).pivot
	setState(deskSwipeAtoms, key, {
		offset,
		ghost: (pivot + side + count) % count,
		side,
		settling: false,
	})
	if (Math.abs(offset) >= width * TURN_AT) {
		turnSwipe(space, column, width)
		return
	}
	letGo.set(
		key,
		setTimeout(() => {
			const far = Math.abs(getState(deskSwipeAtoms, key).offset)
			if (far >= width * TURN_WHEN_LET_GO) turnSwipe(space, column, width)
			else settleSwipe(key)
		}, LET_GO),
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

function snapshot(): Snapshot {
	return {
		lists: getState(deskListsAtom),
		selection: [...getState(deskSelectionAtom)],
	}
}

function remember(): void {
	history.push(snapshot())
	if (history.length > 50) history.shift()
	undone.length = 0
}

/**
 * Say what was done, where it was done: on the row under the cursor, which
 * is the row itself, or the one that has taken a deleted row's place.
 */
function note(done: string, ids: string[] = []): void {
	const anchor = cursorRowId() ?? ``
	const text = ids.length > 1 ? `${done} ${ids.length} rows` : done
	setState(deskNoteAtom, (now) => ({ anchor, text, serial: now.serial + 1 }))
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
			note(`deleted`, ids)
			break
		case `duplicate`:
			remember()
			write(
				rows.flatMap((row) =>
					hit(row) ? [row, { ...row, id: `${row.id}+${++copies}` }] : [row],
				),
			)
			note(`duplicated`, ids)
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
			note(done, ids)
			break
		}
	}
	closeHint()
}

export function undo(): void {
	const before = history.pop()
	closeHint()
	if (before === undefined) {
		note(`nothing to undo`)
		return
	}
	undone.push(snapshot())
	setState(deskListsAtom, before.lists)
	setState(deskSelectionAtom, before.selection)
	note(`undone`)
}

export function redo(): void {
	const after = undone.pop()
	closeHint()
	if (after === undefined) {
		note(`nothing to redo`)
		return
	}
	history.push(snapshot())
	setState(deskListsAtom, after.lists)
	setState(deskSelectionAtom, after.selection)
	note(`redone`)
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
 * One thing the desk can do. Every command has words, and most have a key:
 * the pointer, the key and the words are three routes to the same command.
 * It is the same `Command` the templates' frames take.
 */
export type DeskCommand = Command

/** The key a command is known by on the desk, or nothing. */
export function deskKey(command: DeskCommand): string {
	return commandKeys(command)[0] ?? ``
}

/** What a row can have done to it, in the order its hints are laid out. */
export const ROW_COMMANDS: DeskCommand[] = [
	{ id: `delete`, label: `delete`, role: `remove`, run: () => act(`delete`) },
	{
		id: `duplicate`,
		label: `duplicate`,
		role: `copy`,
		run: () => act(`duplicate`),
	},
	{ id: `select`, label: `select`, role: `pick`, run: () => act(`select`) },
	{ id: `flag`, label: `flag`, keys: [`f`], run: () => act(`flag`) },
	{ id: `read`, label: `read`, keys: [`r`], run: () => act(`read`) },
]

/**
 * Undo and redo are about the whole desk, not about the row the cursor is
 * on, so they are not hung off it: their keys are along the bottom.
 */
export const DESK_COMMANDS: DeskCommand[] = [
	...ROW_COMMANDS,
	{ id: `undo`, label: `undo`, role: `undo`, run: undo },
	{ id: `redo`, label: `redo`, role: `redo`, run: redo },
	{
		id: `view-before`,
		label: `view before`,
		title: `turn to the view before`,
		role: `before`,
		run: () => turnPivot(-1),
	},
	{
		id: `view-next`,
		label: `next view`,
		title: `turn to the next view`,
		role: `after`,
		run: () => turnPivot(1),
	},
	{
		id: `zoom`,
		label: `zoom`,
		title: `zoom out or in`,
		keys: [`space`],
		run: toggleZoom,
	},
	{
		id: `hints`,
		label: `hints`,
		title: `show or hide hints`,
		keys: [`?`],
		run: toggleHints,
	},
	...DESK_SPACES.map((space, index) => ({
		id: `go:${space.name}`,
		label: space.name,
		title: `go to ${space.name}`,
		keys: [String(index + 1)],
		run: () => {
			setZoom(`in`, index)
		},
	})),
	{
		id: `reset`,
		label: `reset columns`,
		title: `reset the columns`,
		run: resetColumns,
	},
]

/** Put the desk back as it began, zoomed in or out. */
export function resetDesk(zoom: DeskView[`zoom`] = `in`): void {
	history.length = 0
	undone.length = 0
	for (const timers of [letGo, coast]) {
		for (const timer of timers.values()) clearTimeout(timer)
		timers.clear()
	}
	settling.clear()
	resetState(deskListsAtom)
	resetState(deskSelectionAtom)
	resetState(deskHintAtom)
	resetState(deskHintsAtom)
	resetState(deskNoteAtom)
	resetState(deskCommandAtom)
	setState(deskViewAtom, { zoom, space: 0, input: `pointer` })
	DESK_SPACES.forEach((space, index) => {
		resetState(deskSpaceAtoms, index)
		space.columns.forEach((_, column) => {
			resetState(deskColumnAtoms, columnKey(index, column))
			resetState(deskSwipeAtoms, columnKey(index, column))
		})
	})
}
