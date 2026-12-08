import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, test } from "node:test"

import { principleViolations, resolveTokens } from "../../scripts/principles.ts"

import { PALETTES } from "../../src/palettes.ts"
import {
	DAYPARTS,
	daypartAt,
	SKIES,
	SKY_CONDITIONS,
	skyPalette,
} from "../../src/sky.ts"

/** The declarations of each `[data-palette]` block the generator wrote. */
function generatedPalettes(): Map<string, string[]> {
	const css = readFileSync(
		resolve(import.meta.dirname, `../../src/tokens/palettes.css`),
		`utf8`,
	)
	const blocks = new Map<string, string[]>()
	for (const match of css.matchAll(
		/\[data-palette="([\w-]+)"\] \{([^}]*)\}/g,
	)) {
		blocks.set(match[1] as string, (match[2] as string).split(`\n`))
	}
	return blocks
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
	void test(`every sky in the stylesheet keeps the color principles`, () => {
		const blocks = generatedPalettes()
		const problems: string[] = []
		for (const name of Object.keys(SKIES)) {
			const lines = blocks.get(name)
			assert.ok(lines, `${name} is in palettes.css`)
			problems.push(
				...principleViolations(name, resolveTokens(lines), {
					night: name.endsWith(`-night`),
				}),
			)
		}
		assert.deepEqual(problems, [])
	})
	void test(`the checks catch what they are for`, () => {
		const night = [
			`--bg-color: #ffffff;`,
			`--fg-color: #777777;`,
			`--color-tile: #0000ff;`,
			`--bg-wash-1: #ffffff;`,
		]
		const problems = principleViolations(`test`, resolveTokens(night), {
			night: true,
		})
		assert.ok(
			problems.some((line) =>
				line.includes(`--fg-color (#777777) on --bg-color`),
			),
		)
		assert.ok(problems.some((line) => line.includes(`is white`)))
		assert.ok(problems.some((line) => line.includes(`is blue at night`)))
		assert.ok(problems.some((line) => line.includes(`not the mild 1.15`)))
	})
})
