/** Openings in the flat ground, in pixels of the sample screen. */
export type Point = [x: number, y: number]
export type Size = { w: number; h: number }
export type Opening = {
	points: Point[]
	/** How far the far side of the well sits from the near side. */
	well?: Point | undefined
}
export type Edge = `bottom` | `left` | `right` | `top`

/** How far an opening runs on past a screen edge it meets. */
const PAST = 90

const ISO = Math.tan(Math.PI / 6)

/** A rectangle in shares of the screen. 0 and 1 run off that edge. */
export function rect(
	s: Size,
	x0: number,
	y0: number,
	x1: number,
	y1: number,
): Opening {
	const l = x0 <= 0 ? -PAST : x0 * s.w
	const t = y0 <= 0 ? -PAST : y0 * s.h
	const r = x1 >= 1 ? s.w + PAST : x1 * s.w
	const b = y1 >= 1 ? s.h + PAST : y1 * s.h
	return {
		points: [
			[l, t],
			[r, t],
			[r, b],
			[l, b],
		],
	}
}

/**
 * A parallelogram with level top and bottom, whose sides lean. `lean` is how
 * far sideways it goes for each pixel it climbs.
 */
export function slant(
	s: Size,
	x0: number,
	y0: number,
	x1: number,
	y1: number,
	lean: number,
): Opening {
	const t = y0 <= 0 ? -PAST : y0 * s.h
	const b = y1 >= 1 ? s.h + PAST : y1 * s.h
	// x0 and x1 are where the sides cross the lower of the two ends on screen.
	const foot = Math.min(b, s.h)
	const at = (x: number, y: number): Point => [x * s.w + (foot - y) * lean, y]
	return { points: [at(x0, t), at(x1, t), at(x1, b), at(x0, b)] }
}

/** A pane in an upright wall seen in isometric: sides plumb, ends at 30°. */
export function wall(
	x: number,
	y: number,
	width: number,
	height: number,
	facing: -1 | 1,
): Opening {
	const drop = width * ISO * facing
	return {
		points: [
			[x, y],
			[x + width, y + drop],
			[x + width, y + drop + height],
			[x, y + height],
		],
	}
}

/** A pane lying flat in isometric, from its top corner. */
export function floor(x: number, y: number, a: number, b: number): Opening {
	const c = Math.cos(Math.PI / 6)
	const d = Math.sin(Math.PI / 6)
	return {
		points: [
			[x, y],
			[x + a * c, y + a * d],
			[x + (a - b) * c, y + (a + b) * d],
			[x - b * c, y + b * d],
		],
	}
}

/** The part of one convex polygon inside another, both wound clockwise. */
export function intersect(subject: Point[], clip: Point[]): Point[] {
	let out = subject
	for (let i = 0; i < clip.length; i++) {
		const a = clip[i] as Point
		const b = clip[(i + 1) % clip.length] as Point
		const side = (p: Point) =>
			(b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
		const next: Point[] = []
		for (let j = 0; j < out.length; j++) {
			const p = out[j] as Point
			const q = out[(j + 1) % out.length] as Point
			const sp = side(p)
			const sq = side(q)
			if (sp >= 0) next.push(p)
			if (sp >= 0 !== sq >= 0) {
				const t = sp / (sp - sq)
				next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
			}
		}
		out = next
	}
	return out
}

/** What of the far background shows: the opening, less the well's walls. */
export function glass(opening: Opening): Point[] {
	const { points, well } = opening
	if (!well) return points
	return intersect(
		points,
		points.map(([x, y]): Point => [x + well[0], y + well[1]]),
	)
}

export function toPath(polygons: Point[][]): string {
	return polygons
		.filter((points) => points.length > 2)
		.map(
			(points) =>
				`M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(`L`)}Z`,
		)
		.join(``)
}

/** Which screen edges a set of openings meets. Convex openings only. */
export function edgesMet(openings: Opening[], s: Size): Edge[] {
	const screen: Point[] = [
		[0, 0],
		[s.w, 0],
		[s.w, s.h],
		[0, s.h],
	]
	const met = new Set<Edge>()
	const near = (a: number, b: number) => Math.abs(a - b) < 0.01
	for (const opening of openings) {
		const seen = intersect(glass(opening), screen)
		seen.forEach((p, i) => {
			const q = seen[(i + 1) % seen.length] as Point
			if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 2) return
			if (near(p[0], 0) && near(q[0], 0)) met.add(`left`)
			if (near(p[0], s.w) && near(q[0], s.w)) met.add(`right`)
			if (near(p[1], 0) && near(q[1], 0)) met.add(`top`)
			if (near(p[1], s.h) && near(q[1], s.h)) met.add(`bottom`)
		})
	}
	return [...met].sort()
}
