import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import { CheckBox } from "./CheckBox.tsx"
import css from "./DataTable.module.css"
import type { DataColumn } from "./state/data-table.ts"
import {
	dataTableAtoms,
	matchRows,
	nextSort,
	sortRows,
} from "./state/data-table.ts"
import { TextBox } from "./TextBox.tsx"

function rowsSaid(count: number): string {
	return count === 1 ? `1 row` : `${count} rows`
}

/**
 * Rows of records in columns, for when a list is not enough. Metro has no
 * table of its own, so this one is drawn in the language's terms: no rules
 * or boxes, the column headers in lowercase subtle type, the rows spaced as
 * far apart as a finger needs, and figures lined up on the right.
 *
 * A touch on a header sorts by that column, up and then down. `search` puts
 * a search box above the table, headed with its text, that narrows the rows
 * to those that say every word in it. `selectable` puts a check box at the
 * start of every row and one in the header for every row shown; checked rows
 * take the accent color. A line under the table counts the rows.
 *
 * The sort, the search and the checked rows are held in `dataTableAtoms`,
 * under `name` if the table has one.
 */
export function DataTable<Row>(
	props: ForwardableProps<{
		label: string
		columns: DataColumn<Row>[]
		rows: Row[]
		rowKey: (row: Row) => string
		name?: string
		search?: string
		selectable?: boolean
		empty?: string
		onSelect?: (keys: string[]) => void
	}>,
): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const getTable = useGetter(dataTableAtoms, key)
	const setTable = useSetter(dataTableAtoms, key)
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(dataTableAtoms, key)
		})
	}

	const shown = (): Row[] =>
		sortRows(
			matchRows(props.rows, props.columns, getTable().query),
			props.columns,
			getTable().sort,
		)
	const isChecked = (row: Row): boolean =>
		getTable().selected.includes(props.rowKey(row))
	const allChecked = (): boolean =>
		shown().length > 0 && shown().every(isChecked)
	const select = (keys: string[], on: boolean): void => {
		const before = getTable().selected
		const selected = on
			? [...before, ...keys.filter((each) => !before.includes(each))]
			: before.filter((each) => !keys.includes(each))
		setTable((table) => ({ ...table, selected }))
		props.onSelect?.(selected)
	}
	const count = (): string => {
		const total = props.rows.length
		const found = shown().length
		const said =
			getTable().query.trim() === ``
				? rowsSaid(total)
				: `${found} of ${rowsSaid(total)}`
		const checked = getTable().selected.length
		return checked === 0 ? said : `${said}, ${checked} selected`
	}
	const span = (): number => props.columns.length + (props.selectable ? 1 : 0)
	/** The longest thing each column ever says, so no filter moves a header. */
	const widest = (column: DataColumn<Row>): string =>
		props.rows.reduce((longest, row) => {
			const text = column.text(row)
			return text.length > longest.length ? text : longest
		}, ``)

	return (
		<data-table class={css.class}>
			{props.search === undefined ? null : (
				<table-search>
					<TextBox
						header={props.search}
						type="search"
						value={getTable().query}
						action={
							getTable().query === ``
								? undefined
								: {
										icon: `close`,
										label: `clear the search`,
										onClick: () => {
											setTable((table) => ({ ...table, query: `` }))
										},
									}
						}
						onInput={(query) => {
							setTable((table) => ({ ...table, query }))
						}}
					/>
				</table-search>
			)}
			<table-scroll>
				<table role="table" aria-label={props.label}>
					<thead role="rowgroup">
						<tr role="row">
							{props.selectable ? (
								<th role="columnheader" scope="col" data-select="">
									<CheckBox
										label="Select every row shown"
										checked={allChecked()}
										onChange={(on) => {
											select(shown().map(props.rowKey), on)
										}}
									/>
								</th>
							) : null}
							{props.columns.map((column) => (
								<th
									role="columnheader"
									key={column.key}
									scope="col"
									data-align={column.align ?? `start`}
									aria-sort={
										getTable().sort?.column === column.key
											? getTable().sort?.descending
												? `descending`
												: `ascending`
											: undefined
									}
								>
									<button
										type="button"
										data-content=""
										onClick={() => {
											setTable((table) => ({
												...table,
												sort: nextSort(table.sort, column.key),
											}))
										}}
									>
										{column.header}
										<svg viewBox="0 0 12 12" aria-hidden="true">
											<path d="M2 4.5l4 4 4-4" />
										</svg>
									</button>
								</th>
							))}
						</tr>
					</thead>
					<tbody role="rowgroup">
						{shown().map((row) => (
							<tr
								role="row"
								key={props.rowKey(row)}
								aria-selected={props.selectable ? isChecked(row) : undefined}
							>
								{props.selectable ? (
									<td role="cell" data-select="">
										<CheckBox
											label={`Select ${props.columns[0]?.text(row) ?? `this row`}`}
											checked={isChecked(row)}
											onChange={(on) => {
												select([props.rowKey(row)], on)
											}}
										/>
									</td>
								) : null}
								{props.columns.map((column) => (
									<td
										role="cell"
										key={column.key}
										data-align={column.align ?? `start`}
									>
										{column.text(row)}
									</td>
								))}
							</tr>
						))}
						{shown().length === 0 ? (
							<tr role="row" data-empty="">
								<td role="cell" colSpan={span()}>
									{props.empty ?? `nothing matches`}
								</td>
							</tr>
						) : null}
					</tbody>
					<tfoot aria-hidden="true">
						<tr>
							{props.selectable ? <td /> : null}
							{props.columns.map((column) => (
								<td key={column.key}>{widest(column)}</td>
							))}
						</tr>
					</tfoot>
				</table>
			</table-scroll>
			<small aria-live="polite">{count()}</small>
		</data-table>
	)
}
