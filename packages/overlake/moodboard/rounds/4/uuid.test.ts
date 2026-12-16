import assert from "node:assert/strict"
import { test } from "node:test"
import { decode, encode, GRID, svg } from "./uuid.ts"

const first = "019b20ce-71ce-7a38-8c37-1c7c4d6b0469"
const second = "019b20ce-71ce-7a38-8c37-1c7c4d6b04be"
function reader(id: string) {
	const { base, holes } = encode(id)
	const cuts = new Set(holes.map(([x, y]) => y * GRID + x))
	return (x: number, y: number) =>
		base.cells[Math.floor(y / 9)]![Math.floor(x / 9)]! &&
		!cuts.has(y * GRID + x)
}
await test("identical silhouettes can carry different complete UUIDs", () => {
	assert.deepEqual(encode(first).base, encode(second).base)
	for (const id of [first, second]) {
		assert.equal(decode(reader(id.toUpperCase())), id)
		assert.ok(!svg(encode(id), 0.49).includes(id))
	}
	assert.throws(() => encode("incomplete"), RangeError)
})
await test("each of the 128 bits survives in the geometry", () => {
	for (const value of [
		0n,
		(1n << 128n) - 1n,
		...Array.from({ length: 128 }, (_, i) => 1n << BigInt(i)),
	]) {
		const id = value
			.toString(16)
			.padStart(32, "0")
			.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5")
		assert.equal(decode(reader(id)), id)
	}
})
await test("a missing mirrored cut is rejected", () => {
	const ink = reader(first)
	const [u, v] = encode(first).holes[0]!
	assert.throws(
		() => decode((x, y) => (x === u && y === v) || ink(x, y)),
		/mirrored/,
	)
})
