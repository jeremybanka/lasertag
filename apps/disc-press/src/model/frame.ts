/** From a menu's units to the disc's own pixels. */
import type { Box, Disc } from "./disc.ts"
import { FRAME, MENU_HEIGHT, menuWidth } from "./disc.ts"

/**
 * Which television a set of highlights is for. A wide menu is shown on one
 * that is not wide with a band above and below, and there its buttons are
 * somewhere else.
 */
export type Screen = `letterbox` | `normal` | `widescreen`

export function screensOf(disc: Disc): Screen[] {
	return disc.shape === `wide` ? [`widescreen`, `letterbox`] : [`normal`]
}

/**
 * A box of a menu in the disc's own pixels. Its top and bottom are on even
 * lines, since a television draws the odd ones apart from them.
 */
export function toFrame(disc: Disc, box: Box, screen: Screen = `normal`): Box {
	const across = FRAME.width / menuWidth(disc)
	const squeeze = screen === `letterbox` ? 0.75 : 1
	const down = (FRAME.height / MENU_HEIGHT) * squeeze
	const from = (FRAME.height * (1 - squeeze)) / 2
	const even = (value: number): number => Math.round(value / 2) * 2
	const clip = (value: number, most: number): number =>
		Math.min(most, Math.max(0, value))
	const left = clip(even(box.x * across), FRAME.width - 2)
	const top = clip(even(from + box.y * down), FRAME.height - 2)
	const right = clip(even((box.x + box.width) * across), FRAME.width)
	const bottom = clip(even(from + (box.y + box.height) * down), FRAME.height)
	return {
		x: left,
		y: top,
		width: Math.max(2, right - left),
		height: Math.max(2, bottom - top),
	}
}
