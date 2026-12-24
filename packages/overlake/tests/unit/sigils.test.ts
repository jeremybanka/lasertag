import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
	SIGIL_FAMILIES,
	namedSigil,
	sigilPath,
	sigilPattern,
	sigilSeed,
} from "../../src/sigils.ts"

const PINNED = [
	`#....#....#`,
	`..#.....#..`,
	`.#.#####.#.`,
	`..#######..`,
	`..#######..`,
	`#.#######.#`,
	`..#######..`,
	`..#######..`,
	`.#.#####.#.`,
	`..#.....#..`,
	`#....#....#`,
]

void describe(`sigils`, () => {
	const every = SIGIL_FAMILIES.flatMap((family) =>
		[13, 27].flatMap((cells) =>
			Array.from({ length: 25 }, (_, seed) => ({ family, cells, seed })),
		),
	)
	void test(`are the same in every mirror, so none can be a pinwheel`, () => {
		for (const options of every) {
			const { cells } = sigilPattern(options)
			const end = cells.length - 1
			cells.forEach((row, j) => {
				row.forEach((cell, i) => {
					assert.equal(cell, cells[i]?.[j], JSON.stringify(options))
					assert.equal(cell, row[end - i], JSON.stringify(options))
				})
			})
		}
	})
	void test(`are neither bare nor clotted`, () => {
		for (const options of every) {
			const cells = sigilPattern(options).cells.flat()
			const solid = cells.filter(Boolean).length / cells.length
			assert.ok(solid > 0.2 && solid < 0.7, JSON.stringify(options))
		}
	})
	void test(`a name is always the same sign, and names seldom share one`, () => {
		const names = Array.from({ length: 1500 }, (_, i) => `document ${i}`)
		const sign = (name: string) => sigilPath(namedSigil(name), 11)
		assert.equal(sign(`Wren Okafor`), sign(`Wren Okafor`))
		const shared = names.length - new Set(names.map(sign)).size
		assert.ok(shared <= 60, `${shared} of ${names.length} are shared`)
	})
	void test(`a name keeps the sign it was first given`, () => {
		// People know these by sight. If this fails, everyone's sign has changed.
		const drawn = (name: string) =>
			sigilPattern(namedSigil(name)).cells.map((row) =>
				row.map((cell) => (cell ? `#` : `.`)).join(``),
			)
		assert.deepEqual(drawn(`Wren Okafor`), PINNED)
	})
})
