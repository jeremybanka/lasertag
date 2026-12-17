/** Crosses over a box `width` by `height`, all in pixels. */
export type CrossOptions = {
	width: number
	height: number
	/** How many there are, from edge to edge. One stands in the middle. */
	columns: number
	rows: number
	/** The space between them, for a field in place of a count. */
	pitch?: number | undefined
	size: number
	stroke: number
}

/** Where the crosses stand along one side of the box. */
function places(length: number, count: number, pitch?: number): number[] {
	const n =
		pitch === undefined ? count : Math.max(0, Math.floor(length / pitch))
	const step = pitch ?? (n > 1 ? length / (n - 1) : 0)
	return Array.from(
		{ length: n },
		(_, index) => length / 2 + step * (index - (n - 1) / 2),
	)
}

/**
 * Every cross as one SVG path. The box starts half a cross in from the
 * path's own corner, so that a cross on its edge is whole.
 */
export function crossPath(options: CrossOptions): string {
	const { width, height, columns, rows, pitch, size, stroke } = options
	if (width <= 0 || height < 0) return ``
	const arm = (size - stroke) / 2
	return places(height, rows, pitch)
		.flatMap((y) =>
			places(width, columns, pitch).map(
				(x) =>
					`M${x + arm} ${y}h${stroke}v${arm}h${arm}v${stroke}h${-arm}v${arm}h${-stroke}v${-arm}h${-arm}v${-stroke}h${arm}Z`,
			),
		)
		.join(``)
}
