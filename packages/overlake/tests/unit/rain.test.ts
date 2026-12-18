import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { CRITICAL, join, rainfall } from "../../src/weather/glass.ts"

type Drop = {
	x: number
	y: number
	r: number
	seed: number
	speed: number
	lobe: number
}
type Film = {
	x: number
	y: number
	toX: number
	toY: number
	width: number
	endWidth: number
	/** In steps of a sixtieth of a second. */
	age: number
}

/** The pane at a step, read back from what the shader is given. */
function read(data: Float32Array) {
	const drops: Drop[] = []
	const films: Film[] = []
	for (let i = 0; i < data.length; i += 8) {
		const [x, y, r, seed, motion, dx, dy, last] = data.subarray(
			i,
			i + 8,
		) as unknown as [
			number,
			number,
			number,
			number,
			number,
			number,
			number,
			number,
		]
		if (motion < 0)
			films.push({
				x: x - (dx * r) / 2,
				y: y - (dy * r) / 2,
				toX: x + (dx * r) / 2,
				toY: y + (dy * r) / 2,
				width: seed * r,
				endWidth: last * r,
				age: -1 - motion,
			})
		else drops.push({ x, y, r, seed, speed: motion, lobe: last })
	}
	return { drops, films }
}

function within(film: Film, x: number, y: number) {
	const dx = film.toX - film.x,
		dy = film.toY - film.y
	const along =
		((x - film.x) * dx + (y - film.y) * dy) / (dx * dx + dy * dy || 1)
	const t = Math.max(0, Math.min(1, along))
	return (
		Math.hypot(x - film.x - t * dx, y - film.y - t * dy) <
		Math.min(film.width, film.endWidth)
	)
}

function drop(x: number, y: number, r: number): Parameters<typeof join>[0] {
	return {
		x,
		y,
		r,
		seed: 0.5,
		speed: 0,
		stretch: 0,
		drift: 0,
		freePath: 0,
		resistance: 0,
		deflection: 0,
		poolSpacing: 0,
		slick: 0,
		inlets: [],
		age: 1,
		dx: 0,
		dy: 0,
		lobe: 0,
		next: -1,
	}
}

void describe(`rain on the glass`, () => {
	void test(`no drop comes to stand in a wet trail`, () => {
		const draw = rainfall(1)
		const seen = new Set(read(draw(0)).drops.map(({ seed }) => seed))
		let born = 0
		for (let step = 1; step <= 900; step++) {
			const { drops, films } = read(draw(step / 60))
			const wet = films.filter(({ age }) => age < 24)
			for (const { x, y, r, seed, speed } of drops) {
				if (seen.has(seed)) continue
				seen.add(seed)
				born++
				// One too big for the trail to take runs down it instead. A drop is
				// drawn at under half its size as it lands.
				if (speed > 0 || r > 0.003) continue
				assert.ok(!wet.some((film) => within(film, x, y)), `step ${step}`)
			}
		}
		assert.ok(born > 500)
	})

	void test(`a drop runs once it reaches the critical size`, () => {
		const draw = rainfall(1)
		let resting = new Set<number>()
		let heavy = new Set<number>()
		let ran = 0
		for (let step = 0; step <= 900; step++) {
			const { drops } = read(draw(step / 60))
			const still = drops.filter(({ speed }) => speed === 0)
			for (const { seed, r, speed } of drops) {
				// It may have landed or merged on the step before, but no earlier.
				if (speed === 0) assert.ok(!heavy.has(seed), `${r} rests at ${step}`)
				else if (resting.has(seed)) ran++
			}
			resting = new Set(still.map(({ seed }) => seed))
			heavy = new Set(
				still.filter(({ r }) => r > CRITICAL * 1.06).map(({ seed }) => seed),
			)
		}
		assert.ok(ran > 5)
	})

	void test(`drops do not rest all but touching`, () => {
		const draw = rainfall(1)
		let before = new Map<string, number>()
		for (let step = 0; step <= 600; step++) {
			const still = read(draw(step / 60)).drops.filter(
				({ speed }) => speed === 0,
			)
			const close = new Map<string, number>()
			for (const [i, a] of still.entries())
				for (const b of still.slice(i + 1)) {
					const gap = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r
					if (gap > 0.3 * Math.min(a.r, b.r)) continue
					const pair = `${a.seed} ${b.seed}`
					const steps = (before.get(pair) ?? 0) + 1
					// One that has just grown or moved joins its neighbor next.
					assert.ok(steps <= 2, `${pair} at ${step}`)
					close.set(pair, steps)
				}
			before = close
		}
	})

	void test(`a trail is almost as wide as the drop it follows`, () => {
		const { drops, films } = read(rainfall(1)(3))
		let trails = 0
		for (const { x, y, r, speed } of drops) {
			const film = films.find(
				({ toX, toY }) => Math.hypot(toX - x, toY - y) < 1e-5,
			)
			if (!film || speed < 0.1) continue
			trails++
			assert.ok(film.endWidth > 0.9 * r && film.endWidth <= r)
		}
		assert.ok(trails > 2)
	})

	void test(`the merged drop sits between the two by the glass they covered`, () => {
		const runner = drop(0.5, 0.5, 0.02)
		const eaten = drop(0.53, 0.5, 0.01)
		join(runner, eaten)
		// A drop of half the radius covers a quarter of the glass.
		assert.ok(Math.abs(runner.x - (0.5 + 0.03 / 5)) < 1e-12)
		assert.equal(runner.y, 0.5)
		assert.ok(Math.abs(runner.r ** 3 - (0.02 ** 3 + 0.01 ** 3)) < 1e-15)
		assert.equal(eaten.r, 0)

		const one = drop(0.2, 0.5, 0.01)
		join(one, drop(0.22, 0.5, 0.01))
		assert.ok(Math.abs(one.x - 0.21) < 1e-12, `equals meet in the middle`)
	})

	void test("rain forms connected tributaries independently of the display cadence", () => {
		const draw = rainfall(1)
		const first = draw(0).slice()
		let joined = false,
			sliding = false,
			confluence = false
		for (let frame = 1; frame <= 30; frame++) {
			const data = draw(frame / 30)
			const outlets = new Set<string>()
			const inlets = new Set<string>()
			const forks = new Set<string>()
			for (let i = 0; i < data.length; i += 8) {
				const stretch = data[i + 4]!
				if (stretch < 0) {
					// Decode the ends of a channel from its midpoint and normalized
					// axis. Two inlets must feed a single continuing downstream section.
					const endpoint = (sign: number) => {
						const half = sign * data[i + 2]! * 0.5
						const x = data[i]! + half * data[i + 5]!
						const y = data[i + 1]! + half * data[i + 6]!
						return x.toFixed(5) + "," + y.toFixed(5)
					}
					const end = endpoint(1)
					inlets.add(endpoint(-1))
					if (outlets.has(end)) forks.add(end)
					outlets.add(end)
				} else {
					if (data[i + 7]! > 0.3) joined = true
					if (stretch > 0.15) sliding = true
				}
			}
			for (const fork of forks) if (inlets.has(fork)) confluence = true
		}
		assert.ok(joined, "beads merged")
		assert.ok(sliding, "drops slid")
		assert.ok(confluence, "branches joined a common channel")
		assert.deepEqual(draw(1), rainfall(1)(1))
		assert.deepEqual(draw(0), first)
	})

	void test("individual runners catch and then slip without a collision", () => {
		const draw = rainfall(1)
		const tracks = new Map<number, number[]>()
		for (let tick = 0; tick <= 600; tick++) {
			const data = draw(tick / 60)
			for (let i = 0; i < data.length; i += 8) {
				const seed = data[i + 3]!
				if (data[i + 4]! < 0) continue
				// Follow one bead by seed. Ignore resting beads and transient
				// second lobes, which can shift the center during a merger.
				if (data[i + 4]! < 0.02 || data[i + 7]! > 0.035) {
					tracks.delete(seed)
					continue
				}
				const path = tracks.get(seed) ?? []
				path.push(data[i + 1]!)
				tracks.set(seed, path)
				if (path.length < 5) continue
				const radius = data[i + 2]!
				const creep = path[0]! - path[3]!
				const slip = path[3]! - path[4]!
				if (creep >= 0 && creep < 0.15 * radius && slip > 0.3 * radius) return
				path.shift()
			}
		}
		assert.fail("expected a moving bead to catch for three steps and release")
	})

	void test(`a trail leaves beads behind once it has dried`, () => {
		const draw = rainfall(1)
		const trails: Film[] = []
		for (let step = 0; step <= 600; step++) {
			const { drops, films } = read(draw(step / 60))
			for (const { x, y, speed } of drops)
				if (
					speed === 0 &&
					trails.some((film) => within(film, x, y)) &&
					!films.some((film) => film.age < 24 && within(film, x, y))
				)
					return
			trails.push(...films.filter(({ age }) => age < 2))
		}
		assert.fail(`expected a bead where a trail had been`)
	})
})
