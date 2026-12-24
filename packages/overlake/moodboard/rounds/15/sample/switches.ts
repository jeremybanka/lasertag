import { clamp, hash } from "../../../../src/random.ts"
import type { Inks, Pen, Stroke } from "./pen.ts"
import { block, mix, rule } from "./pen.ts"
import { chase, lerp } from "./time.ts"

/** What a switch is told on every frame. */
export type Turn = {
	goal: 0 | 1
	/** How long ago it was turned, and since the last frame, in milliseconds. */
	since: number
	past: number
	/** Where along it the press fell, from 0 to 1. */
	press: number
	/** How far it is held down, from 0 to 1. */
	held: number
}

export type SwitchLook = {
	/** Its size, in pixels. */
	width: number
	height: number
	/** Makes one that starts off, or on. */
	make: (goal: 0 | 1) => (pen: Pen, turn: Turn, inks: Inks) => void
}

/** How long each part takes to come home, in milliseconds. */
const TAKES = 420

/**
 * A part that goes home on the core curve, `late` after the rest. It starts
 * from wherever it is, so it can be turned back halfway.
 */
function part(goal: 0 | 1, late = 0): (turn: Turn) => number {
	let at: number = goal
	return (turn) => {
		if (turn.since >= late) at = chase(at, turn.goal, turn.past, TAKES)
		return at
	}
}

/** A finger draws what is under it toward the middle, from either end. */
const touched = (at: number, held: number): number => lerp(at, 0.5, held)

/** So large that those beside it leave no seam, once it is all but full. */
const shut = (small: number, pitch: number, full: number): number =>
	full > 0.985 ? pitch + 0.6 : lerp(small, pitch, full)

/** Two lids along one line, that part by `lid` pixels. */
function lids({ c }: Pen, lid: number, color: string): void {
	c.strokeStyle = color
	c.lineWidth = 3
	c.beginPath()
	for (const side of [-1, 1]) {
		c.moveTo(3, 18)
		c.lineTo(24, 18 + side * lid)
		c.lineTo(56, 18 + side * lid)
		c.lineTo(77, 18)
	}
	c.stroke()
}

/** The lids part around a square, and open a little under a finger. */
const eye: SwitchLook = {
	width: 80,
	height: 36,
	make(goal) {
		const [lid, pupil] = [part(goal), part(goal, 70)]
		return (pen, turn, inks) => {
			const at = lid(turn)
			const open = 15 * touched(at, turn.held * 0.5)
			lids(pen, open, mix(inks.soft, inks.fill, at))
			pen.c.fillStyle = mix(inks.soft, inks.fill, at)
			const size = 14 * touched(pupil(turn), turn.held * 0.5)
			block(pen, 40, 18, Math.min(size, Math.max(0, open * 2 - 5)))
		}
	},
}

/** The lids part around cells, which swell shut from the finger. */
const iris: SwitchLook = {
	width: 80,
	height: 36,
	make(goal) {
		const lid = part(goal)
		// Each row is as long as the lids leave room for.
		const cells = [6, 5, 4].flatMap((long, row) =>
			(row === 0 ? [0] : [-row, row]).flatMap((y) =>
				Array.from({ length: long * 2 }, (_, x) => ({
					x: (x - long + 0.5) * 4,
					y: y * 4,
					at: goal as number,
				})),
			),
		)
		return (pen, turn, inks) => {
			const at = lid(turn)
			const open = 15 * touched(at, turn.held * 0.5)
			const color = mix(inks.soft, inks.fill, at)
			lids(pen, open, color)
			pen.c.fillStyle = color
			for (const cell of cells) {
				const far = Math.abs(cell.x + 40 - turn.press * 80)
				if (turn.since >= 40 + far * 3)
					cell.at = chase(cell.at, turn.goal, turn.past, TAKES)
				// None is drawn where the lids have not yet let go.
				const room = open * clamp((37 - Math.abs(cell.x)) / 21) - 2
				const size = Math.min(
					shut(0, 4, touched(cell.at, turn.held * 0.5)),
					(room - Math.abs(cell.y)) * 2,
				)
				block(pen, 40 + cell.x, 18 + cell.y, size)
			}
		}
	},
}

/** Cells that swell shut from wherever it was pressed, raggedly. */
const flood: SwitchLook = {
	width: 80,
	height: 32,
	make(goal) {
		const cells = Array.from({ length: 40 }, (_, n) => ({
			x: (n % 10) * 8 + 4,
			y: Math.floor(n / 10) * 8 + 4,
			grain: hash(n % 10, Math.floor(n / 10), 4),
			at: goal as number,
		}))
		return (pen, turn, inks) => {
			for (const cell of cells) {
				const far = Math.hypot(cell.x - turn.press * 80, cell.y - 16)
				if (turn.since >= far * 3.2 + cell.grain * 110)
					cell.at = chase(cell.at, turn.goal, turn.past, TAKES * 0.8)
				// Those under the finger have already begun.
				const near = clamp(1.25 - far / 24 - cell.grain * 0.3)
				const full = touched(cell.at, turn.held * near)
				pen.c.fillStyle = mix(inks.soft, inks.fill, clamp(full * 1.5))
				block(pen, cell.x, cell.y, shut(2.5, 8, full))
			}
		}
	},
}

/** Four corners round a speck, turned by so many degrees as it fills. */
const corners = (by: number): SwitchLook => ({
	width: 48,
	height: 48,
	make(goal) {
		const [ring, speck] = [part(goal), part(goal, 50)]
		// It goes on the same way whether it is turned on or off.
		let [was, to, angle] = [goal, goal * by, goal * by]
		return (pen, turn, inks) => {
			if (turn.goal !== was) {
				was = turn.goal
				to += by
			}
			angle = chase(angle, to, turn.past, TAKES)
			const at = ring(turn)
			const { c } = pen
			const [out, into] = [15 - 2 * turn.held, 7 - 1 * turn.held]
			c.save()
			c.translate(24, 24)
			c.rotate((angle * Math.PI) / 180)
			const strokes = [-1, 1].flatMap((h) =>
				[-1, 1].flatMap((v): Stroke[] => [
					[out * h, out * v, into * h, out * v],
					[out * h, out * v, out * h, into * v],
				]),
			)
			rule(pen, strokes, mix(inks.soft, inks.ink, at), 3)
			c.fillStyle = mix(inks.soft, inks.fill, at)
			block(pen, 0, 0, lerp(4, 18, touched(speck(turn), turn.held * 0.5)))
			c.restore()
		}
	},
})

/** Brackets that part around cells, which swell shut from the middle. */
const hold: SwitchLook = {
	width: 80,
	height: 36,
	make(goal) {
		const apart = part(goal)
		const cells = [-1, 0, 1].flatMap((y) =>
			[-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5].map((x) => ({
				x,
				y,
				late:
					60 + Math.abs(x) * 26 + hash(Math.abs(x) * 2, Math.abs(y), 3) * 60,
				at: goal as number,
			})),
		)
		return (pen, turn, inks) => {
			const at = apart(turn)
			const by = lerp(3, 37, touched(at, turn.held * 0.35))
			const mark = (side: -1 | 1): Stroke[] => {
				const x = 40 + side * by
				const to = x + side * lerp(7, -7, at)
				return [
					[x, 3, x, 33],
					[x, 3, to, 3],
					[x, 33, to, 33],
				]
			}
			rule(pen, [...mark(-1), ...mark(1)], mix(inks.soft, inks.ink, at), 3)
			pen.c.fillStyle = inks.fill
			for (const cell of cells) {
				if (turn.since >= cell.late)
					cell.at = chase(cell.at, turn.goal, turn.past, TAKES * 0.8)
				// None is drawn that the brackets have not yet gone past.
				if (Math.abs(cell.x) * 7 > by - 10) continue
				block(pen, 40 + cell.x * 7, 18 + cell.y * 7, shut(1.6, 7, cell.at))
			}
		}
	},
}

export const SWITCHES = {
	eye,
	iris,
	flood,
	corners: corners(0),
	nudge: corners(45),
	hold,
}
export type SwitchName = keyof typeof SWITCHES
