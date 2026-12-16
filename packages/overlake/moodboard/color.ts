type Rgb = [number, number, number]

/**
 * The palettes write colors in hex, and the browser hands registered ones
 * back as `rgb()`.
 */
export function parse(color: string): Rgb {
	const parts = /^rgba?\(([^)]+)\)/.exec(color.trim())?.[1]
	if (parts) {
		const [r = 0, g = 0, b = 0] = parts.split(/[\s,/]+/).map(Number)
		return [r, g, b]
	}
	const n = Number.parseInt(color.trim().slice(1), 16)
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function mix(a: string, b: string, share: number): string {
	const from = parse(a)
	const to = parse(b)
	return `#${from
		.map((channel, i) =>
			Math.round(channel + ((to[i] ?? 0) - channel) * share)
				.toString(16)
				.padStart(2, `0`),
		)
		.join(``)}`
}
