import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, test } from "node:test"

import { principleViolations, resolveTokens } from "../../scripts/principles.ts"

import { PALETTES } from "../../src/palettes.ts"
import {
	DAYPARTS,
	isDarkAt,
	SKIES,
	SKY_CONDITIONS,
	skyConditionOf,
	skyDaypart,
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

const at = (time: string, date = `2026-12-07`) =>
	new Date(`${date}T${time}:00`).getTime()
const days = [
	{ sunrise: at(`07:30`), sunset: at(`16:30`) },
	{ sunrise: at(`07:31`, `2026-12-08`), sunset: at(`16:30`, `2026-12-08`) },
]

void describe(`skyDaypart`, () => {
	void test(`knows nothing: night, or day for someone who prefers light`, () => {
		assert.equal(skyDaypart(`dark`, at(`12:00`), null), `night`)
		assert.equal(skyDaypart(`light`, at(`12:00`), null), `day`)
		assert.equal(skyDaypart(`dark`, at(`12:00`), []), `night`)
	})
	void test(`in dark, is dusk while the sun is up and for an hour after`, () => {
		assert.equal(skyDaypart(`dark`, at(`07:30`), days), `dusk`)
		assert.equal(skyDaypart(`dark`, at(`12:00`), days), `dusk`)
		assert.equal(skyDaypart(`dark`, at(`17:29`), days), `dusk`)
	})
	void test(`in dark, is night from an hour after sunset until sunrise`, () => {
		assert.equal(skyDaypart(`dark`, at(`17:30`), days), `night`)
		assert.equal(skyDaypart(`dark`, at(`23:59`), days), `night`)
		assert.equal(skyDaypart(`dark`, at(`07:29`, `2026-12-08`), days), `night`)
		assert.equal(skyDaypart(`dark`, at(`07:31`, `2026-12-08`), days), `dusk`)
	})
	void test(`in light, is dawn from sunset until an hour after sunrise`, () => {
		assert.equal(skyDaypart(`light`, at(`16:30`), days), `dawn`)
		assert.equal(skyDaypart(`light`, at(`03:00`, `2026-12-08`), days), `dawn`)
		assert.equal(skyDaypart(`light`, at(`08:30`, `2026-12-08`), days), `dawn`)
	})
	void test(`in light, is day from an hour after sunrise until sunset`, () => {
		assert.equal(skyDaypart(`light`, at(`08:30`), days), `day`)
		assert.equal(skyDaypart(`light`, at(`16:29`), days), `day`)
	})
	void test(`before the first sunrise it knows, the sun is down`, () => {
		assert.equal(skyDaypart(`dark`, at(`05:00`), days), `night`)
		assert.equal(skyDaypart(`light`, at(`05:00`), days), `dawn`)
	})
	void test(`carries old sun times forward a day at a time`, () => {
		assert.equal(skyDaypart(`light`, at(`12:00`, `2026-12-11`), days), `day`)
		assert.equal(skyDaypart(`dark`, at(`20:00`, `2026-12-11`), days), `night`)
	})
})

void describe(`isDarkAt`, () => {
	void test(`is unknown without sun times`, () => {
		assert.equal(isDarkAt(at(`12:00`), null), null)
	})
	void test(`is whether the sun is down`, () => {
		assert.equal(isDarkAt(at(`12:00`), days), false)
		assert.equal(isDarkAt(at(`16:30`), days), true)
		assert.equal(isDarkAt(at(`05:00`), days), true)
	})
})

void describe(`skyConditionOf`, () => {
	void test(`reads WMO weather codes`, () => {
		assert.equal(skyConditionOf(0), `clear`)
		assert.equal(skyConditionOf(1), `clear`)
		assert.equal(skyConditionOf(2), `partly-cloudy`)
		assert.equal(skyConditionOf(3), `cloudy`)
		assert.equal(skyConditionOf(45), `cloudy`)
		assert.equal(skyConditionOf(53), `rain`)
		assert.equal(skyConditionOf(81), `rain`)
		assert.equal(skyConditionOf(95), `rain`)
		assert.equal(skyConditionOf(73), `snow`)
		assert.equal(skyConditionOf(86), `snow`)
	})
	void test(`reads unhealthy air as smog, unless rain or snow wash it out`, () => {
		assert.equal(skyConditionOf(0, 101), `smog`)
		assert.equal(skyConditionOf(3, 150), `smog`)
		assert.equal(skyConditionOf(0, 100), `clear`)
		assert.equal(skyConditionOf(61, 180), `rain`)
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
