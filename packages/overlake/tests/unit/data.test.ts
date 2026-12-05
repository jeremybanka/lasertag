import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
	nearestCategory,
	niceTicks,
	tickTexts,
} from "../../src/state/data-chart.ts"
import type { DataColumn } from "../../src/state/data-table.ts"
import { matchRows, nextSort, sortRows } from "../../src/state/data-table.ts"

type Row = { name: string; size: number }

const ROWS: Row[] = [
	{ name: `track 10`, size: 3 },
	{ name: `Track 2`, size: 1 },
	{ name: `alpha`, size: 3 },
	{ name: `beta`, size: 2 },
]

const COLUMNS: DataColumn<Row>[] = [
	{ key: `name`, header: `name`, text: (row) => row.name },
	{
		key: `size`,
		header: `size`,
		text: (row) => `${row.size} MB`,
		sortBy: (row) => row.size,
		align: `end`,
	},
]

const names = (rows: Row[]): string[] => rows.map((row) => row.name)

void describe(`data table`, () => {
	void test(`a header sorts up, then down, then up again`, () => {
		assert.deepEqual(nextSort(null, `name`), {
			column: `name`,
			descending: false,
		})
		assert.deepEqual(nextSort({ column: `name`, descending: false }, `name`), {
			column: `name`,
			descending: true,
		})
		assert.deepEqual(nextSort({ column: `name`, descending: true }, `size`), {
			column: `size`,
			descending: false,
		})
	})

	void test(`words sort as people read them, numbers within them by value`, () => {
		assert.deepEqual(
			names(sortRows(ROWS, COLUMNS, { column: `name`, descending: false })),
			[`alpha`, `beta`, `Track 2`, `track 10`],
		)
	})

	void test(`a column sorts by its own value, and ties keep their order`, () => {
		assert.deepEqual(
			names(sortRows(ROWS, COLUMNS, { column: `size`, descending: false })),
			[`Track 2`, `beta`, `track 10`, `alpha`],
		)
		assert.deepEqual(
			names(sortRows(ROWS, COLUMNS, { column: `size`, descending: true })),
			[`track 10`, `alpha`, `beta`, `Track 2`],
		)
		assert.deepEqual(names(sortRows(ROWS, COLUMNS, null)), names(ROWS))
	})

	void test(`a search keeps the rows that say every word in it`, () => {
		assert.deepEqual(names(matchRows(ROWS, COLUMNS, `TRACK`)), [
			`track 10`,
			`Track 2`,
		])
		assert.deepEqual(names(matchRows(ROWS, COLUMNS, `track 3 mb`)), [
			`track 10`,
		])
		assert.deepEqual(names(matchRows(ROWS, COLUMNS, `  `)), names(ROWS))
		assert.deepEqual(matchRows(ROWS, COLUMNS, `gamma`), [])
	})
})

void describe(`data chart`, () => {
	void test(`ticks are round and always take in zero`, () => {
		assert.deepEqual(niceTicks(820, 1630), [0, 500, 1000, 1500, 2000])
		assert.deepEqual(niceTicks(3, 34), [0, 10, 20, 30, 40])
		assert.deepEqual(niceTicks(-12, 30), [-20, 0, 20, 40])
		assert.deepEqual(niceTicks(0, 0), [0, 1])
		assert.deepEqual(niceTicks(0, 0.7), [0, 0.2, 0.4, 0.6, 0.8])
	})

	void test(`an axis that reaches 10,000 writes every tick compact`, () => {
		assert.deepEqual(tickTexts([0, 500, 1000, 1500, 2000]), [
			`0`,
			`500`,
			`1,000`,
			`1,500`,
			`2,000`,
		])
		assert.deepEqual(tickTexts([0, 20_000, 40_000, 60_000]), [
			`0`,
			`20K`,
			`40K`,
			`60K`,
		])
	})

	void test(`the pointer reads the category whose band it is over`, () => {
		assert.equal(nearestCategory(5, 40, 30, 12), 0)
		assert.equal(nearestCategory(40 + 30 * 4.5, 40, 30, 12), 4)
		assert.equal(nearestCategory(9999, 40, 30, 12), 11)
		assert.equal(nearestCategory(50, 40, 30, 0), 0)
	})
})
