import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { getState, setState } from "atom.io"

const asked: string[] = []
let weatherCode = 61
globalThis.fetch = (async (url: string | URL | Request) => {
	asked.push(String(url))
	await Promise.resolve()
	if (String(url).includes(`air-quality`)) {
		return Response.json({ current: { us_aqi: 20 } })
	}
	return Response.json({
		current: { weather_code: weatherCode },
		daily: { sunrise: [1_000, 87_400], sunset: [40_000, 126_400] },
	})
}) as typeof fetch

const sky = await import(`../../src/state/sky.ts`)
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))

void describe(`the sky service`, () => {
	void test(`knows nothing: a cloudy night`, () => {
		assert.equal(getState(sky.skyPaletteSelector), `cloudy-night`)
		assert.equal(getState(sky.isDarkSelector), null)
		assert.equal(asked.length, 0)
	})
	void test(`follows the person's preference over everything`, () => {
		setState(sky.schemePreferenceAtom, `light`)
		assert.equal(getState(sky.skyPaletteSelector), `cloudy-day`)
		setState(sky.schemePreferenceAtom, null)
		assert.equal(getState(sky.skyPaletteSelector), `cloudy-night`)
	})
	void test(`asks Open-Meteo once it knows where, and keeps the sun and weather`, async () => {
		setState(sky.skyClockAtom, 90_000_000)
		setState(sky.locationAtom, { latitude: 47.61, longitude: -122.33 })
		await settle()
		assert.equal(asked.length, 2)
		assert.match(asked.join(` `), /latitude=47\.61&longitude=-122\.33/)
		assert.deepEqual(getState(sky.sunTimesAtom), [
			{ sunrise: 1_000_000, sunset: 40_000_000 },
			{ sunrise: 87_400_000, sunset: 126_400_000 },
		])
		assert.equal(getState(sky.skyConditionAtom), `rain`)
		assert.equal(getState(sky.isDarkSelector), false)
		// Dark, and the sun is up: dusk.
		assert.equal(getState(sky.skyPaletteSelector), `rain-dusk`)
		setState(sky.schemePreferenceAtom, `light`)
		// Light, and within an hour of sunrise: dawn.
		assert.equal(getState(sky.skyPaletteSelector), `rain-dawn`)
	})
	void test(`keeps the last weather while it asks again`, async () => {
		weatherCode = 0
		setState(sky.weatherRefreshAtom, (count) => count + 1)
		assert.equal(getState(sky.skyConditionAtom), `rain`)
		await settle()
		assert.equal(asked.length, 4)
		assert.equal(getState(sky.skyConditionAtom), `clear`)
	})
})
