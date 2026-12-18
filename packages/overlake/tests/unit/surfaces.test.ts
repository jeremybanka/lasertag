import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, test } from "node:test"

import { contrast } from "../../scripts/color.ts"
import { resolveTokens } from "../../scripts/principles.ts"
import { grainHalves } from "../../src/grain.ts"
import { SKIES } from "../../src/sky.ts"
import { holdFor, luminance } from "../../src/weather/hold.ts"

const css = readFileSync(
	new URL(`../../src/tokens/palettes.css`, import.meta.url),
	`utf8`,
)

function blockOf(name: string): string[] {
	const start = css.indexOf(`[data-palette="${name}"] {`)
	return css.slice(start, css.indexOf(`\n}`, start)).split(`\n`)
}

type Rgb = [number, number, number]
const rgb = (hex: string) =>
	[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255) as Rgb
/** The grey with this luminance, to ask the generator's own contrast of. */
function grey(light: number): string {
	const v =
		light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055
	const channel = Math.round(v * 255)
		.toString(16)
		.padStart(2, `0`)
	return `#${channel.repeat(3)}`
}

void describe(`held light`, () => {
	for (const [name, sky] of Object.entries(SKIES)) {
		const tokens = resolveTokens(blockOf(name))
		const token = (key: string) => tokens[key] as string

		void test(`${name}: every ink on the glass keeps its ratio at the limit`, () => {
			const uses: [string, number][][] = [
				[[`--fg-color`, 4.5]],
				[
					[`--fg-color`, 7],
					[`--fg-soft-2`, 4.5],
				],
				[[`--color-on-sky-tile`, 4.5]],
			]
			for (const inks of uses) {
				const hold = holdFor(
					inks.map(([key, ratio]) => [rgb(token(key)), ratio]),
					rgb(sky.tile),
				)
				assert.equal(hold.amount, 1)
				for (const [key, ratio] of inks)
					assert.ok(
						contrast(token(key), grey(hold.limit)) >= ratio,
						`${key} on the limit`,
					)
			}
		})

		void test(`${name}: a tile's ink goes with the light of its sky`, () => {
			const light = sky.scheme === `light`
			const ink = token(`--color-on-sky-tile`)
			assert.equal(ink, token(light ? `--fg-color` : `--color-on-tile`))
			// Dark ink lets a light sky be: only its darkest parts are lifted.
			assert.equal(holdFor([[rgb(ink), 4.5]], rgb(sky.tile)).light, !light)
		})

		// On a light page the sky in a tile is as light as it is outside.
		if (sky.scheme === `light`) continue
		void test(`${name}: a tile stays distinct from the page`, () => {
			const page = rgb(sky.page)
			const hold = holdFor([[rgb(sky.onTile), 4.5]], rgb(sky.tile), page)
			const nearest = hold.floor || hold.limit
			const [low, high] = [luminance(page), nearest].sort((a, b) => a - b) as [
				number,
				number,
			]
			assert.ok((high + 0.05) / (low + 0.05) >= 1.5 - 1e-9)
		})
	}

	void test(`lets go of the sky while the ink crosses the middle grey`, () => {
		const middle: Rgb = [0.4602, 0.4602, 0.4602]
		assert.ok(holdFor([[middle, 4.5]], [0, 0, 0]).amount < 0.01)
	})
})

void describe(`grain`, () => {
	void test(`the two halves are each other's opposites`, () => {
		const matrix = (image: string) =>
			(/values%3D'([^']+)'/.exec(image)?.[1] ?? ``)
				.split(`%20`)
				.slice(0, 15)
				.map(Number)
		const halves = grainHalves()
		const light = matrix(halves[`--grain-light`])
		const dark = matrix(halves[`--grain-dark`])
		assert.equal(light.length, 15)
		assert.ok(light.every((value, at) => value + (dark[at] ?? NaN) === 0))
	})

	void test(`the stylesheet's own images are the ones grain.ts makes`, () => {
		const sheet = readFileSync(
			new URL(`../../src/NoiseGrain.module.css`, import.meta.url),
			`utf8`,
		)
		for (const image of Object.values(grainHalves()))
			assert.ok(decodeURIComponent(sheet).includes(decodeURIComponent(image)))
	})
})
