import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import css from "./FirBackdrop.module.css"
import type { FirOptions } from "./firs.ts"
import { firShape } from "./firs.ts"
import type { Span } from "./SkyLight.tsx"

const SVG = `http://www.w3.org/2000/svg`

/**
 * A stand of firs along the foot of a screen, in the ink, faintly.
 * Experimental.
 *
 * They are drawn by the same diffusion as `DitherBackdrop`, on a lattice
 * turned 45 degrees, so a tree breaks into boughs where it thins. As it
 * comes, each bough is separate with the air showing between; `boughs={0.4}`
 * closes them into a solid tree that frays at its edge. The same `seed` is
 * always the same stand.
 *
 * `height` is the tallest tree and `base` the ground line, both in shares of
 * the screen's height, and `x` how much of its width they stand across.
 * `strength` is how far they go from the page toward the ink.
 *
 * They belong on flat ground. Do not stand them in a window, and do not add
 * contours to the same screen.
 *
 * It fills its nearest positioned ancestor, so give the content over it
 * `position: relative`.
 */
export function FirBackdrop(
	props: ForwardableProps<
		Partial<Omit<FirOptions, `base` | `foot` | `height` | `left` | `right`>> & {
			base?: number
			height?: number
			x?: Span
			strength?: number
		}
	>,
): SpaElement {
	const { base, height, x, strength, ...options } = props
	let picture: SVGSVGElement | null = null
	let sizes: ResizeObserver | null = null

	const draw = () => {
		if (!picture) return
		const { width, height: tall } = picture.getBoundingClientRect()
		if (width < 1 || tall < 1) return
		const [from, to] = x ?? [0, 1]
		const { path, transform, ground } = firShape({
			...options,
			seed: options.seed ?? 1,
			cell: options.cell ?? 9,
			spacing: options.spacing ?? 210,
			spread: options.spread ?? 0.3,
			boughs: options.boughs ?? 1,
			gain: options.gain ?? 1.25,
			left: from <= 0 ? -60 : from * width,
			right: to >= 1 ? width + 60 : to * width,
			base: (base ?? 0.97) * tall,
			foot: x ? 0 : tall + 20,
			height: (height ?? 0.6) * tall,
		})
		const trees = document.createElementNS(SVG, `path`)
		trees.setAttribute(`d`, path)
		const [cell, a, b] = transform
		trees.setAttribute(
			`transform`,
			`rotate(45) scale(${cell}) translate(${a} ${b})`,
		)
		picture.replaceChildren(trees)
		if (!ground) return
		const earth = document.createElementNS(SVG, `rect`)
		for (const [name, value] of Object.entries(ground)) {
			earth.setAttribute(name, value.toFixed(1))
		}
		picture.append(earth)
	}

	onMount(() => {
		if (!picture) return
		sizes = new ResizeObserver(draw)
		sizes.observe(picture)
		draw()
	})
	onCleanup(() => sizes?.disconnect())

	return (
		<fir-backdrop
			class={css.class}
			aria-hidden="true"
			style={{ "--fir-strength": strength }}
		>
			<svg
				ref={(element) => {
					picture = element
				}}
			/>
		</fir-backdrop>
	)
}
