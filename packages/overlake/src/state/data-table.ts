import { atomFamily } from "atom.io"

/** Which column a `DataTable` is sorted by, and which way. */
export type DataSort = { column: string; descending: boolean }

/**
 * A `DataTable`: how it is sorted, if at all; what its search box holds; and
 * the keys of the rows that are checked.
 */
export type DataTableState = {
	sort: DataSort | null
	query: string
	selected: string[]
}

/** State for each `DataTable`, keyed by the table's name or its own id. */
export const dataTableAtoms = atomFamily<DataTableState, string>({
	key: `overlakeDataTable`,
	default: { sort: null, query: ``, selected: [] },
})

/** A column of a `DataTable`. */
export type DataColumn<Row> = {
	key: string
	header: string
	/** What the cell says. */
	text: (row: Row) => string
	/** What the column sorts by, if not what the cells say. */
	sortBy?: (row: Row) => number | string
	/** `end` lines the cells up on the right, as figures should be. */
	align?: `start` | `end`
}

/**
 * The sort after a touch on `column`'s header: up the first time, then down,
 * then up again.
 */
export function nextSort(sort: DataSort | null, column: string): DataSort {
	if (sort?.column !== column) return { column, descending: false }
	return { column, descending: !sort.descending }
}

const COLLATOR = new Intl.Collator(undefined, {
	numeric: true,
	sensitivity: `base`,
})

/** The rows in the order `sort` asks for, or as they came without one. */
export function sortRows<Row>(
	rows: readonly Row[],
	columns: readonly DataColumn<Row>[],
	sort: DataSort | null,
): Row[] {
	const column = columns.find((each) => each.key === sort?.column)
	if (sort === null || column === undefined) return [...rows]
	const by = column.sortBy ?? column.text
	const sign = sort.descending ? -1 : 1
	return rows
		.map((row, index) => ({ row, index, value: by(row) }))
		.sort((a, b) => {
			const order =
				typeof a.value === `number` && typeof b.value === `number`
					? a.value - b.value
					: COLLATOR.compare(String(a.value), String(b.value))
			// Rows that tie keep the order they came in, either way.
			return order === 0 ? a.index - b.index : sign * order
		})
		.map(({ row }) => row)
}

/** The rows with `query` somewhere in what one of their cells says. */
export function matchRows<Row>(
	rows: readonly Row[],
	columns: readonly DataColumn<Row>[],
	query: string,
): Row[] {
	const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean)
	if (words.length === 0) return [...rows]
	return rows.filter((row) => {
		const said = columns
			.map((column) => column.text(row))
			.join(` `)
			.toLocaleLowerCase()
		return words.every((word) => said.includes(word))
	})
}
