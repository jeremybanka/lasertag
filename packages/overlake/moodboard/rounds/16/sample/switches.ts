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

type Corners = {
	/** Where the corners are, from the middle, and how far their arms reach. */
	out: [off: number, on: number]
	into: [off: number, on: number]
	/** How long what is in the middle is, and how thick: a cross, or a block. */
	long: [off: number, on: number]
	thick: [off: number, on: number]
}

/** Four corners round a mark, that turn 45 degrees at every press. */
const corners = (look: Corners): SwitchLook => ({
	width: 48,
	height: 48,
	make(goal) {
		const [ring, mark] = [part(goal), part(goal, 50)]
		// It goes on the same way whether it is turned on or off.
		let [was, to, angle] = [goal, goal * 45, goal * 45]
		return (pen, turn, inks) => {
			if (turn.goal !== was) {
				was = turn.goal
				to += 45
			}
			angle = chase(angle, to, turn.past, TAKES)
			const at = ring(turn)
			const { c } = pen
			const out = lerp(...look.out, at) - 2 * turn.held
			const into = Math.max(0, lerp(...look.into, at) - turn.held)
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
			const share = touched(mark(turn), turn.held * 0.5)
			const [long, thick] = [
				lerp(...look.long, share),
				lerp(...look.thick, share),
			]
			block(pen, 0, 0, long, thick)
			block(pen, 0, 0, thick, long)
			c.restore()
		}
	},
})

export const SWITCHES = {
	/** The one that was chosen. */
	nudge: corners({
		out: [15, 15],
		into: [7, 7],
		long: [4, 18],
		thick: [4, 18],
	}),
	meet: corners({ out: [15, 15], into: [7, 0], long: [4, 18], thick: [4, 18] }),
	cross: corners({
		out: [15, 15],
		into: [7, 7],
		long: [12, 18],
		thick: [2.5, 18],
	}),
}
export type SwitchName = keyof typeof SWITCHES
