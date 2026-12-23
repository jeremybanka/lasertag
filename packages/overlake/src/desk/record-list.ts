import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useDisposal, useGetter } from "@atom.io/spa"
import type {
	ReadableToken,
	RegularAtomFamilyToken,
	WriterToolkit,
} from "atom.io"

import type { BarCommand } from "./command-keys.ts"
import type { DeskStore } from "./desk-store.ts"
import { ATOM_IO } from "./desk-store.ts"
import { spokenCount } from "./say.ts"

/**
 * The cursor's record, by id, and what moved it there: a list brings one the
 * keys moved to into view, and leaves the pointer's alone.
 */
export type Cursor = { id: string | undefined; by: `keys` | `pointer` }

/** A yes or no that each record has, and the records some row has asked it of. */
type RowFlag = {
	atoms: RegularAtomFamilyToken<boolean, string>
	asked: ReadonlySet<string>
}

/** A list of records and what is being done in it: see `recordList`. */
export type RecordList<Row extends { id: string } = { id: string }> =
	ReturnType<typeof recordList<Row>>

/**
 * The state every list of records has, whatever they are and however they
 * are drawn: a cursor, the record that is open beside the list, and those
 * that are picked. The records are the application's own, in an atom, and what
 * is in view is a selector of it.
 *
 * ```ts
 * export const issueList = recordList<Issue>({
 * 	key: `dispatch`,
 * 	one: `issue`,
 * 	records: issuesAtom,
 * 	shown: shownIssuesSelector,
 * 	narrowedBy: [issueViews, issueFind],
 * })
 * ```
 *
 * What is open follows the cursor when the keys move it, as a reading pane
 * does. `useRecords` reads it in a component and has the commands for it,
 * `useRow` is for its rows, and `useRowEvents` does what a pointer and a finger
 * do. `LedgerTable` draws one in columns, with all of that seen to.
 *
 * Opening a record, moving the cursor by the keys and starting over are
 * transactions, so that whoever watches sees each of them once and whole. An
 * operation of the application's own runs them as part of itself:
 * `run(letters.putTransaction)(next)`.
 */
export function recordList<Row extends { id: string }>(config: {
	key: string
	/** What one of them is called: `letter`. */
	one?: string
	/** What they are in, as the commands say it: `back to the box`. */
	place?: string
	/** All of them. If it is not said, they are those in view. */
	records?: ReadableToken<Row[]>
	/** Those in view, in the order the cursor goes through them. */
	shown: ReadableToken<Row[]>
	/** What narrows them. When it does, the cursor stays on one in view. */
	narrowedBy?: readonly { onChange: (then: () => void) => void }[]
	/** Whether several can be picked, to do something to all of them. */
	picks?: boolean
	/** One was opened, or what was open was closed: part of the same change. */
	onOpen?: (tools: WriterToolkit, id: string | undefined) => void
	/** The store they are in, if it is not atom.io's own. */
	store?: DeskStore | undefined
}) {
	const {
		key,
		one = `record`,
		place = `list`,
		records = config.shown,
		shown,
		picks = false,
		store = ATOM_IO,
	} = config
	const { getState, setState, runTransaction } = store
	const cursor = store.atom<Cursor>({
		key: `${key}Cursor`,
		default: { id: undefined, by: `keys` },
		effects: [
			({ onSet }) => {
				onSet(({ oldValue, newValue }) => {
					move(isCursor, oldValue?.id, newValue.id)
				})
			},
		],
	})
	const opened = store.atom<string | undefined>({
		key: `${key}Open`,
		default: undefined,
		effects: [
			({ onSet }) => {
				onSet(({ oldValue, newValue }) => {
					move(isOpen, oldValue, newValue)
				})
			},
		],
	})
	const picked = store.atom<string[]>({
		key: `${key}Picked`,
		default: [],
		effects: [
			({ onSet }) => {
				onSet(({ oldValue = [], newValue }) => {
					const now = new Set(newValue)
					for (const id of oldValue) if (!now.has(id)) tell(isPicked, id, false)
					for (const id of now) tell(isPicked, id, true)
				})
			},
		],
	})
	/** How many rows each record has: `useRow` counts them. */
	const rows = new Map<string, number>()
	/**
	 * The same three, as each record has them: for its row to read, by
	 * `useRow`, and nothing else. They follow the three above, whoever sets
	 * those, so a move of the cursor is news to two rows and not to the list.
	 *
	 * They could be worked out from the three by a selector family, and then
	 * every row that is drawn would be told of every move: atom.io tells the
	 * readers of a selector that it was worked out again, whether or not it
	 * came to something else.
	 */
	const flagAtoms = (name: string, isNow: (id: string) => boolean): RowFlag => {
		const asked = new Set<string>()
		const atoms = store.atomFamily<boolean, string>({
			key: `${key}${name}`,
			default: isNow,
			effects: (id) => [
				() => {
					asked.add(id)
					return () => {
						asked.delete(id)
					}
				},
			],
		})
		return { atoms, asked }
	}
	const isCursor = flagAtoms(`IsCursor`, (id) => getState(cursor).id === id)
	const isOpen = flagAtoms(`IsOpen`, (id) => getState(opened) === id)
	const isPicked = flagAtoms(`IsPicked`, (id) => getState(picked).includes(id))
	/** Only a row that has asked is told; the others find out as they are drawn. */
	const tell = (flag: RowFlag, id: string, value: boolean): void => {
		if (flag.asked.has(id)) setState(flag.atoms, id, value)
	}
	const move = (
		flag: RowFlag,
		from: string | undefined,
		to: string | undefined,
	): void => {
		if (from === to) return
		if (from !== undefined) tell(flag, from, false)
		if (to !== undefined) tell(flag, to, true)
	}

	const openRecord = store.selector<Row | undefined>({
		key: `${key}OpenRecord`,
		get: ({ get }) => {
			const id = get(opened)
			return id === undefined
				? undefined
				: get(records).find((row) => row.id === id)
		},
	})

	type Opening = (tools: WriterToolkit, id: string | undefined) => void
	const openings = new Set<Opening>(config.onOpen && [config.onOpen])
	const openTransaction = store.transaction<(id: string | undefined) => void>({
		key: `${key}OpenOne`,
		do: (tools, id) => {
			tools.set(opened, id)
			for (const then of openings) then(tools, id)
		},
	})
	const putTransaction = store.transaction<(id: string | undefined) => void>({
		key: `${key}Put`,
		do: ({ get, set, run }, id) => {
			set(cursor, { id, by: `keys` })
			if (get(opened) !== undefined) run(openTransaction)(id)
		},
	})
	const resetTransaction = store.transaction<
		(first: string | undefined) => void
	>({
		key: `${key}Reset`,
		do: ({ set }, first) => {
			set(picked, [])
			set(opened, undefined)
			set(cursor, { id: first, by: `keys` })
		},
	})

	const open = (id: string | undefined): void => {
		runTransaction(openTransaction)(id)
	}
	/** Put the cursor on a record, as the keys do. */
	const put = (id: string | undefined): void => {
		runTransaction(putTransaction)(id)
	}
	const letGo = (): void => {
		setState(picked, [])
	}
	/** The cursor is on something in view: the first, if its own has gone. */
	const keep = (by: Cursor[`by`] = `keys`): void => {
		const rows = getState(shown)
		const { id } = getState(cursor)
		if (rows.some((row) => row.id === id)) return
		setState(cursor, { id: rows[0]?.id, by })
	}
	for (const each of config.narrowedBy ?? []) each.onChange(() => keep())
	return {
		one,
		place,
		picks,
		records,
		shown,
		cursor,
		/** Which is open, by id. */
		opened,
		/** The one that is open, though it may have been narrowed out of view. */
		openRecord,
		picked,
		isCursor,
		isOpen,
		isPicked,
		rows,
		openTransaction,
		putTransaction,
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
			const { id } = getState(cursor)
			if (rows.length === 0) return
			const at = rows.findIndex((row) => row.id === id)
			const next = Math.max(0, at) + by
			put(rows[Math.max(0, Math.min(rows.length - 1, next))]?.id)
		},
		keep,
		/** Hear of one opened or closed, as `onOpen` does: part of the change. */
		onOpen: (then: Opening): void => {
			openings.add(then)
		},
		/**
		 * The rows in view were `before` and have changed. If the cursor's has
		 * gone, as one that is done with does, the cursor is on the one that has
		 * taken its place: the next that is left, or the last. It is where the
		 * reader is looking already, so nothing is scrolled to it. If it was on
		 * none, as before the first records come, it is on the first.
		 */
		closeUp: (before: readonly { id: string }[]): void => {
			const { id } = getState(cursor)
			const left = new Set(getState(shown).map((row) => row.id))
			if (id !== undefined && left.has(id)) return
			const at = before.findIndex((row) => row.id === id)
			if (at === -1) {
				keep(`pointer`)
				return
			}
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
			runTransaction(resetTransaction)(getState(shown)[0]?.id)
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

/**
 * What a row needs to know of the list it is in, and no more: whether the
 * cursor is on it, and whether it is open or picked. A row that reads these is
 * drawn again when its own change, and not when another's do.
 */
export function useRow(
	list: RecordList,
	id: string,
): {
	isCursor: () => boolean
	isOpen: () => boolean
	isPicked: () => boolean
} {
	const dispose = useDisposal()
	const { rows, isCursor, isOpen, isPicked } = list
	// A record that changes places has two rows for a moment, so the last of
	// them to go puts its states away.
	rows.set(id, (rows.get(id) ?? 0) + 1)
	onCleanup(() => {
		const left = (rows.get(id) ?? 1) - 1
		if (left > 0) {
			rows.set(id, left)
			return
		}
		rows.delete(id)
		for (const { atoms, asked } of [isCursor, isOpen, isPicked])
			if (asked.has(id)) dispose(atoms, id)
	})
	return {
		isCursor: useGetter(isCursor.atoms, id),
		isOpen: useGetter(isOpen.atoms, id),
		isPicked: useGetter(isPicked.atoms, id),
	}
}

/**
 * Draws the rows of a list so that only those whose records have changed are
 * drawn again. A record that is the same object keeps its element, frozen,
 * and spa leaves the row of a frozen element as it is; what the row reads for
 * itself, as with `useRow`, still changes it.
 *
 * That is so while the change starts in the list. Drawn again from above, all
 * that is in a component is drawn again, frozen or not. So what holds a list
 * must not read, beside it, what changes as the list is gone through: which
 * record is open is for the component that shows that record to read.
 *
 * ```tsx
 * const draw = drawRows(SignalRow, (signal: Signal) => ({ signal }))
 * // …
 * {getShown().map(draw)}
 * ```
 */
export function drawRows<Row extends { id: string }, Props extends object>(
	Component: (props: Props) => SpaElement,
	propsOf: (row: Row) => Props,
): (row: Row) => SpaElement {
	const drawn = new WeakMap<Row, SpaElement>()
	return (row) => {
		const known = drawn.get(row)
		if (known !== undefined) return known
		// Not written as JSX, whose `key` makes props that cannot be frozen.
		const element: SpaElement = Object.freeze({
			type: Component as SpaElement[`type`],
			props: Object.freeze({ ...propsOf(row), key: row.id }),
		})
		drawn.set(row, element)
		return element
	}
}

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
	/** How many are in view, in words: `12 letters`. */
	said: () => string
	/** What to say where there are none in view, or nothing if there are. */
	empty: () => string | undefined
	/**
	 * The commands every list has: `next`, `previous`, `open` and `close`, and
	 * where records are picked, `select` and `let-go`.
	 */
	commands: () => BarCommand[]
} {
	const { one, place, picks } = list
	const getRecords = useGetter(list.records)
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
		said: () => spokenCount(getShown().length, one),
		empty: () =>
			getShown().length > 0
				? undefined
				: getRecords().length === 0
					? `No ${one}s yet.`
					: `Nothing matches. Take a filter off.`,
		commands: () => {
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
						] satisfies BarCommand[])
					: []),
			]
		},
	}
}
