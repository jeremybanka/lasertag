import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import type { AccentHue } from "./colorclock.ts"
import type { CutLook } from "./GlassCut.tsx"
import { GlassCut } from "./GlassCut.tsx"
import type { DitherPattern } from "./dither.ts"
import { ditherPath } from "./dither.ts"
import { meltSigil } from "./sigil-melt.ts"
import type { SigilField } from "./sigil-pour.ts"
import { fieldPath, pourSigil, restField } from "./sigil-pour.ts"
import { sigilSize, sigilToken, uuidBits } from "./sigil-token.ts"
import css from "./SigilMark.module.css"
import type { SigilOptions } from "./sigils.ts"
import { namedSigil, sigilPattern } from "./sigils.ts"

/** One coming and going: in, a rest, out, and a breath with nothing there. */
const BEAT = { in: 1.8, out: 3.9, gone: 5, all: 5.3 }
/** How much quicker the ink is at first than at last. Leaving, it is slow first. */
const PULL = 1.4
/** How long one sigil takes to melt into another, in seconds. */
const MELT = 0.95
/** The shape is a property, so a layer can be cut to it and moved. */
const CUT = `--sigil-cut`
/** How far the shape is moved to stand on whole pixels. */
const SHIFT = `--sigil-shift`

/**
 * Signs that have been drawn, whole, by what they are and their size. A list
 * has the same one in many rows, and working one out is most of its cost.
 */
const DRAWN = new Map<string, string>()
/** How many are kept: the oldest goes first. */
const KEPT = 512

/** What each sign on the page does when its box is another size. */
const resized = new WeakMap<Element, (width: number, box: DOMRect) => void>()
let sizes: ResizeObserver | undefined

/**
 * Have a sign told of its size, by one observer for them all. Every box that
 * has changed is measured before any sign is drawn: to draw one between two
 * that are measured has the page laid out again for each.
 */
function watchSize(
	mark: Element,
	onSize: (width: number, box: DOMRect) => void,
): () => void {
	sizes ??= new ResizeObserver((entries) => {
		const measured = entries.map(({ target, contentRect }) => ({
			target,
			width: contentRect.width,
			box: target.getBoundingClientRect(),
		}))
		for (const { target, width, box } of measured)
			resized.get(target)?.(width, box)
	})
	resized.set(mark, onSize)
	sizes.observe(mark)
	return () => {
		resized.delete(mark)
		sizes?.unobserve(mark)
	}
}

/** How much of a sigil is there, this far into a beat. */
const pouredAt = (seconds: number): number => {
	if (seconds < BEAT.in) return 1 - (1 - seconds / BEAT.in) ** PULL
	if (seconds < BEAT.out) return 1
	if (seconds > BEAT.gone) return 0
	return 1 - ((seconds - BEAT.out) / (BEAT.gone - BEAT.out)) ** PULL
}
/** How far into a beat this much of one has come. */
const secondsTo = (poured: number): number =>
	BEAT.in * (1 - (1 - poured) ** (1 / PULL))

/**
 * A sigil: a square sign made from a name, for telling things apart at a
 * glance. Experimental.
 *
 * It is a picture of an id. The same `name` is always the same sign, whatever
 * its capitals and spaces. Give an alias as the `name` where there is one. It
 * is for people without photos and for documents, not for places, devices
 * or days. It means
 * nothing, so do not use it where an icon would say what something does.
 * One name is one shape everywhere: `family`, `cells` and `ink` are for signs
 * without a name, which `seed` deals, and do nothing to one with it. Use the explicit `uuid` prop for a complete
 * public UUID. For other exact identifiers provide binary
 * `bits` instead. The payload chooses the grid, and width scales that grid.
 * These drawings reveal the identifier. Use public identifiers only.
 *
 * `look` is how it is made. `ink` is flat, for the page, and it is the accent
 * color until `hue` gives it one of the colorclock's twelve: the color a
 * person chose, or one chosen for a document. The sky casts that hue, so it
 * stays legible on every page, and at night a blue one goes grey. Set
 * `--sigil-color` instead for any other color. The other looks go over
 * a window onto the sky. `ground` is the one to start with: it wipes the
 * grain off and takes the glass one even step darker, whatever the sky is
 * doing, with a fine edge. It softens by itself as it gets bigger, so a large
 * one and a small one match. `polished` is cut into the glass and tinted with
 * the page's own color. `frosted` stands on it, soft and grained, lit from
 * above; it is for small signs only. `strength` is more or less of any.
 *
 * On a window, keep it small and in a corner, or a few close together.
 * Centered and large is for a screen with nothing else on it, such as a lock
 * screen. Keep it upright on an upright window; on a slanted one it looks
 * pasted on.
 *
 * `arriving` is for waiting. A drop of ink lands in the middle, runs out along
 * the strokes and draws in to the sigil, which rests, loosens and runs back,
 * over and over. When the wait is over, it runs on from wherever it is until
 * it is whole. Under `prefers-reduced-motion` it is whole, and holds still.
 *
 * With `melts`, one that is given another name on the page runs together and
 * draws out into the other sigil, and what both have stays where it is. It is
 * for a sigil whose own name has changed in front of someone. Leave it off in
 * a list, where a row is given another person and nothing should move.
 *
 * `pattern` is for a mark that has no name behind it, such as a logo: its cells
 * are drawn as they are.
 *
 * It is as wide as a tile icon until `width` says otherwise, and is drawn at
 * whole pixels to a cell, so it can be a few pixels smaller than that: give
 * it a width of so many times its cells, eleven for a name, to fill it. With
 * a `label` it is an image of that; without one it is decoration.
 */
export function SigilMark(
	props: ForwardableProps<
		Partial<SigilOptions> & {
			name?: string
			bits?: string
			uuid?: string
			look?: CutLook
			hue?: AccentHue | undefined
			strength?: number
			arriving?: boolean
			melts?: boolean
			pattern?: DitherPattern | undefined
			width?: string
			label?: string
		}
	>,
): SpaElement {
	let mark: HTMLElement | null = null
	let unwatch: (() => void) | undefined
	let size = 0
	/** The size the sign is drawn at: whole pixels to a cell, where it can be. */
	let drawn = 0
	let frame = 0
	let options: SigilOptions = { seed: 1 }
	/** All that shapes the sign, as text: the same text is the same sign. */
	let shaped: string | undefined
	let bits: string | undefined
	let pattern: DitherPattern | undefined
	let arriving = false
	/** The outline of this sigil, at this size, with this much of it poured. */
	let pour: ((poured: number) => string) | undefined
	/** How much of it is there: all of it, but for one that is on its way. */
	let poured = 1
	let begun = false

	/** What it looks like now, while it melts into another. */
	let melting: SigilField | undefined

	/** Its cells. */
	const cellsNow = (): DitherPattern =>
		pattern ?? (bits === undefined ? sigilPattern(options) : sigilToken(bits))
	/** How wide it is drawn. */
	const widthNow = (): number => (bits === undefined ? drawn : size)

	/** The whole of it, at the size it is now. */
	const whole = (): string => {
		if (size < 1) return ``
		const kept = `${shaped}/${size}/${drawn}`
		const known = DRAWN.get(kept)
		if (known !== undefined) return known
		const cells = cellsNow()
		const path = ditherPath(cells, { scale: widthNow() / cells.columns })
		DRAWN.set(kept, path)
		if (DRAWN.size > KEPT) DRAWN.delete(DRAWN.keys().next().value!)
		return path
	}

	const show = () => {
		if (poured < 1) pour ??= pourSigil(cellsNow(), widthNow())
		const path = poured < 1 && size >= 1 ? pour?.(poured) : whole()
		// With nothing in it yet, the shape is still a shape, and shows nothing.
		mark?.style.setProperty(CUT, `path("${path || `M0 0Z`}")`)
	}

	const run = () => {
		cancelAnimationFrame(frame)
		frame = 0
		melting = undefined
		if (!mark) return
		if (matchMedia(`(prefers-reduced-motion: reduce)`).matches) poured = 1
		else if (arriving && !begun) poured = 0
		begun = true
		show()
		if (poured === 1 && !arriving) return
		if (matchMedia(`(prefers-reduced-motion: reduce)`).matches) return
		// One that is whole lets go at once. Any other goes on from where it is.
		const start =
			performance.now() - (poured === 1 ? BEAT.out : secondsTo(poured)) * 1000
		const tick = (now: number) => {
			const seconds = Math.max(0, now - start) / 1000
			const next = pouredAt(arriving ? seconds % BEAT.all : seconds)
			if (next !== poured) {
				poured = next
				show()
			}
			if (arriving || poured < 1) frame = requestAnimationFrame(tick)
		}
		frame = requestAnimationFrame(tick)
	}

	/** From how it looks now, into the sigil that it has just become. */
	const melt = (from: SigilField) => {
		cancelAnimationFrame(frame)
		const cells = cellsNow()
		const at = meltSigil(from, cells)
		const start = performance.now()
		melting = from
		const tick = (now: number) => {
			const share = Math.max(0, now - start) / 1000 / MELT
			if (share >= 1) {
				melting = undefined
				frame = 0
				show()
				return
			}
			melting = at(share)
			const path = fieldPath(melting, cells.columns, widthNow())
			mark?.style.setProperty(CUT, `path("${path || `M0 0Z`}")`)
			frame = requestAnimationFrame(tick)
		}
		frame = requestAnimationFrame(tick)
	}

	/**
	 * Reads every prop that shapes the sign, so a change to one redraws it. They
	 * are read again whenever what it is in is drawn again, and then it is the
	 * same sign, and there is nothing to do.
	 */
	const shape = (): string | undefined => {
		const { uuid, name, seed = 1, family, cells = 15 } = props
		if (uuid !== undefined && props.bits !== undefined)
			throw new TypeError("Choose a UUID or a binary payload")
		const ink = props.ink ?? (family ? undefined : 0.3)
		const next = JSON.stringify([
			uuid,
			props.bits,
			props.pattern?.cells.map((row) => row.map(Number).join(``)).join(),
			...(name === undefined ? [seed, family, cells, ink] : [name]),
		])
		const arrives = props.arriving ?? false
		if (next !== shaped || arrives !== arriving) {
			// One that is whole, or already melting, can go on from how it looks.
			const canMelt =
				props.melts &&
				begun &&
				size >= 1 &&
				poured === 1 &&
				!arrives &&
				!arriving &&
				!matchMedia(`(prefers-reduced-motion: reduce)`).matches
			const last = canMelt ? cellsNow() : undefined
			const from = last && (melting ?? restField(last))
			shaped = next
			arriving = arrives
			bits = uuid === undefined ? props.bits : uuidBits(uuid)
			pattern = props.pattern
			options =
				name === undefined ? { seed, family, cells, ink } : namedSigil(name)
			if (pattern) options = { ...options, cells: pattern.columns }
			pour = undefined
			if (from && last.columns === cellsNow().columns) melt(from)
			else if (mark && size) run()
		}
		return bits === undefined ? String(options.seed) : undefined
	}

	onMount(() => {
		if (!mark) return
		unwatch = watchSize(mark, (width, { left, top }) => {
			if (width === size || !mark) return
			size = width
			/*
			 * A cell that is not a whole number of pixels wide has soft
			 * edges, and a small sign is all edges. So it is drawn a little
			 * smaller, at whole pixels to a cell, and moved to start on one.
			 */
			const cells = options.cells ?? 15
			const cell = Math.floor(size / cells)
			drawn = bits === undefined && cell >= 2 ? cell * cells : size
			const inset = (size - drawn) / 2
			const shift = (at: number) => Math.round(at + inset) - at
			mark.style.setProperty(
				SHIFT,
				drawn === size ? `0 0` : `${shift(left)}px ${shift(top)}px`,
			)
			pour = undefined
			mark.style.setProperty(
				`--sigil-size`,
				Math.min(1, Math.max(0, (size - 72) / 208)).toFixed(3),
			)
			run()
		})
	})
	onCleanup(() => {
		unwatch?.()
		cancelAnimationFrame(frame)
	})

	return (
		<sigil-mark
			class={css.class}
			data-seed={shape()}
			role={props.label ? `img` : undefined}
			aria-label={props.label}
			aria-hidden={props.label ? undefined : `true`}
			style={{
				[CUT]: `path("M0 0Z")`,
				...(props.hue ? { "--sigil-color": `var(--cast-${props.hue})` } : {}),
				width:
					props.width ??
					(props.uuid !== undefined || props.bits !== undefined
						? Math.max(
								24,
								sigilSize(props.uuid !== undefined ? 128 : props.bits!.length) *
									2,
							) + "px"
						: undefined),
			}}
			ref={(element) => {
				mark = element
			}}
		>
			<GlassCut look={props.look} strength={props.strength} />
		</sigil-mark>
	)
}
