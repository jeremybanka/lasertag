import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { COLORCLOCK } from "../../src/colorclock.ts"
import type { Daypart, SkyCondition } from "../../src/sky.ts"
import { DAYPARTS, SKIES, SKY_CONDITIONS, skyPalette } from "../../src/sky.ts"
import chromata from "../../src/tokens/chromata.json" with { type: "json" }
import { parseHex, toLab } from "../../scripts/color.ts"
import {
	allowance,
	cast,
	castPixels,
	castSignal,
	chromaIn,
	gradeOf,
	hueOf,
} from "../../scripts/cast.ts"

const ATMOSPHERES = SKY_CONDITIONS.flatMap((condition) =>
	DAYPARTS.map((daypart): [SkyCondition, Daypart] => [condition, daypart]),
)
const apart = (a: number, b: number): number =>
	Math.abs(((a - b + 540) % 360) - 180)
const bytes = (hex: string): number[] =>
	[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16))

void describe(`casting a color in an atmosphere`, () => {
	void test(`every hue of the colorclock keeps its hue in all twenty`, () => {
		for (const [condition, daypart] of ATMOSPHERES) {
			const grade = gradeOf(condition, daypart)
			for (const hue of COLORCLOCK) {
				const mixed = chromata.true[hue].hex
				const shown = cast(mixed, grade)
				// A color left with none of its own has no hue to compare.
				if (chromaIn(shown) < 0.02) continue
				// A pink or a violet at night is only the red that is in it.
				const own = hueOf(mixed)
				const drift = apart(hueOf(shown), grade.warm && own > 320 ? 3 : own)
				// At night a color on its way to grey leans to the night's warmth.
				const most = grade.warm ? 9 : 4
				assert.ok(drift < most, `${hue} in ${condition} ${daypart}: ${drift}`)
			}
		}
	})

	void test(`a signal keeps its hue, and is neither lost nor loud, in all twenty`, () => {
		for (const [condition, daypart] of ATMOSPHERES) {
			const grade = gradeOf(condition, daypart)
			for (const hue of [`red`, `orange`, `green`] as const) {
				const mixed = chromata.true[hue].hex
				const shown = castSignal(mixed, grade)
				const said = `${hue} in ${condition} ${daypart}: ${shown}`
				assert.ok(apart(hueOf(shown), hueOf(mixed)) < 8, said)
				assert.ok(chromaIn(shown) > 0.12, said)
				assert.ok(chromaIn(shown) < 0.17, said)
			}
		}
	})

	void test(`white lands on the lightest thing there and black on the darkest`, () => {
		for (const [condition, daypart] of ATMOSPHERES) {
			const palette = SKIES[skyPalette(condition, daypart)]
			const grade = gradeOf(condition, daypart)
			const [lightest, darkest] =
				palette.scheme === `light`
					? [palette.page, palette.ink]
					: [palette.ink, palette.page]
			assert.equal(cast(`#ffffff`, grade), lightest)
			assert.equal(cast(`#000000`, grade), darkest)
		}
	})

	void test(`a hue keeps the most at the tiles' own, and never less than the floor`, () => {
		for (const [condition, daypart] of ATMOSPHERES) {
			const grade = gradeOf(condition, daypart)
			const own = hueOf(SKIES[skyPalette(condition, daypart)].tile)
			assert.ok(Math.abs(allowance(grade, own) - grade.gain) < 1e-9)
			for (let degrees = 0; degrees < 360; degrees += 5) {
				const share = allowance(grade, degrees)
				const least = grade.warm ? 0 : grade.floor
				assert.ok(share >= least - 1e-9 && share <= grade.gain + 1e-9)
			}
		}
	})

	void test(`there is no blue at night: nothing cast leans blue`, () => {
		for (const condition of SKY_CONDITIONS) {
			const grade = gradeOf(condition, `night`)
			for (const hue of COLORCLOCK) {
				const [, , b] = toLab(parseHex(cast(chromata.true[hue].hex, grade)))
				assert.ok(b > -0.004, `${hue} in ${condition} night: ${b}`)
			}
			const blue = chromaIn(cast(chromata.true.blue.hex, grade))
			const warm = Math.max(
				chromaIn(cast(chromata.true.red.hex, grade)),
				chromaIn(cast(chromata.true.orange.hex, grade)),
			)
			assert.ok(blue < warm / 2, `${condition}: ${blue} against ${warm}`)
		}
	})

	void test(`daylight is the broadest grade and night the narrowest`, () => {
		for (const condition of SKY_CONDITIONS) {
			const share = (daypart: Daypart): number => {
				const grade = gradeOf(condition, daypart)
				return grade.floor / grade.gain
			}
			assert.ok(share(`day`) > share(`dawn`))
			assert.ok(share(`dawn`) > share(`night`))
		}
	})

	void test(`a clear day keeps all of every color, and the brightest skies nearly all`, () => {
		const floor = (condition: SkyCondition, daypart: Daypart): number =>
			gradeOf(condition, daypart).floor
		assert.equal(floor(`clear`, `day`), 1)
		for (const [condition, daypart] of [
			[`partly-cloudy`, `day`],
			[`clear`, `dawn`],
			[`partly-cloudy`, `dawn`],
		] as const)
			assert.ok(floor(condition, daypart) >= 0.85, `${condition} ${daypart}`)
	})

	void test(`a picture's pixels are cast as a color is`, () => {
		const grade = gradeOf(`rain`, `dusk`)
		for (const hex of [`#808080`, `#c08a6b`, `#3a6ea5`]) {
			const pixels = [...bytes(hex), 255]
			castPixels(pixels, grade)
			const expected = bytes(cast(hex, grade))
			for (const channel of [0, 1, 2])
				assert.ok(
					Math.abs(
						(pixels[channel] as number) - (expected[channel] as number),
					) <= 1,
				)
			assert.equal(pixels[3], 255)
		}
	})
})
