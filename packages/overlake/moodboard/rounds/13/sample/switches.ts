import { clamp } from "../../../../src/random.ts"
import type { Inks, Pen, Stroke } from "./pen.ts"
import { block, mix, rule, turned } from "./pen.ts"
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
	/** It says on or off itself, so no word is set beside it. */
	speaks?: true
	draw: (pen: Pen, turn: Turn, inks: Inks) => void
}

/** Lands past where it is going, and is drawn back. */
const spring = (x: number): number =>
	x >= 1 ? 1 : 1 - Math.exp(-4.6 * x) * Math.cos(7.6 * x) * (1 - x)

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

/** Square when off. It spins, and lands on its corner, full. */
const tip: SwitchLook = {
	width: 48,
	height: 48,
	takes: 680,
	draw(pen, turn, inks) {
		const at = toward(turn, (x) => snap(x, 5))
		const full = toward(turn, spring, 0.35)
		const { c } = pen
		const side = 27
		c.fillStyle = mix(inks.soft, inks.fill, clamp(at))
		c.save()
		c.translate(24, 24)
		c.rotate((at * 225 * Math.PI) / 180)
		const [half, hole] = [side / 2, Math.max(0, lerp(side / 2 - 3, 0, full))]
		c.beginPath()
		c.rect(-half, -half, side, side)
		c.rect(hole, -hole, -hole * 2, hole * 2)
		c.fill()
		c.restore()
	},
}

/** A shut eye is a line. */
const eye: SwitchLook = {
	width: 80,
	height: 36,
	takes: 680,
	draw(pen, turn, inks) {
		const open = toward(turn, spring)
		const cell = 4
		const { c } = pen
		c.fillStyle = mix(inks.soft, inks.fill, clamp(open * 1.6))
		c.beginPath()
		for (let x = 0; x < 20; x++) {
			const far = Math.abs(x - 9.5) / 10
			const lid = Math.max(0, open) * 18 * (1 - far ** 1.7)
			// Lids go by whole cells once they are where they will be.
			const step = Math.round(lid / cell) * cell
			const tall = Math.min(18, Math.max(1.5, step))
			c.rect(x * cell, 18 - tall, cell, tall * 2)
		}
		c.fill()
		c.globalCompositeOperation = `destination-out`
		block(pen, 40, 18, 12 * clamp(open * 2 - 0.9, 0, 1.2))
		c.globalCompositeOperation = `source-over`
	},
}

/** Two brackets, back to back, that part around something. */
const jaws: SwitchLook = {
	width: 80,
	height: 36,
	takes: 680,
	draw(pen, turn, inks) {
		const at = toward(turn, spring)
		const by = clamp(lerp(3, 37, at), 3, 38.5)
		const lip = lerp(8, 6, at)
		const mark = (side: -1 | 1): Stroke[] => {
			const x = 40 + side * by
			// Shut, they face out. Open, they face in.
			const to = x + side * lerp(lip, -lip, clamp(at))
			return [
				[x, 3, x, 33],
				[x, 3, to, 3],
				[x, 33, to, 33],
			]
		}
		rule(pen, [...mark(-1), ...mark(1)], mix(inks.soft, inks.ink, at), 3)
		pen.c.fillStyle = inks.fill
		const inside = toward(turn, spring, 0.2)
		// It is never wider than what holds it.
		const wide = Math.min(56 * inside, by * 2 - 14)
		block(pen, 40, 18, wide, 20 * clamp(inside * 1.4, 0, 1.1))
	},
}

/** Five bars lie end to end, and are one line. On, they stand. */
const stand: SwitchLook = {
	width: 80,
	height: 36,
	takes: 640,
	draw(pen, turn, inks) {
		for (let n = 0; n < 5; n++) {
			const order = turn.goal === 1 ? n : 4 - n
			const past = clamp(
				((turn.goal === 1 ? turn.on : 1 - turn.on) - order * 0.11) / 0.56,
			)
			const up = turn.goal === 1 ? spring(past) : 1 - spring(past)
			pen.c.fillStyle = mix(inks.soft, inks.fill, clamp(up))
			const long = lerp(16.5, 34, up)
			turned(
				pen,
				[8 + n * 16, 18],
				[long, Math.max(1, lerp(3, 9, up))],
				up * 90,
			)
		}
	},
}

/** Nine specks a long way apart, that come together as one block. */
const gather: SwitchLook = {
	width: 80,
	height: 36,
	takes: 720,
	draw(pen, turn, inks) {
		const at = Math.max(0, toward(turn, spring))
		pen.c.fillStyle = mix(inks.soft, inks.fill, clamp(at))
		const size = lerp(4, 12, clamp(at, 0, 1.1))
		for (let y = -1; y <= 1; y++)
			for (let x = -1; x <= 1; x++)
				block(
					pen,
					40 + x * lerp(38, 12, at),
					18 + y * lerp(16, 12, at),
					size + (at === 1 ? 0.1 : 0),
				)
	},
}

/** Two rows of teeth that close. */
const teeth: SwitchLook = {
	width: 81,
	height: 36,
	takes: 520,
	draw(pen, turn, inks) {
		const [count, wide] = [9, 9]
		for (let n = 0; n < count; n++) {
			const far = Math.abs(n - 4) / 4
			const shut = toward(turn, (x) => expOut(x, 5), far * 0.4)
			const tall = lerp(9, 36, shut)
			pen.c.fillStyle = mix(inks.soft, inks.fill, shut)
			pen.c.fillRect(n * wide, n % 2 === 0 ? 0 : 36 - tall, wide, tall)
		}
	},
}

/** A field of specks, that swell shut from wherever it was pressed. */
const flood: SwitchLook = {
	width: 80,
	height: 32,
	takes: 620,
	draw(pen, turn, inks) {
		const cell = 8
		const at = turn.press * 80
		const most = Math.max(at, 80 - at)
		const past = turn.goal === 1 ? turn.on : 1 - turn.on
		for (let y = 0; y < 4; y++) {
			for (let x = 0; x < 10; x++) {
				const [px, py] = [(x + 0.5) * cell, (y + 0.5) * cell]
				const far = Math.hypot(px - at, py - 16) / Math.hypot(most, 16)
				const here = spring(clamp((past - far * 0.55) / 0.45))
				const full = turn.goal === 1 ? here : 1 - here
				pen.c.fillStyle = mix(inks.soft, inks.fill, clamp(full * 1.5))
				block(pen, px, py, Math.min(cell + 0.05, lerp(2.5, cell + 0.05, full)))
			}
		}
	},
}

const FF: Stroke[] = [
	[34, 36, 34, 6],
	[34, 6, 41, 6],
	[29, 18, 41, 18],
	[52, 36, 52, 6],
	[52, 6, 59, 6],
	[47, 18, 59, 18],
]
const N: Stroke[] = [
	[34, 36, 34, 18],
	[34, 18, 41, 18],
	[34, 18, 43, 18],
	[52, 36, 52, 18],
	[45, 18, 52, 18],
	[43, 18, 52, 18],
]

/** One word. The two stems of `ff` are the two of `n`, and the `o` rolls. */
const word: SwitchLook = {
	width: 64,
	height: 42,
	takes: 760,
	speaks: true,
	draw(pen, turn, inks) {
		const at = toward(turn, spring)
		const { c } = pen
		const color = mix(inks.soft, inks.fill, clamp(at))
		const wide = lerp(3, 6, clamp(at))
		rule(
			pen,
			FF.map((stroke, n) =>
				stroke.map((each, side) => lerp(each, N[n]![side]!, at)),
			) as unknown as Stroke[],
			color,
			wide,
		)
		c.save()
		c.translate(13, 27)
		c.rotate((toward(turn, (x) => snap(x, 3)) * Math.PI) / 1)
		c.strokeStyle = color
		c.lineWidth = wide
		c.strokeRect(-9, -9, 18, 18)
		c.restore()
	},
}

export const SWITCHES = {
	tip,
	eye,
	jaws,
	stand,
	gather,
	teeth,
	flood,
	word,
}
export type SwitchName = keyof typeof SWITCHES
