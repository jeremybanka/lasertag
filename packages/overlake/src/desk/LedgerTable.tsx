import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./LedgerTable.module.css"
import type { RecordList } from "./record-list.ts"
import { drawRows, useRecords, useRow } from "./record-list.ts"
import { rowWindow } from "./row-window.ts"
import { useRowEvents } from "./row-events.ts"

/** How a cell's figure reads: softer, stronger, in red, or in the yellow of a pest. */
type Tone = `error` | `soft` | `strong` | `pest`

/** One column of a ledger. */
export type LedgerColumn<Row> = {
	name: string
	/**
	 * Its width in the grid: `8ch`, `minmax(0, 1fr)`. The first has the inset of
	 * the frame as well.
	 */
	width: string
	/** Figures line up on the right. */
	align?: `end` | `start`
	/** Leave it out where the ledger has under 30rem of room. */
	wide?: boolean
	cell: (row: Row) => Children
	tone?: (row: Row) => Tone | undefined
}

/** The columns' widths, with room in the first for the inset before it. */
function widthsOf(columns: readonly { width: string }[]): string {
	const inset = (width: string): string =>
		`calc(${width === `0` ? `0px` : width} + var(--frame-inset, 0px))`
	const [first = ``, ...others] = columns.map(({ width }) => width)
	const flexible = /^minmax\(([^,]+),(.+)\)$/.exec(first)
	const room =
		flexible === null
			? /fr$|content$/.test(first)
				? first
				: inset(first)
			: `minmax(${inset(flexible[1]!)},${flexible[2]})`
	return [room, ...others].join(` `)
}

/**
 * Rows of records in columns, for the desk: Metro's table at a mouse's
 * density, as `DataTable` is at a finger's. No rules and no boxes; the
 * column names lowercase and soft, held at the top as it scrolls; figures
 * lined up on the right, in figures of one width.
 *
 * It is a table to read, of `rows`, or one to go through, of a `list`: then
 * what is in it, its cursor, and what is open and picked are a `recordList`'s,
 * and a pointer, a finger and the keys do there what they do in any list
 * (`useRowEvents`). Only the rows
 * near what is in view are drawn (`rowWindow`), so a ledger of thousands
 * costs what one of sixty does; its columns are then of set widths, not
 * `max-content`, which would change as other rows are drawn.
 *
 * A row with a cell whose `tone` is `error` or `pest` is faintly tinted with
 * the same color, and `error` wins.
 *
 * Where it has under 30rem of room, its `wide` columns give way.
 */
export function LedgerTable<Row extends { id: string }>(
	props: ForwardableProps<{
		label: string
		/**
		 * Make them once, beside the component's other constants, and not where
		 * they are given: every cell of every row reads them.
		 */
		columns: readonly LedgerColumn<Row>[]
		/** Its records, where they are only to be read. */
		rows?: readonly Row[]
		/** Its records, where there is something to do with them. */
		list?: RecordList<Row>
		/** What to say where there are none. */
		empty?: string
	}>,
): SpaElement {
	const list = props.list && useRecords(props.list)
	const view = list && rowWindow(list.getShown)
	const events =
		props.list && useRowEvents(props.list, view && { reveal: view.reveal })
	const rows = (): readonly Row[] => list?.getShown() ?? props.rows ?? []
	const drawn = (): readonly Row[] => view?.drawn() ?? rows()
	/** The cursor's row, while it is one of those that are drawn. */
	const cursor = (): string | undefined => {
		const id = list?.getCursor().id
		return drawn().some((row) => row.id === id) ? id : undefined
	}
	const template = (): string => widthsOf(props.columns)
	const narrow = (): string =>
		widthsOf(props.columns.filter((column) => column.wide !== true))
	/** A record has the danger or the pest that any of its cells has. */
	const tintOf = (row: Row): `danger` | `pest` | undefined => {
		const tones = props.columns.map((column) => column.tone?.(row))
		if (tones.includes(`error`)) return `danger`
		return tones.includes(`pest`) ? `pest` : undefined
	}
	/** One record. What it is shown as is its columns' to say. */
	const LedgerRow = (own: { row: Row }): SpaElement => {
		const state = props.list && useRow(props.list, own.row.id)
		return (
			<li
				id={`${props.label}-${own.row.id}`}
				role={state === undefined ? undefined : `option`}
				aria-selected={state?.isPicked()}
				aria-posinset={view?.placeOf(own.row.id)}
				aria-setsize={view && rows().length}
				data-id={own.row.id}
				data-tint={tintOf(own.row)}
				data-cursor={state?.isCursor() ? `` : undefined}
				data-open={state?.isOpen() ? `` : undefined}
			>
				{props.columns.map((column) => (
					<span
						key={column.name}
						data-align={column.align}
						data-wide={column.wide ? `` : undefined}
						data-tone={column.tone?.(own.row)}
					>
						{column.cell(own.row)}
					</span>
				))}
			</li>
		)
	}
	const draw = drawRows(LedgerRow, (row: Row) => ({ row }))
	return (
		<ledger-table
			class={css.class}
			style={{ "--columns": template(), "--narrow-columns": narrow() }}
		>
			<ol
				role={list === undefined ? undefined : `listbox`}
				aria-label={props.label}
				aria-multiselectable={props.list?.picks ? `true` : undefined}
				aria-activedescendant={
					cursor() === undefined ? undefined : `${props.label}-${cursor()}`
				}
				ref={(element) => {
					events?.attach(element)
					view?.attach(element)
				}}
				onScroll={() => {
					view?.onScroll()
				}}
				onPointerMove={(event) => {
					events?.onPointerMove(event)
				}}
				onClick={(event) => {
					events?.onClick(event)
				}}
			>
				<li role="presentation" aria-hidden="true">
					{props.columns.map((column) => (
						<span
							key={column.name}
							data-align={column.align}
							data-wide={column.wide ? `` : undefined}
						>
							{column.name}
						</span>
					))}
				</li>
				{view === undefined ? null : (
					<li
						role="presentation"
						data-gap=""
						style={{ height: view.before() }}
					/>
				)}
				{drawn().map(draw)}
				{view === undefined ? null : (
					<li
						role="presentation"
						data-gap=""
						style={{ height: view.after() }}
					/>
				)}
			</ol>
			{rows().length === 0 ? (
				<p>{props.empty ?? list?.empty() ?? `None.`}</p>
			) : null}
		</ledger-table>
	)
}
