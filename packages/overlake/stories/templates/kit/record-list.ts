import { useGetter } from "@atom.io/spa"
import type { ReadableToken } from "atom.io"
import { atom, getState, setState } from "atom.io"

import type { FrameCommand, FrameHint } from "./frame-state.ts"

/**
 * The cursor's record, by id, and what moved it there: a list brings one the
 * keys moved to into view, and leaves the pointer's alone.
 */
export type Cursor = { id: string | undefined; by: `keys` | `pointer` }

/** A list of records and what is being done in it: see `recordList`. */
export type RecordList<Row extends { id: string } = { id: string }> =
	ReturnType<typeof recordList<Row>>

/**
 * The state every list of records has, whatever they are and however they
 * are drawn: a cursor, the record that is open beside the list, and those
 * that are picked. What is in view is the template's, given as `shown`.
 *
 * What is open follows the cursor when the keys move it, as a reading pane
 * does. `useRecords` reads it in a component and has the commands for it, and
 * `rowEvents` does what a pointer and a finger do.
 */
export function recordList<Row extends { id: string }>(config: {
	key: string
	/** The records in view, in the order the cursor goes through them. */
	shown: ReadableToken<Row[]>
	/** One was opened, or what was open was closed. */
	onOpen?: (id: string | undefined) => void
}) {
	const { key, shown } = config
	const cursor = atom<Cursor>({
		key: `${key}Cursor`,
		default: { id: undefined, by: `keys` },
	})
	const opened = atom<string | undefined>({
		key: `${key}Open`,
		default: undefined,
	})
	const picked = atom<string[]>({ key: `${key}Picked`, default: [] })

	const open = (id: string | undefined): void => {
		setState(opened, id)
		config.onOpen?.(id)
	}
	/** Put the cursor on a record, as the keys do. */
	const put = (id: string | undefined): void => {
		setState(cursor, { id, by: `keys` })
		if (getState(opened) !== undefined) open(id)
	}
	const letGo = (): void => {
		setState(picked, [])
	}
	return {
		shown,
		cursor,
		opened,
		picked,
		open,
		put,
		letGo,
		/** The pointer is on a record. */
		point: (id: string): void => {
			if (getState(cursor).id !== id) setState(cursor, { id, by: `pointer` })
		},
		/** Move the cursor so many records on, or back. */
		step: (by: number): void => {
			const rows = getState(shown)
			if (rows.length === 0) return
			const at = rows.findIndex((row) => row.id === getState(cursor).id)
			const next = Math.max(0, at) + by
			put(rows[Math.max(0, Math.min(rows.length - 1, next))]?.id)
		},
		/** The cursor is on something in view: the first, if its own has gone. */
		keep: (): void => {
			const rows = getState(shown)
			if (rows.some((row) => row.id === getState(cursor).id)) return
			setState(cursor, { id: rows[0]?.id, by: `keys` })
		},
		/**
		 * The rows in view were `before` and have changed. If the cursor's has
		 * gone, as one that is done with does, the cursor is on the one that has
		 * taken its place: the next that is left, or the last. It is where the
		 * reader is looking already, so nothing is scrolled to it.
		 */
		closeUp: (before: readonly { id: string }[]): void => {
			const { id } = getState(cursor)
			const left = new Set(getState(shown).map((row) => row.id))
			if (id !== undefined && left.has(id)) return
			const at = before.findIndex((row) => row.id === id)
			if (at === -1) return
			const next =
				before.slice(at).find((row) => left.has(row.id)) ??
				before.slice(0, at).findLast((row) => left.has(row.id))
			setState(cursor, { id: next?.id, by: `pointer` })
		},
		/** Open a record, or close it if it is the one that is open. */
		toggle: (id: string): void => {
			open(getState(opened) === id ? undefined : id)
		},
		/** Pick a record, or let it go. */
		pick: (id: string): void => {
			setState(picked, (now) =>
				now.includes(id) ? now.filter((each) => each !== id) : [...now, id],
			)
		},
		/**
		 * What a command is done to: what is picked, or else the one that is
		 * open, or else the cursor's. The pointer can wander from what is open
		 * without anything being done to what it wanders over.
		 */
		acted: (): readonly string[] =>
			actedOf(getState(picked), getState(opened), getState(cursor).id),
		/** Nothing open or picked, and the cursor on the first. */
		reset: (): void => {
			letGo()
			setState(opened, undefined)
			setState(cursor, { id: getState(shown)[0]?.id, by: `keys` })
		},
	}
}

function actedOf(
	picked: readonly string[],
	opened: string | undefined,
	cursor: string | undefined,
): readonly string[] {
	if (picked.length > 0) return picked
	const id = opened ?? cursor
	return id === undefined ? [] : [id]
}

/** The hint for moving through a list: `w s move`. */
export const MOVE: FrameHint = { of: [`previous`, `next`], say: `move` }

/** A list of records as a component reads it, and the commands for it. */
export function useRecords<Row extends { id: string }>(
	list: RecordList<Row>,
): {
	getShown: () => readonly Row[]
	getCursor: () => Cursor
	getOpen: () => string | undefined
	getPicked: () => readonly string[]
	/**
	 * Whether commands are done to this record and no other. Only then may a
	 * button that is about this one name the key of a command.
	 */
	isActed: (id: string) => boolean
	/**
	 * The commands every list has: `next`, `previous`, `open` and `close`, and
	 * where records are picked, `select` and `let-go`.
	 */
	commands: (words: {
		/** What one of them is called: `letter`. */
		one: string
		/** What they are in: `box`. */
		place: string
		/** Whether they can be picked. */
		picks?: boolean
	}) => FrameCommand[]
} {
	const getShown = useGetter(list.shown)
	const getCursor = useGetter(list.cursor)
	const getOpen = useGetter(list.opened)
	const getPicked = useGetter(list.picked)
	return {
		getShown,
		getCursor,
		getOpen,
		getPicked,
		isActed: (id) => {
			const ids = actedOf(getPicked(), getOpen(), getCursor().id)
			return ids.length === 1 && ids[0] === id
		},
		commands: ({ one, place, picks = false }) => {
			const { id } = getCursor()
			const none = id === undefined && `there is no ${one} here`
			return [
				{
					id: `next`,
					label: `next ${one}`,
					group: place,
					role: `down`,
					run: () => list.step(1),
				},
				{
					id: `previous`,
					label: `${one} before`,
					group: place,
					role: `up`,
					run: () => list.step(-1),
				},
				{
					id: `open`,
					label: `open`,
					title: `open the ${one}`,
					group: one,
					keys: [`Enter`],
					off: none || (getOpen() === id && `it is open`),
					run: () => list.open(id),
				},
				{
					id: `close`,
					label: `close`,
					title: `back to the ${place}`,
					group: one,
					keys: [`Escape`],
					icon: `back`,
					off: getOpen() === undefined && `no ${one} is open`,
					run: () => list.open(undefined),
				},
				...(picks
					? ([
							{
								id: `select`,
								label: `select`,
								title: `select it`,
								group: one,
								role: `pick`,
								off: none,
								run: () => {
									if (id !== undefined) list.pick(id)
								},
							},
							{
								id: `let-go`,
								label: `let go`,
								group: one,
								keys: [`Escape`],
								icon: `close`,
								words: [`deselect`, `unselect`],
								off: getPicked().length === 0 && `nothing is selected`,
								run: list.letGo,
							},
						] satisfies FrameCommand[])
					: []),
			]
		},
	}
}
