import { clamp, hash } from "../../../../src/random.ts"
import type { Layer } from "./cells.ts"
import {
	ahead,
	behind,
	cellsFor,
	fit,
	meltCells,
	throughCells,
} from "./cells.ts"
import type { Figure } from "./figures.ts"
import { CROSS, drawFigure, INNER, OUTER, SPARE } from "./figures.ts"
import type { Inks, Pen, Stroke } from "./pen.ts"
import { block, mix, turned } from "./pen.ts"
import { spinner, warmth } from "./spinner.ts"
import { chase, DART, dart, dartAt, lerp, oddTurn, snap } from "./time.ts"

/** What the deck's dials say, where 1 is as it was drawn. */
export type Dials = {
	stroke: number
	/** How strong the ink is, from 0 to 1. */
	ink: number
	/** How many more rings of cells there are than there were. */
	finer: number
	/** How much of the way they are spread, from together to the full width. */
	spread: number
	/** How much of it changes at each beat, from 0 to 1. */
	change: number
	/** How strong a lens is. */
	lens: number
}

/** One of them, which knows where it is up to. */
export type Loader = {
	/** Goes on so many seconds, and says whether it is still moving. */
	step: (
		seconds: number,
		wanted: boolean,
		width: number,
		dials: Dials,
	) => boolean
	draw: (pen: Pen, inks: Inks, dials: Dials) => void
	/** How long until it tries again, or 0. */
	left?: () => number
}
export type LoaderLook = {
	/** How tall one is that goes across, or nothing for a square one. */
	tall?: number
	make: () => Loader
}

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

const inCells = (pen: Pen, layers: Layer[], finer: number): void => {
	const n = cellsFor(pen.width, finer)
	const fitted = layers.map(({ figure, degrees }) => ({
		figure: fit(figure, (n - 1) / 2),
		degrees,
	}))
	throughCells(pen, n, fitted)
}

/** One that turns, and how it is drawn. */
const turns = (
	make: () => ReturnType<typeof spinner>,
	draw: (pen: Pen, layers: Layer[], dials: Dials) => void,
): LoaderLook => ({
	make() {
		const [spin, warm] = [make(), warmth()]
		return {
			step(seconds, wanted) {
				const isTurning = spin.step(seconds, wanted)
				return warm.step(seconds, wanted) || isTurning
			},
			draw(pen, inks, dials) {
				const color = mix(inks.grey, inks.fill, warm.at())
				pen.c.strokeStyle = color
				pen.c.fillStyle = color
				draw(pen, spin.now(), dials)
			},
		}
	},
})

/** The cells stay put, and the figure turns through them. */
const through = turns(
	() =>
		spinner(
			[{ figures: SPARE, home: SPARE[0]!, way: 1 }],
			0.7,
			(by) => 0.5 + by / 540,
			6,
		),
	(pen, layers, { finer }) => {
		inCells(pen, layers, finer)
	},
)

/** The middle goes one way, and the edge the other. They land together. */
const crossed = () =>
	spinner(
		[
			{ figures: OUTER, home: CROSS.outer, way: 1 },
			{ figures: INNER, home: CROSS.inner, way: -1 },
		],
		0.45,
		(by) => 0.5 + by / 640,
		8,
	)
const strokes = (pen: Pen, layers: Layer[], { stroke }: Dials): void => {
	for (const { figure, degrees } of layers) drawn(pen, figure, degrees, stroke)
}
const counter = turns(crossed, strokes)

/** The same, in strokes where it is small, and cells where there is room. */
const pair = turns(crossed, (pen, layers, dials) => {
	if (pen.width < 40) strokes(pen, layers, dials)
	else inCells(pen, layers, dials.finer)
})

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
/** What stands at each place when it is at rest. */
const RESTS = [BARS, BARS, CORNERS, BARS]

/** Two soft knocks, and quiet. */
const heartbeat = (past: number): number => {
	const knock = (at: number, k: number): number =>
		at < 0 ? 0 : Math.min(at / 0.07, 1) * Math.exp(-Math.max(0, at - 0.1) / k)
	return Math.max(knock(past, 0.09), 0.75 * knock(past - 0.32, 0.13))
}
const BEAT = 0.95

/** The middle beats twice, and at the second beat all there is moves out. */
const pulse: LoaderLook = {
	make() {
		const warm = warmth()
		let kinds = RESTS
		let [index, past, base, by] = [0, 0, 0, 0]
		let mode: `beat` | `home` | `move` | `still` = `still`
		const takes = (): number => (mode === `beat` ? BEAT : 0.7 + by / 700)
		return {
			step(seconds, wanted) {
				if (mode === `still` && wanted) mode = `beat`
				const isWarm = warm.step(seconds, wanted)
				if (mode === `still`) return isWarm
				past += seconds
				if (past < takes()) return true
				past -= takes()
				if (mode === `beat`) {
					mode = `move`
					by = oddTurn(++index, 13)
					return true
				}
				base = by % 90 === 0 ? base : 45 - base
				if (mode === `move`) {
					const born = hash(index, 13, 1) < 0.5 ? BARS : CORNERS
					kinds = [born, ...kinds.slice(0, 3)]
				} else kinds = RESTS
				if (wanted) mode = `beat`
				else if (mode === `move`) [mode, by] = [`home`, base]
				else [mode, past] = [`still`, 0]
				return true
			},
			draw(pen, inks, { finer }) {
				const n = cellsFor(pen.width, finer)
				const half = (n - 1) / 2
				const go = snap(clamp(past / takes()), 3)
				const layers: Layer[] = []
				kinds.forEach((kind, place) => {
					// The middle is a speck, but for what the beats do to it.
					if (place === 0 && mode !== `move`) return
					const from = kind[place]!
					const to =
						mode === `move`
							? kind[place + 1]!
							: mode === `home`
								? RESTS[place]![place]!
								: from
					const [now, next] = [fit([from], half), fit([to], half)]
					const share = mode === `beat` || mode === `still` ? 0 : go
					const way = mode === `home` || place % 2 === 0 ? 1 : -1
					layers.push({
						figure: [
							now[0]!.map((at, side) =>
								lerp(at, next[0]![side]!, share),
							) as unknown as Stroke,
						],
						degrees: base + way * by * share,
					})
				})
				if (mode === `beat`) {
					const arm = 1.7 * heartbeat(past) - 0.25
					if (arm > -0.2)
						layers.push({ figure: [[0, 0, Math.max(0, arm), 0]], degrees: 0 })
				} else if (mode !== `move`)
					layers.push({ figure: [[0, 0, 0, 0]], degrees: 0 })
				pen.c.fillStyle = mix(inks.grey, inks.fill, warm.at())
				throughCells(pen, n, layers)
			},
		}
	},
}

/** How long it waits after each try, in seconds, and how long a try is. */
const WAITS = [1, 2, 4, 8]
const TRY = 1.5
/**
 * It tries, and waits twice as long as last time while its edge runs down.
 * When it is through, its last try opens to a cross, and stays.
 */
const again: LoaderLook = {
	make() {
		const [out, into] = [5.5, 1.6]
		let [tries, past, base, from] = [0, 0, 0, out]
		let mode: `done` | `still` | `try` | `wait` = `still`
		let heat = 0
		const wait = (): number => WAITS[Math.min(tries, WAITS.length) - 1] ?? 1
		const by = (): number => (mode === `done` ? (base === 0 ? 270 : 225) : 225)
		return {
			step(seconds, wanted) {
				if (mode === `still` && wanted)
					[mode, tries, past, from] = [`try`, 0, 0, out]
				else if (mode === `wait` && !wanted)
					[mode, past, from] = [`done`, 0, into]
				heat = chase(heat, mode === `try` ? 1 : 0, seconds, 1.2)
				if (mode === `done` && past < TRY) heat = chase(heat, 1, seconds, 0.6)
				if (mode === `still`) return heat > 0
				past += seconds
				if (mode === `wait`) {
					if (past < wait()) return true
					;[mode, past, from] = [`try`, 0, into]
					return true
				}
				// Word came while it was trying, so this is the one that works.
				if (mode === `try` && !wanted && past < TRY / 2) mode = `done`
				if (past < TRY) return true
				base = by() % 90 === 0 ? base : 45 - base
				if (mode === `done`) [mode, base] = [`still`, 0]
				else [mode, tries] = [`wait`, tries + 1]
				past = 0
				return true
			},
			draw(pen, inks, { stroke }) {
				const at = clamp(past / TRY)
				const isGoing = mode === `try` || mode === `done`
				const degrees = base + (isGoing ? by() * snap(at, 3) : 0)
				pen.c.strokeStyle = mix(inks.grey, inks.fill, heat)
				const wave = Math.sin(Math.PI * at)
				const arm =
					mode === `still` || (mode === `done` && at > 0.5)
						? out
						: isGoing
							? lerp(at < 0.5 ? from : into, out, wave)
							: into
				drawn(pen, [[0, 0, arm, 0]], degrees, stroke)
				if (mode !== `wait`) return
				const opens = 1 - Math.exp(-past / 0.07)
				const edge = 4.6 * opens * (1 - past / wait())
				drawn(pen, [[4.6, 0, 4.6, edge]], base, stroke)
			},
			left: () => (mode === `wait` ? wait() - past : 0),
		}
	},
}

/* Those that go across. */

/** What is not doing anything is fainter still. */
const faint = (inks: Inks, ink: number): string =>
	mix(`transparent`, inks.fill, ink)
/** Grey at rest, and its own faint color when it is wanted. */
const tinted = (inks: Inks, ink: number, warm: number): string =>
	mix(mix(`transparent`, inks.soft, 0.34), faint(inks, ink), warm)

/** Five crosses that turn over from the middle out, and never grow. */
const five: LoaderLook = {
	tall: 18,
	make() {
		const [period, takes] = [2.5, 0.75]
		const late = (far: number): number => dartAt(far / 2) * 0.8
		const crosses = [0, 1, 2].map((far) => ({
			far,
			warm: warmth(),
			laps: 0,
			next: late(far),
			base: 0,
			by: 0,
			past: takes,
		}))
		let [clock, was] = [0, false]
		return {
			step(seconds, wanted) {
				if (wanted !== was) {
					was = wanted
					clock = 0
					for (const cross of crosses)
						cross.next = late(cross.far) * (wanted ? 1 : 0.5)
				}
				clock += seconds
				let isMoving = false
				for (const cross of crosses) {
					cross.past = Math.min(takes, cross.past + seconds)
					const isTurning = cross.past < takes
					if (!isTurning && cross.by !== 0) {
						cross.base = cross.by % 90 === 0 ? cross.base : 45 - cross.base
						cross.by = 0
					}
					const isDue = clock >= cross.next
					// When it is over, one that stands on a slant turns upright.
					if (!isTurning && isDue && (wanted || cross.base !== 0)) {
						cross.by = wanted ? oddTurn(cross.far * 31 + ++cross.laps, 8) : 45
						cross.past = 0
						cross.next += period
					}
					const isOn = wanted ? isDue || cross.warm.at() > 0 : !isDue
					const isWarm = cross.warm.step(seconds, isOn)
					isMoving ||= isWarm || isTurning || cross.by !== 0
				}
				return isMoving || wanted
			},
			draw(pen, inks, { stroke, spread }) {
				const { width, height, c } = pen
				const apart = lerp(20, width / 5, spread)
				for (let n = -2; n <= 2; n++) {
					const { base, by, past, warm } = crosses[Math.abs(n)]!
					const way = Math.sign(n) || 1
					const angle = (base + by * snap(past / takes)) * way
					const at: [number, number] = [width / 2 + n * apart, height / 2]
					c.fillStyle = mix(inks.grey, inks.fill, warm.at())
					turned(pen, at, [13, 2 * stroke], angle)
					turned(pen, at, [2 * stroke, 13], angle)
				}
			},
		}
	},
}

/**
 * A rail that is broken here and there, posts, and what they hold up. At rest
 * there is only every other post.
 */
const isOn = (far: number, row: number, kind: number): boolean => {
	const place = far % 4
	if (row === 0) return kind !== 4 || place === 0
	if (row === 1) return place === 0 && kind < 3
	return (
		(kind === 0 && place < 3) ||
		(kind === 1 && place === 0) ||
		(kind === 4 && place === 2)
	)
}
const atRest = (bay: number): number => (bay % 2 === 0 ? 2 : 3)

/**
 * One wide figure that is always there. While it is wanted, a little of it
 * changes at each beat of a calm heart, and afterward it goes back.
 */
const frieze = (tall: number, isUnderLens: boolean): LoaderLook => ({
	tall,
	make() {
		const [rows, pitch, melts] = [5, 6, 0.75]
		type Bay = {
			was: number
			is: number
			/** How long ago it began to change, which can be yet to come. */
			past: number
			to: number
		}
		const bays: Bay[] = []
		const warm = warmth()
		let [knocks, clock, was, glass] = [0, 0, false, 0]
		const turn = (bay: Bay, to: number, late: number): void => {
			// One that has not melted yet goes on from where it is.
			if (bay.past < melts + 0.25) return
			bay.was = bay.is
			;[bay.is, bay.past] = [to, -late]
		}
		return {
			step(seconds, wanted, width, { change }) {
				const count = Math.max(1, Math.ceil(width / pitch / 2 / 4))
				bays.length = Math.min(bays.length, count)
				for (let n = bays.length; n < count; n++)
					bays.push({ was: atRest(n), is: atRest(n), past: 9, to: 0 })
				for (const bay of bays) bay.past += seconds
				if (wanted !== was) {
					was = wanted
					;[clock, glass] = [wanted ? -1.6 : 0, wanted ? 0 : glass]
					if (wanted)
						bays.forEach((bay, n) => {
							const to = Math.floor(hash(n, knocks, 4) * 5)
							turn(bay, to, dartAt(n / count) * 0.55)
						})
				}
				clock += seconds
				if (wanted) {
					glass += seconds
					// Two knocks to a beat, and the second is the softer.
					const at = Math.floor(clock / 1.25) * 2 + (clock % 1.25 > 0.3 ? 1 : 0)
					if (clock > 0 && at !== knocks) {
						knocks = at
						const share = change * (at % 2 === 0 ? 1 : 0.5)
						const sure = Math.floor(hash(at, 3, 7) * count)
						bays.forEach((bay, n) => {
							if (n !== sure && hash(n, at, 8) > share) return
							const step = 1 + Math.floor(hash(n, at, 9) * 4)
							turn(bay, (bay.is + step) % 5, 0)
						})
					}
				} else
					bays.forEach((bay, n) => {
						// It goes home from its ends in.
						if (bay.is !== atRest(n) && clock > (1 - n / count) * 0.9)
							turn(bay, atRest(n), hash(n, 1, 1) * 0.2)
					})
				const isWarm = warm.step(seconds, wanted)
				return (
					wanted ||
					isWarm ||
					bays.some((bay, n) => bay.past < 1.2 || bay.is !== atRest(n))
				)
			},
			draw(pen, inks, { ink, lens }) {
				const half = pen.width / pitch / 2
				const reach = 8
				const period = DART + 1.1
				const front = dart(glass % period) * (half + reach * 2) - reach
				const power = 1 + 2 * lens * warm.at()
				const seen = (x: number) => {
					const by = x - front
					const out = Math.abs(by) / reach
					if (out >= 1) return { at: x, scale: 1 }
					const { at, scale } = behind(out, power)
					return { at: Math.abs(front + Math.sign(by) * at * reach), scale }
				}
				meltCells(
					pen,
					{ rows, pitch },
					(x, y) => {
						const far = x < 0 ? -1 - x : x
						const row = Math.abs(y)
						const bay = bays[far >> 2]
						if (!bay) return 0
						const late = hash(far, row, 6) * 0.25
						const past = clamp((bay.past - late) / melts)
						const [before, now] = [
							isOn(far, row, bay.was),
							isOn(far, row, bay.is),
						]
						if (before && now)
							return bay.was === bay.is ? 1 : 1 - 0.3 * Math.sin(Math.PI * past)
						if (before) return 1 - snap(past, 2)
						return now ? snap(past, 2) : 0
					},
					tinted(inks, ink, warm.at()),
					1.25,
					isUnderLens && warm.at() > 0 ? seen : undefined,
				)
			},
		}
	},
})

/** One whose clock starts over each time, and which only cools at the end. */
const timed = (
	tall: number,
	draw: (
		pen: Pen,
		seconds: number,
		warm: number,
		inks: Inks,
		dials: Dials,
	) => void,
): LoaderLook => ({
	tall,
	make() {
		const warm = warmth()
		let clock = 0
		return {
			step(seconds, wanted) {
				const isWarm = warm.step(seconds, wanted)
				clock = isWarm ? clock + seconds : 0
				return isWarm
			},
			draw(pen, inks, dials) {
				draw(pen, clock, warm.at(), inks, dials)
			},
		}
	},
})

/** A row of specks that never move, and the dots going by above, as lenses. */
const lenses = timed(26, (pen, seconds, warm, inks, { ink, lens }) => {
	const { c, width, height } = pen
	const [reach, power] = [30, 1 + 5 * lens * warm]
	const count = Math.floor(width / 8)
	const pitch = width / count
	const dots = width < 240 ? 1 : width < 560 ? 3 : 5
	// They never drift so near together that two are over the same speck.
	const gap = Math.max(0.2, ((reach * 2) / width) * 4.5)
	const past = seconds % (DART + (dots - 1) * gap + 0.4)
	const fronts = Array.from({ length: dots }, (_, n) => past - n * gap)
		.filter((here) => here > 0 && here < DART)
		.map((here) => dart(here) * (width + reach * 2) - reach)
	for (let n = 0; n < count; n++) {
		const x = (n + 0.5) * pitch
		const front = fronts.find((at) => Math.abs(x - at) < reach)
		const by = front === undefined ? 0 : (x - front) / reach
		const scale =
			front === undefined ? 1 : power / ((power - 1) * Math.abs(by) + 1) ** 2
		const to =
			front === undefined
				? x
				: front + Math.sign(by) * ahead(Math.abs(by), power) * reach
		const large = clamp((scale - 1) / 3)
		c.fillStyle = mix(tinted(inks, ink, warm), inks.fill, large)
		block(pen, to, height / 2, Math.min(height, Math.max(1.6, 3 * scale)))
	}
})

/** Rows of specks, `seen` through whatever is over them. */
function field(
	pen: Pen,
	pitch: number,
	seen: (x: number, y: number) => { x: number; y: number; scale: number },
	color: (large: number) => string,
): void {
	const still = color(0)
	const { width, height } = pen
	const [across, down] = [
		Math.floor(width / pitch / 2),
		Math.floor(height / pitch / 2),
	]
	for (let row = -down; row <= down; row++) {
		for (let column = -across; column <= across; column++) {
			const { x, y, scale } = seen(column * pitch, row * pitch)
			pen.c.fillStyle = scale === 1 ? still : color(clamp((scale - 1) / 2))
			block(
				pen,
				width / 2 + x,
				height / 2 + y,
				Math.max(1, pitch * 0.4 * scale),
			)
		}
	}
}

/** One large lens, that goes across a field in the time of one dot. */
const glass = timed(42, (pen, seconds, warm, inks, { ink, lens }) => {
	const reach = 46
	const power = 1 + 2.6 * lens * warm
	const front =
		dart(seconds % (DART + 0.35)) * (pen.width + reach * 2) -
		pen.width / 2 -
		reach
	const still = tinted(inks, ink, warm)
	field(
		pen,
		6,
		(x, y) => {
			const far = Math.hypot(x - front, y)
			if (far >= reach) return { x, y, scale: 1 }
			const out = far / reach
			const grows = far === 0 ? 1 : (ahead(out, power) * reach) / far
			const scale = power / ((power - 1) * out + 1) ** 2
			return { x: front + (x - front) * grows, y: y * grows, scale }
		},
		(large) => mix(still, inks.fill, large),
	)
})

/** One ripple at a time, let out from the middle, that lifts what it passes. */
const ripple = timed(45, (pen, seconds, warm, inks, { ink, lens }) => {
	const reach = 30
	const far = pen.width / 2
	const front = dart(seconds % (DART + 0.7)) * (far + reach * 2) - reach
	const still = tinted(inks, ink, warm)
	field(
		pen,
		9,
		(x, y) => {
			const from = Math.hypot(x, y * 1.3)
			const by = (from - front) / reach
			if (Math.abs(by) >= 1 || from === 0) return { x, y, scale: 1 }
			// It is strongest where it begins, and spent at the ends.
			const power = 1 + 1.7 * lens * warm * (1 - 0.6 * clamp(front / far))
			const to = front + Math.sign(by) * ahead(Math.abs(by), power) * reach
			const grows = Math.max(0, to) / from
			const scale = power / ((power - 1) * Math.abs(by) + 1) ** 2
			return { x: x * grows, y: y * grows, scale }
		},
		(large) => mix(still, inks.fill, large),
	)
})

/** Those that are square, and those that go across. */
export const SPINS = { counter, through, pair, pulse, again }
export const FLATS = {
	five,
	frieze: frieze(30, false),
	peer: frieze(48, true),
	lenses,
	glass,
	ripple,
}
export type SpinName = keyof typeof SPINS
export type FlatName = keyof typeof FLATS
export const LOADERS: Record<FlatName | SpinName, LoaderLook> = {
	...SPINS,
	...FLATS,
}
