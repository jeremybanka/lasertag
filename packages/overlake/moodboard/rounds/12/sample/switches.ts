import { clamp, hash } from "../../../../src/random.ts"
import type { Field, Inks, Sheet } from "./ink.ts"
import { dither, dots, melt } from "./ink.ts"

/** A switch: how long it takes to turn, and what it looks like on the way. */
export type SwitchLook = {
	/** Its size, in pixels, before it is rounded to cells. */
	width: number
	height: number
	/** How long it takes to turn, in milliseconds. */
	takes: number
	/** It has its own words on it, so none are set beside it. */
	speaks?: true
	/** Draws it this far on, from 0 for off to 1 for on. */
	draw: (sheet: Sheet, on: number, inks: Inks) => void
}

const lerp = (from: number, to: number, share: number): number =>
	from + (to - from) * share
const ease = (share: number): number => share * share * (3 - 2 * share)
const mix = (from: string, to: string, share: number): string =>
	`color-mix(in oklab, ${from}, ${to} ${Math.round(share * 100)}%)`
/** A block from one place to another, whose sides may stand within a cell. */
const span = (at: number, from: number, to: number): number =>
	clamp(at + 1 - from) * clamp(to - at)

/** Ink runs from the thumb, and floods the trough behind it. */
const pour: SwitchLook = {
	width: 80,
	height: 32,
	takes: 420,
	draw(sheet, on, inks) {
		const { columns: n, rows } = sheet
		const at = ease(on)
		const haste = Math.sin(Math.PI * on)
		const side = rows - 2
		const from = lerp(1, n - 1 - side, ease(clamp(on * 1.35 - 0.35)))
		const to = lerp(1 + side, n - 1, ease(clamp(on * 1.35)))
		const slim = haste * side * 0.22
		const thumb: Field = (x, y) =>
			span(x, from, to) * span(y, 1 + slim, rows - 1 - slim)
		const middle = (rows - 1) / 2
		const flood: Field = (x, y) => {
			const front =
				at * (n + 5) - 2.5 + haste * 2.4 * Math.cos((y - middle) * 0.75)
			return clamp((front - x) / 1.6) * clamp(at * 8)
		}
		melt(sheet, () => 1, inks.trough)
		melt(sheet, flood, inks.fill, 1.1)
		melt(sheet, thumb, mix(inks.ink, inks.onFill, at), lerp(0.9, 1.7, haste))
	},
}

/** No thumb: a drift of cells, thick at whichever end it has settled. */
const drift: SwitchLook = {
	width: 80,
	height: 32,
	takes: 520,
	draw(sheet, on, inks) {
		const { columns: n } = sheet
		const at = ease(on)
		const wide = lerp(0.62, 1.12, at)
		const tone: Field = (x) => {
			const u = (x + 0.5) / n
			return clamp(1.18 - Math.abs(u - at) / wide - (1 - at) * 0.08) ** 1.15
		}
		melt(sheet, dither(tone), mix(inks.soft, inks.fill, at), 0.7)
	},
}

/** Every cell is there from the start, and swells until they close up. */
const swell: SwitchLook = {
	width: 80,
	height: 32,
	takes: 460,
	draw(sheet, on, inks) {
		const { columns: n, rows } = sheet
		const middle = (rows - 1) / 2
		const full: Field = (x, y) => {
			const late = (x / n) * 0.55 + Math.abs(y - middle) * 0.03
			return lerp(0.36, 1, ease(clamp((on - late) / 0.4)))
		}
		dots(sheet, full, mix(inks.ink, inks.fill, clamp(on * 1.5)))
	},
}

/** One square mark, with no track: a ring that fills. */
const mark: SwitchLook = {
	width: 36,
	height: 36,
	takes: 420,
	draw(sheet, on, inks) {
		const { columns: n } = sheet
		const middle = (n - 1) / 2
		const at = ease(on)
		const haste = Math.sin(Math.PI * on)
		const full: Field = (x, y) => {
			const [across, down] = [Math.abs(x - middle), Math.abs(y - middle)]
			const far = Math.max(across, down)
			const isCorner = across === middle && down === middle
			const ring = far === middle && !isCorner ? 1 : 0
			// What fills it has the corners that the ring has not.
			const inside = far <= middle - 2 ? 1 : 0
			const wet = clamp(at * 2.2 - Math.hypot(across, down) / middle)
			const bridge = haste * 0.62 * (across === 0 || down === 0 ? 1 : 0)
			return Math.max(ring, inside * wet, inside === 1 ? 0 : bridge)
		}
		melt(sheet, full, mix(inks.ink, inks.fill, at), 0.9 + haste * 0.7)
	},
}

/** How wide each bar is when it is on, as a share of its place. */
const BARS = [0.9, 0.5, 0.72, 0.34, 0.9, 0.62, 0.42, 0.8, 0.5, 1]

/** Bars that are hairlines, and thicken one after another. */
const code: SwitchLook = {
	width: 80,
	height: 32,
	takes: 380,
	draw({ context }, on, inks) {
		const { width, height } = context.canvas
		const place = width / BARS.length
		const hair = Math.max(1, Math.round(devicePixelRatio * 1.5))
		BARS.forEach((share, at) => {
			const here = ease(clamp(on * 1.9 - (at / BARS.length) * 0.9))
			const wide = Math.round(lerp(hair, place * share, here))
			const short = Math.round(height * 0.3 * (1 - here))
			context.fillStyle = mix(inks.soft, inks.fill, here)
			context.fillRect(Math.round(place * at), short, wide, height - short)
		})
	},
}

/** Both words, and a block of ink over the one that is so. */
const words: SwitchLook = {
	width: 116,
	height: 40,
	takes: 460,
	speaks: true,
	draw(sheet, on, inks) {
		const { context, columns: n, cell } = sheet
		const { width, height } = context.canvas
		const at = ease(on)
		const half = n / 2
		const tone: Field = (x) => {
			const u = x < half ? 1 - at : at
			const lag = x < half ? x / half : (x - half) / half
			return clamp(u * 1.9 - 0.45 - (lag - 0.5) * 0.7 * Math.sin(Math.PI * on))
		}
		const write = (color: string): void => {
			context.fillStyle = color
			context.font = `500 ${height * 0.46}px Segnavia`
			context.textAlign = `center`
			context.textBaseline = `alphabetic`
			context.fillText(`off`, width * 0.25, height * 0.65)
			context.fillText(`on`, width * 0.75, height * 0.65)
		}
		melt(sheet, dither(tone), mix(inks.soft, inks.fill, at), 0.8)
		// The words are cut out of the ink, and are ink where there is none.
		const under = new OffscreenCanvas(width, height)
		under.getContext(`2d`)!.drawImage(context.canvas, 0, 0)
		context.globalCompositeOperation = `source-atop`
		write(mix(inks.page, inks.onFill, at))
		context.globalCompositeOperation = `destination-over`
		write(inks.soft)
		context.globalCompositeOperation = `source-over`
		context.fillStyle = inks.soft
		context.globalCompositeOperation = `destination-over`
		context.fillRect(0, height - Math.round(cell / 3), width, cell)
		context.globalCompositeOperation = `source-over`
	},
}

/** Four corner marks say where it goes. A line lies there, and opens. */
const register: SwitchLook = {
	width: 80,
	height: 36,
	takes: 360,
	draw(sheet, on, inks) {
		const { columns: n, rows } = sheet
		const at = ease(on)
		const arm = 2
		const corners: Field = (x, y) => {
			const [left, up] = [Math.min(x, n - 1 - x), Math.min(y, rows - 1 - y)]
			return (up === 0 && left <= arm) || (left === 0 && up <= arm - 1) ? 1 : 0
		}
		const middle = rows / 2
		const line: Field = (x, y) => {
			const u = Math.abs(x + 0.5 - n / 2) / (n / 2)
			const open = ease(clamp(on * 1.5 - u * 0.5))
			const tall = lerp(0.5, middle - 2, open)
			return span(x, 2, n - 2) * span(y, middle - tall, middle + tall)
		}
		melt(sheet, corners, inks.ink, 0.8)
		melt(sheet, line, mix(inks.soft, inks.fill, at), 0.8)
	},
}

/** A block that comes apart, crosses over a cell at a time, and is whole. */
const scatter: SwitchLook = {
	width: 84,
	height: 32,
	takes: 620,
	draw(sheet, on, inks) {
		const { context, columns: n, rows, cell } = sheet
		const side = rows
		const at = ease(on)
		const empty: Field = (x, y) => {
			const far = Math.min(x, n - 1 - x)
			if (far >= side) return 0
			const isRim = far === 0 || far === side - 1 || y === 0 || y === rows - 1
			return isRim ? 1 : 0
		}
		melt(sheet, empty, inks.trough, 0.6)
		context.fillStyle = mix(inks.soft, inks.fill, at)
		context.beginPath()
		for (let y = 0; y < side; y++) {
			for (let x = 0; x < side; x++) {
				// The side that leads goes first, whichever way it turns.
				const late = (1 - x / side) * 0.34 + hash(x, y, 7) * 0.26
				const gone = ease(clamp((on - late) / 0.4))
				const lift = Math.sin(Math.PI * gone) * (hash(x, y, 3) - 0.5) * 3
				const left = (x + gone * (n - side)) * cell
				const top = clamp(y + lift, 0, rows - 1) * cell
				context.rect(Math.round(left), Math.round(top), cell, cell)
			}
		}
		context.fill()
	},
}

export const SWITCHES = {
	pour,
	drift,
	swell,
	mark,
	code,
	words,
	register,
	scatter,
}
export type SwitchName = keyof typeof SWITCHES
