/**
 * Color arithmetic for the token generator and the tests that check its
 * output: sRGB hex, Oklab, WCAG contrast. Nothing here ships.
 */

export type Rgb = [r: number, g: number, b: number]
export type Lab = [l: number, a: number, b: number]

export const decode = (v: number): number =>
	v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
export const encode = (v: number): number =>
	v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055

/** A six-digit hex color to linear-light sRGB. */
export function parseHex(hex: string): Rgb {
	return [1, 3, 5].map((at) =>
		decode(Number.parseInt(hex.slice(at, at + 2), 16) / 255),
	) as Rgb
}

export function inGamut(rgb: Rgb): boolean {
	return rgb.every((v) => v >= -0.0005 && v <= 1.0005)
}

export function toHex(rgb: Rgb): string {
	const channel = (v: number) =>
		Math.round(encode(Math.min(Math.max(v, 0), 1)) * 255)
			.toString(16)
			.padStart(2, `0`)
	return `#${rgb.map(channel).join(``)}`
}

/** Oklab, as Björn Ottosson defines it. */
export function toLab([r, g, b]: Rgb): Lab {
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	]
}

export function fromLab([L, a, b]: Lab): Rgb {
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	]
}

export function luminance(hex: string): number {
	const [r, g, b] = parseHex(hex)
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The WCAG contrast ratio between two colors. */
export function contrast(a: string, b: string): number {
	const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [
		number,
		number,
	]
	return (high + 0.05) / (low + 0.05)
}

export function chromaOf(hex: string): number {
	const [, a, b] = toLab(parseHex(hex))
	return Math.hypot(a, b)
}

/**
 * The same hue at another lightness and a share of its chroma, giving up
 * only as much more chroma as it takes to stay a color a screen can show.
 */
export function relit(hex: string, lightness: number, share = 1): string {
	const [, a, b] = toLab(parseHex(hex))
	for (let keep = share; keep > 0; keep -= 0.02) {
		const rgb = fromLab([lightness, a * keep, b * keep])
		if (inGamut(rgb)) return toHex(rgb)
	}
	return toHex(fromLab([lightness, 0, 0]))
}

/**
 * `hex`, or the nearest lightness of the same hue that stands `ratio` clear
 * of `ground`. It goes darker on a light ground and lighter on a dark one.
 */
export function legible(hex: string, ground: string, ratio: number): string {
	if (contrast(hex, ground) >= ratio) return hex
	const [start] = toLab(parseHex(hex))
	const toward = luminance(ground) > 0.18 ? -0.005 : 0.005
	for (let l = start; l >= 0 && l <= 1; l += toward) {
		const candidate = relit(hex, l)
		if (contrast(candidate, ground) >= ratio) return candidate
	}
	return toward < 0 ? `#000000` : `#ffffff`
}

/** `over` laid on `under` at `alpha`, mixed channel by channel. */
export function blend(under: string, over: string, alpha: number): string {
	const channel = (hex: string, at: number) =>
		Number.parseInt(hex.slice(at, at + 2), 16)
	const mixed = [1, 3, 5].map((at) =>
		Math.round(
			channel(under, at) + (channel(over, at) - channel(under, at)) * alpha,
		)
			.toString(16)
			.padStart(2, `0`),
	)
	return `#${mixed.join(``)}`
}
