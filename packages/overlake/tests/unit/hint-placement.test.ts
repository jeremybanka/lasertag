import assert from "node:assert/strict"
import { describe, test } from "node:test"

import type { HintLayout } from "../../stories/desk/hint-placement.ts"
import { HINT_PLATE, placeHints } from "../../stories/desk/hint-placement.ts"

/** The arrow the system draws at the pointer. */
const ARROW = { width: 14, height: 20 }

function overlaps(layout: HintLayout): boolean {
	const size = HINT_PLATE[layout.form]
	return layout.plates.some((a, i) =>
		layout.plates.some(
			(b, j) =>
				j > i &&
				a.x < b.x + size.width &&
				b.x < a.x + size.width &&
				a.y < b.y + size.height &&
				b.y < a.y + size.height,
		),
	)
}

void describe(`placeHints`, () => {
	void test(`with room to spare, the hints are a written-out bow`, () => {
		const layout = placeHints(6, { right: 1000, below: 1000 })
		assert.equal(layout?.shape, `bow`)
		assert.equal(layout?.form, `full`)
		assert.equal(layout?.plates.length, 6)
	})

	void test(`the bow is never more than three hints deep`, () => {
		const deepest = HINT_PLATE.full.height * 3 + 4
		for (let count = 1; count <= 9; count++) {
			const layout = placeHints(count, { right: 2000, below: 2000 })
			assert.equal(layout?.shape, `bow`)
			assert.ok((layout?.height ?? Infinity) <= deepest, `${count} hints`)
		}
	})

	void test(`near an edge the shape changes before the words are dropped`, () => {
		// Too narrow for the bow, wide enough for a column of words.
		assert.deepEqual(
			[placeHints(6, { right: 150, below: 1000 })].map((layout) => [
				layout?.shape,
				layout?.form,
			]),
			[[`column`, `full`]],
		)
		// Too shallow for a column, so the hints lie down in a row.
		const shallow = placeHints(6, { right: 1000, below: 30 })
		assert.equal(shallow?.shape, `row`)
		assert.equal(shallow?.form, `full`)
		// Too narrow for words at all.
		assert.equal(placeHints(6, { right: 60, below: 1000 })?.form, `compact`)
	})

	void test(`in the last few pixels of a corner nothing fits`, () => {
		assert.equal(placeHints(6, { right: 20, below: 20 }), undefined)
		assert.equal(placeHints(0, { right: 1000, below: 1000 }), undefined)
	})

	void test(`no hint is ever above or to the left of the pointer, at any room`, () => {
		for (let count = 1; count <= 8; count++) {
			for (let right = 0; right <= 420; right += 7) {
				for (let below = 0; below <= 420; below += 7) {
					const layout = placeHints(count, { right, below })
					if (layout === undefined) continue
					const size = HINT_PLATE[layout.form]
					const where = `${count} hints with ${right} right and ${below} below`
					assert.equal(layout.plates.length, count, where)
					for (const plate of layout.plates) {
						assert.ok(
							plate.x >= 0 && plate.y >= 0,
							`${where}: behind the pointer`,
						)
						assert.ok(
							plate.x + size.width <= right && plate.y + size.height <= below,
							`${where}: past the edge`,
						)
						assert.ok(
							plate.x >= ARROW.width || plate.y >= ARROW.height,
							`${where}: under the arrow`,
						)
					}
					assert.ok(!overlaps(layout), `${where}: plates overlap`)
				}
			}
		}
	})
})
