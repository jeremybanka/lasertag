import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { COLORCLOCK } from "../../src/colorclock.ts"
import type { Daypart, SkyCondition } from "../../src/sky.ts"
import { DAYPARTS, SKIES, SKY_CONDITIONS, skyPalette } from "../../src/sky.ts"
import chromata from "../../src/tokens/chromata.json" with { type: "json" }
import { castByTable, castTable } from "../../src/cast.ts"
import { ACCENT_NAMES, accentIn } from "../../scripts/accents.ts"
import {
	blend,
	distance,
	legible,
	parseHex,
	toLab,
} from "../../scripts/color.ts"
import {
	allowance,
	cast,
	castPixels,
	castSignal,
	chromaIn,
	gradeOf,
	hueOf,
	pictureGradeOf,
	SIGNALS,
	pestBeside,
	PESTS,
	isLight,
	tintOf,
	tintStep,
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
			for (const [signal, mixed] of Object.entries({
				...SIGNALS,
				...PESTS,
			})) {
				const shown = castSignal(mixed, grade)
				const said = `${signal} in ${condition} ${daypart}: ${shown}`
				assert.ok(apart(hueOf(shown), hueOf(mixed)) < 8, said)
				assert.ok(chromaIn(shown) > 0.12, said)
				assert.ok(chromaIn(shown) < 0.17, said)
			}
		}
	})

	void test(`a pest is halfway from yellow to orange, and not a red`, () => {
		const { yellow, orange, red } = chromata.true
		const pest = hueOf(SIGNALS.pest)
		const middle = (hueOf(yellow.hex) + hueOf(orange.hex)) / 2
		assert.ok(apart(pest, middle) < 1, SIGNALS.pest)
		assert.ok(apart(pest, hueOf(red.hex)) > 50, SIGNALS.pest)
	})

	void test(`a tint only shades a light page, and only lights a dark one`, () => {
		for (const [condition, daypart] of ATMOSPHERES) {
			const { page } = SKIES[skyPalette(condition, daypart)]
			const grade = gradeOf(condition, daypart)
			for (const [name, mixed] of Object.entries({ ...SIGNALS, ...PESTS })) {
				const { hex, alpha } = tintOf(castSignal(mixed, grade), page)
				const was = bytes(page)
				const now = bytes(blend(page, hex, alpha))
				const said = `${name} in ${condition} ${daypart}: ${was} to ${now}`
				const right = now.every((c, at) =>
					isLight(page) ? c <= was[at]! : c >= was[at]!,
				)
				assert.ok(right, said)
			}
		}
	})

	void test(`a tint is as faint in all twenty, and is never lost`, () => {
		for (const [condition, daypart] of ATMOSPHERES) {
			const { page } = SKIES[skyPalette(condition, daypart)]
			const grade = gradeOf(condition, daypart)
			for (const [name, mixed] of Object.entries({ ...SIGNALS, ...PESTS })) {
				const signal = castSignal(mixed, grade)
				const { hex, alpha } = tintOf(signal, page)
				const tinted = blend(page, hex, alpha)
				const said = `${name} in ${condition} ${daypart}: ${tinted}`
				assert.ok(
					Math.abs(distance(tinted, page) - tintStep(page)) < 0.006,
					said,
				)
			}
		}
	})

	void test(`a pest stands clear of every accent and of danger, in all twenty`, () => {
		for (const [condition, daypart] of ATMOSPHERES) {
			const palette = SKIES[skyPalette(condition, daypart)]
			const grade = gradeOf(condition, daypart)
			const read = (hex: string): string =>
				legible(castSignal(hex, grade), palette.page, 4.5)
			for (const accent of ACCENT_NAMES) {
				if (accent === `none`) continue
				const pest = read(PESTS[pestBeside(accent)])
				const { text } = accentIn(accent, palette, grade)
				const said = `${accent} in ${condition} ${daypart}: ${pest}`
				assert.ok(distance(pest, text) > 0.045, `${said} by ${text}`)
				assert.ok(distance(pest, read(SIGNALS.danger)) > 0.07, said)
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

void describe(`casting a picture in an atmosphere`, () => {
	const FOOD_AND_FACES = [`#c0392b`, `#e67e22`, `#e8b93c`, `#5a9e4b`, `#c08a6b`]
	const DULL = [`cloudy`, `rain`, `snow`] as const

	void test(`food and faces stay cheerful under a dull sky, by day and at dawn`, () => {
		for (const condition of DULL) {
			for (const daypart of [`dawn`, `day`] as const) {
				const [picture, flat] = [
					pictureGradeOf(condition, daypart),
					gradeOf(condition, daypart),
				]
				for (const hex of FOOD_AND_FACES) {
					const kept = chromaIn(cast(hex, picture)) / chromaIn(hex)
					const said = `${hex} in ${condition} ${daypart}: ${kept}`
					assert.ok(kept > 0.7, said)
					assert.ok(kept > chromaIn(cast(hex, flat)) / chromaIn(hex), said)
					assert.ok(apart(hueOf(cast(hex, picture)), hueOf(hex)) < 4, said)
				}
			}
		}
	})

	void test(`white is brighter than the page by day, and is the page's at dawn`, () => {
		for (const condition of SKY_CONDITIONS) {
			const page = (daypart: Daypart): string =>
				SKIES[skyPalette(condition, daypart)].page
			const white = (daypart: Daypart): string =>
				cast(`#ffffff`, pictureGradeOf(condition, daypart))
			assert.equal(white(`dawn`), page(`dawn`))
			const [light, , warmth] = toLab(parseHex(white(`day`)))
			assert.ok(light > toLab(parseHex(page(`day`)))[0] + 0.04)
			assert.ok(warmth > 0)
		}
	})

	void test(`dusk and night are left as they were`, () => {
		for (const condition of SKY_CONDITIONS)
			for (const daypart of [`dusk`, `night`] as const)
				assert.deepEqual(
					pictureGradeOf(condition, daypart),
					gradeOf(condition, daypart),
				)
	})

	void test(`a table casts as each pixel would be, in all twenty`, () => {
		const colors: number[] = []
		for (let r = 0; r < 256; r += 23)
			for (let g = 0; g < 256; g += 23)
				for (let b = 0; b < 256; b += 23) colors.push(r, g, b, r)
		for (const [condition, daypart] of ATMOSPHERES) {
			const grade = pictureGradeOf(condition, daypart)
			const byTable = Uint8ClampedArray.from(colors)
			const byPixel = Uint8ClampedArray.from(colors)
			castByTable(byTable, castTable(grade))
			castPixels(byPixel, grade)
			const off = byTable.map((value, at) =>
				Math.abs(value - (byPixel[at] as number)),
			)
			const far = off.filter((value) => value > 3).length / off.length
			assert.ok(far < 0.01, `${condition} ${daypart}: ${far} are over 3 off`)
			// What a pixel lets through is its own, and is not touched.
			assert.ok(off.every((value, at) => at % 4 !== 3 || value === 0))
		}
	})

	void test(`there is no blue in a picture at night`, () => {
		for (const condition of SKY_CONDITIONS) {
			const pixels = Uint8ClampedArray.from([
				0, 0, 255, 255, 40, 90, 200, 255, 0, 174, 239, 255, 120, 60, 255, 255,
			])
			castByTable(pixels, castTable(pictureGradeOf(condition, `night`)))
			for (let at = 0; at < pixels.length; at += 4)
				assert.ok(
					(pixels[at + 2] as number) <= (pixels[at] as number) + 2,
					`${condition}: ${pixels.slice(at, at + 3).join(` `)}`,
				)
		}
	})
})
