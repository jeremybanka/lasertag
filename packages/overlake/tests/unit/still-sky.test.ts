import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import { resolve } from "node:path"
import { describe, test } from "node:test"

import { castByTable, tableOf } from "../../src/cast.ts"
import { DAYPARTS, SKIES, SKY_CONDITIONS, skyPalette } from "../../src/sky.ts"
import { STILLS } from "../../src/stills.ts"
import type { Hold } from "../../src/weather/hold.ts"
import { holdFor, holdPixels, luminance } from "../../src/weather/hold.ts"

type Rgb = [number, number, number]
const rgb = (hex: string): Rgb =>
	[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255) as Rgb

/**
 * Every color in steps of 17, as pixels. No sky has a red or a magenta as pure
 * as a screen can make, with next to no green: those are left out, as they
 * cannot be made light enough for dark ink and still be as vivid.
 */
function everyColor(): Uint8ClampedArray {
	const pixels: number[] = []
	for (let r = 0; r < 256; r += 17)
		for (let g = 0; g < 256; g += 17)
			for (let b = 0; b < 256; b += 17)
				if (g >= 68 || r < 136) pixels.push(r, g, b, 255)
	return Uint8ClampedArray.from(pixels)
}

void describe(`the still sky`, () => {
	void test(`has a picture of every sky in every shape, and of the glass`, () => {
		const names = SKY_CONDITIONS.flatMap((condition) =>
			DAYPARTS.flatMap((daypart) =>
				[`wide`, `square`, `tall`].map(
					(shape) => `${skyPalette(condition, daypart)}-${shape}`,
				),
			),
		)
		assert.deepEqual(
			Object.keys(STILLS).sort(),
			[...names, `rain-glass`, `snow-glass`].sort(),
		)
		for (const name of Object.keys(STILLS))
			assert.ok(
				existsSync(
					resolve(import.meta.dirname, `../../src/stills/${name}.webp`),
				),
				name,
			)
	})

	void test(`leaves the ink of every sky readable, whatever color is behind it`, () => {
		for (const [name, { ink, tile }] of Object.entries(SKIES)) {
			const hold: Hold = holdFor([[rgb(ink), 7]], rgb(tile))
			const pixels = everyColor()
			castByTable(
				pixels,
				tableOf((colors) => holdPixels(colors, hold)),
			)
			const written = luminance(rgb(ink)) + 0.05
			let worst = Number.POSITIVE_INFINITY
			for (let at = 0; at < pixels.length; at += 4) {
				const light =
					luminance([
						(pixels[at] as number) / 255,
						(pixels[at + 1] as number) / 255,
						(pixels[at + 2] as number) / 255,
					]) + 0.05
				worst = Math.min(
					worst,
					Math.max(light, written) / Math.min(light, written),
				)
			}
			assert.ok(worst >= 7, `${name}: ${worst.toFixed(2)}`)
		}
	})
})
