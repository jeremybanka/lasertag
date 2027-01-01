import { CRITICAL, randomSource } from "../src/weather/glass.ts"

/**
 * Rain that has come to rest. Drops land, run together with those they touch,
 * and any that grow heavy enough to run have run off, so what is left is what
 * a pane holds when nothing is moving on it.
 *
 * It fills a square of glass, of side 1, whose edges meet: a drop over one of
 * them goes on at the other, so that the square can be laid beside itself.
 */
type Bead = { x: number; y: number; r: number; seed: number }

/** Drops are drawn this much larger than they are, as on a moving pane. */
const SCALE = 1.25
/** Water bridges a gap this narrow, as a part of the smaller drop's radius. */
const BRIDGE = 0.35

/** From one place to another, by the shorter way round. */
const apart = (from: number, to: number): number =>
	((((to - from + 0.5) % 1) + 1) % 1) - 0.5

const touch = (a: Bead, b: Bead): boolean =>
	Math.hypot(apart(a.x, b.x), apart(a.y, b.y)) <
	a.r + b.r + BRIDGE * Math.min(a.r, b.r)

/** Two drops become one, between where they were by the glass they covered. */
function join(a: Bead, b: Bead): Bead {
	const share = b.r ** 2 / (a.r ** 2 + b.r ** 2)
	return {
		x: (a.x + apart(a.x, b.x) * share + 1) % 1,
		y: (a.y + apart(a.y, b.y) * share + 1) % 1,
		r: Math.cbrt(a.r ** 3 + b.r ** 3),
		seed: a.r > b.r ? a.seed : b.seed,
	}
}

export function restingBeads(): Bead[] {
	const random = randomSource(743)
	const heaviest = CRITICAL * SCALE * 0.97
	const beads: Bead[] = []
	function land(drop: Bead): void {
		let at = beads.findIndex((bead) => touch(bead, drop))
		while (at >= 0) {
			drop = join(beads.splice(at, 1)[0]!, drop)
			at = beads.findIndex((bead) => touch(bead, drop))
		}
		if (drop.r < heaviest) beads.push(drop)
	}
	for (let i = 0; i < 1500; i++) {
		const [x, y, seed] = [random(), random(), random()]
		const r =
			0.0016 + 0.005 * random() ** 2 + (0.006 + 0.012 * seed) * random() ** 7
		land({ x, y, r: r * SCALE, seed })
	}
	return beads
}

/** How much of the square is drawn again past each of its edges. */
export const MARGIN = 0.1

/** The beads as the painter takes them, for a square with its margin. */
export function beadData(beads: readonly Bead[]): Float32Array<ArrayBuffer> {
	const whole = 1 + 2 * MARGIN
	const rows: number[] = []
	for (const { x, y, r, seed } of beads) {
		for (const across of [x - 1, x, x + 1]) {
			for (const up of [y - 1, y, y + 1]) {
				const [left, bottom] = [across + MARGIN, up + MARGIN]
				if (left < 0 || bottom < 0 || left > whole || bottom > whole) continue
				rows.push(left / whole, bottom / whole, r / whole, seed, 0, 0, 0, 0)
			}
		}
	}
	return Float32Array.from(rows)
}
