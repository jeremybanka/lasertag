/** Somewhere to draw, measured in the pixels of the page. */
export type Pen = {
	c: CanvasRenderingContext2D
	width: number
	height: number
}

/** Clears a canvas for drawing, `scale` times life size. */
export function penOf(
	canvas: HTMLCanvasElement,
	width: number,
	height: number,
	scale = 1,
): Pen {
	const ratio = (devicePixelRatio || 1) * scale
	const [across, down] = [Math.round(width * ratio), Math.round(height * ratio)]
	if (canvas.width !== across || canvas.height !== down) {
		canvas.width = across
		canvas.height = down
		canvas.style.width = `${width * scale}px`
		canvas.style.height = `${height * scale}px`
	}
	const c = canvas.getContext(`2d`)!
	c.setTransform(1, 0, 0, 1, 0, 0)
	c.clearRect(0, 0, across, down)
	c.setTransform(ratio, 0, 0, ratio, 0, 0)
	c.lineCap = `square`
	c.lineJoin = `miter`
	return { c, width, height }
}

/** A block, about its middle. */
export function block(
	{ c }: Pen,
	x: number,
	y: number,
	width: number,
	height = width,
): void {
	if (width > 0 && height > 0)
		c.fillRect(x - width / 2, y - height / 2, width, height)
}

/** A block turned about its middle. */
export function turned(
	pen: Pen,
	[x, y]: [number, number],
	[width, height]: [number, number],
	degrees: number,
): void {
	const { c } = pen
	c.save()
	c.translate(x, y)
	c.rotate((degrees * Math.PI) / 180)
	block(pen, 0, 0, width, height)
	c.restore()
}

/** From here to there: `x`, `y`, and `x`, `y`. */
export type Stroke = readonly [number, number, number, number]

export function rule(
	{ c }: Pen,
	strokes: readonly Stroke[],
	color: string,
	width: number,
): void {
	c.strokeStyle = color
	c.lineWidth = width
	c.beginPath()
	for (const [x, y, toX, toY] of strokes) {
		c.moveTo(x, y)
		c.lineTo(toX, toY)
	}
	c.stroke()
}

export const mix = (from: string, to: string, share: number): string =>
	`color-mix(in oklab, ${from}, ${to} ${Math.round(share * 100)}%)`

/** The colors of the page the canvas is on, as they are now. */
export function inksOf(canvas: HTMLElement) {
	const style = getComputedStyle(canvas)
	const read = (name: string): string => style.getPropertyValue(name).trim()
	const [ground, soft] = [read(`--bg-color`), read(`--fg-soft-2`)]
	return {
		/** What rests: fainter than anything that is on, and never clear. */
		grey: mix(ground, soft, 0.45),
		fill: read(`--color-fill`),
		ink: read(`--fg-color`),
		soft,
	}
}
export type Inks = ReturnType<typeof inksOf>
