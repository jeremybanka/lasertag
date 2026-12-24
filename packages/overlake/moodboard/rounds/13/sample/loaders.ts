import { clamp, hash } from "../../../../src/random.ts"
import type { Figure } from "./figures.ts"
import { BARE, drawFigure, FIGURES, SPARE, whole } from "./figures.ts"
import type { Inks, Pen, Stroke } from "./pen.ts"
import { block, rule, turned } from "./pen.ts"
import {
	DART,
	dart,
	dartAt,
	expOut,
	lerp,
	oddTurn,
	snap,
	turning,
} from "./time.ts"

export type LoaderLook = {
	/** How tall one is that goes across, or nothing for a square one. */
	tall?: number
	/** `stroke` is how thick its lines are, where 1 is as they were drawn. */
	draw: (pen: Pen, seconds: number, inks: Inks, stroke: number) => void
}

/** Figures in no order, and never the same one twice running. */
function shuffled(figures: Figure[], salt: number): (index: number) => Figure {
	const order = [0]
	return (index) => {
		for (let n = order.length; n <= index; n++)
			order.push(
				(order[n - 1]! +
					1 +
					Math.floor(hash(n, salt, 2) * (figures.length - 1))) %
					figures.length,
			)
		return figures[order[index]!]!
	}
}

/** Part of the way from one figure to the next, a stroke after another. */
const between = (from: Figure, to: Figure, share: number): Figure =>
	from.map((stroke, n) => {
		const late = (n / from.length) * 0.45
		const here = snap(clamp((share - late) / 0.55), 3)
		return stroke.map((each, side) =>
			lerp(each, to[n]![side]!, here),
		) as unknown as Stroke
	})

const drawn = (
	pen: Pen,
	figure: Figure,
	degrees: number,
	stroke: number,
	squeeze = 0,
): void => {
	const half = Math.min(pen.width, pen.height) / 2
	drawFigure(
		pen,
		figure,
		half * 0.72 * (1 - squeeze),
		degrees,
		Math.max(1, half * 0.105 * stroke),
	)
}

const quick = (by: number): number => 0.5 + by / 540

/** It stops, is redrawn, and is flung round. */
const redrawBeat = turning(0.66, quick, 1)
const redrawFigure = shuffled(FIGURES, 1)
const redraw: LoaderLook = {
	draw(pen, t, inks, stroke) {
		const { index, from, by, rest, turn } = redrawBeat(t)
		pen.c.strokeStyle = inks.fill
		drawn(
			pen,
			between(redrawFigure(index), redrawFigure(index + 1), rest),
			from + by * snap(turn),
			stroke,
		)
	},
}

/** One figure. It winds up, lets go, and rings as it lands. */
const windBeat = turning(0.8, quick, 2)
const wind: LoaderLook = {
	draw(pen, t, inks, stroke) {
		const { from, by, rest, turn } = windBeat(t)
		const go = snap(turn)
		const ring = -0.24 * Math.exp(-5 * rest) * Math.cos(19 * rest)
		const coil = snap(clamp((rest - 0.5) / 0.5), 2)
		const isTurning = rest === 1
		const squeeze = isTurning ? lerp(0.34, -0.24, go) : ring + coil * 0.34
		const back = isTurning ? 14 * (1 - go) : 14 * coil
		pen.c.strokeStyle = inks.fill
		// The inside moves more than the outside does.
		const figure = FIGURES[0]!.map(
			(each) =>
				each.map(
					(at) => at * (1 - squeeze * (1 - Math.abs(at) / 9)),
				) as unknown as Stroke,
		)
		drawn(pen, figure, from + by * go - back, stroke, squeeze * 0.4)
	},
}

/** Darts, drifts and darts, as the dots do, and is redrawn as it drifts. */
const driftBeat = turning(0.28, () => DART, 3)
const driftFigure = shuffled(FIGURES, 3)
const drift: LoaderLook = {
	draw(pen, t, inks, stroke) {
		const { index, from, by, turn } = driftBeat(t)
		const share = clamp((turn * DART - 0.5) / 1.3)
		pen.c.strokeStyle = inks.fill
		drawn(
			pen,
			between(driftFigure(index), driftFigure(index + 1), share),
			from + by * dart(turn * DART),
			stroke,
		)
	},
}

/** Very few strokes, and quick. */
const bareBeat = turning(0.42, (by) => 0.36 + by / 800, 4)
const bareFigure = shuffled(BARE, 4)
const bare: LoaderLook = {
	draw(pen, t, inks, stroke) {
		const { index, from, by, rest, turn } = bareBeat(t)
		pen.c.strokeStyle = inks.fill
		drawn(
			pen,
			between(bareFigure(index), bareFigure(index + 1), rest),
			from + by * snap(turn),
			stroke * 1.15,
		)
	},
}

/** Rings go out through a block of cells, and between rings it turns. */
const ringBeat = turning(1.5, quick, 5)
const rings: LoaderLook = {
	draw(pen, t, inks) {
		const { from, by, rest, turn } = ringBeat(t)
		const { c, width, height } = pen
		const pitch = (width / 7) * 0.8
		const go = snap(turn)
		const pull = Math.sin(Math.PI * go) * 0.16
		c.fillStyle = inks.fill
		c.save()
		c.translate(width / 2, height / 2)
		c.rotate(((from + by * go) * Math.PI) / 180)
		for (let y = -3; y <= 3; y++) {
			for (let x = -3; x <= 3; x++) {
				const far = Math.max(Math.abs(x), Math.abs(y))
				if (Math.abs(x) + Math.abs(y) > 5) continue
				let swell = 0
				for (const late of [0, 0.42]) {
					const front = dart(rest * 2.2 - late) * 6 - 1
					swell += Math.exp(-(((far - front) / 0.75) ** 2))
				}
				const size = pitch * (0.26 + 0.62 * clamp(swell))
				block(pen, x * pitch * (1 - pull), y * pitch * (1 - pull), size)
			}
		}
		c.restore()
	},
}

/** The cells stay put, and the figure turns through them. */
const throughBeat = turning(0.7, quick, 6)
const throughFigure = shuffled(SPARE, 6)
const through: LoaderLook = {
	draw(pen, t, inks) {
		const { index, from, by, rest, turn } = throughBeat(t)
		const n = 13
		const pitch = pen.width / n
		const angle = (-(from + by * snap(turn)) * Math.PI) / 180
		const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
		const strokes = whole(
			between(throughFigure(index), throughFigure(index + 1), rest),
		)
		pen.c.fillStyle = inks.fill
		for (let row = 0; row < n; row++) {
			for (let column = 0; column < n; column++) {
				const [x, y] = [column - 6, row - 6]
				if (Math.hypot(x, y) > 6.8) continue
				const [px, py] = [x * cos - y * sin, x * sin + y * cos]
				let near = 9
				for (const [ax, ay, bx, by_] of strokes) {
					const [dx, dy] = [bx - ax, by_ - ay]
					const long = dx * dx + dy * dy
					const along =
						long === 0 ? 0 : clamp(((px - ax) * dx + (py - ay) * dy) / long)
					near = Math.min(
						near,
						Math.hypot(px - ax - dx * along, py - ay - dy * along),
					)
				}
				const full = clamp((1 - near) * 1.5) ** 1.4
				block(
					pen,
					(column + 0.5) * pitch,
					(row + 0.5) * pitch,
					pitch * lerp(0.14, 0.92, full),
				)
			}
		}
	},
}

/* Those that go across. */

/** The five, still five. Each opens as it drifts, turns, and shuts to leave. */
const five: LoaderLook = {
	tall: 18,
	draw(pen, t, inks, stroke) {
		const { c, width, height } = pen
		const lap = Math.floor(t / 4.4)
		for (let n = 0; n < 5; n++) {
			const past = t - lap * 4.4 - n * 0.2
			if (past < 0 || past > DART) continue
			const open =
				snap(clamp((past - 0.2) / 0.6), 2) -
				snap(clamp((past - 1.75) / 0.55), 2)
			const by = oddTurn(lap * 5 + n, 7)
			const angle = by * snap(clamp((past - 0.45) / 1.5), 2.4)
			const at = dart(past) * (width + height) - height / 2
			c.fillStyle = inks.fill
			// Where there is little room they are small, and do not run together.
			const long = lerp(
				4,
				Math.min(height - 3, Math.max(6, width * 0.043)),
				open,
			)
			const thick = lerp(4, 2.4 * stroke, open)
			turned(pen, [at, height / 2], [long, thick], angle)
			turned(pen, [at, height / 2], [thick, long], angle)
		}
	},
}

/** A row of crosses that turn over, from the middle out. */
const crosses: LoaderLook = {
	tall: 16,
	draw(pen, t, inks, stroke) {
		const { c, width, height } = pen
		const count = Math.max(3, Math.floor((width / 18 - 1) / 2) * 2 + 1)
		const pitch = (width - height) / (count - 1)
		const middle = (count - 1) / 2
		const period = 2.5
		c.fillStyle = inks.fill
		for (let n = 0; n < count; n++) {
			const far = Math.abs(n - middle)
			const side = Math.sign(n - middle) || 1
			const late = dartAt(far / middle) * 0.8
			const lap = Math.floor((t - late) / period)
			const past = t - late - lap * period
			let angle = 0
			for (let each = Math.max(0, lap - 8); each < lap; each++)
				angle += oddTurn(far * 31 + each, 8)
			if (lap > 8) angle += (lap % 2) * 45
			const go = snap(clamp(past / 0.75))
			if (lap >= 0) angle += oddTurn(far * 31 + lap, 8) * go
			const flex = lap >= 0 ? Math.sin(Math.PI * clamp(past / 0.75)) : 0
			const long = lerp(8, height - 2, flex)
			const at: [number, number] = [
				width / 2 + (n - middle) * pitch,
				height / 2,
			]
			turned(pen, at, [long, 2 * stroke], angle * side)
			turned(pen, at, [2 * stroke, long], angle * side)
		}
	},
}

/** The cells stay put, and swell as the five go by beneath them. */
const passing: LoaderLook = {
	tall: 10,
	draw(pen, t, inks) {
		const { c, width, height } = pen
		const count = Math.floor(width / 10)
		const pitch = width / count
		c.fillStyle = inks.fill
		for (let n = 0; n < count; n++) {
			const x = (n + 0.5) * pitch
			let swell = 0
			for (let each = 0; each < 5; each++) {
				const past = (t % 3.7) - each * 0.24
				if (past <= 0 || past >= DART) continue
				const front = dart(past) * (width + 60) - 30
				swell = Math.max(swell, 1 - Math.abs(x - front) / 17)
			}
			block(pen, x, height / 2, lerp(2, height, clamp(swell)))
		}
	},
}

/** A line opens from the middle, parts, and leaves by both ends. */
const part: LoaderLook = {
	tall: 14,
	draw(pen, t, inks, stroke) {
		const { c, width, height } = pen
		const [middle, period] = [width / 2, 2]
		c.fillStyle = inks.fill
		for (let lap = Math.floor(t / period); lap >= 0; lap--) {
			const past = t - lap * period
			if (past > DART + 0.9) break
			const outer = past < DART ? dart(past) : 1
			const inner = past < 0.9 ? 0 : dart(past - 0.9)
			const cap = (after: number): number =>
				lerp(
					2 * stroke,
					height,
					snap(clamp((after - 0.3) / 0.4), 2) -
						snap(clamp((after - 1.8) / 0.4), 2),
				)
			for (const side of [-1, 1]) {
				const from = middle + side * inner * middle
				const to = middle + side * outer * middle
				block(pen, (from + to) / 2, height / 2, Math.abs(to - from), 2 * stroke)
				if (past < DART) block(pen, to, height / 2, 3 * stroke, cap(past))
				if (past > 0.9)
					block(pen, from, height / 2, 3 * stroke, cap(past - 0.9))
			}
		}
	},
}

/** One wide figure, redrawn from the middle out, again and again. */
const frieze: LoaderLook = {
	tall: 20,
	draw(pen, t, inks) {
		const { c, width } = pen
		const [pitch, period] = [4, 2.6]
		const half = Math.floor(width / pitch / 2)
		const isOn = (far: number, row: number, lap: number): number => {
			if (lap < 0) return 0
			// A rail that is broken here and there, posts, and what they hold up.
			const place = far % 4
			const kind = Math.floor(hash(far >> 2, lap, 4) * 5)
			if (row === 0) return kind === 4 && place > 0 ? 0 : 1
			if (row === 1) return place === 0 && kind < 3 ? 1 : 0
			return (kind === 0 && place < 3) ||
				(kind === 1 && place === 0) ||
				(kind === 4 && place === 2)
				? 1
				: 0
		}
		c.fillStyle = inks.fill
		for (let far = 0; far < half; far++) {
			const late = dartAt(far / half) * 0.75
			const lap = Math.floor((t - late) / period)
			const past = clamp((t - late - lap * period) / 0.34)
			for (let row = 0; row <= 2; row++) {
				const full =
					past < 0.5
						? isOn(far, row, lap - 1) * (1 - expOut(past * 2, 2))
						: isOn(far, row, lap) * expOut(past * 2 - 1, 2)
				const size = Math.max(row === 0 ? 1.4 : 0, full * (pitch + 0.05))
				for (const x of [far, -1 - far])
					for (const y of row === 0 ? [0] : [row, -row])
						block(pen, width / 2 + (x + 0.5) * pitch, (y + 2.5) * pitch, size)
			}
		}
	},
}

/** The rings, let out along the page. */
const swells: LoaderLook = {
	tall: 24,
	draw(pen, t, inks) {
		const { c, width, height } = pen
		const pitch = height / 3
		const half = Math.floor(width / pitch / 2)
		c.fillStyle = inks.fill
		for (let x = -half + 1; x < half; x++) {
			for (let y = -1; y <= 1; y++) {
				const far = Math.hypot(x, y * 1.6) / half
				let swell = 0
				for (let each = 0; each < 4; each++) {
					const past = (t % 3.4) - each * 0.26
					if (past <= 0 || past >= DART) continue
					const front = dart(past) * 1.2 - 0.1
					swell = Math.max(swell, 1 - (Math.abs(far - front) * half) / 2.3)
				}
				block(
					pen,
					width / 2 + x * pitch,
					height / 2 + y * pitch,
					pitch * lerp(0.2, 0.92, clamp(swell)),
				)
			}
		}
	},
}

/** Those that are square, and those that go across. */
export const SPINS = { redraw, wind, drift, bare, rings, through }
export const FLATS = { five, crosses, passing, part, frieze, swells }
export type SpinName = keyof typeof SPINS
export type FlatName = keyof typeof FLATS
export const LOADERS: Record<FlatName | SpinName, LoaderLook> = {
	...SPINS,
	...FLATS,
}
