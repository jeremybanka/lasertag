import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import type { AccentHue } from "./colorclock.ts"
import type { CutLook } from "./GlassCut.tsx"
import { GlassCut } from "./GlassCut.tsx"
import { sigilTokenPath, uuidBits, sigilSize } from "./sigil-token.ts"
import css from "./SigilMark.module.css"
import type { SigilOptions } from "./sigils.ts"
import { namedSigil, sigilPath } from "./sigils.ts"

/** One coming and going: in, a rest, out, and a breath with nothing there. */
const BEAT = { in: 1.1, out: 3.9, gone: 4.6, all: 5 }
const STEPS = 24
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

const progress = (seconds: number): number => {
	const at = seconds % BEAT.all
	const left = (BEAT.gone - at) / (BEAT.gone - BEAT.out)
	return Math.max(0, Math.min(1, at / BEAT.in, left))
}

/**
 * A sigil: a square sign made from a name, for telling things apart at a
 * glance. Experimental.
 *
 * It is a picture of an id. The same `name` is always the same sign, and it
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
 * `arriving` fills it in from the middle and lets it go again, over and over,
 * for waiting. Under `prefers-reduced-motion` it holds still.
 *
 * It is as wide as a tile icon until `width` says otherwise, and is drawn at
 * whole pixels to a cell, so it can be a few pixels smaller than that: give
 * it a width of so many times its cells, eleven for a name, to fill it. With
 * a `label` it is an image of that; without one it is decoration.
 */
export function SigilMark(
	props: ForwardableProps<
		Partial<Omit<SigilOptions, `arrived`>> & {
			name?: string
			bits?: string
			uuid?: string
			look?: CutLook
			hue?: AccentHue | undefined
			strength?: number
			arriving?: boolean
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
	let arriving = false
	let cuts = new Map<number, string>()

	/** The sign at the size it is now, with this many steps of it arrived. */
	const cut = (step = STEPS): string => {
		const known = cuts.get(step)
		if (known !== undefined) return known
		const kept = `${shaped}/${size}/${drawn}`
		let path = step === STEPS ? DRAWN.get(kept) : undefined
		if (path === undefined) {
			path =
				size < 1 || step === 0
					? ``
					: bits !== undefined
						? sigilTokenPath(bits, size, step / STEPS)
						: sigilPath({ ...options, arrived: step / STEPS }, drawn)
			if (step === STEPS && size >= 1) {
				DRAWN.set(kept, path)
				if (DRAWN.size > KEPT) DRAWN.delete(DRAWN.keys().next().value!)
			}
		}
		// With nothing in it yet, the shape is still a shape, and shows nothing.
		const shape = `path("${path || `M0 0Z`}")`
		cuts.set(step, shape)
		return shape
	}

	const run = () => {
		cancelAnimationFrame(frame)
		frame = 0
		if (!mark) return
		mark.style.setProperty(CUT, cut())
		if (!arriving || matchMedia(`(prefers-reduced-motion: reduce)`).matches) {
			return
		}
		const start = performance.now()
		let shown = -1
		const tick = (now: number) => {
			frame = requestAnimationFrame(tick)
			const step = Math.round(progress((now - start) / 1000) * STEPS)
			if (step === shown || !mark) return
			shown = step
			mark.style.setProperty(CUT, cut(step))
		}
		tick(start)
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
			...(name === undefined ? [seed, family, cells, ink] : [name]),
		])
		const arrives = props.arriving ?? false
		if (next !== shaped || arrives !== arriving) {
			shaped = next
			arriving = arrives
			bits = uuid === undefined ? props.bits : uuidBits(uuid)
			options =
				name === undefined ? { seed, family, cells, ink } : namedSigil(name)
			cuts = new Map()
			if (mark && size) run()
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
			cuts = new Map()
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
