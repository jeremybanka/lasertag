import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { NoiseGrain } from "./NoiseGrain.tsx"
import type { SkyDepth } from "./sky-windows.ts"
import { openSkyWindow } from "./sky-windows.ts"
import css from "./SkyWindow.module.css"

/** Glass takes more grain than paper does before it looks like anything. */
const GLASS_GRAIN = 2

/**
 * A window onto the sky, for a surface that stands forward: a tile, the
 * application bar, a picker or a dialog. Experimental.
 *
 * Every window looks onto the same sky, the one behind the whole window,
 * so the weather runs on unbroken from one surface to the next while the
 * page between them stays plain. It is the sky as a mask, but it reaches
 * surfaces a mask on the page cannot, such as a dialog in the top layer.
 *
 * Components build it into themselves, and it shows only inside an
 * element with `data-sky-windows`, so the windows are one switch for a
 * whole screen; `data-sky-windows="off"` turns them back off further in.
 * Inside that scope a surface with a quiet window takes `--bg-sky` as its
 * ground and the ink as its text, read from `--sky-window-ground` and
 * `--sky-window-ink`.
 *
 * `depth` is how far the sky stands from the page: `quiet`, the washes, for
 * a surface with small text on it; `deep`, on toward the tile color, for a
 * window with nothing to read on it; and `tile`, the tile color's own lights
 * and darks, for a tile and its text.
 *
 * The grain belongs to the glass, not to the sky: each window has its own,
 * which moves with it while the sky beyond stays put. `data-grain="off"`
 * cleans it.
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
			<NoiseGrain strength={GLASS_GRAIN} />
		</sky-window>
	)
}
