import { randomSource } from "../src/weather/glass.ts"

/**
 * Frost on a pane: a film of ice that has spread in patches from many specks,
 * each with a grain of its own, feathered to either side of the way it grew.
 * Between the patches the glass is clear.
 *
 * It is worked out pixel by pixel for a square whose edges meet, so that it
 * can be laid beside itself.
 */

const random = randomSource(2026)
const CELLS = 64
const lattice = Float32Array.from({ length: CELLS * CELLS }, () => random())

const ease = (t: number): number => t * t * (3 - 2 * t)
const clamp = (t: number): number => Math.min(1, Math.max(0, t))
const smooth = (from: number, to: number, t: number): number =>
	ease(clamp((t - from) / (to - from)))
const wrap = (t: number, period: number): number =>
	((t % period) + period) % period

/** Smooth noise from 0 to 1, that repeats after `period` cells of it. */
function noise(x: number, y: number, period: number, seed: number): number {
	const [left, top] = [Math.floor(x), Math.floor(y)]
	const at = (dx: number, dy: number): number => {
		const column = wrap(left + dx, period) + seed * 7
		const row = wrap(top + dy, period) + seed * 13
		return lattice[(column % CELLS) + (row % CELLS) * CELLS]!
	}
	const [u, v] = [ease(x - left), ease(y - top)]
	const upper = at(0, 0) + (at(1, 0) - at(0, 0)) * u
	const lower = at(0, 1) + (at(1, 1) - at(0, 1)) * u
	return upper + (lower - upper) * v
}

/** Several of those, each finer and fainter than the one before. */
function cloud(x: number, y: number, cells: number, seed: number): number {
	let sum = 0
	let weight = 0.5
	let period = cells
	for (let i = 0; i < 4; i++) {
		sum += noise(x * period, y * period, period, seed + i) * weight
		weight *= 0.52
		period *= 2
	}
	return sum / 0.965
}

type Speck = { x: number; y: number; angle: number; bend: number; tone: number }

const specks: Speck[] = Array.from({ length: 46 }, () => ({
	x: random(),
	y: random(),
	angle: random() * Math.PI * 2,
	bend: (random() - 0.5) * 7,
	tone: random(),
}))

const apart = (from: number, to: number): number =>
	wrap(to - from + 0.5, 1) - 0.5

/**
 * The grain of the ice around a speck: a rib along the way it grew, and
 * barbs that leave it on both sides, closer together the further out.
 */
function feather(speck: Speck, dx: number, dy: number): number {
	const turn = speck.angle + speck.bend * Math.hypot(dx, dy)
	const along = dx * Math.cos(turn) + dy * Math.sin(turn)
	const across = -dx * Math.sin(turn) + dy * Math.cos(turn)
	let sum = 0
	// Ribs side by side, each with its own barbs.
	const ribs = across * 33 + 0.7 * Math.sin(along * 21 + speck.tone * 9)
	const rib = Math.floor(ribs)
	const off = ribs - rib - 0.5
	const shift = lattice[wrap(rib + Math.floor(speck.tone * 900), CELLS)]!
	const barbs = along * 240 - Math.abs(off) * 5.2 + shift * 40
	const barb = Math.floor(barbs)
	const light = lattice[wrap(barb * 5 + rib * 17, CELLS * CELLS)]!
	const edge = 1 - Math.abs(barbs - barb - 0.5) * 2
	sum += light * (0.35 + 0.65 * edge) * (1 - 0.55 * Math.abs(off) * 2)
	sum += 0.4 * smooth(0.2, 0, Math.abs(off))
	return sum
}

/** How much light the frost takes at each pixel, from 0 to 1. */
export function frostLight(side: number): Float32Array {
	const light = new Float32Array(side * side)
	for (let row = 0; row < side; row++) {
		for (let column = 0; column < side; column++) {
			const [x, y] = [column / side, row / side]
			// The border between two patches is ragged, as they grew to meet.
			const nearX = x + (cloud(x, y, 8, 1) - 0.5) * 0.12
			const nearY = y + (cloud(x, y, 8, 5) - 0.5) * 0.12
			let first = specks[0]!
			let nearest = 9
			let second = 9
			for (const speck of specks) {
				const away = Math.hypot(apart(speck.x, nearX), apart(speck.y, nearY))
				if (away < nearest) {
					second = nearest
					nearest = away
					first = speck
				} else if (away < second) second = away
			}
			const grain = feather(first, apart(first.x, x), apart(first.y, y))
			const seam = smooth(0, 0.012, second - nearest)
			const spread = cloud(x, y, 4, 9)
			// It thins toward the clear glass, and its grain is the last to go.
			const ice = smooth(0.4, 0.72, spread + (grain - 0.45) * 0.09)
			const film = 0.3 + 0.2 * first.tone
			light[row * side + column] =
				ice * (film + 0.62 * grain * (0.6 + 0.4 * seam)) * (0.75 + 0.25 * seam)
		}
	}
	return light
}
