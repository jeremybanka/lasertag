import { openSkyWindow } from "./sky-windows.ts"

type Pointing = PointerEvent & { currentTarget: HTMLElement }

/** Closes the window that is open. A pointer is on one control at a time. */
let close = (): void => {}

/**
 * Opens a control onto the sky while a mouse or a pen is on it: spread it on
 * the control, and mark the empty part of it, where the window goes, with
 * `data-opens`. What the control says in the accent color stays over it.
 *
 * The window is made as the pointer arrives and is gone when it leaves, so a
 * table with a check box in every row carries none of them at rest. That part
 * needs a place of its own: `position: relative` and `isolation: isolate`.
 */
export const hoverSky = {
	onPointerEnter(event: Pointing): void {
		if (event.pointerType === `touch`) return
		close()
		const control = event.currentTarget
		const pane = control.querySelector(`[data-opens]`)
		if (!pane || control.querySelector(`:disabled`)) return
		const canvas = document.createElement(`canvas`)
		canvas.setAttribute(`aria-hidden`, `true`)
		Object.assign(canvas.style, {
			position: `absolute`,
			inset: `0`,
			zIndex: `-1`,
			width: `100%`,
			height: `100%`,
			borderRadius: `inherit`,
			display: `var(--sky-window-display, none)`,
			pointerEvents: `none`,
		})
		pane.append(canvas)
		const shut = openSkyWindow(canvas, `type`)
		close = () => {
			shut()
			canvas.remove()
			close = () => {}
		}
	},
	onPointerLeave(): void {
		close()
	},
}
