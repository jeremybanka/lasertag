import type { Children, SpaElement } from "@atom.io/spa"

import css from "./Ledger.module.css"
import type { RecordList } from "../../../src/desk/record-list.ts"
import { drawRows, useRecords, useRow } from "../../../src/desk/record-list.ts"
import { rowWindow } from "../../../src/desk/row-window.ts"
import { rowEvents } from "./row-events.ts"

/** How a cell's figure reads: softer, stronger, or in a warning color. */
type Tone = `error` | `soft` | `strong` | `warn`

/** One column of a ledger. */
export type LedgerColumn<Row> = {
	name: string
	/** Its width in the grid: `8ch`, `minmax(0, 1fr)`, `max-content`. */
	width: string
	/** Figures line up on the right. */
	align?: `end` | `start`
	/** Leave it out where the ledger has under 30rem of room. */
	wide?: boolean
	cell: (row: Row) => Children
	tone?: (row: Row) => Tone | undefined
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
 * (`rowEvents`). Its records are picked only if it `picks`. Only the rows
 * near what is in view are drawn (`rowWindow`), so a ledger of thousands
 * costs what one of sixty does; its columns are then of set widths, not
 * `max-content`, which would change as other rows are drawn.
 *
 * Where it has under 30rem of room, its `wide` columns give way.
 */
export function Ledger<Row extends { id: string }>(props: {
	label: string
	/**
	 * Make them once, beside the component's other constants, and not where
	 * they are given: every cell of every row reads them.
	 */
	columns: LedgerColumn<Row>[]
	/** Its records, where they are only to be read. */
	rows?: readonly Row[]
	/** Its records, where there is something to do with them. */
	list?: RecordList<Row>
	/** Whether the list's records can be picked. */
	picks?: boolean
	empty?: string
}): SpaElement {
	const list = props.list && useRecords(props.list)
	const view = list && rowWindow(list.getShown)
	const events =
		props.list &&
		rowEvents(props.list, {
			picks: props.picks ?? false,
			...(view && { reveal: view.reveal }),
		})
	const rows = (): readonly Row[] => list?.getShown() ?? props.rows ?? []
	const drawn = (): readonly Row[] => view?.drawn() ?? rows()
	/** The cursor's row, while it is one of those that are drawn. */
	const cursor = (): string | undefined => {
		const id = list?.getCursor().id
		return drawn().some((row) => row.id === id) ? id : undefined
	}
	const template = (): string =>
		props.columns.map((column) => column.width).join(` `)
	const narrow = (): string =>
		props.columns
			.filter((column) => column.wide !== true)
			.map((column) => column.width)
			.join(` `)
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
				aria-multiselectable={props.picks ? `true` : undefined}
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
				<p>{props.empty ?? `Nothing matches. Take a filter off.`}</p>
			) : null}
		</ledger-table>
	)
}
