import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import type { SkyDepth } from "./sky-windows.ts"
import css from "./SkyLight.module.css"
import { SkyWindow } from "./SkyWindow.tsx"

/** Where something starts and ends, in shares of the screen it is on. */
export type Span = readonly [from: number, to: number]

/**
 * A skylight: one plain opening in the flat ground, with the sky far beyond
 * it. Experimental.
 *
 * It is cut from its nearest positioned ancestor, the screen. `x` and `y` are
 * where it starts and ends across and down, in shares, so `x={[0.62, 0.82]}`
 * alone is a strip from the top edge to the bottom one. `lean` slants its
 * sides: how far they go sideways for each pixel they climb, with `x` where
 * they meet its foot.
 *
 * It should leave flat ground on at least two sides. A strip between opposite
 * edges sits best, and one that touches no edge is fine. Keep it one plain shape,
 * and use one to a screen. Keep type off it, unless `depth` is `type`, which
 * holds the sky to where a few large words can be read.
 *
 * It sits wherever it falls in the painting order, so give the content over
 * it `position: relative`. It shows even where `data-sky-windows` is off,
 * since it is there for nothing else.
 */
export function SkyLight(
	props: ForwardableProps<{
		x: Span
		y?: Span
		lean?: number
		depth?: SkyDepth
	}>,
): SpaElement {
	const { x, y, lean = 0, depth } = props
	const [top, bottom] = y ?? [0, 1]
	return (
		<sky-light class={css.class} aria-hidden="true">
			<light-opening
				data-lean={lean < 0 ? `left` : lean > 0 ? `right` : undefined}
				style={{
					"--light-left": x[0],
					"--light-right": x[1],
					"--light-top": top,
					"--light-bottom": bottom,
					"--light-lean": Math.abs(lean),
				}}
			>
				<SkyWindow depth={depth ?? `deep`} />
			</light-opening>
		</sky-light>
	)
}
