import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { FAMILIES, sigilPattern } from "../../moodboard/sigils.ts"

void describe(`sigils`, () => {
	const every = FAMILIES.flatMap((family) =>
		[false, true].flatMap((turned) =>
			Array.from({ length: 25 }, (_, seed) => ({ family, turned, seed })),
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
			const solid =
				(cells.filter(Boolean).length / cells.length) * (options.turned ? 2 : 1)
			assert.ok(solid > 0.2 && solid < 0.7, JSON.stringify(options))
		}
	})
})
