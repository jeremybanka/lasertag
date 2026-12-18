import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, test } from "node:test"

import type { SizeName } from "../../scripts/weights.ts"
import { SIZES, weightFor } from "../../scripts/weights.ts"

const metrics = readFileSync(
	resolve(import.meta.dirname, `../../src/tokens/metrics.css`),
	`utf8`,
)
const token = (name: string): number => {
	const found = new RegExp(`${name}: ([^;]+);`).exec(metrics)
	assert.ok(found, `${name} is missing`)
	const value = found[1] as string
	const rpx = /^calc\(([\d.]+) \* var\(--rpx\)\)$/.exec(value)
	return Number(rpx ? rpx[1] : value)
}
const NAMES = Object.keys(SIZES) as SizeName[]

void describe(`the weight a size of type takes`, () => {
	void test(`the tokens are what the stems solve to`, () => {
		for (const name of NAMES) {
			assert.equal(token(`--font-size-${name}`), SIZES[name])
			assert.equal(token(`--font-weight-${name}`), weightFor(SIZES[name]))
			assert.equal(token(`--font-strong-${name}`), weightFor(SIZES[name], true))
		}
	})

	void test(`text is 400, a page's title 200, and only huge is the lightest`, () => {
		assert.equal(weightFor(SIZES.normal), 400)
		assert.equal(weightFor(SIZES[`extra-extra-large`]), 200)
		assert.equal(weightFor(SIZES.huge), 100)
		for (const name of NAMES) {
			if (name !== `huge`) assert.ok(weightFor(SIZES[name]) > 100)
		}
	})

	void test(`type never gets heavier as it gets larger`, () => {
		for (const strong of [false, true]) {
			let last = Infinity
			for (let size = 10; size <= 200; size += 1) {
				const weight = weightFor(size, strong)
				assert.ok(weight <= last, `${size}: ${weight} after ${last}`)
				last = weight
			}
		}
	})

	void test(`strong type is heavier than plain type at every size`, () => {
		for (const name of NAMES) {
			assert.ok(weightFor(SIZES[name], true) > weightFor(SIZES[name]))
		}
	})
})
