import type { Loadable, ReadableToken } from "atom.io"
import { atom, selector, subscribe } from "atom.io"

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

async function request<T>(url: string): Promise<T> {
	const response = await fetch(url)
	if (!response.ok) {
		throw new Error(`${new URL(url).host} answered ${response.status}`)
	}
	return (await response.json()) as T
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
 * atom.io's `subscribe` takes no token with a `catch` channel, though the
 * values it hands over include the caught errors; this is the same selector,
 * typed so it can be watched.
 */
const weatherReports = weatherSelector as unknown as ReadableToken<
	Loadable<SkyReport | null> | Error
>

/**
 * Copies each report the weather service settles on into `setSelf`. A
 * report still loading, or one that failed, leaves the last one in place, so
 * the sky does not flicker back to cloudy every time it is asked again.
 */
function fromWeather<T>(
	pick: (report: SkyReport) => T,
): (tools: { setSelf: (value: T) => void }) => () => void {
	return ({ setSelf }) =>
		subscribe(weatherReports, ({ newValue }) => {
			if (newValue === null) return
			if (newValue instanceof Promise || newValue instanceof Error) return
			setSelf(pick(newValue))
		})
}

/** When the sun rises and sets, yesterday through tomorrow, once known. */
export const sunTimesAtom = atom<SunDay[] | null>({
	key: `overlakeSunTimes`,
	default: null,
	effects: [fromWeather((report) => report.days)],
})

/** The weather where the person is, once known. */
export const skyConditionAtom = atom<SkyCondition | null>({
	key: `overlakeSkyCondition`,
	default: null,
	effects: [fromWeather((report) => report.condition)],
})

/** Whether the sun is down; `null` until the sun times are known. */
export const isDarkSelector = selector<boolean | null>({
	key: `overlakeIsDark`,
	get: ({ get }) => isDarkAt(get(skyClockAtom), get(sunTimesAtom)),
})

/** The part of the day to paint, in the person's scheme. */
export const skyDaypartSelector = selector<Daypart>({
	key: `overlakeSkyDaypart`,
	get: ({ get }) =>
		skyDaypart(get(skySchemeSelector), get(skyClockAtom), get(sunTimesAtom)),
})

/** The sky palette for the page: a cloudy night until anything is known. */
export const skyPaletteSelector = selector<SkyPaletteName>({
	key: `overlakeSkyPalette`,
	get: ({ get }) =>
		skyPalette(get(skyConditionAtom) ?? UNKNOWN_SKY, get(skyDaypartSelector)),
})
