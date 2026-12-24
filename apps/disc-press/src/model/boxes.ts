/*
 * The arithmetic of moving and sizing by hand, in a menu's own units. Nothing
 * here knows about a pointer or a page.
 */
import type { Box } from "./disc.ts"

/** The edge or the corner in hand, as a compass has them. */
export type Edge = `e` | `n` | `ne` | `nw` | `s` | `se` | `sw` | `w`

/** A line that something in hand has come level with. */
export type Guide = { axis: `x` | `y`; at: number }

/** The lines there are to be level with. */
export type Levels = { x: readonly number[]; y: readonly number[] }

/**
 * What a hand is steadied by: the lines of a grid, which everything lands on,
 * or the lines of what is near, which pull only from close by. With neither
 * it goes just where it is put.
 */
export type Rest =
	| { grid: number }
	| { levels: Levels; reach: number }
	| undefined

/** Nothing is made smaller than can be taken hold of again. */
export const LEAST = 16

export type Room = { width: number; height: number }

export function within(value: number, least: number, most: number): number {
	return Math.min(Math.max(value, least), Math.max(least, most))
}

/** The box around some others. */
export function around(boxes: readonly Box[]): Box {
	if (boxes.length === 0) return { x: 0, y: 0, width: 0, height: 0 }
	const x = Math.min(...boxes.map((box) => box.x))
	const y = Math.min(...boxes.map((box) => box.y))
	return {
		x,
		y,
		width: Math.max(...boxes.map((box) => box.x + box.width)) - x,
		height: Math.max(...boxes.map((box) => box.y + box.height)) - y,
	}
}

export function meet(a: Box, b: Box): boolean {
	return (
		a.x < b.x + b.width &&
		b.x < a.x + a.width &&
		a.y < b.y + b.height &&
		b.y < a.y + a.height
	)
}

/** What there is to be level with: the picture, its middle, and other boxes. */
export function levelsOf(room: Room, boxes: readonly Box[]): Levels {
	return {
		x: [
			0,
			room.width / 2,
			room.width,
			...boxes.flatMap(({ x, width }) => [x, x + width / 2, x + width]),
		],
		y: [
			0,
			room.height / 2,
			room.height,
			...boxes.flatMap(({ y, height }) => [y, y + height / 2, y + height]),
		],
	}
}

/** The shortest way to bring one of `lines` to one of `levels`, if in reach. */
export function pull(
	lines: readonly number[],
	levels: readonly number[],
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

function toGrid(value: number, grid: number): number {
	return Math.round(value / grid) * grid
}

/** The next line of the grid that way, from a line or from between two. */
export function gridStep(value: number, way: number, grid: number): number {
	if (way === 0) return value
	return way > 0
		? (Math.floor(value / grid + 1e-6) + 1) * grid
		: (Math.ceil(value / grid - 1e-6) - 1) * grid
}

function guides(x: number | undefined, y: number | undefined): Guide[] {
	return [
		...(x === undefined ? [] : [{ axis: `x` as const, at: x }]),
		...(y === undefined ? [] : [{ axis: `y` as const, at: y }]),
	]
}

function slide(
	from: number,
	length: number,
	most: number,
	rest: Rest,
	axis: `x` | `y`,
): { to: number; at: number | undefined } {
	if (rest === undefined)
		return { to: within(Math.round(from), 0, most - length), at: undefined }
	if (`grid` in rest) {
		const { grid } = rest
		const last = Math.max(0, Math.floor((most - length) / grid) * grid)
		return { to: within(toGrid(from, grid), 0, last), at: undefined }
	}
	const pulled = pull(
		[from, from + length / 2, from + length],
		rest.levels[axis],
		rest.reach,
	)
	const wanted = Math.round(from + (pulled?.by ?? 0))
	const to = within(wanted, 0, most - length)
	return { to, at: to === wanted ? pulled?.at : undefined }
}

/** Move a box, inside the picture. */
export function moveBox(
	box: Box,
	dx: number,
	dy: number,
	room: Room,
	rest: Rest,
): { box: Box; guides: Guide[] } {
	const x = slide(box.x + dx, box.width, room.width, rest, `x`)
	const y = slide(box.y + dy, box.height, room.height, rest, `y`)
	return { box: { ...box, x: x.to, y: y.to }, guides: guides(x.at, y.at) }
}

/** Size a box by an edge or a corner. The far side stays where it is. */
export function sizeBox(
	box: Box,
	edge: Edge,
	dx: number,
	dy: number,
	room: Room,
	rest: Rest,
): { box: Box; guides: Guide[] } {
	let left = box.x
	let top = box.y
	let right = box.x + box.width
	let bottom = box.y + box.height
	let x: number | undefined
	let y: number | undefined
	const level = (
		line: number,
		axis: `x` | `y`,
	): [number, number | undefined] => {
		if (rest === undefined) return [Math.round(line), undefined]
		if (`grid` in rest) return [toGrid(line, rest.grid), undefined]
		const pulled = pull([line], rest.levels[axis], rest.reach)
		return [Math.round(line + (pulled?.by ?? 0)), pulled?.at]
	}
	if (edge.includes(`w`)) {
		;[left, x] = level(left + dx, `x`)
		left = within(left, 0, right - LEAST)
	}
	if (edge.includes(`e`)) {
		;[right, x] = level(right + dx, `x`)
		right = within(right, left + LEAST, room.width)
	}
	if (edge.includes(`n`)) {
		;[top, y] = level(top + dy, `y`)
		top = within(top, 0, bottom - LEAST)
	}
	if (edge.includes(`s`)) {
		;[bottom, y] = level(bottom + dy, `y`)
		bottom = within(bottom, top + LEAST, room.height)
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
 * Size a box by a corner and keep its shape, as type and groups are sized. On
 * a grid the side that leads lands on a line. The other goes where the shape
 * puts it, as it has to.
 */
export function scaleBox(
	box: Box,
	edge: Edge,
	dx: number,
	dy: number,
	room: Room,
	rest: Rest,
	limits: { least: number; most: number } = { least: 0, most: Infinity },
): { box: Box; by: number } {
	const west = edge.includes(`w`)
	const north = edge.includes(`n`)
	const wide = (box.width + (west ? -dx : dx)) / box.width
	const tall = (box.height + (north ? -dy : dy)) / box.height
	// Whichever way the hand has gone further leads.
	const across = Math.abs(wide - 1) > Math.abs(tall - 1)
	let led = across ? wide : tall
	if (rest !== undefined && `grid` in rest) {
		const { grid } = rest
		if (across) {
			const line = west
				? box.x + box.width - box.width * led
				: box.x + box.width * led
			const to = toGrid(line, grid)
			led = (west ? box.x + box.width - to : to - box.x) / box.width
		} else {
			const line = north
				? box.y + box.height - box.height * led
				: box.y + box.height * led
			const to = toGrid(line, grid)
			led = (north ? box.y + box.height - to : to - box.y) / box.height
		}
	}
	const most = Math.min(
		(west ? box.x + box.width : room.width - box.x) / box.width,
		(north ? box.y + box.height : room.height - box.y) / box.height,
		limits.most,
	)
	const least = Math.max(LEAST / Math.max(box.width, box.height), limits.least)
	const by = within(led, least, most)
	const width = box.width * by
	const height = box.height * by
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

export const ALIGNMENTS = [
	`left`,
	`center`,
	`right`,
	`top`,
	`middle`,
	`bottom`,
	`spread across`,
	`spread down`,
] as const
export type Alignment = (typeof ALIGNMENTS)[number]

/**
 * Where each of a few boxes goes to stand in line with the others. One by
 * itself stands in line with the picture. Spreading leaves the first and the
 * last where they are, and makes the gaps between them all the same.
 */
export function alignBoxes(
	boxes: readonly Box[],
	how: Alignment,
	room: Room,
): Box[] {
	const frame = boxes.length > 1 ? around(boxes) : { x: 0, y: 0, ...room }
	if (how === `spread across` || how === `spread down`) {
		const [at, long] =
			how === `spread across`
				? ([`x`, `width`] as const)
				: ([`y`, `height`] as const)
		const order = boxes.map((_, index) => index)
		order.sort((a, b) => boxes[a]![at] - boxes[b]![at])
		const filled = boxes.reduce((sum, box) => sum + box[long], 0)
		const gap = (frame[long] - filled) / Math.max(1, boxes.length - 1)
		const to = boxes.map((box) => ({ ...box }))
		if (boxes.length < 3) return to
		let line = frame[at]
		for (const index of order) {
			to[index]![at] = Math.round(line)
			line += to[index]![long] + gap
		}
		return to
	}
	return boxes.map((box) => {
		const right = frame.x + frame.width - box.width
		const bottom = frame.y + frame.height - box.height
		switch (how) {
			case `left`:
				return { ...box, x: frame.x }
			case `center`:
				return { ...box, x: Math.round((frame.x + right) / 2) }
			case `right`:
				return { ...box, x: right }
			case `top`:
				return { ...box, y: frame.y }
			case `middle`:
				return { ...box, y: Math.round((frame.y + bottom) / 2) }
			case `bottom`:
				return { ...box, y: bottom }
		}
	})
}
