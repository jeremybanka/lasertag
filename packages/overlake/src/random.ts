/** A repeatable pseudo-random number in [0, 1) for a lattice point. */
export function hash(x: number, y: number, seed: number): number {
	let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 101, 668265263)
	h = Math.imul(h ^ (seed + 1), 1274126177)
	h ^= h >>> 15
	h = Math.imul(h, 2246822519)
	h ^= h >>> 13
	return (h >>> 0) / 4294967296
}

export function clamp(value: number, low = 0, high = 1): number {
	return Math.min(high, Math.max(low, value))
}

export function smooth(from: number, to: number, value: number): number {
	const t = clamp((value - from) / (to - from))
	return t * t * (3 - 2 * t)
}

/** Value noise with smooth corners, in [0, 1). */
export function noise(x: number, y: number, seed: number): number {
	const i = Math.floor(x)
	const j = Math.floor(y)
	const u = smooth(0, 1, x - i)
	const v = smooth(0, 1, y - j)
	const top = hash(i, j, seed) * (1 - u) + hash(i + 1, j, seed) * u
	const bottom = hash(i, j + 1, seed) * (1 - u) + hash(i + 1, j + 1, seed) * u
	return top * (1 - v) + bottom * v
}
