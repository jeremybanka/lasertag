import { ditherPath, type DitherPattern } from "./dither.ts"

/**
 * There is one independent cell per orbit (a,b), 0 ≤ b ≤ a ≤ radius.
 * Three choice bits let us pick the best of eight drawings. A leading
 * one delimits the payload, so 0, 00 and 000 are distinct identifiers.
 */
const spare = 4
const limit = 129
export function sigilCapacity(side: number) {
	if (!Number.isInteger(side) || side < 1 || side % 2 !== 1 || side > limit)
		throw new RangeError("Expected an odd side between 1 and " + limit)
	const m = (side + 1) / 2
	return Math.max(0, (m * (m + 1)) / 2 - spare)
}

export function sigilSize(bits: number) {
	if (!Number.isInteger(bits) || bits < 1 || bits > sigilCapacity(limit))
		throw new RangeError(
			"Expected 1 to " + sigilCapacity(limit) + " payload bits",
		)
	const m = Math.ceil((Math.sqrt(1 + 8 * (bits + spare)) - 1) / 2)
	return 2 * m - 1
}

/** Keep all 128 bits of a canonical UUID, including version and variant. */
export function uuidBits(uuid: string) {
	if (!/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(uuid))
		throw new TypeError("Expected a UUID")
	return BigInt("0x" + uuid.replaceAll("-", ""))
		.toString(2)
		.padStart(128, "0")
}

// A bijection on exactly n bits. Across the three passes the variant at
// the low end influences both the outer rings and the center. Reversing the
// XOR shifts recovers the payload without a seed table or an embedded ID.
function permute(value: bigint, n: number, reverse = false) {
	const mask = (1n << BigInt(n)) - 1n
	const moves = [
		1, -3, 7, -2, 13, -11, 29, -17, 61, -37, 127, -79, 251, -167, 503, -331,
		1019, -673, 2039, -1327,
	].filter((k) => Math.abs(k) < n)
	if (reverse) moves.reverse()
	for (let pass = 0; pass < 3; pass++) {
		for (const k of moves) {
			for (let d = Math.abs(k); d < n; d *= 2) {
				value ^= k > 0 ? (value << BigInt(d)) & mask : value >> BigInt(d)
				if (!reverse) break
			}
		}
	}
	return value
}

const orbit = (x: number, y: number) => {
	const a = Math.max(Math.abs(x), Math.abs(y))
	return (a * (a + 1)) / 2 + Math.min(Math.abs(x), Math.abs(y))
}
function unfold(value: bigint, side: number): DitherPattern {
	const h = (side - 1) / 2
	const cells = Array.from({ length: side }, (_, y) =>
		Array.from({ length: side }, (_, x) =>
			Boolean((value >> BigInt(orbit(x - h, y - h))) & 1n),
		),
	)
	return { columns: side, rows: side, bounded: true, cells }
}

// Favor connected strokes and open counters. Never reject a payload or
// swap it for another seed in order to improve a drawing.
function score({ cells, columns: n }: DitherPattern) {
	let ink = 0,
		lonely = 0,
		joins = 0,
		solid = 0
	for (let y = 0; y < n; y++)
		for (let x = 0; x < n; x++) {
			const row = cells[y]!
			if (!row[x]) continue
			ink++
			const right = row[x + 1],
				below = cells[y + 1]?.[x]
			if (right && below && cells[y + 1]?.[x + 1]) solid++
			const neighbors =
				Number(!!right) +
				Number(!!below) +
				Number(!!row[x - 1]) +
				Number(!!cells[y - 1]?.[x])
			if (!neighbors) lonely++
			if (neighbors === 2 || neighbors === 3) joins++
		}
	const rim = cells[0]!.filter(Boolean).length
	return (
		(joins - 2.5 * lonely - 1.6 * solid) / (n * n) -
		3 * Math.abs(ink / (n * n) - 0.43) -
		(rim === 0 || rim === n ? 1 : 0)
	)
}

export function sigilToken(bits: string): DitherPattern {
	const side = sigilSize(bits.length)
	if (/[^01]/.test(bits)) throw new TypeError("Expected binary digits")
	const payload = BigInt("0b1" + bits) << 3n
	let best = -Infinity,
		chosen!: DitherPattern
	for (let variant = 0n; variant < 8n; variant++) {
		const candidate = unfold(
			permute(payload | variant, sigilCapacity(side) + spare),
			side,
		)
		const quality = score(candidate)
		if (quality > best) {
			chosen = candidate
			best = quality
		}
	}
	return chosen
}

/** Decode an intact grid. Reject inconsistent reflections and unselected
 * variants. This provides neither error correction nor authentication. */
export function readSigilToken({ cells, columns: n, rows }: DitherPattern) {
	const capacity = sigilCapacity(n)
	if (
		!capacity ||
		rows !== n ||
		cells.length !== n ||
		cells.some((row) => row.length !== n)
	)
		throw new Error("Invalid grid")
	const h = (n - 1) / 2
	let value = 0n
	for (let a = 0; a <= h; a++)
		for (let b = 0; b <= a; b++)
			if (cells[h + a]![h + b]) value |= 1n << BigInt(orbit(a, b))
	const word = permute(value, capacity + spare, true) >> 3n
	const bits = word.toString(2).slice(1)
	if (!bits || sigilSize(bits.length) !== n) throw new Error("Invalid length")
	const expected = sigilToken(bits).cells
	if (cells.some((row, y) => row.some((c, x) => c !== expected[y]![x])))
		throw new Error("Invalid token")
	return bits
}

export function sigilTokenPath(bits: string, size: number, arrived = 1) {
	const pattern = sigilToken(bits)
	const n = pattern.columns,
		h = (n - 1) / 2
	if (arrived < 1)
		for (let y = 0; y < n; y++)
			for (let x = 0; x < n; x++)
				if (Math.max(Math.abs(x - h), Math.abs(y - h)) >= arrived * (h + 1))
					pattern.cells[y]![x] = false
	return ditherPath(pattern, { scale: size / n })
}
