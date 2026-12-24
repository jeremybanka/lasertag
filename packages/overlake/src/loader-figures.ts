import { lerp, oddTurn, snap } from "./loader-motion.ts"
import { clamp, hash } from "./random.ts"

/** From here to there: `x`, `y`, and `x`, `y`. */
type Stroke = readonly [number, number, number, number]

/**
 * An eighth of a figure, on a grid whose middle is 0 and whose edge is 6. The
 * rest of it is its mirrors, so it is the same in all of them while it changes.
 */
export type Figure = Stroke

/** At rest: a plain cross, in two parts that join up. */
export const CROSS = {
	inner: [0, 0, 2.2, 0],
	outer: [2.2, 0, 5.5, 0],
} satisfies Record<string, Figure>

/** What can be in the middle, and at the edge. */
export const INNER: Figure[] = [
	[0, 0, 2, 0],
	[1.6, 0, 1.6, 1.6],
	[0, 0, 0.3, 0],
	[1.1, 0, 2.4, 0],
]
export const OUTER: Figure[] = [
	[5.6, 0, 5.6, 1.8],
	[4.4, 4.4, 4.4, 2.4],
	[4, 0, 6, 0],
	[4.5, 0, 4.5, 4.5],
]

/** How far it is from the middle to the edge, where a mark is 100 wide. */
const REACH = 38

/** All of a figure, as the path of a stroke, about its middle. */
export function figurePath([x, y, toX, toY]: Figure): string {
	const at = (value: number): string => ((value / 6) * REACH).toFixed(2)
	let path = ``
	for (const h of [1, -1]) {
		for (const v of [1, -1]) {
			path += `M${at(x * h)} ${at(y * v)}L${at(toX * h)} ${at(toY * v)}`
			path += `M${at(y * h)} ${at(x * v)}L${at(toY * h)} ${at(toX * v)}`
		}
	}
	return path
}

/** Figures in no order, and never the same one twice running. */
function shuffled(figures: Figure[], salt: number): (index: number) => Figure {
	let [last, at] = [0, 0]
	return (index) => {
		for (; last < index; last++)
			at =
				(at + 1 + Math.floor(hash(last + 1, salt, 2) * (figures.length - 1))) %
				figures.length
		return figures[at]!
	}
}

/** What turns together: what it can be, what it is at rest, and which way. */
export type SpinPart = { figures: Figure[]; home: Figure; way: 1 | -1 }

/** How long it stands between turns, and how long a turn takes, in seconds. */
const STANDS = 0.45
const takes = (by: number): number => (by === 0 ? 0 : 0.5 + Math.abs(by) / 640)

/**
 * Parts that stand, become something else and turn, for as long as they are
 * wanted. Then they join up, turn upright as one, and stand still.
 */
export function spinner(all: SpinPart[]) {
	let [index, past, base] = [0, 0, 0]
	let beat: `home` | `still` | `turn` = `still`
	const parts = all.map((part, n) => ({
		...part,
		next: shuffled(part.figures, 8 + n),
		from: part.home,
		to: part.home,
		by: 0,
	}))
	const begin = (isWanted: boolean): void => {
		index++
		beat = isWanted ? `turn` : `home`
		parts.forEach((part, n) => {
			part.to = isWanted ? part.next(index) : part.home
			part.by = isWanted ? part.way * oddTurn(index, 8 + n * 13) : base
		})
	}
	const long = (): number => STANDS + takes(parts[0]!.by)
	return {
		/** Goes on, and says whether it is still doing something. */
		step(seconds: number, isWanted: boolean): boolean {
			if (beat === `still`) {
				if (!isWanted) return false
				begin(true)
			}
			past += seconds
			if (past < long()) return true
			past -= long()
			for (const part of parts) part.from = part.to
			// Every turn is odd, so it stands square, then diagonal, and so on.
			if (parts[0]!.by !== 0) base = 45 - base
			if (beat === `home` && !isWanted) {
				;[beat, past] = [`still`, 0]
				return false
			}
			begin(isWanted)
			return true
		},
		/** Each part as it is now, and how far it is turned, in degrees. */
		now: () =>
			parts.map(({ from, to, by }) => {
				const change = snap(past / STANDS / 0.55, 3)
				const turned = by === 0 ? 0 : snap((past - STANDS) / takes(by))
				return {
					figure: from.map((each, side) =>
						lerp(each, to[side]!, change),
					) as unknown as Figure,
					degrees: base + by * turned,
				}
			}),
	}
}

/** What a connection is doing: up, waiting to try, or trying. */
export type Trying = `rest` | `try` | `wait`

/** How long one try is, in seconds. */
const TRY = 1.5
/** How far the arms of its cross reach: when it is up, and while it waits. */
const [OUT, IN] = [5.5, 1.6]

/**
 * A cross that throws out its arms and turns at each try, and draws them in to
 * wait. When it is through, it opens and stays open. It ends what it is in the
 * middle of before it does the next thing.
 */
export function trier() {
	let [past, base, from] = [0, 0, OUT]
	let beat: `done` | Trying = `rest`
	const by = (): number => (beat === `done` && base === 0 ? 270 : 225)
	const start = (next: `done` | Trying): void => {
		;[from, past, beat] = [beat === `rest` ? OUT : IN, 0, next]
	}
	return {
		step(seconds: number, wanted: Trying): boolean {
			if (beat === `rest`) {
				if (wanted === `rest`) return false
				start(`try`)
			}
			past += seconds
			if (beat === `wait`) {
				if (wanted !== `wait`) start(wanted === `rest` ? `done` : `try`)
				return true
			}
			// Word came while it was trying, so this is the try that works.
			if (beat === `try` && wanted === `rest` && past < TRY / 2) beat = `done`
			if (past < TRY) return true
			const isDone = beat === `done`
			base = isDone ? 0 : 45 - base
			start(isDone ? `rest` : wanted === `rest` ? `done` : wanted)
			return beat !== `rest`
		},
		now() {
			const at = clamp(past / TRY)
			const isGoing = beat === `try` || beat === `done`
			const stays = beat === `rest` || (beat === `done` && at > 0.5)
			const arm = stays
				? OUT
				: isGoing
					? lerp(at < 0.5 ? from : IN, OUT, Math.sin(Math.PI * at))
					: IN
			return {
				beat,
				arm,
				degrees: base + (isGoing ? by() * snap(at, 3) : 0),
				/** How far the edge has opened, once it waits. */
				opened: beat === `wait` ? 1 - Math.exp(-past / 0.07) : 0,
			}
		},
	}
}
