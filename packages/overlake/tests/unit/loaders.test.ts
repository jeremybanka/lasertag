import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { BAND_ROWS, bandOf } from "../../src/loader-band.ts"
import {
	CROSS,
	INNER,
	OUTER,
	spinner,
	trier,
} from "../../src/loader-figures.ts"
import { dartAt, oddTurn, snap } from "../../src/loader-motion.ts"

const FRAME = 1 / 60

void describe(`the timing of loaders`, () => {
	void test(`goes one way, and never past where it stops`, () => {
		let before = 0
		for (let n = 0; n <= 100; n++) {
			const at = snap(n / 100)
			assert.ok(at >= before && at <= 1)
			before = at
		}
		assert.equal(before, 1)
	})

	void test(`passes the thirds when the dots did`, () => {
		assert.deepEqual(
			[0, 1 / 3, 2 / 3, 1].map((place) => Number(dartAt(place).toFixed(3))),
			[0, 0.5, 2, 2.5],
		)
	})

	void test(`turns what is square to what is diagonal`, () => {
		for (let n = 0; n < 50; n++) assert.equal(oddTurn(n, 8) % 90, 45)
	})
})

void describe(`the loading mark`, () => {
	const twoParts = () =>
		spinner([
			{ figures: OUTER, home: CROSS.outer, way: 1 },
			{ figures: INNER, home: CROSS.inner, way: -1 },
		])

	void test(`does nothing until it is wanted`, () => {
		const spin = twoParts()
		assert.equal(spin.step(FRAME, false), false)
	})

	void test(`stands upright as a cross however long it went on`, () => {
		for (const seconds of [0.1, 0.7, 2, 3.3, 9]) {
			const spin = twoParts()
			for (let at = 0; at < seconds; at += FRAME) spin.step(FRAME, true)
			let frames = 0
			while (spin.step(FRAME, false)) assert.ok(frames++ < 600)
			const [outer, inner] = spin.now()
			assert.deepEqual(
				[outer!.figure, inner!.figure],
				[CROSS.outer, CROSS.inner],
			)
			assert.deepEqual([outer!.degrees, inner!.degrees], [0, 0])
		}
	})
})

void describe(`the reconnecting mark`, () => {
	void test(`waits drawn in, and ends open and upright`, () => {
		const tries = trier()
		for (let n = 0; n < 120; n++) tries.step(FRAME, `try`)
		for (let n = 0; n < 200; n++) tries.step(FRAME, `wait`)
		assert.equal(tries.now().beat, `wait`)
		assert.ok(tries.now().arm < 2)
		let frames = 0
		while (tries.step(FRAME, `rest`)) assert.ok(frames++ < 600)
		const { beat, arm, degrees } = tries.now()
		assert.deepEqual([beat, arm, degrees], [`rest`, 5.5, 0])
	})
})

void describe(`the loading band`, () => {
	const COLUMNS = 80
	const cellsOf = (band: ReturnType<typeof bandOf>): number[] =>
		Array.from({ length: COLUMNS * 3 }, (_, n) =>
			band.full(n % COLUMNS, Math.floor(n / COLUMNS)),
		)

	void test(`is five rows, and starts whole or cut down`, () => {
		assert.equal(BAND_ROWS, 5)
		const [whole, cut] = [true, false].map((isWanted) => {
			const band = bandOf(isWanted)
			band.step(FRAME, isWanted, COLUMNS)
			return cellsOf(band)
		})
		assert.ok(cut!.every((full, n) => full <= whole![n]!))
		assert.ok(cut!.filter(Boolean).length < whole!.filter(Boolean).length)
	})

	void test(`is cut down from what it has become, and then holds still`, () => {
		const rests = [2, 12].map((seconds) => {
			const band = bandOf(true)
			for (let at = 0; at < seconds; at += FRAME)
				band.step(FRAME, true, COLUMNS)
			let frames = 0
			while (band.step(FRAME, false, COLUMNS)) assert.ok(frames++ < 600)
			const rest = cellsOf(band)
			assert.ok(rest.every((full) => full === 0 || full === 1))
			// What the posts hold up is gone.
			assert.ok(rest.slice(COLUMNS * 2).every((full) => full === 0))
			return rest.join(``)
		})
		assert.notEqual(rests[0], rests[1])
	})
})
