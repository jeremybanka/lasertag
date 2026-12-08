import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { PALETTES } from "../../src/palettes.ts"
import {
	DAYPARTS,
	daypartAt,
	SKIES,
	SKY_CONDITIONS,
	skyPalette,
} from "../../src/sky.ts"

const luminance = (hex: string): number => {
	const [r, g, b] = [1, 3, 5].map((at) => {
		const v = Number.parseInt(hex.slice(at, at + 2), 16) / 255
		return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
	}) as [number, number, number]
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a: string, b: string): number => {
	const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [
		number,
		number,
	]
	return (high + 0.05) / (low + 0.05)
}

const at = (time: string) => new Date(`2026-12-07T${time}:00`)
const sun = { sunrise: at(`07:30`), sunset: at(`16:30`) }

void describe(`daypartAt`, () => {
	void test(`is night before twilight starts`, () => {
		assert.equal(daypartAt(at(`06:40`), sun), `night`)
		assert.equal(daypartAt(at(`00:00`), sun), `night`)
	})
	void test(`is dawn on either side of sunrise`, () => {
		assert.equal(daypartAt(at(`06:50`), sun), `dawn`)
		assert.equal(daypartAt(at(`07:30`), sun), `dawn`)
		assert.equal(daypartAt(at(`08:10`), sun), `dawn`)
	})
	void test(`is day between twilights`, () => {
		assert.equal(daypartAt(at(`08:15`), sun), `day`)
		assert.equal(daypartAt(at(`12:00`), sun), `day`)
	})
	void test(`is dusk on either side of sunset`, () => {
		assert.equal(daypartAt(at(`15:50`), sun), `dusk`)
		assert.equal(daypartAt(at(`17:10`), sun), `dusk`)
	})
	void test(`is night after dusk`, () => {
		assert.equal(daypartAt(at(`17:15`), sun), `night`)
		assert.equal(daypartAt(at(`23:59`), sun), `night`)
	})
	void test(`takes another length of twilight`, () => {
		assert.equal(daypartAt(at(`08:10`), sun, 30 * 60 * 1000), `day`)
	})
})

void describe(`sky palettes`, () => {
	void test(`there is one for every condition at every part of the day`, () => {
		for (const condition of SKY_CONDITIONS) {
			for (const daypart of DAYPARTS) {
				const name = skyPalette(condition, daypart)
				assert.ok(name in SKIES, name)
				assert.ok(name in PALETTES, `${name} is a palette`)
			}
		}
		assert.equal(Object.keys(SKIES).length, 24)
	})
	void test(`dawn and day are light; dusk and night are dark`, () => {
		for (const [name, palette] of Object.entries(SKIES)) {
			const light = name.endsWith(`-dawn`) || name.endsWith(`-day`)
			assert.equal(palette.scheme, light ? `light` : `dark`, name)
		}
	})
	void test(`text reads on the page and on the tiles`, () => {
		for (const [name, palette] of Object.entries(SKIES)) {
			const onPage = contrast(palette.ink, palette.page)
			const onTile = contrast(palette.onTile, palette.tile)
			assert.ok(onPage >= 7, `${name}: ink on page is ${onPage.toFixed(2)}`)
			assert.ok(onTile >= 4.5, `${name}: ink on tile is ${onTile.toFixed(2)}`)
		}
	})
})
