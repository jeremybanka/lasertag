import { clamp, hash } from "../../../../src/random.ts"
import { meltCells } from "./cells.ts"
import { domeOf } from "./dome.ts"
import type { Figure } from "./figures.ts"
import { CROSS, drawFigure, INNER, OUTER } from "./figures.ts"
import type { Inks, Pen } from "./pen.ts"
import { block, mix, turned } from "./pen.ts"
import type { Layer } from "./spinner.ts"
import { spinner, warmth } from "./spinner.ts"
import { chase, DART, dart, dartAt, lerp, oddTurn, snap } from "./time.ts"

/** What the deck's dials say, where 1 is as it was drawn. */
export type Dials = {
	stroke: number
	/** How strong the ink is, from 0 to 1. */
	ink: number
	/** How much of it changes at each beat, from 0 to 1. */
	change: number
	/** How much of it is left at rest, from 0 to 1. */
	keep: number
	/** How many times larger a lens makes what is in the middle. */
	times: number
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

/** The middle goes one way, and the edge the other. They land together. */
const counter = turns(
	() =>
		spinner(
			[
				{ figures: OUTER, home: CROSS.outer, way: 1 },
				{ figures: INNER, home: CROSS.inner, way: -1 },
			],
			0.45,
			(by) => 0.5 + by / 640,
			8,
		),
	(pen, layers, { stroke }) => {
		for (const { figure, degrees } of layers)
			drawn(pen, figure, degrees, stroke)
	},
)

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
			draw(pen, inks, { stroke }) {
				const { width, height, c } = pen
				const apart = width / 5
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

/** A rail that is broken here and there, posts, and what they hold up. */
const isLit = (place: number, row: number, kind: number): boolean => {
	if (row === 0) return kind !== 4 || place === 0
	if (row === 1) return place === 0 && kind < 3
	return (
		(kind === 0 && place < 3) ||
		(kind === 1 && place === 0) ||
		(kind === 4 && place === 2)
	)
}
/**
 * How soon a cell is cut away, from 1 for the first to go. What is farthest
 * from the rail goes first, and the rail itself goes last.
 */
const spareness = (far: number, row: number): number =>
	[0.05, 0.32, 0.66][row]! + hash(far, row, 11) * [0.27, 0.34, 0.34][row]!

/** Four columns of a wide figure, that change together. */
type Bay = {
	was: number
	is: number
	wasCut: boolean
	isCut: boolean
	/** How long ago it began to change, which can be yet to come. */
	past: number
}
const MELTS = 0.75
/** How much later each cell goes than the first of its bay. */
const RAGGED = 0.25

/** Changes one, unless it is not yet done with its last change. */
function turn(bay: Bay, to: number, isCut: boolean, late = 0): void {
	if (bay.past < MELTS + RAGGED) return
	;[bay.was, bay.wasCut] = [bay.is, bay.isCut]
	;[bay.is, bay.isCut, bay.past] = [to, isCut, -late]
}

/** How full one cell of it is. */
function fullOf(bay: Bay, far: number, row: number, keep: number): number {
	const place = ((far % 4) + 4) % 4
	const stays = spareness(far, row) < keep
	const before = isLit(place, row, bay.was) && (!bay.wasCut || stays)
	const now = isLit(place, row, bay.is) && (!bay.isCut || stays)
	const past = clamp((bay.past - hash(far, row, 6) * RAGGED) / MELTS)
	if (before && now)
		return bay.was === bay.is ? 1 : 1 - 0.3 * Math.sin(Math.PI * past)
	if (before) return 1 - snap(past, 2)
	return now ? snap(past, 2) : 0
}

/**
 * One wide figure that is always there. While it is wanted, a little of it
 * changes at each beat of a calm heart. When it is done, whatever it has
 * become is cut down to its bones, and stays so until it is wanted again.
 */
const cut: LoaderLook = {
	tall: 30,
	make() {
		const [rows, pitch] = [5, 6]
		const bays: Bay[] = []
		const warm = warmth()
		let [knocks, clock, was] = [0, 0, false]
		return {
			step(seconds, wanted, width, { change }) {
				const count = Math.max(1, Math.ceil(width / pitch / 2 / 4))
				bays.length = Math.min(bays.length, count)
				for (let n = bays.length; n < count; n++) {
					const kind = Math.floor(hash(n, 0, 4) * 5)
					bays.push({ was: kind, is: kind, wasCut: true, isCut: true, past: 9 })
				}
				for (const bay of bays) bay.past += seconds
				if (wanted !== was) [was, clock] = [wanted, 0]
				clock += seconds
				bays.forEach((bay, n) => {
					// It fills out from the middle, and is cut down from its ends in.
					const late = wanted ? dartAt(n / count) * 0.3 : (1 - n / count) * 0.7
					if (bay.isCut === wanted && clock > late) turn(bay, bay.is, !wanted)
				})
				// Two knocks to a beat, and the second is the softer.
				const beats = clock - 1.3
				const at = Math.floor(beats / 1.25) * 2 + (beats % 1.25 > 0.3 ? 1 : 0)
				if (wanted && beats > 0 && at !== knocks) {
					knocks = at
					const share = change * (at % 2 === 0 ? 1 : 0.5)
					const sure = Math.floor(hash(at, 3, 7) * count)
					bays.forEach((bay, n) => {
						if (n !== sure && hash(n, at, 8) > share) return
						const step = 1 + Math.floor(hash(n, at, 9) * 4)
						turn(bay, (bay.is + step) % 5, false)
					})
				}
				const isWarm = warm.step(seconds, wanted)
				return (
					wanted || isWarm || bays.some((bay) => !bay.isCut || bay.past < 1.1)
				)
			},
			draw(pen, inks, { ink, keep }) {
				meltCells(
					pen,
					{ rows, pitch },
					(far, row) => {
						const at = far < 0 ? -1 - far : far
						const bay = bays[at >> 2]
						return bay ? fullOf(bay, at, row, keep) : 0
					},
					tinted(inks, ink, warm.at()),
					1.25,
					(far) => ({ at: far, scale: 1 }),
				)
			},
		}
	},
}

/** The lens rises as it warms, and lies flat again when it is cold. */
const rising = (times: number, warm: number): ReturnType<typeof domeOf> =>
	domeOf(lerp(1, times, warm))

/**
 * The same figure under a fisheye as wide as the page. At each beat it all
 * moves out a bay from the middle, where the next is born.
 */
const globe: LoaderLook = {
	tall: 130,
	make() {
		const [rows, pitch, beat, takes] = [5, 5, 1.5, 0.95]
		const warm = warmth()
		// The bay that is in the middle, and how far it is on its way out.
		let [born, past, rests] = [0, 0, 1]
		return {
			step(seconds, wanted) {
				rests = chase(rests, wanted ? 0 : 1, seconds, 1.4)
				const isWarm = warm.step(seconds, wanted)
				if (wanted || past > 0) past += seconds
				if (past >= beat) {
					born++
					past = wanted ? past - beat : 0
				}
				return isWarm || past > 0 || rests < 1
			},
			draw(pen, inks, { ink, keep, times }) {
				const cells = pen.width / 2 / pitch
				const { behind } = rising(times, warm.at())
				const out = snap(clamp(past / takes), 3) * 4
				meltCells(
					pen,
					{ rows, pitch },
					(far, row) => {
						const id = born - Math.floor(far / 4)
						const kind = Math.floor(hash(id, 2, 4) * 5)
						const place = ((far % 4) + 4) % 4
						if (!isLit(place, row, kind)) return 0
						// Its own cells are what is cut away, wherever they have got to.
						const stays = spareness(id * 4 + place, row) < keep
						return stays ? 1 : 1 - rests
					},
					tinted(inks, ink, warm.at()),
					1.25,
					(far) => {
						const seen = behind(clamp(far / cells))
						return { at: seen.at * cells - out, scale: seen.scale }
					},
				)
			},
		}
	},
}

/** A row of cells that never move, and the five that pass by under them. */
const bulge: LoaderLook = {
	tall: 64,
	make() {
		const warm = warmth()
		let clock = 0
		return {
			step(seconds, wanted) {
				const isWarm = warm.step(seconds, wanted)
				clock = isWarm ? clock + seconds : 0
				return isWarm
			},
			draw(pen, inks, { ink, times }) {
				const { c, width, height } = pen
				const pitch = 7
				const half = Math.floor(width / 2 / pitch)
				const { ahead } = rising(times, warm.at())
				const past = clock % (DART + 1.3)
				const fronts = [0, 1, 2, 3, 4]
					.map((n) => past - n * 0.2)
					.filter((here) => here > 0 && here < DART)
					.map((here) => (dart(here) * 2.1 - 1.05) * half)
				const still = tinted(inks, ink, warm.at())
				for (let n = -half; n <= half; n++) {
					const near = Math.min(9, ...fronts.map((at) => Math.abs(n - at)))
					const full = clamp(1.5 - near / 1.4) * warm.at()
					const { at, scale } = ahead(n / (half + 0.5))
					c.fillStyle = full === 0 ? still : mix(still, inks.fill, full)
					const size = pitch * scale * lerp(0.3, 0.94, full)
					block(
						pen,
						width / 2 + (at * width) / 2,
						height / 2,
						Math.min(height, Math.max(1, size)),
					)
				}
			},
		}
	},
}

/**
 * The five old dots, on their old timing, seen through that fisheye. Each is
 * a speck at the ends and opens to a cross in the middle. At rest they stand
 * halfway over, which is where they are when they drift.
 */
const crosses: LoaderLook = {
	tall: 72,
	make() {
		const [gap, lap] = [0.2, DART + 1.15]
		/** When the third of them is in the middle. */
		const home = DART / 2 + 2 * gap
		const warm = warmth()
		let [clock, pace] = [home, 0]
		return {
			step(seconds, wanted) {
				const isWarm = warm.step(seconds, wanted || pace > 0.5)
				pace = chase(pace, wanted ? 1 : pace > 0 ? 1 : 0, seconds, 0.8)
				if (pace === 0) return isWarm
				const left = (home - clock + lap) % lap
				// It eases into its place, and takes no less than the way there.
				const by = wanted ? pace : Math.min(pace, left / 0.22)
				if (!wanted && left < 0.004) [clock, pace] = [home, 0]
				else clock = (clock + seconds * by) % lap
				return true
			},
			draw(pen, inks, { stroke, times }) {
				const { c, width, height } = pen
				const { ahead } = domeOf(times)
				const most = Math.min(height - 4, width * 0.17)
				c.fillStyle = mix(inks.grey, inks.fill, warm.at())
				for (let n = 0; n < 5; n++) {
					const here = (clock - n * gap + lap) % lap
					if (here >= DART) continue
					const from = dart(here) * 2.04 - 1.02
					const { at, scale } = ahead(from)
					// It turns upright as it comes, and goes on as it leaves.
					const far = Math.abs(from)
					const slant = 135 * snap(clamp((far - 0.2) / 0.34)) * Math.sign(from)
					const long = Math.max(3, (most * scale) / times)
					const thick = Math.min(long, 2.5 * stroke)
					const place: [number, number] = [
						width / 2 + (at * width) / 2,
						height / 2,
					]
					turned(pen, place, [long, thick], slant)
					turned(pen, place, [thick, long], slant)
				}
			},
		}
	},
}

/** Those that are square, and those that go across. */
export const SPINS = { counter, again }
export const FLATS = { five, cut, globe, bulge, crosses }
export type SpinName = keyof typeof SPINS
export type FlatName = keyof typeof FLATS
export const LOADERS: Record<FlatName | SpinName, LoaderLook> = {
	...SPINS,
	...FLATS,
}
