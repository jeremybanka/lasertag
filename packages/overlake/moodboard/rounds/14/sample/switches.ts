import { clamp, hash } from "../../../../src/random.ts"
import type { Inks, Pen, Stroke } from "./pen.ts"
import { block, mix, rule } from "./pen.ts"
import { expOut, lerp, snap } from "./time.ts"

export type Turn = {
	/** How far it is from off to on, at an even pace. */
	on: number
	/** Which way it is going, or went. */
	goal: 0 | 1
	/** Where along it the press fell, from 0 to 1. */
	press: number
}

export type SwitchLook = {
	/** Its size, in pixels. */
	width: number
	height: number
	/** How long it takes to turn, in milliseconds. */
	takes: number
	draw: (pen: Pen, turn: Turn, inks: Inks) => void
}

/** Off at once, and gently home. Nothing here goes past where it stops. */
const home = (x: number): number => expOut(x, 6)
const flung = (x: number): number => snap(x, 4)

/** The same curve whichever way it goes, and not one run backward. */
const toward = (
	{ on, goal }: Turn,
	curve: (x: number) => number,
	late = 0,
): number => {
	const past = goal === 1 ? on : 1 - on
	const at = curve(clamp((past - late) / (1 - late)))
	return goal === 1 ? at : 1 - at
}

/** Square when off. It turns behind the cells, and rests on its corner. */
const tip: SwitchLook = {
	width: 45,
	height: 45,
	takes: 560,
	draw(pen, turn, inks) {
		const [n, pitch] = [15, 3]
		const at = toward(turn, flung)
		const angle = (-at * 225 * Math.PI) / 180
		const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
		const hole = lerp(4.5, -1, toward(turn, home, 0.3))
		pen.c.fillStyle = mix(inks.soft, inks.fill, at)
		for (let row = 0; row < n; row++) {
			for (let column = 0; column < n; column++) {
				const [x, y] = [column - 7, row - 7]
				if (Math.hypot(x, y) > 7.6) continue
				const far = Math.max(
					Math.abs(x * cos - y * sin),
					Math.abs(x * sin + y * cos),
				)
				const full = clamp((5.6 - far) * 1.4) * clamp((far - hole) * 1.6)
				block(
					pen,
					(column + 0.5) * pitch,
					(row + 0.5) * pitch,
					shut(pitch * 0.2, pitch, full),
				)
			}
		}
	},
}

/** So large that those beside it leave no seam, once it is all but full. */
const shut = (small: number, pitch: number, full: number): number =>
	full > 0.985 ? pitch + 0.6 : lerp(small, pitch, full)

/** Two brackets, `by` from the middle. Shut, they face out. Open, in. */
const brackets = (pen: Pen, at: number, by: number, color: string): void => {
	const mark = (side: -1 | 1): Stroke[] => {
		const x = 40 + side * by
		const to = x + side * lerp(7, -7, at)
		return [
			[x, 3, x, 33],
			[x, 3, to, 3],
			[x, 33, to, 33],
		]
	}
	rule(pen, [...mark(-1), ...mark(1)], color, 3)
}

/** Brackets that part around a block, with no bounce. */
const jaws: SwitchLook = {
	width: 80,
	height: 36,
	takes: 420,
	draw(pen, turn, inks) {
		const at = toward(turn, home)
		const by = lerp(3, 37, at)
		brackets(pen, at, by, mix(inks.soft, inks.ink, at))
		pen.c.fillStyle = inks.fill
		// It is never wider than what holds it.
		const wide = Math.min(56, by * 2 - 18)
		block(pen, 40, 18, wide, 20 * clamp(wide / 24))
	},
}

/** Brackets that part around cells, which swell shut from the middle. */
const hold: SwitchLook = {
	width: 80,
	height: 36,
	takes: 620,
	draw(pen, turn, inks) {
		const at = toward(turn, (x) => home(clamp(x / 0.62)))
		const by = lerp(3, 37, at)
		brackets(pen, at, by, mix(inks.soft, inks.ink, at))
		const pitch = 7
		pen.c.fillStyle = inks.fill
		for (let y = -1; y <= 1; y++) {
			for (let x = -3.5; x <= 3.5; x++) {
				const far = Math.abs(x) / 3.5
				const grain = hash(Math.abs(x) * 2, Math.abs(y), 3)
				const full = toward(turn, home, 0.12 + far * 0.3 + grain * 0.16)
				// None is drawn that the brackets have not yet gone past.
				if (Math.abs(x) * pitch > by - 10) continue
				block(pen, 40 + x * pitch, 18 + y * pitch, shut(1.6, pitch, full))
			}
		}
	},
}

/** Cells that swell shut from wherever it was pressed, raggedly. */
const flood: SwitchLook = {
	width: 80,
	height: 32,
	takes: 560,
	draw(pen, turn, inks) {
		const cell = 8
		const at = turn.press * 80
		const most = Math.max(at, 80 - at)
		for (let y = 0; y < 4; y++) {
			for (let x = 0; x < 10; x++) {
				const [px, py] = [(x + 0.5) * cell, (y + 0.5) * cell]
				const far = Math.hypot(px - at, py - 16) / Math.hypot(most, 16)
				const late = far * 0.4 + hash(x, y, 4) * 0.2
				const full = toward(turn, home, late)
				pen.c.fillStyle = mix(inks.soft, inks.fill, clamp(full * 1.5))
				block(pen, px, py, shut(2.5, cell, full))
			}
		}
	},
}

/** Two lids that lie along one line, and part. No curves, and no steps. */
const eye: SwitchLook = {
	width: 80,
	height: 36,
	takes: 420,
	draw(pen, turn, inks) {
		const at = toward(turn, home)
		const { c } = pen
		c.strokeStyle = mix(inks.soft, inks.fill, at)
		c.lineWidth = 3
		const lid = 15 * at
		c.beginPath()
		for (const side of [-1, 1]) {
			c.moveTo(3, 18)
			c.lineTo(24, 18 + side * lid)
			c.lineTo(56, 18 + side * lid)
			c.lineTo(77, 18)
		}
		c.stroke()
		c.fillStyle = inks.fill
		const pupil = 14 * toward(turn, home, 0.18)
		block(pen, 40, 18, Math.min(pupil, Math.max(0, lid * 2 - 5)))
	},
}

/** Nine blocks in a square, that close ranks. It is a square all along. */
const ranks: SwitchLook = {
	width: 36,
	height: 36,
	takes: 420,
	draw(pen, turn, inks) {
		const at = toward(turn, home)
		pen.c.fillStyle = mix(inks.soft, inks.fill, at)
		const pitch = lerp(14, 10, at)
		const size = shut(6, 10, at)
		for (let y = -1; y <= 1; y++)
			for (let x = -1; x <= 1; x++)
				block(pen, 18 + x * pitch, 18 + y * pitch, size)
	},
}

/** The spinning loader, at rest: four corners round a speck, or a block. */
const corners: SwitchLook = {
	width: 48,
	height: 48,
	takes: 560,
	draw(pen, turn, inks) {
		const at = toward(turn, flung)
		const { c } = pen
		c.save()
		c.translate(24, 24)
		c.rotate((at * 135 * Math.PI) / 180)
		const strokes = [-1, 1].flatMap((h) =>
			[-1, 1].flatMap((v): Stroke[] => [
				[15 * h, 15 * v, 7 * h, 15 * v],
				[15 * h, 15 * v, 15 * h, 7 * v],
			]),
		)
		rule(pen, strokes, mix(inks.soft, inks.ink, at), 3)
		c.fillStyle = mix(inks.soft, inks.fill, at)
		block(pen, 0, 0, lerp(4, 18, toward(turn, home, 0.35)))
		c.restore()
	},
}

export const SWITCHES = { tip, jaws, hold, flood, eye, ranks, corners }
export type SwitchName = keyof typeof SWITCHES
