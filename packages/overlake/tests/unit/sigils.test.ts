import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
	SIGIL_FAMILIES,
	sigilPath,
	sigilPattern,
	sigilSeed,
} from "../../src/sigils.ts"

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
	void test(`arrive from nothing to the whole sign`, () => {
		const options = { seed: 4, cells: 13 }
		const on = (arrived: number) =>
			sigilPattern({ ...options, arrived })
				.cells.flat()
				.filter(Boolean).length
		assert.equal(on(0), 0)
		assert.ok(on(0.5) > 0 && on(0.5) < on(1))
		assert.deepEqual(
			sigilPattern({ ...options, arrived: 1 }),
			sigilPattern(options),
		)
	})
	void test(`a name is always the same sign, and names seldom share one`, () => {
		const names = Array.from({ length: 1500 }, (_, i) => `document ${i}`)
		const sign = (name: string) =>
			sigilPath({ seed: sigilSeed(name), cells: 15, ink: 0.3 }, 15)
		assert.equal(sign(`Wren Okafor`), sign(`Wren Okafor`))
		const shared = names.length - new Set(names.map(sign)).size
		assert.ok(shared <= 15, `${shared} of ${names.length} are shared`)
	})
})
