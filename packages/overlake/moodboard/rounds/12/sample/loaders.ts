import { clamp, hash, noise, smooth } from "../../../../src/random.ts"
import type { Field, Inks, Sheet } from "./ink.ts"
import { dither, dots, melt } from "./ink.ts"

/** Something to look at while the length of the wait is not known. */
export type LoaderLook = {
	/** Across the top of what is loading, or a square where it will be. */
	form: `bar` | `square`
	/** How tall, in pixels, a bar is, or how wide a square at its smallest. */
	size: number
	/** Cells down a bar, or to a side of a square. */
	cells: number
	draw: (sheet: Sheet, seconds: number, inks: Inks) => void
}

/** A line of ink, with swells that run along it, meet, and part. */
const stream: LoaderLook = {
	form: `bar`,
	size: 15,
	cells: 5,
	draw(sheet, t, inks) {
		const { columns: n, rows } = sheet
		const middle = (rows - 1) / 2
		const swells = [
			{ speed: 0.3, wide: 0.05, at: 0 },
			{ speed: 0.3, wide: 0.035, at: 0.34 },
			{ speed: 0.52, wide: 0.026, at: 0.6 },
			{ speed: 0.52, wide: 0.02, at: 0.1 },
		]
		const field: Field = (x, y) => {
			const u = (x + 0.5) / n
			let tall = 0
			for (const { speed, wide, at } of swells) {
				const here = ((at + t * speed) % 1.3) - 0.15
				tall += Math.exp(-(((u - here) / wide) ** 2))
			}
			const ends = smooth(0, 0.04, u) * smooth(1, 0.96, u)
			const half = 0.5 + Math.min(2, tall * 2.3) * ends
			return clamp(half + 0.5 - Math.abs(y - middle))
		}
		melt(sheet, field, inks.fill, 0.8)
	},
}

/** Drifts of cells, solid in front and trailing off behind. */
const tide: LoaderLook = {
	form: `bar`,
	size: 12,
	cells: 4,
	draw(sheet, t, inks) {
		const { columns: n } = sheet
		const tone: Field = (x) => {
			const u = (x + 0.5) / n
			const back = (((t * 0.42 - u) % 0.62) + 0.62) % 0.62
			return back < 0.03 ? back / 0.03 : clamp(1.1 - back / 0.42) ** 1.4
		}
		melt(sheet, dither(tone), inks.fill, 0.7)
	},
}

/** A code of hairlines, read from one end to the other. */
const scan: LoaderLook = {
	form: `bar`,
	size: 14,
	cells: 4,
	draw({ context }, t, inks) {
		const { width, height } = context.canvas
		const place = Math.round(7 * devicePixelRatio)
		const count = Math.floor(width / place)
		const hair = Math.max(1, Math.round(devicePixelRatio))
		for (let at = 0; at < count; at++) {
			const u = at / count
			const from = ((t * 0.45) % 1.35) - 0.1
			const behind = from - u
			const read = behind < 0 ? 0 : clamp(1 - behind / 0.3) ** 1.3
			const wide = 0.35 + hash(at, Math.floor((t * 0.45) / 1.35), 5) * 0.6
			const tall = Math.round(height * (0.35 + 0.65 * read))
			context.fillStyle = read > 0.02 ? inks.fill : inks.soft
			context.fillRect(
				at * place,
				height - tall,
				Math.round(hair + (place * wide - hair) * read),
				tall,
			)
		}
	},
}

/** Rings that run out through cells, which swell as one goes by. */
const ripple: LoaderLook = {
	form: `square`,
	size: 28,
	cells: 7,
	draw(sheet, t, inks) {
		const middle = (sheet.columns - 1) / 2
		const full: Field = (x, y) => {
			const far = Math.max(
				Math.hypot(x - middle, y - middle),
				Math.abs(x - middle),
			)
			const wave = Math.cos((far / 4.6 - t * 0.75) * Math.PI * 2)
			return 0.2 + 0.72 * clamp(wave * 0.5 + 0.5) ** 1.8
		}
		dots(sheet, full, inks.fill)
	},
}

/** Ink that runs round a square, and never quite catches its own tail. */
const lap: LoaderLook = {
	form: `square`,
	size: 28,
	cells: 7,
	draw(sheet, t, inks) {
		const n = sheet.columns
		const around = (n - 1) * 4
		const place = (x: number, y: number): number => {
			if (y === 0) return x
			if (x === n - 1) return n - 1 + y
			if (y === n - 1) return (n - 1) * 3 - x
			return around - y
		}
		const length = around * (0.42 + 0.2 * Math.sin(t * 2.1))
		const head = (t * 17) % around
		const isRim = (x: number, y: number): boolean =>
			x === 0 || y === 0 || x === n - 1 || y === n - 1
		const field: Field = (x, y) => {
			if (!isRim(x, y)) return 0
			const back = (((head - place(x, y)) % around) + around) % around
			const lead = around - back
			if (lead < 1) return 1 - lead
			return clamp((length - back) / 3) * (back < length ? 1 : 0)
		}
		const rest: Field = (x, y) => (isRim(x, y) && (x + y) % 2 === 0 ? 0.36 : 0)
		dots(sheet, rest, inks.soft)
		melt(sheet, field, inks.fill, 1.1)
	},
}

/** The word, as cells that thin out and come back as something goes over. */
const word: LoaderLook = {
	form: `square`,
	size: 28,
	cells: 0,
	draw(sheet, t, inks) {
		const { context, columns: n, rows } = sheet
		const { width, height } = context.canvas
		const tone: Field = (x, y) => {
			const u = x / n - (y / rows) * 0.06
			const wave = Math.sin((u * 1.1 - t * 0.5) * Math.PI * 2) * 0.5 + 0.5
			return 0.2 + wave * 0.95 + (noise(x * 0.3, y * 0.3 + t, 4) - 0.5) * 0.3
		}
		melt(sheet, dither(tone, 0.2), inks.fill, 0.8)
		const write = (color: string): void => {
			context.fillStyle = color
			context.font = `400 ${height * 0.8}px Segnavia`
			context.textBaseline = `alphabetic`
			context.fillText(`loading`, 0, height * 0.74, width)
		}
		context.globalCompositeOperation = `destination-in`
		write(`#000`)
		context.globalCompositeOperation = `destination-over`
		context.globalAlpha = 0.42
		write(inks.soft)
		context.globalAlpha = 1
		context.globalCompositeOperation = `source-over`
	},
}

export const LOADERS = { stream, tide, scan, ripple, lap, word }

/** How far along something is, where that is known: solid, with a loose edge. */
export function drawShare(
	sheet: Sheet,
	share: number,
	seconds: number,
	inks: Inks,
): void {
	const { columns: n, rows } = sheet
	const front = share * n
	const tone: Field = (x) => {
		const past = front - x
		const shiver = Math.sin(seconds * 2.4 + x * 0.5) * 0.08
		return clamp((past + 1) / 11 + (past > 9 ? 1 : shiver))
	}
	melt(sheet, (_, y) => (y === rows - 1 ? 0.42 : 0), inks.soft, 1)
	melt(sheet, (x, y) => (x < front ? dither(tone)(x, y) : 0), inks.fill, 0.7)
}
