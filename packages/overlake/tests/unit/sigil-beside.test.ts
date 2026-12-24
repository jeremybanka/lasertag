import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { sigilBeside } from "../../src/sigil-beside.ts"
import { namedSigil, sigilPattern } from "../../src/sigils.ts"

const NAMES = [`Ana Ferreira`, `Kofi Mensah`, `Lars Holm`, `Lin Wei`]

describe(`a sigil with a count on its corner`, () => {
	test(`loses whole cells in that corner, and no others change`, () => {
		for (const name of NAMES) {
			const whole = sigilPattern(namedSigil(name)).cells
			const cut = sigilBeside(name, 3).cells
			for (const [y, row] of whole.entries())
				for (const [x, isOn] of row.entries())
					assert.equal(
						cut[y]![x],
						isOn && !(x >= 7 && y <= 3),
						`${name} ${x},${y}`,
					)
		}
	})
	test(`loses more of its top to a longer count, and no more of its side`, () => {
		const lost = (count: number): number[] => {
			const all = NAMES.map((name) => [
				sigilPattern(namedSigil(name)).cells,
				sigilBeside(name, count).cells,
			])
			return Array.from({ length: 11 }, (_, y) =>
				Math.max(
					...all.map(
						([whole, cut]) =>
							whole![y]!.filter((isOn, x) => isOn !== cut![y]![x]).length,
					),
				),
			)
		}
		assert.ok(lost(128)[1]! > lost(3)[1]!)
		assert.deepEqual(lost(128).slice(4), [0, 0, 0, 0, 0, 0, 0])
	})
})
