import type { WritableToken, WriterToolkit } from "atom.io"

import type { BarCommand } from "./command-keys.ts"
import { reapply } from "./desk-list.ts"
import type { DeskStore } from "./desk-store.ts"
import { ATOM_IO } from "./desk-store.ts"

type Rows = readonly { id: string }[]
/** One thing that was done: what it changed, and what is said of it. */
type Deed = {
	said: string
	changes: readonly { at: number; before: Rows; after: Rows }[]
}
/** What was done, latest last, and what was taken back until something new is. */
type Deeds = {
	past: readonly Deed[]
	undone: readonly Deed[]
	/** What was last done, or taken back. */
	note: string | undefined
}

const NOTHING: Deeds = { past: [], undone: [], note: undefined }
/** How many things can be undone. */
const REMEMBERED = 50

/** What was done, to be undone: see `deedLog`. */
export type DeedLog = ReturnType<typeof deedLog>

/**
 * What a person has done to some records, so that it can be taken back. Give
 * it to the frame, as `deeds`: the frame has `undo` and `redo`, names undo on
 * the bar while there is something to take back, and says there what was done.
 *
 * ```ts
 * const deeds = deedLog({ key: `yard`, group: `book`, of: [ordersAtom] })
 *
 * const shipTransaction = transaction<(id: string) => void>({
 * 	key: `ship`,
 * 	do: (tools, id) => {
 * 		deeds.done(tools, `order ${id} shipped`, () => {
 * 			tools.set(ordersAtom, (orders) => orders.map(...))
 * 		})
 * 	},
 * })
 * ```
 *
 * Only what is changed inside `done` can be undone, so what the application
 * does by itself is not. Undoing puts back the records that were changed, and
 * no others: one that has arrived since stays. A record that is changed has to
 * be a new object, and the rest the same ones.
 */
export function deedLog(config: {
	key: string
	/** What the commands are about, for the palette. */
	group: string
	/** The atoms the records are in. */
	of: readonly WritableToken<any[]>[]
	/** The store they are in, if it is not atom.io's own. */
	store?: DeskStore | undefined
}) {
	const { key, group, of } = config
	const { atom, resetState, runTransaction, transaction } =
		config.store ?? ATOM_IO
	const state = atom<Deeds>({ key: `${key}Deeds`, default: NOTHING })

	/** Do something to the records, as part of a transaction, and say it. */
	const done = (
		{ get, set }: WriterToolkit,
		said: string,
		act: () => void,
	): void => {
		const were = of.map((rows): Rows => get(rows))
		act()
		const changes = were.flatMap((before, at) => {
			const after: Rows = get(of[at]!)
			const same =
				before.length === after.length &&
				before.every((row, index) => row === after[index])
			return same ? [] : [{ at, before, after }]
		})
		set(state, ({ past, undone }) =>
			changes.length === 0
				? { past, undone, note: undefined }
				: {
						past: [...past, { said, changes }].slice(-REMEMBERED),
						undone: [],
						note: said,
					},
		)
	}

	const undoTransaction = transaction<() => void>({
		key: `${key}Undo`,
		do: ({ get, set }) => {
			const { past, undone } = get(state)
			const deed = past.at(-1)
			if (deed === undefined) return
			for (const { at, before, after } of deed.changes)
				set(of[at]!, (now) => reapply(now, after, before))
			set(state, {
				past: past.slice(0, -1),
				undone: [...undone, deed],
				note: `${deed.said}, undone`,
			})
		},
	})
	const redoTransaction = transaction<() => void>({
		key: `${key}Redo`,
		do: ({ get, set }) => {
			const { past, undone } = get(state)
			const deed = undone.at(-1)
			if (deed === undefined) return
			for (const { at, before, after } of deed.changes)
				set(of[at]!, (now) => reapply(now, before, after))
			set(state, {
				past: [...past, deed],
				undone: undone.slice(0, -1),
				note: `${deed.said}, again`,
			})
		},
	})
	const undo = (): void => {
		runTransaction(undoTransaction)()
	}
	const redo = (): void => {
		runTransaction(redoTransaction)()
	}

	return {
		state,
		done,
		undo,
		redo,
		/** The two commands every log has. */
		commands: ({ past, undone }: Deeds): BarCommand[] => [
			{
				id: `undo`,
				label: `undo`,
				group,
				role: `undo`,
				icon: `undo`,
				words: [`back`, `revert`],
				off: past.length === 0 && `nothing has been done`,
				run: undo,
			},
			{
				id: `redo`,
				label: `redo`,
				title: `do it again`,
				group,
				role: `redo`,
				icon: `redo`,
				words: [`again`],
				off: undone.length === 0 && `nothing was undone`,
				run: redo,
			},
		],
		/** Nothing done, and nothing to take back. */
		reset: (): void => {
			resetState(state)
		},
	}
}
