import type { Pen, Stroke } from "./pen.ts"

/**
 * An eighth of a figure, as strokes on a grid whose middle is 0 and whose
 * edge is 6. The rest is its mirrors, so that it is the same in all of them
 * while it changes, too. Every figure has as many strokes as the next.
 */
export type Figure = readonly Stroke[]

/** Next to nothing: two strokes, and their mirrors. */
export const BARE: Figure[] = [
	[
		[0, 0, 5.5, 0],
		[5.5, 0, 5.5, 0],
	],
	[
		[2.6, 0, 5.5, 0],
		[2.6, 0, 2.6, 0],
	],
	[
		[4.4, 0, 4.4, 1.8],
		[0, 0, 0, 0],
	],
	[
		[4.2, 4.2, 4.2, 1.8],
		[0, 0, 1.2, 0],
	],
	[
		[0, 0, 2, 0],
		[5.5, 0, 5.5, 1.6],
	],
]

/** Few strokes, on whole cells, for where they are drawn in cells. */
export const SPARE: Figure[] = [
	[
		[0, 0, 2, 0],
		[5, 0, 5, 3],
	],
	[
		[3, 0, 6, 0],
		[0, 0, 0, 0],
	],
	[
		[3, 0, 3, 3],
		[6, 0, 6, 1],
	],
	[
		[0, 0, 6, 0],
		[4, 0, 4, 1],
	],
]

/** What can be in the middle, between, and at the edge, a stroke each. */
export const INNER: Figure[] = [
	[[0, 0, 2, 0]],
	[[1.6, 0, 1.6, 1.6]],
	[[0, 0, 0.3, 0]],
	[[1.1, 0, 2.4, 0]],
]
export const MIDDLE: Figure[] = [
	[[3.6, 0, 3.6, 1.2]],
	[[3.2, 3.2, 3.2, 2]],
	[[3, 0, 4, 0]],
]
export const OUTER: Figure[] = [
	[[5.6, 0, 5.6, 1.8]],
	[[4.4, 4.4, 4.4, 2.4]],
	[[4, 0, 6, 0]],
	[[4.5, 0, 4.5, 4.5]],
]

const mirrors = ([x, y, toX, toY]: Stroke): Stroke[] =>
	[1, -1].flatMap((h) =>
		[1, -1].flatMap((v): Stroke[] => [
			[x * h, y * v, toX * h, toY * v],
			[y * h, x * v, toY * h, toX * v],
		]),
	)

/** All of a figure from its eighth. */
export const whole = (figure: Figure): Stroke[] => figure.flatMap(mirrors)

/** Draws it in the middle, `reach` pixels from the middle to its edge. */
export function drawFigure(
	{ c, width, height }: Pen,
	figure: Figure,
	reach: number,
	degrees: number,
	thick: number,
): void {
	c.save()
	c.translate(width / 2, height / 2)
	c.rotate((degrees * Math.PI) / 180)
	c.lineWidth = thick
	const unit = reach / 6
	c.beginPath()
	for (const [x, y, toX, toY] of whole(figure)) {
		c.moveTo(x * unit, y * unit)
		// A stroke of no length is still a speck.
		c.lineTo(toX * unit + 0.001, toY * unit)
	}
	c.stroke()
	c.restore()
}
