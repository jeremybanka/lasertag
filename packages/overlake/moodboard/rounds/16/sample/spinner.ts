import type { Figure } from "./figures.ts"
import type { Stroke } from "./pen.ts"
import { clamp, hash } from "../../../../src/random.ts"
import { chase, lerp, oddTurn, snap } from "./time.ts"

/** Part of a figure that turns by itself, in degrees. */
export type Layer = { figure: Figure; degrees: number }

/** Figures in no order, and never the same one twice running. */
export function shuffled(
	figures: Figure[],
	salt: number,
): (index: number) => Figure {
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
export const between = (from: Figure, to: Figure, share: number): Figure =>
	from.map((stroke, n) => {
		const late = (n / from.length) * 0.45
		const here = snap(clamp((share - late) / 0.55), 3)
		return stroke.map((each, side) =>
			lerp(each, to[n]![side]!, here),
		) as unknown as Stroke
	})

/** What turns together: what it can be, what it is at rest, and which way. */
export type Part = { figures: Figure[]; home: Figure; way: 1 | -1 }

/**
 * Parts that stand, become something else, and turn, for as long as they are
 * wanted. Then they turn upright, and go back to what they are at rest.
 */
export function spinner(
	all: Part[],
	/** How long it stands between turns, and how long a turn takes. */
	stands: number,
	takes: (by: number) => number,
	salt: number,
) {
	let [index, past, base] = [0, 0, 0]
	/** What it is doing: a turn, the last of them, or nothing. */
	let beat: `home` | `still` | `turn` = `still`
	const parts = all.map((part, n) => ({
		...part,
		order: shuffled(part.figures, salt + n),
		from: part.home,
		to: part.home,
		by: 0,
	}))
	const begin = (wanted: boolean): void => {
		index++
		beat = wanted ? `turn` : `home`
		parts.forEach((part, n) => {
			part.to = wanted ? part.order(index) : part.home
			// By the last one they have joined up, so they turn as one.
			part.by = wanted ? part.way * oddTurn(index, salt + n * 13) : base
		})
	}
	const turning = (): number => {
		const by = Math.abs(parts[0]!.by)
		return by === 0 ? 0 : takes(by)
	}
	return {
		/** Whether it is still doing something. */
		step(seconds: number, wanted: boolean): boolean {
			if (beat === `still`) {
				if (!wanted) return false
				begin(true)
			}
			past += seconds
			const long = stands + turning()
			if (past < long) return true
			past -= long
			for (const part of parts) part.from = part.to
			// Every turn is odd, so it stands square, then diagonal, and so on.
			if (parts[0]!.by !== 0) base = 45 - base
			if (beat === `home` && !wanted) {
				;[beat, past] = [`still`, 0]
				return true
			}
			begin(wanted)
			return true
		},
		/** Each part as it is now. */
		now(): Layer[] {
			const long = turning()
			const turned = long === 0 ? 0 : snap(clamp((past - stands) / long))
			return parts.map(({ from, to, by }) => ({
				figure: between(from, to, clamp(past / stands)),
				degrees: base + by * turned,
			}))
		},
	}
}

/** From 0 for grey to 1 for its color: quick to catch, and slow to leave. */
export function warmth() {
	let at = 0
	return {
		step(seconds: number, wanted: boolean): boolean {
			at = chase(at, wanted ? 1 : 0, seconds, wanted ? 0.7 : 2.2)
			return at > 0
		},
		at: () => at,
	}
}
