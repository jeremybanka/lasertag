/**
 * overlake's color principles, as checks on a block of generated tokens.
 * The generator refuses to write a palette that breaks one, and the unit
 * tests run the same checks on the stylesheets it wrote.
 *
 * 1. Contrast must be sufficient. Body text stands 7 to 1 from the page.
 *    Every other text stands 4.5 to 1 from whatever it sits on. Tiles and
 *    the "on" part of a control stand 3 to 1 from the page, so they can be
 *    seen as things. Disabled text is exempt, as WCAG exempts it.
 * 2. No blue at night. Nothing in a night palette leans blue, not even its
 *    white: every color sits on the warm side of Oklab's blue-yellow axis.
 * 3. No white backgrounds. No surface is lighter than `BACKGROUND_MAX_L`
 *    in Oklab lightness: not the page, its tints and shades, the washes,
 *    the text fields or the tiles. White is for text.
 * 4. Quiet surfaces are mildly distinct. The three washes
 *    stand `WASH_CONTRAST` from the page:
 *    enough to be seen, never enough to compete with text.
 */
import chromata from "../src/tokens/chromata.json" with { type: "json" }
import { blend, contrast, fromLab, parseHex, toHex, toLab } from "./color.ts"

/** Body text on the page. */
const BODY_CONTRAST = 7
/** Any other text on what it sits on. */
export const TEXT_CONTRAST = 4.5
/** A tile or a control against the page. */
export const SHAPE_CONTRAST = 3
/** The lightest a surface may be, in Oklab lightness. */
export const BACKGROUND_MAX_L = 0.93
/** How far each wash stands from the page, from the faintest. */
export const WASH_CONTRAST = [1.15, 1.3, 1.5] as const
/** How far a wash may miss its contrast. */
const WASH_TOLERANCE = 0.05
/** How far toward blue a night color may lean on Oklab's b axis: rounding. */
const NIGHT_BLUE_TOLERANCE = 0.002

/** Text, and what it is read on. The first pair is body text. */
const TEXT_PAIRS: [text: string, ground: string, ratio: number][] = [
	[`--fg-color`, `--bg-color`, BODY_CONTRAST],
	[`--fg-color`, `--bg-soft-1`, TEXT_CONTRAST],
	[`--fg-color`, `--bg-soft-2`, TEXT_CONTRAST],
	[`--fg-color`, `--bg-soft-3`, TEXT_CONTRAST],
	[`--fg-color`, `--bg-hard-3`, TEXT_CONTRAST],
	[`--fg-color`, `--bg-sky`, TEXT_CONTRAST],
	[`--fg-color`, `--bg-wash-3`, TEXT_CONTRAST],
	[`--fg-soft-1`, `--bg-color`, TEXT_CONTRAST],
	[`--fg-soft-2`, `--bg-color`, TEXT_CONTRAST],
	[`--fg-soft-2`, `--bg-wash-3`, TEXT_CONTRAST],
	[`--fg-soft-3`, `--bg-color`, TEXT_CONTRAST],
	[`--color-accent`, `--bg-color`, TEXT_CONTRAST],
	[`--color-link`, `--bg-color`, TEXT_CONTRAST],
	[`--color-danger`, `--bg-color`, TEXT_CONTRAST],
	[`--color-error`, `--bg-color`, TEXT_CONTRAST],
	[`--warning-amber`, `--bg-color`, TEXT_CONTRAST],
	[`--warning-orange`, `--bg-color`, TEXT_CONTRAST],
	[`--warning-yellower`, `--bg-color`, TEXT_CONTRAST],
	[`--color-warning`, `--bg-color`, TEXT_CONTRAST],
	[`--color-success`, `--bg-color`, TEXT_CONTRAST],
	[`--color-on-tile`, `--color-tile`, TEXT_CONTRAST],
	[`--color-on-sky-tile`, `--color-sky-tile`, TEXT_CONTRAST],
	...[1, 2, 3, 4].map((step): [string, string, number] => [
		`--color-on-tile`,
		`--sky-tile-${step}`,
		TEXT_CONTRAST,
	]),
	[`--color-on-fill`, `--color-fill`, TEXT_CONTRAST],
	[`--field-ink`, `--field-color`, TEXT_CONTRAST],
	[`--field-ink`, `--field-edit-color`, TEXT_CONTRAST],
	[`--color-accent-hard`, `--field-edit-color`, TEXT_CONTRAST],
	[`--bg-hard-3`, `--fg-color`, TEXT_CONTRAST],
]

/** Things that have to be seen against the page. */
const SHAPES = [`--color-tile`, `--color-fill`]

/** Every surface something else is drawn on. */
const SURFACES = [
	`--bg-color`,
	`--bg-tint-1`,
	`--bg-tint-2`,
	`--bg-tint-3`,
	`--bg-shade-1`,
	`--bg-shade-2`,
	`--bg-shade-3`,
	`--bg-hard-1`,
	`--bg-hard-2`,
	`--bg-hard-3`,
	`--bg-soft-1`,
	`--bg-soft-2`,
	`--bg-soft-3`,
	`--bg-sky`,
	`--bg-wash-1`,
	`--bg-wash-2`,
	`--bg-wash-3`,
	...[1, 2, 3, 4].flatMap((step) => [
		`--sky-deep-${step}`,
		`--sky-tile-${step}`,
	]),
	`--field-color`,
	`--field-edit-color`,
	`--color-tile`,
]

type Ladder = Record<string, string>
const table = chromata as unknown as {
	true: Record<string, { hex: string }>
} & Record<`loud` | `drab` | `muted`, Record<string, Ladder>>

/** `#fff` or `#ffffff` to `#ffffff`. */
function longHex(hex: string): string {
	if (hex.length !== 4) return hex.toLowerCase()
	return `#${[...hex.slice(1)].map((c) => c + c).join(``)}`.toLowerCase()
}

/** The swatch a `--chroma-*` token names, from the Sound & Vision table. */
function chroma(name: string): string | undefined {
	const match = /^--chroma-([a-z]+)(?:-(loud|drab|muted)-(\w+))?$/.exec(name)
	if (!match) return undefined
	const [, hue, loudness, darkness] = match as unknown as [
		string,
		string,
		string | undefined,
		string | undefined,
	]
	if (loudness === undefined) return table.true[hue]?.hex
	return table[loudness as `loud`][hue]?.[darkness as string]
}

/**
 * Every color token in a block of generated declarations, worked out to a
 * six-digit hex: `var()` references followed, Sound & Vision swatches looked
 * up, and the generator's two kinds of `color-mix()` done. A translucent
 * field is laid on the page, as it is drawn.
 */
export function resolveTokens(lines: string[]): Record<string, string> {
	const raw: Record<string, string> = {}
	for (const line of lines) {
		const match = /^\s*(--[\w-]+):\s*(.+?);\s*$/.exec(line)
		if (match) raw[match[1] as string] = match[2] as string
	}
	const resolved: Record<string, string> = {}
	const resolve = (value: string, seen: string[]): string | undefined => {
		value = value.trim()
		if (/^#[\da-f]{3}([\da-f]{3})?$/i.test(value)) return longHex(value)
		const reference = /^var\((--[\w-]+)\)$/.exec(value)
		if (reference) return lookup(reference[1] as string, seen)
		const mix =
			/^color-mix\(in (srgb|oklab), (.+) (\d+(?:\.\d+)?)%, (.+)\)$/.exec(value)
		if (mix) {
			const [, space, a, percent, b] = mix as unknown as [
				string,
				string,
				string,
				string,
				string,
			]
			const share = Number(percent) / 100
			const over = resolve(a, seen)
			if (over === undefined) return undefined
			if (b === `transparent`) {
				const page = lookup(`--bg-color`, seen)
				return page === undefined ? undefined : blend(page, over, share)
			}
			const under = resolve(b, seen)
			if (under === undefined) return undefined
			if (space === `srgb`) return blend(under, over, share)
			const [l1, a1, b1] = toLab(parseHex(over))
			const [l2, a2, b2] = toLab(parseHex(under))
			return toHex(
				fromLab([
					l1 * share + l2 * (1 - share),
					a1 * share + a2 * (1 - share),
					b1 * share + b2 * (1 - share),
				]),
			)
		}
		return undefined
	}
	const lookup = (name: string, seen: string[]): string | undefined => {
		if (name in resolved) return resolved[name]
		if (seen.includes(name)) return undefined
		const value =
			name in raw ? resolve(raw[name] as string, [...seen, name]) : chroma(name)
		if (value !== undefined) resolved[name] = value
		return value
	}
	for (const name of Object.keys(raw)) lookup(name, [])
	return resolved
}

/**
 * What a palette's tokens break of the principles, one line for each. An
 * empty list is a palette that keeps them all.
 */
export function principleViolations(
	name: string,
	tokens: Record<string, string>,
	options: { night: boolean },
): string[] {
	const problems: string[] = []
	const color = (token: string) => tokens[token]
	for (const [text, ground, ratio] of TEXT_PAIRS) {
		const [fg, bg] = [color(text), color(ground)]
		if (fg === undefined || bg === undefined) continue
		const measured = contrast(fg, bg)
		if (measured < ratio) {
			problems.push(
				`${name}: ${text} (${fg}) on ${ground} (${bg}) is ${measured.toFixed(2)} to 1, under ${ratio}`,
			)
		}
	}
	const page = color(`--bg-color`)
	for (const shape of SHAPES) {
		const fill = color(shape)
		if (fill === undefined || page === undefined) continue
		const measured = contrast(fill, page)
		if (measured < SHAPE_CONTRAST) {
			problems.push(
				`${name}: ${shape} (${fill}) on the page (${page}) is ${measured.toFixed(2)} to 1, under ${SHAPE_CONTRAST}`,
			)
		}
	}
	for (const surface of SURFACES) {
		const fill = color(surface)
		if (fill === undefined) continue
		const [lightness] = toLab(parseHex(fill))
		if (lightness > BACKGROUND_MAX_L + 0.0005) {
			problems.push(
				`${name}: ${surface} (${fill}) is white: Oklab lightness ${lightness.toFixed(3)}, over ${BACKGROUND_MAX_L}`,
			)
		}
	}
	WASH_CONTRAST.forEach((target, index) => {
		const wash = color(`--bg-wash-${index + 1}`)
		if (wash === undefined || page === undefined) return
		const measured = contrast(wash, page)
		if (Math.abs(measured - target) > WASH_TOLERANCE) {
			problems.push(
				`${name}: --bg-wash-${index + 1} (${wash}) is ${measured.toFixed(2)} to 1 from the page (${page}), not the mild ${target}`,
			)
		}
	})
	if (options.night) {
		for (const [token, hex] of Object.entries(tokens)) {
			const [, , b] = toLab(parseHex(hex))
			if (b < -NIGHT_BLUE_TOLERANCE) {
				problems.push(
					`${name}: ${token} (${hex}) is blue at night: Oklab b ${b.toFixed(3)}`,
				)
			}
		}
	}
	return problems
}
