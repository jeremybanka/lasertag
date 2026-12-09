import assert from "node:assert/strict"
import { describe, test } from "node:test"

import type { ReadableToken } from "atom.io"
import { getState, setState, subscribe } from "atom.io"

const asked: string[] = []
let weatherCode = 61
globalThis.fetch = (async (url: string | URL | Request) => {
	asked.push(String(url))
	await new Promise((resolve) => setTimeout(resolve, 5))
	if (String(url).includes(`air-quality`)) {
		return Response.json({ current: { us_aqi: 20 } })
	}
	return Response.json({
		current: { weather_code: weatherCode },
		daily: { sunrise: [1_000, 87_400], sunset: [40_000, 126_400] },
	})
}) as typeof fetch

const sky = await import(`../../src/state/sky.ts`)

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
		setState(sky.skyClockAtom, 90_000_000)
		setState(sky.locationAtom, { latitude: 47.61, longitude: -122.33 })
		assert.deepEqual(await settled(sky.sunTimesSelector), [
			{ sunrise: 1_000_000, sunset: 40_000_000 },
			{ sunrise: 87_400_000, sunset: 126_400_000 },
		])
		assert.equal(asked.length, 2)
		assert.match(asked.join(` `), /latitude=47\.61&longitude=-122\.33/)
		assert.equal(await settled(sky.skyConditionSelector), `rain`)
		assert.equal(await settled(sky.isDarkSelector), false)
		// Dark, and the sun is up: dusk.
		assert.equal(await settled(sky.skyPaletteSelector), `rain-dusk`)
		setState(sky.schemePreferenceAtom, `light`)
		// Light, and within an hour of sunrise: dawn.
		assert.equal(await settled(sky.skyPaletteSelector), `rain-dawn`)
		// A minute's tick does not ask the weather again.
		setState(sky.skyClockAtom, 90_060_000)
		assert.equal(await settled(sky.skyPaletteSelector), `rain-dawn`)
		assert.equal(asked.length, 2)
	})
	void test(`asks again on refresh without painting cloudy in between`, async () => {
		weatherCode = 0
		painted.length = 0
		setState(sky.weatherRefreshAtom, (count) => count + 1)
		assert.equal(await settled(sky.skyPaletteSelector), `clear-dawn`)
		assert.equal(asked.length, 4)
		assert.deepEqual(painted, [`clear-dawn`])
	})
	void test(`falls back to knowing nothing when the service fails`, async () => {
		const working = globalThis.fetch
		globalThis.fetch = (async () =>
			new Response(``, { status: 503 })) as typeof fetch
		setState(sky.weatherRefreshAtom, (count) => count + 1)
		assert.ok((await settled(sky.weatherSelector)) instanceof Error)
		assert.equal(await settled(sky.skyPaletteSelector), `cloudy-day`)
		globalThis.fetch = working
	})
})
