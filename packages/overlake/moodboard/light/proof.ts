const linear = Array.from({ length: 256 }, (_, v) =>
	v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
)
const luminance = (r: number, g: number, b: number) =>
	0.2126 * linear[r]! + 0.7152 * linear[g]! + 0.0722 * linear[b]!
export function check(ctx: CanvasRenderingContext2D, ink: string, opacity = 1) {
	const [r, g, b] = ink
		.match(/[0-9a-f]{2}/gi)!
		.map((h) => Number.parseInt(h, 16))
	const text = luminance(r!, g!, b!) + 0.05
	const pixels = ctx.getImageData(
		0,
		0,
		ctx.canvas.width,
		ctx.canvas.height,
	).data
	let minimum = 21,
		below = 0
	for (let i = 0; i < pixels.length; i += 4) {
		const value = luminance(pixels[i]!, pixels[i + 1]!, pixels[i + 2]!) + 0.05
		const foreground =
			opacity === 1
				? text
				: luminance(
						Math.round(pixels[i]! * (1 - opacity) + r! * opacity),
						Math.round(pixels[i + 1]! * (1 - opacity) + g! * opacity),
						Math.round(pixels[i + 2]! * (1 - opacity) + b! * opacity),
					) + 0.05
		const contrast = Math.max(value / foreground, foreground / value)
		minimum = Math.min(minimum, contrast)
		if (contrast < 4.5) below++
	}
	return { minimum, below, percent: (400 * below) / pixels.length }
}

/** Scale the variation in the sky around its own mean color before adding grain. */
export function adjustDetail(ctx: CanvasRenderingContext2D, percent: number) {
	if (percent === 100) return
	const image = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
	const data = image.data
	for (let channel = 0; channel < 3; channel++) {
		let sum = 0
		for (let i = channel; i < data.length; i += 4) sum += data[i]!
		const mean = sum / (data.length / 4)
		for (let i = channel; i < data.length; i += 4)
			data[i] = mean + ((data[i]! - mean) * percent) / 100
	}
	ctx.putImageData(image, 0, 0)
}
