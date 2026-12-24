import type { ReadableToken, WritableToken } from "atom.io"

import type { BarCommand } from "./command-keys.ts"
import type { DeskStore } from "./desk-store.ts"

/** A record as a desk shows it: one line of a timetable. */
export type DeskLine = {
	/** A figure or a date, before the name. */
	lead?: string
	/** What it is called. */
	primary: string
	secondary?: string
	/** A figure at the end. */
	tail?: string
	/** Marked with a small square of the accent. */
	flagged?: boolean
	/** Set heavier than the others. */
	unread?: boolean
	/** Whether `primary` is someone, who then has a seal beside the name. */
	someone?: boolean
	/** What their sigil is drawn from, if it is not `primary`. */
	alias?: string | undefined
}

/** A line, and which record it is of. */
export type DeskRowLine = DeskLine & { id: string }

/** Something that can be done to the records of a list. */
export type RowCommand<Row extends { id: string } = { id: string }> = Omit<
	BarCommand,
	`off` | `on` | `run`
> & {
	/**
	 * Do it to these: those that are selected, or else the cursor's. What it
	 * returns is said on the row: `deleted`. Whatever it changes in a list on
	 * the desk can be undone, with nothing more to write.
	 *
	 * `store` is the one the desk is in, for a command that may be on a desk
	 * in any. Where there is only atom.io's own, `setState` is the same.
	 */
	act(
		rows: readonly Row[],
		store: Pick<DeskStore, `getState` | `setState`>,
	): string | undefined
}

/** Records for a column to show: see `deskList`. */
export type DeskList<Row extends { id: string } = { id: string }> = {
	rows: ReadableToken<Row[]>
	commands: readonly RowCommand<Row>[]
	/** The lines to show for these records. */
	linesOf(rows: readonly Row[]): DeskRowLine[]
	/** The same list, showing only some of it: `inbox.only((it) => it.unread)`. */
	only(test: (row: Row) => boolean): DeskList<Row>
}

/**
 * Records of the app's own, for a desk to show. The app keeps them, in an
 * atom of its own; the desk is told how to write one as a line, and what
 * can be done to them.
 */
export function deskList<Row extends { id: string }>(config: {
	rows: ReadableToken<Row[]>
	line: (row: Row) => DeskLine
	commands?: readonly RowCommand<Row>[]
}): DeskList<Row> {
	const { rows, line, commands = [] } = config
	/** A record that has not changed keeps its line, and is not drawn again. */
	const lines = new WeakMap<Row, DeskRowLine>()
	const lineOf = (row: Row): DeskRowLine => {
		const known = lines.get(row)
		if (known !== undefined) return known
		const made = { ...line(row), id: row.id }
		lines.set(row, made)
		return made
	}
	const showing = (test?: (row: Row) => boolean): DeskList<Row> => ({
		rows,
		commands,
		linesOf: (all) => (test === undefined ? all : all.filter(test)).map(lineOf),
		only: (narrower) =>
			showing((row) => (test?.(row) ?? true) && narrower(row)),
	})
	return showing()
}

/** Delete records from the atom they are in: `x`. */
export function remove<Row extends { id: string }>(
	from: WritableToken<Row[]>,
): RowCommand<Row> {
	return {
		id: `delete`,
		label: `delete`,
		role: `remove`,
		act: (rows, { setState }) => {
			const ids = new Set(rows.map((row) => row.id))
			setState(from, (all) => all.filter((row) => !ids.has(row.id)) as Row[])
			return `deleted`
		},
	}
}

let copies = 0

/** Put a copy of each record after it: `c`. */
export function duplicate<Row extends { id: string }>(
	within: WritableToken<Row[]>,
): RowCommand<Row> {
	return {
		id: `duplicate`,
		label: `duplicate`,
		role: `copy`,
		act: (rows, { setState }) => {
			const ids = new Set(rows.map((row) => row.id))
			setState(
				within,
				(all) =>
					all.flatMap((row) =>
						ids.has(row.id)
							? [row, { ...row, id: `${row.id}+${++copies}` }]
							: [row],
					) as Row[],
			)
			return `duplicated`
		},
	}
}

/**
 * Turn something that is true or false of a record on, or off if it is on
 * for all of them. `said` is what is said of each: `[flagged, unflagged]`.
 */
export function mark<Row extends { id: string }>(
	within: WritableToken<Row[]>,
	{
		field,
		said,
		...command
	}: Omit<RowCommand<Row>, `act`> & {
		field: { [K in keyof Row]: Row[K] extends boolean ? K : never }[keyof Row]
		said: readonly [on: string, off: string]
	},
): RowCommand<Row> {
	return {
		...command,
		act: (rows, { setState }) => {
			const ids = new Set(rows.map((row) => row.id))
			const value = !rows.every((row) => row[field])
			setState(
				within,
				(all) =>
					all.map((row) =>
						ids.has(row.id) ? { ...row, [field]: value } : row,
					) as Row[],
			)
			return said[value ? 0 : 1]
		},
	}
}

/**
 * `now`, with the change that made `from` into `to` made to it: what that
 * change took out is out, what it put in is in where it was put, and what it
 * altered is altered. Whatever has happened to the list since is kept. Undo
 * is this with the change turned round.
 */
export function reapply<Row extends { id: string }>(
	now: readonly Row[],
	from: readonly Row[],
	to: readonly Row[],
): Row[] {
	const before = new Map(from.map((row) => [row.id, row]))
	const after = new Map(to.map((row) => [row.id, row]))
	const next = now
		.filter((row) => !before.has(row.id) || after.has(row.id))
		.map((row) => {
			const altered = after.get(row.id)
			return altered !== undefined && altered !== before.get(row.id)
				? altered
				: row
		})
	const placed = new Set(next.map((row) => row.id))
	to.forEach((row, index) => {
		if (before.has(row.id) || placed.has(row.id)) return
		// After the one it followed; if that has gone, before the next that is left.
		const previous = to[index - 1]?.id
		const behind = next.findIndex((each) => each.id === previous)
		const later = new Set(to.slice(index + 1).map((each) => each.id))
		const ahead = next.findIndex((each) => later.has(each.id))
		const at = behind !== -1 ? behind + 1 : ahead !== -1 ? ahead : next.length
		next.splice(at, 0, row)
		placed.add(row.id)
	})
	return next
}
