import { clamp, hash } from "../../../../src/random.ts"
import { cellsFor, fit, meltCells, throughCells } from "./cells.ts"
import type { Figure } from "./figures.ts"
import { BARE, drawFigure, INNER, MIDDLE, OUTER, SPARE } from "./figures.ts"
import type { Inks, Pen, Stroke } from "./pen.ts"
import { block, mix, turned } from "./pen.ts"
import type { Beat } from "./time.ts"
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

/** What the deck's dials say, where 1 is as it was drawn. */
export type Dials = {
	stroke: number
	/** How strong the ink is, from 0 to 1. */
	ink: number
	/** How many more rings of cells there are than there were. */
	finer: number
}

export type LoaderLook = {
	/** How tall one is that goes across, or nothing for a square one. */
	tall?: number
	draw: (pen: Pen, seconds: number, inks: Inks, dials: Dials) => void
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
): void => {
	const half = Math.min(pen.width, pen.height) / 2
	const thick = Math.max(1, half * 0.12 * stroke)
	drawFigure(pen, figure, half * 0.76, degrees, thick)
}

const quick = (by: number): number => 0.5 + by / 540
const square = ({ index }: Beat): number => (index % 2) * 45

/** The cells stay put, and the figure turns through them. */
const throughBeat = turning(0.7, quick, 6)
const throughFigure = shuffled(SPARE, 6)
const through: LoaderLook = {
	draw(pen, t, inks, { finer }) {
		const { index, from, by, rest, turn } = throughBeat(t)
		const n = cellsFor(pen.width, finer)
		const half = (n - 1) / 2
		const figure = between(
			fit(throughFigure(index), half),
			fit(throughFigure(index + 1), half),
			rest,
		)
		pen.c.fillStyle = inks.fill
		throughCells(pen, n, [{ figure, degrees: from + by * snap(turn) }])
	},
}

/** It comes apart as it turns, and is another figure when it is whole. */
const dissolveBeat = turning(0.55, (by) => 0.85 + by / 600, 7)
const dissolveFigure = shuffled(SPARE, 7)
const dissolve: LoaderLook = {
	draw(pen, t, inks, { finer }) {
		const { index, from, by, turn } = dissolveBeat(t)
		const n = cellsFor(pen.width, finer)
		const go = snap(turn, 3)
		const figure = fit(
			dissolveFigure(go < 0.5 ? index : index + 1),
			(n - 1) / 2,
		)
		const loose = Math.sin(Math.PI * clamp(turn)) ** 1.3
		pen.c.fillStyle = inks.fill
		throughCells(pen, n, [{ figure, degrees: from + by * go }], loose)
	},
}

/** The middle goes one way, and the edge the other. They land together. */
const counterBeat = turning(0.45, (by) => 0.5 + by / 640, 8)
const counterIn = shuffled(INNER, 8)
const counterOut = shuffled(OUTER, 9)
const counter: LoaderLook = {
	draw(pen, t, inks, { stroke }) {
		const beat = counterBeat(t)
		const { index, by, rest, turn } = beat
		const go = snap(turn)
		const other = oddTurn(index, 21)
		pen.c.strokeStyle = inks.fill
		const change = (figures: (index: number) => Figure): Figure =>
			between(figures(index), figures(index + 1), rest)
		drawn(pen, change(counterOut), square(beat) + by * go, stroke)
		drawn(pen, change(counterIn), square(beat) - other * go, stroke)
	},
}

/** Three rings, each a little behind the one within it. */
const trailBeat = turning(0.4, (by) => 0.8 + by / 640, 10)
const trailFigures = [
	shuffled(INNER, 10),
	shuffled(MIDDLE, 11),
	shuffled(OUTER, 12),
]
const trail: LoaderLook = {
	draw(pen, t, inks, { stroke }) {
		const beat = trailBeat(t)
		const { index, by, rest, turn } = beat
		pen.c.strokeStyle = inks.fill
		trailFigures.forEach((figures, ring) => {
			const go = snap(clamp((turn - ring * 0.16) / 0.68))
			const figure = between(figures(index), figures(index + 1), rest)
			drawn(pen, figure, square(beat) + by * go, stroke)
		})
	},
}

/* The places a mark goes through: born, two rings, the edge, and gone. */
const BARS: Stroke[] = [
	[0, 0, 0, 0],
	[2, 0, 2, 0.7],
	[4, 0, 4, 1.4],
	[6, 0, 6, 1.4],
	[9, 0, 9, 1.4],
]
const CORNERS: Stroke[] = [
	[0, 0, 0, 0],
	[1.5, 1.5, 1.5, 0.6],
	[3, 3, 3, 2],
	[4.4, 4.4, 4.4, 3],
	[7, 7, 7, 5.6],
]
/**
 * One rule: at every turn, all there is moves out a place, and something new
 * is born in the middle. Every other place turns the other way.
 */
const outwardBeat = turning(0.3, (by) => 0.75 + by / 700, 13)
const outward: LoaderLook = {
	draw(pen, t, inks, { finer }) {
		const beat = outwardBeat(t)
		const { index, by, turn } = beat
		const go = snap(turn, 3)
		const n = cellsFor(pen.width, finer)
		const half = (n - 1) / 2
		const layers = [0, 1, 2, 3].map((place) => {
			const kind = hash(index - place + 40, 13, 1) < 0.5 ? BARS : CORNERS
			const [from] = fit([kind[place]!], half)
			const [to] = fit([kind[place + 1]!], half)
			const figure: Figure = [
				from!.map((at, side) => lerp(at, to![side]!, go)) as unknown as Stroke,
			]
			const way = place % 2 === 0 ? 1 : -1
			return { figure, degrees: square(beat) + way * by * go }
		})
		pen.c.fillStyle = inks.fill
		throughCells(pen, n, layers, Math.sin(Math.PI * clamp(turn)) * 0.3)
	},
}

/** Strokes where it is small, and cells where there is room for them. */
const pairBeat = turning(0.42, (by) => 0.36 + by / 800, 4)
const pairFigure = shuffled(BARE, 4)
const pair: LoaderLook = {
	draw(pen, t, inks, { stroke, finer }) {
		const { index, from, by, rest, turn } = pairBeat(t)
		const degrees = from + by * snap(turn)
		const [now, next] = [pairFigure(index), pairFigure(index + 1)]
		if (pen.width < 40) {
			pen.c.strokeStyle = inks.fill
			drawn(pen, between(now, next, rest), degrees, stroke)
			return
		}
		const n = cellsFor(pen.width, finer)
		const half = (n - 1) / 2
		pen.c.fillStyle = inks.fill
		const figure = between(fit(now, half), fit(next, half), rest)
		throughCells(pen, n, [{ figure, degrees }])
	},
}

/** How long it waits after each try, in seconds, and how long a try is. */
const WAITS = [1, 2, 4, 8]
const TRY = 1.5
const ALL = WAITS.reduce((sum, wait) => sum + wait + TRY, 0)
/** Where it is among its tries: `left` is nothing while it is trying. */
export function backoff(seconds: number) {
	let past = seconds % ALL
	let tries = Math.floor(seconds / ALL) * WAITS.length
	for (const wait of WAITS) {
		if (past < TRY) return { tries, trying: past / TRY, left: 0, wait }
		past -= TRY
		tries++
		if (past < wait) return { tries, trying: 0, left: wait - past, wait }
		past -= wait
	}
	return { tries, trying: 0, left: 0, wait: 1 }
}
/** It tries, and waits twice as long as last time while its edge runs down. */
const again: LoaderLook = {
	draw(pen, t, inks, { stroke }) {
		const { tries, trying, left, wait } = backoff(t)
		const degrees = (tries % 2) * 45 + 225 * snap(trying, 3)
		pen.c.strokeStyle = left > 0 ? inks.soft : inks.fill
		const arm = left > 0 ? 1.6 : lerp(1.6, 5.4, Math.sin(Math.PI * trying))
		drawn(pen, [[0, 0, arm, 0]], degrees, stroke)
		if (left === 0) return
		const edge = 4.6 * expOut(clamp((wait - left) / 0.35), 5) * (left / wait)
		drawn(pen, [[4.6, 0, 4.6, edge]], (tries % 2) * 45, stroke)
	},
}

/* Those that go across. */

/** What is not doing anything is fainter still. */
const faint = (inks: Inks, ink: number): string =>
	mix(`transparent`, inks.fill, ink)

/** Up in an instant, and slowly away. */
const strike = (past: number, slow: number): number =>
	past <= 0
		? 0
		: past < 0.2
			? expOut(past / 0.2, 2)
			: Math.exp(-(past - 0.2) / slow)

/** One wide figure in faint ink, that melts from one state to the next. */
const frieze: LoaderLook = {
	tall: 30,
	draw(pen, t, inks, { ink }) {
		const [pitch, period, rows] = [6, 3.4, 5]
		const half = Math.max(1, pen.width / pitch / 2)
		const isOn = (far: number, row: number, lap: number): boolean => {
			if (lap < 0) return false
			// A rail that is broken here and there, posts, and what they hold up.
			const place = far % 4
			const kind = Math.floor(hash(far >> 2, lap, 4) * 5)
			if (row === 0) return kind !== 4 || place === 0
			if (row === 1) return place === 0 && kind < 3
			return (
				(kind === 0 && place < 3) ||
				(kind === 1 && place === 0) ||
				(kind === 4 && place === 2)
			)
		}
		meltCells(
			pen,
			rows,
			(x, y) => {
				const far = x < 0 ? -1 - x : x
				const row = Math.abs(y)
				// The front is ragged: near cells may go well after far ones.
				const late = dartAt(far / half) * 0.7 + hash(far, row, 6) * 0.55
				const lap = Math.floor((t - late) / period)
				const past = clamp((t - late - lap * period) / 0.7)
				const [was, is] = [isOn(far, row, lap - 1), isOn(far, row, lap)]
				if (was && is) return 1 - 0.34 * Math.sin(Math.PI * past)
				if (was) return 1 - snap(past, 2)
				return is ? snap(past, 2) : 0.3 * Math.sin(Math.PI * past)
			},
			faint(inks, ink),
			1.25,
		)
	},
}

/** Rings let out along the page: large, faint, and ragged at the edge. */
const swells: LoaderLook = {
	tall: 56,
	draw(pen, t, inks, { ink }) {
		const { c, width, height } = pen
		const [rows, period] = [5, 3.6]
		const pitch = height / rows
		const half = Math.max(1, Math.floor(width / pitch / 2))
		c.fillStyle = faint(inks, ink)
		for (let x = -half; x <= half; x++) {
			for (let y = -2; y <= 2; y++) {
				const far = Math.min(1, Math.hypot(x, y * 1.4) / (half + 1))
				let full = 0
				for (let ring = 0; ring < 3; ring++) {
					const stray = hash(Math.abs(x), Math.abs(y), ring) ** 2 * 0.75
					const late = dartAt(far) + ring * 0.42 + stray
					for (const lap of [0, 1]) {
						const past = t - lap * period - late
						const here = past - Math.floor(past / period) * period
						if (past > 0) full = Math.max(full, strike(here, 0.24))
					}
				}
				block(
					pen,
					width / 2 + x * pitch,
					height / 2 + y * pitch,
					pitch * lerp(0.16, 0.9, full),
				)
			}
		}
	},
}

/** The cells stay put, and swell as the dots go by beneath them. */
const passing: LoaderLook = {
	tall: 10,
	draw(pen, t, inks, { ink }) {
		const { c, width, height } = pen
		const cells = Math.floor(width / 10)
		const pitch = width / cells
		// Where there is little room there is one, and it takes its time.
		const dots = width < 200 ? 1 : width < 420 ? 3 : 5
		const past = t % (DART + dots * 0.24 + 0.5)
		for (let n = 0; n < cells; n++) {
			const x = (n + 0.5) * pitch
			let swell = 0
			for (let each = 0; each < dots; each++) {
				const here = past - each * 0.24
				if (here <= 0 || here >= DART) continue
				const front = dart(here) * (width + 60) - 30
				swell = Math.max(swell, 1 - Math.abs(x - front) / 17)
			}
			const full = clamp(swell)
			c.fillStyle = mix(faint(inks, ink), inks.fill, full)
			block(pen, x, height / 2, lerp(2, height, full))
		}
	},
}

/** The five, on a grid. Each place opens to a cross, and turns, as one passes. */
const gridded: LoaderLook = {
	tall: 18,
	draw(pen, t, inks, { ink }) {
		const { c, width, height } = pen
		// As they drift they are a whole number of places apart.
		const apart = width * (0.2 / 4.5)
		const pitch = apart / Math.max(1, Math.round(apart / 24))
		const [step, small] = [Math.max(pitch, 14), 3]
		const half = Math.floor((width - height) / step / 2)
		const past = t % 4
		for (let n = -half; n <= half; n++) {
			const x = width / 2 + n * step
			let [open, angle] = [0, 0]
			for (let each = 0; each < 5; each++) {
				const here = past - each * 0.2
				if (here <= 0 || here >= DART) continue
				const by = (dart(here) * (width + 80) - 40 - x) / step
				const wide = clamp(1.25 - Math.abs(by))
				if (wide <= open) continue
				open = wide
				angle = 135 * snap(clamp(by * 0.6 + 0.5), 2)
			}
			const full = snap(open, 1.5)
			const long = lerp(small, Math.min(height - 3, step - 3), full)
			const thick = lerp(small, 2.4, full)
			c.fillStyle = mix(faint(inks, ink), inks.fill, full)
			turned(pen, [x, height / 2], [long, thick], angle)
			turned(pen, [x, height / 2], [thick, long], angle)
		}
	},
}

/** Five crosses, and only ever five, that turn over from the middle out. */
const five: LoaderLook = {
	tall: 18,
	draw(pen, t, inks, { stroke }) {
		const { c, width, height } = pen
		const period = 2.5
		c.fillStyle = inks.fill
		for (let n = -2; n <= 2; n++) {
			const far = Math.abs(n)
			const late = dartAt(far / 2) * 0.8
			const lap = Math.floor((t - late) / period)
			const past = clamp((t - late - lap * period) / 0.75)
			const by = lap < 0 ? 0 : oddTurn(far * 31 + lap, 8) * snap(past)
			// Every turn is odd, so it has always stood square or diagonal.
			const angle = (Math.max(0, lap) % 2) * 45 + by
			const long = lerp(9, 15, lap < 0 ? 0 : Math.sin(Math.PI * past))
			const at: [number, number] = [width / 2 + n * 25, height / 2]
			const way = Math.sign(n) || 1
			turned(pen, at, [long, 2 * stroke], angle * way)
			turned(pen, at, [2 * stroke, long], angle * way)
		}
	},
}

/** A slot, and something far larger turning behind it. */
const sliceBeat = turning(0.35, (by) => 1.5 + by / 220, 15)
const slice: LoaderLook = {
	tall: 35,
	draw(pen, t, inks, { ink }) {
		const { c, width, height } = pen
		const rows = 5
		const pitch = height / rows
		const half = Math.floor(width / pitch / 2)
		const { from, by, turn } = sliceBeat(t)
		const angle = (-(from + by * snap(turn, 2.4)) * Math.PI) / 180
		const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
		c.fillStyle = faint(inks, ink)
		for (let x = -half; x <= half; x++) {
			for (let y = -2; y <= 2; y++) {
				const [px, py] = [
					Math.abs(x * cos - y * sin),
					Math.abs(x * sin + y * cos),
				]
				const [long, short] = [Math.max(px, py), Math.min(px, py)]
				// A cross as wide as the page, in a square two thirds as wide.
				const near = Math.min(short, Math.abs(long - half * 0.62) * 0.8)
				const grain = hash(Math.abs(x), Math.abs(y), 8) * 1.4
				const full = clamp((2 + grain - near) * 0.55)
				block(
					pen,
					width / 2 + x * pitch,
					height / 2 + y * pitch,
					pitch * lerp(0.16, 0.9, full),
				)
			}
		}
	},
}

/** Those that are square, and those that go across. */
export const SPINS = {
	through,
	dissolve,
	outward,
	counter,
	trail,
	pair,
	again,
}
export const FLATS = { five, gridded, passing, frieze, swells, slice }
export type SpinName = keyof typeof SPINS
export type FlatName = keyof typeof FLATS
export const LOADERS: Record<FlatName | SpinName, LoaderLook> = {
	...SPINS,
	...FLATS,
}
