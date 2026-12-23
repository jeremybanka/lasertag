import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, test } from "node:test"

import { Silo } from "atom.io"

import { ACCENT_CHOICES, ACCENT_HUES, accentAt } from "../../src/accent.ts"
import {
	MOON_PHASES,
	MOON_STAGES,
	moonAge,
	moonPhase,
	moonStage,
	STAGE_OF_PHASE,
	SYNODIC_MONTH,
} from "../../src/moon.ts"
import type { Daypart, SkyCondition } from "../../src/sky.ts"
import { DAYPARTS, SKIES, SKY_CONDITIONS, skyPalette } from "../../src/sky.ts"
import {
	accentChoiceAtom,
	accentSelector,
	moonPhaseSelector,
} from "../../src/state/accent.ts"
import { overlakeStates } from "../../src/state/all.ts"
import { skyClockAtom } from "../../src/state/sky.ts"
import {
	ACCENT_NAMES,
	accentIn,
	ACCENTS,
	accentViolations,
} from "../../scripts/accents.ts"
import { castSignal, chromaIn, gradeOf, hueOf } from "../../scripts/cast.ts"
import { parseHex, toLab } from "../../scripts/color.ts"
import { resolveTokens } from "../../scripts/principles.ts"
import chromata from "../../src/tokens/chromata.json" with { type: "json" }

const css = (file: string): string =>
	readFileSync(new URL(`../../src/tokens/${file}.css`, import.meta.url), `utf8`)
const DAY = 86_400_000
const ATMOSPHERES = SKY_CONDITIONS.flatMap((condition) =>
	DAYPARTS.map((daypart): [SkyCondition, Daypart] => [condition, daypart]),
)
const distance = (a: string, b: string): number => {
	const [x, y] = [toLab(parseHex(a)), toLab(parseHex(b))]
	return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
}

void describe(`the moon`, () => {
	void test(`is in the phase it was seen in, on days it is known`, () => {
		// Two eclipses of the sun, at new moon, and two of the moon, at full.
		assert.equal(moonPhase(Date.UTC(2017, 7, 21, 18)), `new moon`)
		assert.equal(moonPhase(Date.UTC(2024, 3, 8, 18)), `new moon`)
		assert.equal(moonPhase(Date.UTC(2018, 6, 27, 20)), `full moon`)
		assert.equal(moonPhase(Date.UTC(2025, 2, 14, 7)), `full moon`)
		// And before the new moon it is counted from.
		assert.equal(moonPhase(Date.UTC(1999, 7, 11, 11)), `new moon`)
	})
	void test(`goes through all eight phases in order, and starts again`, () => {
		const start = Date.UTC(2026, 0, 18, 20)
		const seen: string[] = []
		for (let day = 0; day < SYNODIC_MONTH; day += 0.25) {
			const phase = moonPhase(start + day * DAY)
			if (seen.at(-1) !== phase) seen.push(phase)
			const age = moonAge(start + day * DAY)
			assert.ok(age >= 0 && age < 1)
		}
		assert.deepEqual(seen, [...MOON_PHASES, `new moon`])
	})
	void test(`goes through the four stages once a month, in their order`, () => {
		const stages = MOON_PHASES.map((phase) => STAGE_OF_PHASE[phase])
		// The month is a ring, and the first of the work is at the last quarter.
		const from = MOON_PHASES.indexOf(`last quarter`)
		const month = [...stages.slice(from), ...stages.slice(0, from)]
		assert.deepEqual(
			month.filter((stage, index) => stage !== month[index - 1]),
			[...MOON_STAGES],
		)
		assert.equal(moonStage(Date.UTC(2024, 3, 8, 18)), `nigredo`)
		assert.equal(moonStage(Date.UTC(2025, 2, 14, 7)), `rubedo`)
	})
})

void describe(`choosing an accent`, () => {
	void test(`has every hue but red, the moon, and none`, () => {
		assert.equal(ACCENT_HUES.length, 11)
		assert.ok(!(ACCENT_HUES as readonly string[]).includes(`red`))
		assert.deepEqual(ACCENT_CHOICES.slice(0, 2), [`moon`, `none`])
	})
	void test(`is the moon's until one is chosen, and follows the clock`, () => {
		const silo = new Silo({
			name: `accent`,
			lifespan: `ephemeral`,
			isProduction: false,
		})
		silo.install(overlakeStates)
		silo.setState(skyClockAtom, Date.UTC(2025, 2, 14, 7))
		assert.equal(silo.getState(accentChoiceAtom), `moon`)
		assert.equal(silo.getState(moonPhaseSelector), `full moon`)
		assert.equal(silo.getState(accentSelector), `rubedo`)
		silo.setState(skyClockAtom, Date.UTC(2025, 2, 22, 11))
		assert.equal(silo.getState(accentSelector), `nigredo`)
		silo.setState(accentChoiceAtom, `teal`)
		assert.equal(silo.getState(accentSelector), `teal`)
		silo.setState(accentChoiceAtom, `none`)
		assert.equal(silo.getState(accentSelector), `none`)
	})
	void test(`comes to an accent the stylesheet has`, () => {
		const rules = css(`accents`)
		for (const choice of ACCENT_CHOICES) {
			for (let day = 0; day < 30; day++) {
				const name = accentAt(choice, Date.UTC(2026, 0, 1 + day))
				assert.ok(rules.includes(`[data-accent="${name}"],`), name)
			}
		}
	})
})

void describe(`an accent in every sky`, () => {
	void test(`can be read as text, as a fill, and on a field`, () => {
		const problems: string[] = []
		const blocks = css(`palettes`).matchAll(
			/\[data-palette="([\w-]+)"\] \{([^}]*)\}/g,
		)
		let count = 0
		for (const [, name = ``, body = ``] of blocks) {
			if (!body.includes(`--accent-none:`)) continue
			count++
			problems.push(...accentViolations(name, resolveTokens(body.split(`\n`))))
		}
		assert.equal(count, 20)
		assert.deepEqual(problems, [])
	})
	void test(`is never taken for an error`, () => {
		for (const [condition, daypart] of ATMOSPHERES) {
			const grade = gradeOf(condition, daypart)
			const palette = SKIES[skyPalette(condition, daypart)]
			const error = castSignal(chromata.true.red.hex, grade)
			for (const name of [`rubedo`, `pink`, `magenta`] as const) {
				const { text, fill } = accentIn(name, palette, grade)
				const said = `${name} in ${condition} ${daypart}`
				// Three times what an eye can tell apart, and more for the two that
				// are ours to move.
				const least = name === `magenta` ? 0.06 : 0.075
				assert.ok(distance(text, error) > least, said)
				assert.ok(distance(fill, error) > least, said)
			}
		}
	})
	void test(`keeps the moon's pink a pink at night`, () => {
		for (const condition of SKY_CONDITIONS) {
			const grade = gradeOf(condition, `night`)
			const palette = SKIES[skyPalette(condition, `night`)]
			const { fill } = accentIn(`rubedo`, palette, grade)
			assert.ok(chromaIn(fill) > 0.07, `${condition}: ${fill}`)
		}
	})
	void test(`holds down pink alone`, () => {
		assert.ok(chromaIn(ACCENTS.pink) < chromaIn(chromata.true.pink.hex) * 0.7)
		assert.ok(Math.abs(hueOf(ACCENTS.pink) - 350) < 2)
		for (const hue of ACCENT_HUES)
			if (hue !== `pink`) assert.equal(ACCENTS[hue], chromata.true[hue].hex)
		assert.equal(ACCENT_NAMES.length, 16)
	})
})
