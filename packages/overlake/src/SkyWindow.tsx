import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { NoiseGrain } from "./NoiseGrain.tsx"
import type { SkyDepth } from "./sky-windows.ts"
import { openSkyWindow, glassStrength } from "./sky-windows.ts"
import css from "./SkyWindow.module.css"

/**
 * A skylight, for a surface that stands forward: a tile, the
 * application bar, a picker or a dialog. Experimental.
 *
 * Windows in a palette scope share one continuous sky,
 * so the weather runs on unbroken from one surface to the next while the
 * page between them stays plain. It is the sky as a mask, but it reaches
 * surfaces a mask on the page cannot, such as a dialog in the top layer.
 *
 * Components build it into themselves, and it shows everywhere.
 * `data-sky-windows="off"` on an element turns every window inside it off,
 * and `data-sky-windows` further in turns them on again. In one that is
 * `"still"` they are at low power: the sky is a picture, no renderer runs, and
 * nothing is drawn until something moves.
 * Where it shows, a surface with a quiet window takes `--bg-sky` as its
 * ground and the ink as its text, read from `--sky-window-ground` and
 * `--sky-window-ink`, and a tile reads `--sky-window-tile` and
 * `--sky-window-on-tile`.
 *
 * `depth` is what is on the glass. The sky keeps its colors at every depth,
 * and its light is held to where that can be read: `quiet`, for small text;
 * `type`, for a few large words; `tile`, for a tile and its text. `deep` is
 * the weather as it is, for a window with nothing to read on it.
 *
 * Drops, frost and grain belong to the glass, not to the sky: each window has
 * its own, which move with it while the sky beyond stays put. The drops and
 * the frost fall behind it a little as it goes, for depth.
 * `data-grain="off"` cleans off the grain.
 *
 * It fills its nearest positioned ancestor, under everything else in it,
 * or as much of it as `--sky-window-inset` leaves. Give that ancestor
 * `isolation: isolate` to keep it there.
 */
export function SkyWindow(
	props: ForwardableProps<{ depth?: SkyDepth }>,
): SpaElement {
	const { depth, ...rest } = props
	let canvas: HTMLCanvasElement | null = null
	let close = () => {}
	onMount(() => {
		if (canvas) close = openSkyWindow(canvas, depth)
	})
	onCleanup(() => {
		close()
	})
	return (
		<sky-window class={css.class} aria-hidden="true" {...rest}>
			<canvas
				ref={(element) => {
					canvas = element
				}}
			/>
			<NoiseGrain
				blend={depth === "tile" ? "tile" : "glass"}
				strength={glassStrength(depth)}
			/>
		</sky-window>
	)
}
