import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { restAfter } from "../../src/weather/animate.ts"

describe(`the sky's pace`, () => {
	test(`a machine that keeps up is never made to wait`, () => {
		assert.equal(restAfter([17, 17, 17]), 0)
		assert.equal(restAfter([33, 34, 33]), 0)
	})
	test(`one hitch, or too little to go on, changes nothing`, () => {
		assert.equal(restAfter([17, 400, 17]), 0)
		assert.equal(restAfter([400, 400]), 0)
	})
	test(`a slow machine gives the sky a fifth of its time, and a frame a second at least`, () => {
		assert.equal(restAfter([190, 200, 195]), 760)
		assert.equal(restAfter([900, 900, 900]), 1000)
	})
})
