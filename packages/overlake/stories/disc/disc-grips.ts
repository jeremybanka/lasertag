/*
 * The arithmetic of moving and sizing a thing by hand, in the picture's own
 * pixels. Nothing here knows about a pointer or a page.
 */

import { PICTURE_HEIGHT, PICTURE_WIDTH } from "./disc-data.ts"

export type Box = { x: number; y: number; width: number; height: number }
/** The edge or the corner in hand, as a compass has them. */
export type Edge = `e` | `n` | `ne` | `nw` | `s` | `se` | `sw` | `w`
/** A line something in hand has come level with. */
export type Guide = { axis: `x` | `y`; at: number }
export type Levels = { x: number[]; y: number[] }

/** Nothing is made smaller than can be taken hold of again. */
const LEAST = 16

export function within(value: number, least: number, most: number): number {
	return Math.min(Math.max(value, least), most)
}

/** The shortest way to bring one of `lines` to one of `levels`, if in reach. */
export function pull(
	lines: number[],
	levels: number[],
	reach: number,
): { by: number; at: number } | undefined {
	let best: { by: number; at: number } | undefined
	for (const line of lines) {
		for (const at of levels) {
			const by = at - line
			if (Math.abs(by) > reach) continue
			if (best === undefined || Math.abs(by) < Math.abs(best.by)) {
				best = { by, at }
			}
		}
	}
	return best
}

/** What there is to be level with: the picture, its middle, and other boxes. */
export function levelsOf(boxes: Box[]): Levels {
	return {
		x: [
			0,
			PICTURE_WIDTH / 2,
			PICTURE_WIDTH,
			...boxes.flatMap(({ x, width }) => [x, x + width / 2, x + width]),
		],
		y: [
			0,
			PICTURE_HEIGHT / 2,
			PICTURE_HEIGHT,
			...boxes.flatMap(({ y, height }) => [y, y + height / 2, y + height]),
		],
	}
}

function slide(
	from: number,
	length: number,
	most: number,
	levels: number[],
	reach: number,
): { to: number; at: number | undefined } {
	const pulled = pull([from, from + length / 2, from + length], levels, reach)
	const wanted = Math.round(from + (pulled?.by ?? 0))
	const to = within(wanted, 0, Math.max(0, most - length))
	return { to, at: to === wanted ? pulled?.at : undefined }
}

const guides = (x: number | undefined, y: number | undefined): Guide[] => [
	...(x === undefined ? [] : [{ axis: `x` as const, at: x }]),
	...(y === undefined ? [] : [{ axis: `y` as const, at: y }]),
]

/** Move a box, inside the picture, level with what it comes close to. */
export function moveBox(
	box: Box,
	dx: number,
	dy: number,
	levels: Levels,
	reach: number,
): { box: Box; guides: Guide[] } {
	const x = slide(box.x + dx, box.width, PICTURE_WIDTH, levels.x, reach)
	const y = slide(box.y + dy, box.height, PICTURE_HEIGHT, levels.y, reach)
	return { box: { ...box, x: x.to, y: y.to }, guides: guides(x.at, y.at) }
}

/** Size a box by an edge or a corner. The far side stays where it is. */
export function sizeBox(
	box: Box,
	edge: Edge,
	dx: number,
	dy: number,
	levels: Levels,
	reach: number,
): { box: Box; guides: Guide[] } {
	let left = box.x
	let top = box.y
	let right = box.x + box.width
	let bottom = box.y + box.height
	const level = (line: number, to: number[]): [number, number | undefined] => {
		const pulled = pull([line], to, reach)
		return [Math.round(line + (pulled?.by ?? 0)), pulled?.at]
	}
	let x: number | undefined
	let y: number | undefined
	if (edge.includes(`w`)) {
		;[left, x] = level(left + dx, levels.x)
		left = within(left, 0, right - LEAST)
	}
	if (edge.includes(`e`)) {
		;[right, x] = level(right + dx, levels.x)
		right = within(right, left + LEAST, PICTURE_WIDTH)
	}
	if (edge.includes(`n`)) {
		;[top, y] = level(top + dy, levels.y)
		top = within(top, 0, bottom - LEAST)
	}
	if (edge.includes(`s`)) {
		;[bottom, y] = level(bottom + dy, levels.y)
		bottom = within(bottom, top + LEAST, PICTURE_HEIGHT)
	}
	return {
		box: { x: left, y: top, width: right - left, height: bottom - top },
		guides: guides(
			x === left || x === right ? x : undefined,
			y === top || y === bottom ? y : undefined,
		),
	}
}

/**
 * Size a box by a corner and keep its shape, as type is sized. `least` and
 * `most` are how far it may shrink and grow.
 */
export function scaleBox(
	box: Box,
	edge: Edge,
	dx: number,
	dy: number,
	least: number,
	most: number,
): { box: Box; by: number } {
	const west = edge.includes(`w`)
	const north = edge.includes(`n`)
	const wide = (box.width + (west ? -dx : dx)) / box.width
	const tall = (box.height + (north ? -dy : dy)) / box.height
	const room = Math.min(
		(west ? box.x + box.width : PICTURE_WIDTH - box.x) / box.width,
		(north ? box.y + box.height : PICTURE_HEIGHT - box.y) / box.height,
	)
	// Whichever way the hand has gone further leads.
	const led = Math.abs(wide - 1) > Math.abs(tall - 1) ? wide : tall
	const by = within(led, least, Math.min(most, room))
	const width = Math.round(box.width * by)
	const height = Math.round(box.height * by)
	return {
		by,
		box: {
			x: west ? box.x + box.width - width : box.x,
			y: north ? box.y + box.height - height : box.y,
			width,
			height,
		},
	}
}
