import assert from "node:assert/strict"
import { describe, test } from "node:test"

import type { ReadableToken } from "atom.io"
import { getState, resetState, setState, subscribe } from "atom.io"

import * as sky from "../../src/state/sky.ts"
import { squirrel } from "../support/varmint.ts"

/*
 * Open-Meteo's answers are recorded, not mocked: each request this test
 * makes was made once for real by `pnpm test:record`, and is replayed from
 * `tests/.varmint/open-meteo`. The scenario names the recording.
 */
const openMeteo = squirrel.add(`open-meteo`, sky.askOpenMeteo)
let scenario = `seattle`
const asked: string[] = []
sky.openMeteo.request = (url) => {
	asked.push(url)
	// `forecast`: the last part of the path.
	const endpoint = new URL(url).pathname.split(`/`).at(-1) as string
	return openMeteo.for(`${scenario}--${endpoint}`).get(url)
}

const SEATTLE = { latitude: 47.61, longitude: -122.33 }
const HOUR = 60 * 60 * 1000

/** A selector's value once it has settled. */
const settled = async <T, E>(token: ReadableToken<T, any, E>) =>
	await getState(token)

/** Every settled palette a page would have painted, in order. */
const painted: string[] = []
subscribe(sky.skyPaletteSelector, ({ newValue }) => {
	if (!(newValue instanceof Promise)) painted.push(newValue)
})

void describe(`the sky service`, () => {
	void test(`knows nothing: a cloudy night`, async () => {
		assert.equal(await settled(sky.skyPaletteSelector), `cloudy-night`)
		assert.equal(await settled(sky.isDarkSelector), null)
		assert.equal(asked.length, 0)
	})
	void test(`follows the person's preference over everything`, async () => {
		setState(sky.schemePreferenceAtom, `light`)
		assert.equal(await settled(sky.skyPaletteSelector), `cloudy-day`)
		setState(sky.schemePreferenceAtom, null)
		assert.equal(await settled(sky.skyPaletteSelector), `cloudy-night`)
	})
	void test(`asks Open-Meteo once it knows where, and derives the rest`, async () => {
		setState(sky.locationAtom, SEATTLE)
		const days = await settled(sky.sunTimesSelector)
		assert.equal(asked.length, 1)
		assert.match(asked.join(` `), /latitude=47\.61&longitude=-122\.33/)
		assert.equal(days?.length, 3)
		const today = days?.[1] as { sunrise: number; sunset: number }
		assert.ok(today.sunrise < today.sunset)
		const condition = await settled(sky.skyConditionSelector)
		assert.equal(condition, `cloudy`)

		// Mid-morning: light out.
		setState(sky.skyClockAtom, today.sunrise + 2 * HOUR)
		assert.equal(await settled(sky.isDarkSelector), false)
		assert.equal(await settled(sky.skyPaletteSelector), `${condition}-dusk`)
		setState(sky.schemePreferenceAtom, `light`)
		assert.equal(await settled(sky.skyPaletteSelector), `${condition}-day`)

		// Late evening: dark out.
		setState(sky.skyClockAtom, today.sunset + 2 * HOUR)
		assert.equal(await settled(sky.isDarkSelector), true)
		assert.equal(await settled(sky.skyPaletteSelector), `${condition}-dawn`)
		setState(sky.schemePreferenceAtom, null)
		assert.equal(await settled(sky.skyPaletteSelector), `${condition}-night`)

		// The clock moving on does not ask the weather again.
		assert.equal(asked.length, 1)
	})
	void test(`asks again on refresh without painting anything in between`, async () => {
		const before = await settled(sky.skyPaletteSelector)
		painted.length = 0
		const place = sky.skyPlaceOf(getState(sky.locationAtom)!)
		resetState(sky.skyReportAtoms, place)
		assert.equal(await settled(sky.skyPaletteSelector), before)
		assert.equal(asked.length, 2)
		for (const palette of painted) assert.equal(palette, before)
	})
	void test(`falls back to knowing nothing when the service refuses`, async () => {
		scenario = `out-of-range`
		setState(sky.locationAtom, { latitude: 999, longitude: 0 })
		const weather = await settled(sky.weatherSelector)
		assert.ok(weather instanceof Error)
		assert.match(weather.message, /answered 400: Latitude must be in range/)
		assert.equal(await settled(sky.skyPaletteSelector), `cloudy-night`)
	})
})
