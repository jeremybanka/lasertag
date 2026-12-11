import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { openSkyWindow } from "./sky-windows.ts"
import css from "./SkyWindow.module.css"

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
 * Inside that scope the surfaces that carry one take `--bg-sky` as their
 * ground and the ink as their text, read from `--sky-window-ground` and
 * `--sky-window-ink`.
 *
 * It fills its nearest positioned ancestor, under everything else in it,
 * or as much of it as `--sky-window-inset` leaves. Give that ancestor
 * `isolation: isolate` to keep it there.
 */
export function SkyWindow(props: ForwardableProps<object>): SpaElement {
	let canvas: HTMLCanvasElement | null = null
	let close = () => {}
	onMount(() => {
		if (canvas) close = openSkyWindow(canvas)
	})
	onCleanup(() => {
		close()
	})
	return (
		<sky-window class={css.class} aria-hidden="true" {...props}>
			<canvas
				ref={(element) => {
					canvas = element
				}}
			/>
		</sky-window>
	)
}
