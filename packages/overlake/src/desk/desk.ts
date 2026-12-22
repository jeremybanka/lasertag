import type { ReadableToken, WritableToken } from "atom.io"

import type { BarCommand } from "./command-keys.ts"
import { checkCommands } from "../foundations/index.ts"
import type { DeskStore } from "./desk-store.ts"
import { ATOM_IO } from "./desk-store.ts"
import type { Direction } from "../foundations/keys.ts"
import type { Cursor } from "./record-list.ts"
import { recordList } from "./record-list.ts"
import type { DeskList, DeskRowLine, RowCommand } from "./desk-list.ts"
import { reapply } from "./desk-list.ts"

/** Something that is said: as it stands, or as an atom or a selector has it. */
export type Said<T> = ReadableToken<T> | T

/** A place on the desk: up to three columns, side by side. */
export type DeskPlace = {
	name: string
	/** How much there is there, said when the desk is zoomed out: `7 unread`. */
	count?: Said<string>
	/** Two things worth knowing there, which take turns when it is. */
	news?: Said<string[]>
	columns: {
		/** How wide it is, beside the others. 1 if it is not said. */
		weight?: number
		/** What it can be turned to, by name, the first of them first. */
		views: Record<string, DeskList>
	}[]
}

/** A desk, as `DeskWorld` takes it: see `desk`. */
export type Desk = ReturnType<typeof desk>
/** One column of a desk, and what it is turned to. */
export type DeskColumnState = Desk[`columns`][number][number]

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

/** Where the reader was in a column, and what they had selected there. */
type Bookmark = {
	records: DeskColumnState[`records`]
	cursor: Cursor
	picked: readonly string[]
}
/** One thing that was done, to be undone: what changed, and where the reader was. */
type Deed = {
	changes: {
		rows: WritableToken<{ id: string }[]>
		before: { id: string }[]
		after: { id: string }[]
	}[]
	was: Bookmark | undefined
	is: Bookmark | undefined
}
/** How many things can be undone. */
const REMEMBERED = 50

/**
 * A desk: some places, each of a few columns, each showing the app's own
 * records. Give it to `DeskWorld`.
 *
 * ```tsx
 * const music = desk({
 * 	key: `music`,
 * 	places: [
 * 		{
 * 			name: `library`,
 * 			columns: [
 * 				{ views: { songs, loved: songs.only((song) => song.loved) } },
 * 				{ views: { queue } },
 * 			],
 * 		},
 * 	],
 * })
 *
 * <DeskWorld of={music} />
 * ```
 *
 * The records stay the app's, in its own atoms (`deskList`). What is kept here
 * is only what the reader is doing: where they are, what is selected, and
 * what they can undo. It is kept while the desk is not on the page, so they
 * come back to it as they left it.
 *
 * What is done to rows is done to those that are selected, or else to the
 * cursor's.
 */
export function desk(config: {
	/** What its states are named after. No two desks may have the same. */
	key: string
	/** The first nine have the number keys, until something is pinned to one. */
	places: readonly DeskPlace[]
	/** What else can be done, whatever row the cursor is on. */
	commands?: readonly BarCommand[]
	/**
	 * The application's own `Silo`, if it has one: the same whose `store` it
	 * renders with, and that its records are in.
	 */
	store?: DeskStore
}) {
	const { key, places, store = ATOM_IO } = config
	const { atom, getState, resetState, runTransaction, selector } = store
	const { setState, transaction } = store
	/** What its states are called: an application may have a `mailNote` itself. */
	const named = `overlakeDesk/${key}`
	/** How many places lie across the desk, and how many down. */
	const across = Math.max(1, Math.ceil(Math.sqrt(places.length)))
	const down = Math.ceil(places.length / across)

	const looking = atom<DeskView>({
		key: `${named}Look`,
		default: { zoom: `in`, space: 0, input: `pointer` },
	})
	/** Whether the desk offers hints unasked. `?` turns them on and off. */
	const hints = atom<boolean>({ key: `${named}Hints`, default: true })
	const hint = atom<DeskHint>({
		key: `${named}Hint`,
		default: { open: false, anchor: ``, by: `pointer` },
	})
	/**
	 * The last thing that was done, said on the row it was done to: `anchor` is
	 * that row's element id. `serial` counts them, so the same news twice is
	 * said twice.
	 */
	const note = atom<{ anchor: string; text: string; serial: number }>({
		key: `${named}Note`,
		default: { anchor: ``, text: ``, serial: 0 },
	})
	/** Which column of each place has the cursor, and how wide each is. */
	const spaces = places.map((place, index) =>
		atom<{ column: number; weights: number[] }>({
			key: `${named}Space${index}`,
			default: {
				column: 0,
				weights: place.columns.map((column) => column.weight ?? 1),
			},
		}),
	)

	const columns = places.map((place, space) =>
		place.columns.map((plan, column) => {
			const id = `${key}-${space}-${column}`
			const state = `${named}-${space}-${column}`
			const names = Object.keys(plan.views)
			const lists = Object.values(plan.views)
			/** The view it is turned to, and how it got there. */
			const turned = atom<{ view: number; way: `backward` | `forward` }>({
				key: `${state}Turned`,
				default: { view: 0, way: `forward` },
			})
			const swipe = atom<DeskSwipe>({ key: `${state}Swipe`, default: AT_REST })
			const lines = lists.map((list, index) =>
				selector<DeskRowLine[]>({
					key: `${state}Lines${index}`,
					get: ({ get }) => list.linesOf(get(list.rows)),
				}),
			)
			const shown = selector<DeskRowLine[]>({
				key: `${state}Shown`,
				get: ({ get }) => {
					const rows = lines[get(turned).view]
					return rows === undefined ? [] : (get(rows) as DeskRowLine[])
				},
			})
			/** The lines of the page beside this one, while a swipe has it in view. */
			const beside = selector<DeskRowLine[]>({
				key: `${state}Beside`,
				get: ({ get }) => {
					const { ghost } = get(swipe)
					const rows = ghost === undefined ? undefined : lines[ghost]
					return rows === undefined ? [] : (get(rows) as DeskRowLine[])
				},
			})
			const records = recordList<DeskRowLine>({
				key: state,
				shown,
				store,
			})
			/** Where the cursor is among the rows: on the first, until it is moved. */
			const at = selector<number>({
				key: `${state}At`,
				get: ({ get }) => {
					const cursor = get(records.cursor).id
					return Math.max(
						0,
						get(shown).findIndex((row) => row.id === cursor),
					)
				},
			})
			return {
				id,
				names,
				lists,
				turned,
				swipe,
				lines,
				shown,
				beside,
				records,
				at,
				rowId: (row: string): string => `${id}-${row}`,
			}
		}),
	)
	type Column = (typeof columns)[number][number]

	/** Every list on the desk that can be written to, once each. */
	const written = [
		...new Map(
			columns
				.flat()
				.flatMap(({ lists }) => lists.map(({ rows }) => rows))
				.filter((rows) => !rows.type.startsWith(`readonly`))
				.map((rows) => [rows.key, rows as WritableToken<{ id: string }[]>]),
		).values(),
	]

	const past: Deed[] = []
	/** What was undone, latest last, until something new is done. */
	const undone: Deed[] = []

	const spaceOf = (index: number): (typeof spaces)[number] =>
		spaces[index] ?? (spaces[0] as (typeof spaces)[number])
	/** The column the cursor is in, if there is one. */
	const here = (): Column | undefined => {
		const { space } = getState(looking)
		return columns[space]?.[getState(spaceOf(space)).column]
	}
	const cursorOf = (column: Column | undefined): string | undefined =>
		column && getState(column.shown)[getState(column.at)]?.id
	/** The element id of the row under the cursor. */
	const cursorRowId = (): string | undefined => {
		const column = here()
		const row = cursorOf(column)
		return row === undefined ? undefined : column?.rowId(row)
	}

	const noteInput = (input: DeskView[`input`]): void => {
		setState(looking, (view) =>
			view.input === input ? view : { ...view, input },
		)
	}
	const closeHint = (): void => {
		setState(hint, (now): DeskHint =>
			now.open ? { ...now, open: false } : now,
		)
	}
	/** Hang the hints off the row under the cursor, if it is there to hold them. */
	const askHint = (by: DeskHint[`by`]): boolean => {
		const anchor = cursorRowId()
		if (anchor === undefined || document.getElementById(anchor) === null)
			return false
		setState(hint, { open: true, anchor, by })
		return true
	}
	/** Turn hints on or off. Returns whether they are now on. */
	const toggleHints = (): boolean => {
		const on = !getState(hints)
		setState(hints, on)
		if (!on) closeHint()
		return on
	}

	/** The place next to `space` that way, or `undefined` at the edge. */
	const neighbor = (space: number, way: Direction): number | undefined => {
		const x = (space % across) + { left: -1, right: 1, up: 0, down: 0 }[way]
		const y =
			Math.floor(space / across) + { left: 0, right: 0, up: -1, down: 1 }[way]
		const next = y * across + x
		return x < 0 || x >= across || y < 0 || next >= places.length
			? undefined
			: next
	}
	const goToSpace = (space: number): void => {
		if (places[space] === undefined) return
		closeHint()
		setState(looking, (view) =>
			view.space === space ? view : { ...view, space },
		)
	}
	/** Slide the whole view to the place next door. */
	const panSpace = (way: Direction): void => {
		const next = neighbor(getState(looking).space, way)
		if (next !== undefined) goToSpace(next)
	}
	const setColumn = (space: number, column: number): void => {
		setState(spaceOf(space), (now) =>
			now.column === column ? now : { ...now, column },
		)
	}
	/**
	 * Move the cursor one step. Zoomed out, a step is a place. Zoomed in, it is a
	 * row or a column, and stepping off the side of a place lands in the one
	 * beside it.
	 */
	const moveCursor = (way: Direction): void => {
		closeHint()
		const { zoom, space } = getState(looking)
		if (zoom === `out`) {
			panSpace(way)
			return
		}
		if (way === `up` || way === `down`) {
			here()?.records.step(way === `down` ? 1 : -1)
			return
		}
		const step = way === `right` ? 1 : -1
		const column = getState(spaceOf(space)).column + step
		if (columns[space]?.[column] !== undefined) {
			setColumn(space, column)
			return
		}
		const next = neighbor(space, way)
		if (next === undefined) return
		setColumn(next, step > 0 ? 0 : (columns[next]?.length ?? 1) - 1)
		goToSpace(next)
	}
	/** Put the cursor on a row, as the pointer does when it moves over one. */
	const pointAt = (space: number, column: number, row: string): void => {
		setState(looking, (view) =>
			view.space === space ? view : { ...view, space },
		)
		setColumn(space, column)
		columns[space]?.[column]?.records.point(row)
	}

	const turnTransaction = transaction<
		(
			column: Column,
			to: { view: number; way: `backward` | `forward` },
			first: string | undefined,
		) => void
	>({
		key: `${named}Turn`,
		do: ({ set }, { turned, records }, to, first) => {
			set(turned, to)
			set(records.cursor, { id: first, by: `pointer` })
		},
	})
	/** Turn a column to one of its views, with the cursor on the first row. */
	const turnTo = (
		column: Column | undefined,
		view: number,
		way?: `backward` | `forward`,
	): void => {
		if (column === undefined) return
		closeHint()
		const from = getState(column.turned).view
		if (view === from) return
		const next = column.lines[view]
		runTransaction(turnTransaction)(
			column,
			{ view, way: way ?? (view > from ? `forward` : `backward`) },
			next && getState(next)[0]?.id,
		)
	}
	/** Turn a column to its next view or the one before. A pivot is a wheel. */
	const turn = (delta: -1 | 1, column = here()): void => {
		const count = column?.names.length ?? 0
		if (column === undefined || count < 2) return
		turnTo(
			column,
			(getState(column.turned).view + delta + count) % count,
			delta > 0 ? `forward` : `backward`,
		)
	}

	const letGo = new Map<Column, ReturnType<typeof setTimeout>>()
	const coast = new Map<Column, ReturnType<typeof setTimeout>>()
	const settling = new Set<Column>()

	/** The rest of this swipe is its coasting, and turns nothing more. */
	const coastOn = (column: Column): void => {
		clearTimeout(coast.get(column))
		coast.set(
			column,
			setTimeout(() => coast.delete(column), COAST),
		)
	}
	/** Bring the page to rest from wherever it was let go, then put the ghost away. */
	const settleSwipe = (column: Column): void => {
		settling.add(column)
		// Two frames: the page is drawn where it was let go before it moves on.
		requestAnimationFrame(() => {
			requestAnimationFrame(() => {
				setState(column.swipe, (now) => ({
					...now,
					offset: 0,
					settling: true,
				}))
				setTimeout(() => {
					settling.delete(column)
					setState(column.swipe, AT_REST)
				}, SWIPE_SETTLE)
			})
		})
	}
	/**
	 * Turn the column to the view its page was being carried to. The new view
	 * is drawn where its ghost was and the old one becomes the ghost, so
	 * nothing jumps; then both come to rest.
	 */
	const turnSwipe = (column: Column, width: number): void => {
		const { offset, side } = getState(column.swipe)
		const before = getState(column.turned).view
		coastOn(column)
		turn(side, column)
		setState(column.swipe, {
			offset: offset - side * width,
			ghost: before,
			side: side === 1 ? -1 : 1,
			settling: false,
		})
		settleSwipe(column)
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
	const carry = (
		column: Column | undefined,
		delta: number,
		width: number,
	): void => {
		const count = column?.names.length ?? 0
		if (column === undefined || count < 2 || width <= 0) return
		if (coast.has(column)) {
			coastOn(column)
			return
		}
		if (settling.has(column)) return
		clearTimeout(letGo.get(column))
		closeHint()
		const carried = getState(column.swipe).offset + delta
		const offset = Math.max(-width, Math.min(width, carried))
		const side = offset < 0 ? -1 : 1
		setState(column.swipe, {
			offset,
			ghost: (getState(column.turned).view + side + count) % count,
			side,
			settling: false,
		})
		if (Math.abs(offset) >= width * TURN_AT) {
			turnSwipe(column, width)
			return
		}
		letGo.set(
			column,
			setTimeout(() => {
				const far = Math.abs(getState(column.swipe).offset)
				if (far >= width * TURN_WHEN_LET_GO) turnSwipe(column, width)
				else settleSwipe(column)
			}, LET_GO),
		)
	}

	const setZoom = (zoom: DeskView[`zoom`], space?: number): void => {
		// One place is all there is to see of a desk that has only one.
		if (zoom === `out` && places.length < 2) return
		closeHint()
		setState(looking, (view) => {
			const next = space ?? view.space
			return view.zoom === zoom && view.space === next
				? view
				: { ...view, zoom, space: next }
		})
	}
	const toggleZoom = (): void => {
		setZoom(getState(looking).zoom === `in` ? `out` : `in`)
	}
	const resetColumns = (): void => {
		const { space } = getState(looking)
		setState(spaceOf(space), (now) => ({
			...now,
			weights: places[space]?.columns.map(({ weight }) => weight ?? 1) ?? [],
		}))
	}

	/**
	 * Say what was done, where it was done: on the row under the cursor, which
	 * is the row itself, or the one that has taken a deleted row's place.
	 */
	const say = (text: string): void => {
		const anchor = cursorRowId() ?? ``
		setState(note, (now) => ({ anchor, text, serial: now.serial + 1 }))
	}

	/** Remember where the reader is, to put them back there. */
	const bookmark = (column: Column | undefined): Bookmark | undefined =>
		column && {
			records: column.records,
			cursor: getState(column.records.cursor),
			picked: getState(column.records.picked),
		}
	/**
	 * Take a deed back, or do it again: every list it changed, and the reader
	 * where they were. atom.io's timelines are not used for this because a
	 * timeline puts back what a list was, and a desk's lists are the app's own:
	 * what has come in since, which nobody here did, has to stay (`reapply`).
	 */
	const travelTransaction = transaction<
		(deed: Deed, way: `redo` | `undo`) => void
	>({
		key: `${named}Travel`,
		do: ({ set }, { changes, was, is }, way) => {
			for (const { rows, before, after } of changes)
				set(rows, (now) =>
					way === `undo`
						? reapply(now, after, before)
						: reapply(now, before, after),
				)
			const to = way === `undo` ? was : is
			if (to === undefined) return
			set(to.records.cursor, { ...to.cursor })
			set(to.records.picked, [...to.picked])
		},
	})
	/**
	 * Do something, and see what it changed in the lists that are on the desk,
	 * so that it can be undone.
	 */
	const track = <T>(act: () => T): T => {
		const column = here()
		const was = bookmark(column)
		const before = written.map((rows) => getState(rows))
		const shown = column && getState(column.shown)
		const result = act()
		const changes = written.flatMap((rows, index) => {
			const after = getState(rows)
			return after === before[index]
				? []
				: [{ rows, before: [...(before[index] ?? [])], after: [...after] }]
		})
		if (changes.length === 0) return result
		if (column !== undefined && shown !== undefined) {
			column.records.closeUp(shown)
			// What is no longer there is no longer selected.
			const left = new Set(
				column.lists.flatMap(({ rows }) => getState(rows).map(({ id }) => id)),
			)
			setState(column.records.picked, (ids) =>
				ids.every((id) => left.has(id))
					? ids
					: ids.filter((id) => left.has(id)),
			)
		}
		past.push({ changes, was, is: bookmark(column) })
		if (past.length > REMEMBERED) past.shift()
		undone.length = 0
		return result
	}
	/** Do something to the rows that are selected here, or to the cursor's. */
	const actOn = (command: RowCommand): void => {
		const column = here()
		const cursor = cursorOf(column)
		const list = column?.lists[getState(column.turned).view]
		if (column === undefined || cursor === undefined || list === undefined)
			return
		// Never to one that is selected and cannot be seen in this view.
		const picked = new Set(getState(column.records.picked))
		const seen = getState(column.shown).filter(({ id }) => picked.has(id))
		const ids = new Set(seen.length > 0 ? seen.map(({ id }) => id) : [cursor])
		const rows = getState(list.rows).filter(({ id }) => ids.has(id))
		const done = track(() => command.act(rows, store))
		closeHint()
		if (done !== undefined)
			say(rows.length > 1 ? `${done} ${rows.length} rows` : done)
	}
	const undo = (): void => {
		const deed = past.pop()
		closeHint()
		if (deed !== undefined) {
			undone.push(deed)
			runTransaction(travelTransaction)(deed, `undo`)
		}
		say(deed === undefined ? `nothing to undo` : `undone`)
	}
	const redo = (): void => {
		const deed = undone.pop()
		closeHint()
		if (deed !== undefined) {
			past.push(deed)
			runTransaction(travelTransaction)(deed, `redo`)
		}
		say(deed === undefined ? `nothing to redo` : `redone`)
	}

	/** Let go of whatever is selected, but in one column. */
	const letGoOf = (but?: Column): void => {
		for (const column of columns.flat())
			if (column !== but && getState(column.records.picked).length > 0)
				column.records.letGo()
	}
	/** A click on a row: alone, with Ctrl or Command, or with Shift. */
	const clickRow = (id: string, mode: `only` | `range` | `toggle`): void => {
		const column = here()
		if (column === undefined) return
		letGoOf(column)
		if (mode === `toggle`) {
			column.records.pick(id)
			return
		}
		const rows = getState(column.shown)
		setState(column.records.picked, (picked) => {
			if (mode === `only`)
				return picked.length === 1 && picked[0] === id ? [] : [id]
			const last = rows.findIndex((row) => row.id === picked.at(-1))
			const from = last === -1 ? getState(column.at) : last
			const to = rows.findIndex((row) => row.id === id)
			const span = rows.slice(Math.min(from, to), Math.max(from, to) + 1)
			return [...new Set([...picked, ...span.map((row) => row.id)])]
		})
	}
	const select: BarCommand = {
		id: `select`,
		label: `select`,
		group: `row`,
		role: `pick`,
		run: () => {
			const column = here()
			const cursor = cursorOf(column)
			if (cursor !== undefined) clickRow(cursor, `toggle`)
		},
	}

	/**
	 * What can be done to a list's rows, in the order its hints are laid out:
	 * what every application does, select among it, and then what only this one
	 * does. One set for each list of commands the app gave.
	 */
	const given = [
		...new Set(
			columns.flat().flatMap(({ lists }) => lists.map((list) => list.commands)),
		),
	]
	const sets = given.map((commands) => {
		const bound = commands.map(({ act, ...command }): BarCommand => ({
			group: `row`,
			...command,
			run: () => actOn({ ...command, act }),
		}))
		return [
			...bound.filter(({ role }) => role !== undefined),
			select,
			...bound.filter(({ role }) => role === undefined),
		]
	})
	/**
	 * Undo and redo are about the whole desk, not about the row the cursor is
	 * on, so they are not hung off it: their keys are along the bottom.
	 */
	const always: BarCommand[] = [
		{
			id: `undo`,
			label: `undo`,
			group: `desk`,
			role: `undo`,
			icon: `undo`,
			run: undo,
		},
		{
			id: `redo`,
			label: `redo`,
			group: `desk`,
			role: `redo`,
			icon: `redo`,
			run: redo,
		},
		{
			id: `view-before`,
			label: `view before`,
			title: `turn to the view before`,
			group: `view`,
			role: `before`,
			run: () => turn(-1),
		},
		{
			id: `view-next`,
			label: `next view`,
			title: `turn to the next view`,
			group: `view`,
			role: `after`,
			run: () => turn(1),
		},
		{
			id: `zoom`,
			label: `zoom`,
			title: `zoom out or in`,
			group: `desk`,
			icon: `overview`,
			keys: [`space`],
			run: toggleZoom,
		},
		{
			id: `hints`,
			label: `hints`,
			title: `show or hide hints`,
			group: `desk`,
			keys: [`?`],
			run: toggleHints,
		},
		...(config.commands ?? []).map((command) => ({
			...command,
			run: () => track(command.run),
		})),
		...places.map((place, index) => ({
			id: `go:${place.name}`,
			label: place.name,
			title: `go to ${place.name}`,
			group: `place`,
			keys: index < 9 ? [String(index + 1)] : [],
			run: () => {
				setZoom(`in`, index)
			},
		})),
		{
			id: `reset`,
			label: `reset columns`,
			title: `reset the columns`,
			group: `place`,
			run: resetColumns,
		},
	]
	/** Those that only change what is looked at, which can be done from far away. */
	const looks = new Set(
		always.filter(
			({ id }) => id === `zoom` || id === `hints` || id.startsWith(`go:`),
		),
	)
	const wrong = new Set(
		sets.flatMap((set) => checkCommands([...set, ...always])),
	)
	if (wrong.size > 0) throw new Error(`${key}: ${[...wrong].join(`; `)}`)

	/** Where the cursor is, in words, and which of `sets` is for the rows there. */
	const place = selector<{
		space: string
		view: string
		position: string
		set: number
		/** How many rows are selected in the cursor's column. */
		selected: number
	}>({
		key: `${named}Place`,
		get: ({ get }) => {
			const { zoom, space } = get(looking)
			const name = places[space]?.name ?? ``
			const column = columns[space]?.[get(spaceOf(space)).column]
			if (column === undefined)
				return { space: name, view: ``, position: ``, set: 0, selected: 0 }
			const { view } = get(column.turned)
			const rows = get(column.shown)
			const picked = get(column.records.picked)
			const commands = column.lists[view]?.commands
			const far = zoom === `out`
			return {
				space: name,
				view: far ? `all places` : (column.names[view] ?? ``),
				position: far
					? ``
					: rows.length === 0
						? `empty`
						: `${get(column.at) + 1} of ${rows.length}`,
				set: commands === undefined ? 0 : given.indexOf(commands),
				selected: rows.filter(({ id }) => picked.includes(id)).length,
			}
		},
	})

	return {
		key,
		places,
		across,
		down,
		looking,
		hints,
		hint,
		note,
		place,
		spaces,
		columns,
		/** What can be done to the rows the cursor is among: `place`'s `set`. */
		rowCommands: (set: number): readonly BarCommand[] => sets[set] ?? [],
		/**
		 * Everything that can be done there. From `far` away there is no row to
		 * act on, so all that can be done is to look somewhere.
		 */
		commands: (set: number, far: boolean): BarCommand[] => {
			const all = [...(sets[set] ?? []), ...always]
			return far
				? all.map((command) =>
						looks.has(command) ? command : { ...command, off: `zoom in first` },
					)
				: all
		},
		noteInput,
		closeHint,
		askHint,
		toggleHints,
		goToSpace,
		panSpace,
		moveCursor,
		pointAt,
		turn,
		turnTo,
		carry,
		setZoom,
		toggleZoom,
		clickRow,
		undo,
		redo,
		/** Let go of what is selected. Returns whether there was anything. */
		letGo: (): boolean => {
			const any = columns
				.flat()
				.some(({ records }) => getState(records.picked).length > 0)
			if (any) letGoOf()
			return any
		},
		/**
		 * Put the reader back where they began, zoomed in or out, with nothing
		 * selected and nothing to undo. The records are the app's, and are left.
		 */
		reset: (zoom: DeskView[`zoom`] = `in`): void => {
			past.length = 0
			undone.length = 0
			for (const timers of [letGo, coast]) {
				for (const timer of timers.values()) clearTimeout(timer)
				timers.clear()
			}
			settling.clear()
			for (const token of [hint, hints, note, ...spaces]) resetState(token)
			for (const { turned, swipe, records } of columns.flat()) {
				resetState(turned)
				resetState(swipe)
				records.reset()
			}
			setState(looking, { zoom, space: 0, input: `pointer` })
		},
	}
}
