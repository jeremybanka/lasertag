import assert from "node:assert/strict"
import { describe, test } from "node:test"

import type { DitherPattern } from "../../src/dither.ts"
import { meltSigil } from "../../src/sigil-melt.ts"
import type { SigilField } from "../../src/sigil-pour.ts"
import { readCells, restField } from "../../src/sigil-pour.ts"
import { namedSigil, offBalance, sigilPattern } from "../../src/sigils.ts"
import type { Logo } from "../../stories/logo-state.ts"
import { deciderOf, wander } from "../../stories/logo-state.ts"

const patternOf = (name: string) => sigilPattern(namedSigil(name))
const PAIRS = [
	[`overlake`, `Ana Ferreira`],
	[`Lars Holm`, `Wren Okafor`],
	[`Wren Okafor`, `overlake`],
].map(([from, to]) => [patternOf(from!), patternOf(to!)] as const)

const furthest = (a: SigilField, b: SigilField): number =>
	Math.max(
		...a.flatMap((row, y) => row.map((at, x) => Math.abs(at - b[y]![x]!))),
	)

void describe(`a sigil that melts into another`, () => {
	void test(`starts as the one and ends as the other, exactly`, () => {
		for (const [from, to] of PAIRS) {
			const melt = meltSigil(restField(from), to)
			assert.ok(furthest(melt(0), restField(from)) < 1e-9)
			assert.ok(furthest(melt(1), restField(to)) < 1e-9)
			assert.deepEqual(readCells(melt(1), to.columns), to.cells)
		}
	})
	void test(`never jumps, even when it is turned to another halfway`, () => {
		for (const [from, to] of PAIRS) {
			let before = restField(from)
			const go = (melt: (share: number) => SigilField, until: number) => {
				for (let at = 0; at <= until; at += 0.01) {
					const now = melt(at)
					assert.ok(furthest(now, before) < 0.13, `${at}`)
					before = now
				}
			}
			go(meltSigil(before, to), 0.5)
			go(meltSigil(before, from), 1)
		}
	})
	void test(`is the same in the slanted mirror all the way`, () => {
		// The upright mirrors are how a field is made, so they cannot fail.
		for (const [from, to] of PAIRS) {
			const melt = meltSigil(restField(from), to)
			for (const at of [0.1, 0.3, 0.5, 0.7, 0.9]) {
				const field = melt(at)
				const turned = field.map((row, y) => row.map((_, x) => field[x]![y]!))
				assert.ok(furthest(field, turned) < 1e-9, `${at}`)
			}
		}
	})
})

void describe(`the logo`, () => {
	const cellsOf = ({ cells, columns }: DitherPattern) =>
		cells.flatMap((row, y) =>
			row.map((on, x) => ({ on, decider: deciderOf(x, y, columns) })),
		)
	void test(`changes one deciding cell at a time, and stays a sigil`, () => {
		let seed = 7
		const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
		let logo: Logo = { pattern: patternOf(`overlake`), changed: [] }
		const seen = new Set<string>()
		for (let turn = 0; turn < 600; turn++) {
			const next = wander(logo, random)
			const was = cellsOf(logo.pattern)
			const changed = cellsOf(next.pattern).filter(
				({ on }, at) => on !== was[at]!.on,
			)
			assert.equal(new Set(changed.map(({ decider }) => decider)).size, 1)
			assert.ok(!logo.changed.includes(changed[0]!.decider))
			assert.equal(offBalance(next.pattern), 0)
			seen.add(JSON.stringify(next.pattern.cells))
			logo = next
		}
		assert.ok(seen.size > 550, `${seen.size}`)
	})
})
