import type { Children, SpaElement } from "@atom.io/spa"
import { onCommit } from "@atom.io/spa"

import css from "./Ledger.module.css"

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
 * The cursor follows the pointer as it moves, and the keys, and the keys
 * bring it into view. A row that comes to lie under a still pointer, as
 * when the rows change, does not take the cursor. A press opens a row (`onOpen`); with Shift, Ctrl or Command it
 * selects it instead (`onSelect`), if the ledger selects at all.
 *
 * Where it has under 30rem of room, its `wide` columns give way.
 */
export function Ledger<Row>(props: {
	label: string
	columns: LedgerColumn<Row>[]
	rows: readonly Row[]
	rowKey: (row: Row) => string
	cursor: { id: string | undefined; by: `keys` | `pointer` }
	onCursor: (id: string) => void
	open?: string | undefined
	onOpen?: (id: string) => void
	selected?: readonly string[] | undefined
	onSelect?: (id: string) => void
	empty?: string
}): SpaElement {
	let list: HTMLElement | null = null
	onCommit(
		() => props.cursor,
		(cursor) => {
			if (cursor.by !== `keys` || cursor.id === undefined) return
			list
				?.querySelector(`[data-id="${CSS.escape(cursor.id)}"]`)
				?.scrollIntoView({ block: `nearest` })
		},
	)
	const idOf = (event: Event): string | undefined =>
		event.target instanceof Element
			? event.target.closest<HTMLElement>(`[data-id]`)?.dataset[`id`]
			: undefined
	const template = (): string =>
		props.columns.map((column) => column.width).join(` `)
	const narrow = (): string =>
		props.columns
			.filter((column) => column.wide !== true)
			.map((column) => column.width)
			.join(` `)
	return (
		<ledger-table
			class={css.class}
			style={{ "--columns": template(), "--narrow-columns": narrow() }}
		>
			<ol
				role="listbox"
				aria-label={props.label}
				aria-multiselectable={props.onSelect === undefined ? undefined : `true`}
				aria-activedescendant={
					props.cursor.id === undefined
						? undefined
						: `${props.label}-${props.cursor.id}`
				}
				ref={(element) => {
					list = element
				}}
				onPointerMove={(event) => {
					const id = idOf(event)
					if (id !== undefined && id !== props.cursor.id) props.onCursor(id)
				}}
				onClick={(event) => {
					const id = idOf(event)
					if (id === undefined) return
					if (
						props.onSelect !== undefined &&
						(event.shiftKey || event.metaKey || event.ctrlKey)
					) {
						props.onSelect(id)
						return
					}
					props.onOpen?.(id)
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
				{props.rows.map((row) => {
					const id = props.rowKey(row)
					return (
						<li
							key={id}
							id={`${props.label}-${id}`}
							role="option"
							aria-selected={props.selected?.includes(id) ?? false}
							data-id={id}
							data-cursor={props.cursor.id === id ? `` : undefined}
							data-open={props.open === id ? `` : undefined}
						>
							{props.columns.map((column) => (
								<span
									key={column.name}
									data-align={column.align}
									data-wide={column.wide ? `` : undefined}
									data-tone={column.tone?.(row)}
								>
									{column.cell(row)}
								</span>
							))}
						</li>
					)
				})}
			</ol>
			{props.rows.length === 0 ? (
				<p>{props.empty ?? `Nothing matches. Take a filter off.`}</p>
			) : null}
		</ledger-table>
	)
}
