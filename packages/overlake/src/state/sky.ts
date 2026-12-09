import type { Loadable } from "atom.io"
import { atom, selector } from "atom.io"

import type {
	Daypart,
	Scheme,
	SkyCondition,
	SkyPaletteName,
	SunDay,
} from "../sky.ts"
import {
	isDarkAt,
	skyConditionOf,
	skyDaypart,
	skyPalette,
	UNKNOWN_SKY,
} from "../sky.ts"

/*
 * The sky, as state. What the page is painted with follows from four things,
 * each of which can be unknown:
 *
 * 1. Dark, unless anything says otherwise.
 * 2. The person's own preference, which overrules everything below it.
 * 3. Where they are, from which a free weather service (Open-Meteo, which
 *    needs no key) gives the weather and the times of sunrise and sunset.
 * 4. The hour, which picks between the two palettes of their scheme: dusk
 *    and night when they prefer dark, dawn and day when they prefer light.
 *
 * `followTheSky` keeps these up to date in a browser and puts the palette on
 * the page. Anything else can set the atoms itself: a native shell that
 * knows the location, a test that fixes the hour.
 */

/** What the person asked their system for; `null` when it says nothing. */
export const schemePreferenceAtom = atom<Scheme | null>({
	key: `overlakeSchemePreference`,
	default: null,
})

/** The scheme to paint in: the person's preference, or dark. */
export const skySchemeSelector = selector<Scheme>({
	key: `overlakeSkyScheme`,
	get: ({ get }) => get(schemePreferenceAtom) ?? `dark`,
})

/** Where the person is, to the precision the weather needs. */
export type Coordinates = { latitude: number; longitude: number }

/** Where the person is, once they let the page know. */
export const locationAtom = atom<Coordinates | null>({
	key: `overlakeLocation`,
	default: null,
})

/** The time the sky is painted for, in milliseconds since the epoch. */
export const skyClockAtom = atom<number>({
	key: `overlakeSkyClock`,
	default: () => Date.now(),
})

/** Bumped to ask the weather service again, as `followTheSky` does. */
export const weatherRefreshAtom = atom<number>({
	key: `overlakeWeatherRefresh`,
	default: 0,
})

/** What the weather service said about the sky over `location`. */
export type SkyReport = {
	condition: SkyCondition
	/** Sunrise and sunset, from yesterday through tomorrow. */
	days: SunDay[]
}

const FORECAST = `https://api.open-meteo.com/v1/forecast`
const AIR_QUALITY = `https://air-quality-api.open-meteo.com/v1/air-quality`

type Forecast = {
	current: { weather_code: number }
	daily: { sunrise: number[]; sunset: number[] }
}
type AirQuality = { current: { us_aqi: number | null } }

/** What Open-Meteo answered: the HTTP status and the parsed JSON body. */
export type OpenMeteoAnswer = { status: number; body: unknown }

/** One request to Open-Meteo: a URL in, its answer out, whatever it was. */
export type OpenMeteoRequest = (url: string) => Promise<OpenMeteoAnswer>

/** Fetches `url` and reads its answer, without judging it. */
export async function askOpenMeteo(url: string): Promise<OpenMeteoAnswer> {
	const response = await fetch(url)
	const body: unknown = await response.json().catch(() => null)
	return { status: response.status, body }
}

/**
 * Where the sky service meets the network. Every request to Open-Meteo goes
 * through `openMeteo.request`, so tests can put a recording in its place and
 * never reach the real service. Its answers are judged after it, so a
 * recorded refusal is replayed as faithfully as a forecast.
 */
export const openMeteo: { request: OpenMeteoRequest } = {
	request: askOpenMeteo,
}

/** The body of a successful answer, or an error with Open-Meteo's reason. */
async function request<T>(url: string): Promise<T> {
	const { status, body } = await openMeteo.request(url)
	if (status >= 400) {
		const reason =
			body !== null && typeof body === `object` && `reason` in body
				? `: ${String(body.reason)}`
				: ``
		throw new Error(`${new URL(url).host} answered ${status}${reason}`)
	}
	return body as T
}

/** Asks Open-Meteo about the weather, the sun and the air at `location`. */
export async function fetchSkyReport(
	location: Coordinates,
): Promise<SkyReport> {
	const at = `latitude=${location.latitude.toFixed(2)}&longitude=${location.longitude.toFixed(2)}`
	const [forecast, air] = await Promise.all([
		request<Forecast>(
			`${FORECAST}?${at}&current=weather_code&daily=sunrise,sunset&timezone=auto&timeformat=unixtime&past_days=1&forecast_days=2`,
		),
		// Smog is a refinement: the sky still knows the weather without it.
		request<AirQuality>(`${AIR_QUALITY}?${at}&current=us_aqi`).catch(
			() => null,
		),
	])
	const { sunrise, sunset } = forecast.daily
	return {
		condition: skyConditionOf(
			forecast.current.weather_code,
			air?.current.us_aqi ?? null,
		),
		days: sunrise.map((rise, index) => ({
			sunrise: rise * 1000,
			sunset: (sunset[index] ?? rise) * 1000,
		})),
	}
}

/**
 * The weather where the person is, loaded from Open-Meteo: `null` without a
 * location, a promise while it loads, and an `Error` if it could not.
 */
export const weatherSelector = selector<Loadable<SkyReport | null>, Error>({
	key: `overlakeWeather`,
	catch: [Error],
	get: ({ get }) => {
		get(weatherRefreshAtom)
		const location = get(locationAtom)
		return location === null ? null : fetchSkyReport(location)
	},
})

/*
 * Below the weather, a report that failed counts as no report: everything
 * falls back to what it would show knowing nothing.
 */
const known = (report: SkyReport | Error | null) =>
	report instanceof Error ? null : report

/** When the sun rises and sets, yesterday through tomorrow, once known. */
export const sunTimesSelector = selector<Loadable<SunDay[] | null>>({
	key: `overlakeSunTimes`,
	get: async ({ get }) => known(await get(weatherSelector))?.days ?? null,
})

/** The weather where the person is, once known. */
export const skyConditionSelector = selector<Loadable<SkyCondition | null>>({
	key: `overlakeSkyCondition`,
	get: async ({ get }) => known(await get(weatherSelector))?.condition ?? null,
})

/** Whether the sun is down; `null` without sun times. */
export const isDarkSelector = selector<Loadable<boolean | null>>({
	key: `overlakeIsDark`,
	get: async ({ get }) => {
		const now = get(skyClockAtom)
		return isDarkAt(now, await get(sunTimesSelector))
	},
})

/** The part of the day to paint, in the person's scheme. */
export const skyDaypartSelector = selector<Loadable<Daypart>>({
	key: `overlakeSkyDaypart`,
	get: async ({ get }) => {
		const scheme = get(skySchemeSelector)
		const now = get(skyClockAtom)
		return skyDaypart(scheme, now, await get(sunTimesSelector))
	},
})

/**
 * The sky palette for the page: a cloudy night until anything is known.
 * While the weather is asked for again it is pending, and a page keeps the
 * palette it has until the answer settles.
 */
export const skyPaletteSelector = selector<Loadable<SkyPaletteName>>({
	key: `overlakeSkyPalette`,
	get: async ({ get }) => {
		const daypart = get(skyDaypartSelector)
		const condition = get(skyConditionSelector)
		return skyPalette((await condition) ?? UNKNOWN_SKY, await daypart)
	},
})
