import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
	PIXEL_ART,
	PIXEL_CELLS,
	PIXEL_ICON_NAMES,
	PIXEL_ICON_PATHS,
} from "../../src/pixels.ts"

void describe(`pixel icons`, () => {
	void test(`each is as many cells as it should be, and has a path`, () => {
		for (const name of PIXEL_ICON_NAMES) {
			assert.equal(PIXEL_ART[name].length, PIXEL_CELLS, name)
			for (const row of PIXEL_ART[name])
				assert.match(row, new RegExp(`^[.#]{${PIXEL_CELLS}}$`), name)
			assert.ok(PIXEL_ICON_PATHS[name].startsWith(`M`), name)
		}
	})

	void test(`none comes apart where its corners are rounded`, () => {
		for (const name of PIXEL_ICON_NAMES) {
			const on = (x: number, y: number): boolean =>
				PIXEL_ART[name][y]?.[x] === `#`
			for (let y = 0; y < PIXEL_CELLS; y++)
				for (let x = 0; x < PIXEL_CELLS; x++) {
					// Two cells that touch only at a corner are joined through neither.
					const apart =
						(on(x, y) && on(x + 1, y + 1) && !on(x + 1, y) && !on(x, y + 1)) ||
						(on(x + 1, y) && on(x, y + 1) && !on(x, y) && !on(x + 1, y + 1))
					assert.ok(!apart, `${name} at ${x}, ${y}`)
				}
		}
	})
})
