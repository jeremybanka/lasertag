import assert from "node:assert/strict"
import { test } from "node:test"
import {
	sigilCapacity,
	sigilSize,
	sigilToken,
	readSigilToken,
	uuidBits,
} from "../../src/sigil-token.ts"
void test("the inverse picks the smallest odd reflection grid", () => {
	for (let n = 1; n <= sigilCapacity(129); n++) {
		const side = sigilSize(n)
		assert.ok(sigilCapacity(side) >= n && sigilCapacity(side - 2) < n)
	}
	assert.equal(sigilSize(32), 15)
	assert.equal(sigilSize(128), 31)
	for (const n of [0, -1, 3.1, 3000]) assert.throws(() => sigilSize(n))
	for (const n of [0, 4, 6.5, 131]) assert.throws(() => sigilCapacity(n))
	assert.throws(() => sigilToken("1112"))
	assert.throws(() => uuidBits("00000000"))
})
void test("all small payloads, leading zeroes and individual UUID bits survive", () => {
	const check = (bits: string) => {
		const grid = sigilToken(bits)
		assert.equal(readSigilToken(grid), bits)
	}
	for (let i = 2; i < 512; i++) check(i.toString(2).slice(1))
	for (let i = 0; i < 128; i++)
		check((1n << BigInt(i)).toString(2).padStart(128, "0"))
	for (const length of [9, 16, 32, 64, 128, 256, 512, 1024, 2141]) {
		check("0".repeat(length))
		check("1".repeat(length))
	}
	const bits = uuidBits("00000000-0000-0000-0000-000000000001")
	assert.equal(bits, "0".repeat(127) + "1")
	const broken = sigilToken(bits)
	broken.cells[0]![0] = !broken.cells[0]![0]
	assert.throws(() => readSigilToken(broken))
})
