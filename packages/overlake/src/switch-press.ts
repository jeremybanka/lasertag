import { hoverSky } from "./hover-sky.ts"
import { tilt } from "./tilt.ts"

type Press = PointerEvent & { currentTarget: HTMLElement }

/** The mark of a switch leans, wherever on its row the press was. */
function lean(as: keyof typeof tilt, event: Press): void {
	const row = event.currentTarget
	const mark = row.querySelector<HTMLElement>(`switch-mark`)
	if (!mark || row.querySelector(`:disabled`)) return
	const { button, clientX, clientY } = event
	// Not `:active`, which a finger does not always set.
	mark.toggleAttribute(`data-held`, as === `onPointerDown` && button === 0)
	tilt[as]({ button, clientX, clientY, currentTarget: mark } as Press & {
		currentTarget: HTMLElement
	})
}

/**
 * Spread on the row of a switch, which has a `SwitchMark`: it opens onto the
 * sky under a mouse, and leans under a finger as a tile does.
 */
export const switchPress = {
	onPointerEnter: hoverSky.onPointerEnter,
	onPointerDown(event: Press): void {
		lean(`onPointerDown`, event)
	},
	onPointerUp(event: Press): void {
		lean(`onPointerUp`, event)
	},
	onPointerCancel(event: Press): void {
		lean(`onPointerCancel`, event)
	},
	onPointerLeave(event: Press): void {
		hoverSky.onPointerLeave()
		lean(`onPointerLeave`, event)
	},
}

/** Sends the mark on around as it is turned off, and never back. */
export function goOnAround(input: HTMLInputElement): void {
	const mark = input.parentElement?.querySelector<HTMLElement>(`switch-mark`)
	if (!mark) return
	const laps = Number(mark.style.getPropertyValue(`--switch-laps`)) + 1
	mark.style.setProperty(`--switch-laps`, String(laps))
}
