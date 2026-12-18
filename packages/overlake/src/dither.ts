/**
 * A pattern of big cells, on or off, drawn as one shape whose corners are
 * rounded, outward and inward, while every edge stays crisp. The signs made
 * from names are drawn this way.
 */
export type DitherPattern = {
	columns: number
	rows: number
	/** `cells[y][x]`, with row 0 at the top. */
	cells: boolean[][]
	/**
	 * Nothing past the edges, on every side. Without it the pattern repeats
	 * sideways and is solid underneath, as a field rising from the bottom is.
	 */
	bounded?: boolean
}

const number = (value: number): string =>
	String(Math.round(value * 1000) / 1000)

/**
 * The pattern as an SVG path, one unit to a cell, or `scale` units.
 *
 * Each cell is drawn on its own and reaches a hair into any neighbor that is
 * also on, so no seam shows between them. A corner is rounded only where
 * both cells beside it are off. With `melt`, the notch where two on cells
 * meet at a right angle is filled with the same curve turned inside out.
 */
export function ditherPath(
	pattern: DitherPattern,
	options: {
		/** Corner radius as a share of a cell, from 0 (square) to 0.5 (round). */
		radius?: number | undefined
		/** Round the inward corners too, so neighboring cells melt together. */
		melt?: boolean | undefined
		scale?: number
	} = {},
): string {
	const { columns, rows, cells, bounded } = pattern
	const scale = options.scale ?? 1
	const n = (value: number): string => number(value * scale)
	const r = Math.min(Math.max(options.radius ?? 0.35, 0), 0.5)
	const melt = options.melt ?? true
	const overlap = 0.03
	// Sideways the pattern wraps. Under it is more of the same; over it,
	// nothing. Bounded, there is nothing past any edge.
	const on = (x: number, y: number): boolean => {
		if (bounded) return cells[y]?.[x] ?? false
		if (y < 0) return false
		if (y >= rows) return true
		return cells[y]?.[((x % columns) + columns) % columns] ?? false
	}
	const parts: string[] = []
	for (let y = 0; y < rows; y++) {
		for (let x = 0; x < columns; x++) {
			const [up, right, down, left] = [
				on(x, y - 1),
				on(x + 1, y),
				on(x, y + 1),
				on(x - 1, y),
			]
			if (on(x, y)) {
				const x0 = x - (left ? overlap : 0)
				const x1 = x + 1 + (right ? overlap : 0)
				const y0 = y - (up ? overlap : 0)
				const y1 = y + 1 + (down ? overlap : 0)
				const tl = up || left ? 0 : r
				const tr = up || right ? 0 : r
				const br = down || right ? 0 : r
				const bl = down || left ? 0 : r
				const arc = (radius: number, toX: number, toY: number): string =>
					radius > 0
						? `A${n(radius)} ${n(radius)} 0 0 1 ${n(toX)} ${n(toY)}`
						: ``
				parts.push(
					`M${n(x0 + tl)} ${n(y0)}`,
					`H${n(x1 - tr)}`,
					arc(tr, x1, y0 + tr),
					`V${n(y1 - br)}`,
					arc(br, x1 - br, y1),
					`H${n(x0 + bl)}`,
					arc(bl, x0, y1 - bl),
					`V${n(y0 + tl)}`,
					arc(tl, x0 + tl, y0),
					`Z`,
				)
				continue
			}
			if (!melt || r === 0) continue
			// An off cell: fill each corner that on cells wrap around.
			const corners: [number, number, boolean, boolean][] = [
				[-1, -1, left, up],
				[1, -1, right, up],
				[1, 1, right, down],
				[-1, 1, left, down],
			]
			for (const [sx, sy, beside, above] of corners) {
				if (!beside || !above || !on(x + sx, y + sy)) continue
				// The corner point, and the directions that lead into this cell.
				const cx = x + (sx > 0 ? 1 : 0)
				const cy = y + (sy > 0 ? 1 : 0)
				const ix = -sx
				const iy = -sy
				const start = `M${n(cx - ix * overlap)} ${n(cy - iy * overlap)}`
				const curve = `A${n(r)} ${n(r)} 0 0 0`
				// Every shape is wound clockwise. One wound the other way would
				// cancel out wherever it overlaps its neighbors.
				if (ix * iy > 0) {
					parts.push(
						start,
						`H${n(cx + ix * r)}`,
						`V${n(cy)}`,
						`${curve} ${n(cx)} ${n(cy + iy * r)}`,
						`H${n(cx - ix * overlap)}`,
						`Z`,
					)
				} else {
					parts.push(
						start,
						`V${n(cy + iy * r)}`,
						`H${n(cx)}`,
						`${curve} ${n(cx + ix * r)} ${n(cy)}`,
						`V${n(cy - iy * overlap)}`,
						`Z`,
					)
				}
			}
		}
	}
	return parts.filter(Boolean).join(``)
}
