/*
 * How the button that the remote is on is shown. The page draws these boxes
 * over a menu, and the press writes the same ones on the disc.
 */
import { around } from "./boxes.ts"
import type { Box, Highlight } from "./disc.ts"

/** The bar's width, and the frame's stroke, in a menu's units. */
const BAR = 8
/** The bar stands this far before the button, clear of its first letter. */
const CLEAR = 12
const STROKE = 5

/** What is filled with the highlight's color, for a button's box. */
export function highlightBoxes(look: Highlight[`look`], box: Box): Box[] {
	const { x, y, width, height } = box
	switch (look) {
		case `wash`:
			return [box]
		case `bar`:
			return [{ x: Math.max(0, x - CLEAR - BAR), y, width: BAR, height }]
		case `frame`:
			return [
				{ x, y, width, height: STROKE },
				{ x, y: y + height - STROKE, width, height: STROKE },
				{ x, y, width: STROKE, height },
				{ x: x + width - STROKE, y, width: STROKE, height },
			]
	}
}

/**
 * All that a button is on the disc. A player only lights what is inside this,
 * so it takes in the highlight as well as what is lit.
 */
export function buttonArea(look: Highlight[`look`], box: Box): Box {
	return around([box, ...highlightBoxes(look, box)])
}

/** How much a highlight hides of what is under it, from 0 to 1. */
export function highlightCover(look: Highlight[`look`]): number {
	return look === `wash` ? 0.4 : 1
}
