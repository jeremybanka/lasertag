import type { Palette } from "./palettes.ts"

/**
 * Sky palettes: one for each weather condition at each part of the day, so
 * the screen takes on the light outside. They are all the palettes there
 * are. Each is set with `data-palette="rain-dusk"`, and `skyPalette` names
 * the right one.
 *
 * They keep overlake's color principles, which `scripts/principles.ts`
 * checks before any token is written:
 *
 * - Contrast is sufficient: body text at 7 to 1, other text at 4.5 to 1,
 *   and tiles 3 to 1 from the page.
 * - No blue at night: night is warm, down to its white. Night pages are
 *   grey, and a clear night's tiles are the red of an observatory rather
 *   than navy.
 * - No white backgrounds: the lightest page is short of white, and so is
 *   everything drawn on it.
 *
 * Each sky is written as intent, in Oklch: the page, the ink, and the hue
 * and chroma of the tiles. Their lightness is solved for: the tile nearest
 * the page that its text and the page both allow, with a margin, and with
 * only part of the chroma asked for, so tiles sit close to the sky. The
 * values beside each palette are what was solved.
 */
export const SKY_CONDITIONS = [
	`clear`,
	`partly-cloudy`,
	`cloudy`,
	`rain`,
	`snow`,
] as const

export type SkyCondition = (typeof SKY_CONDITIONS)[number]

export const DAYPARTS = [`dawn`, `day`, `dusk`, `night`] as const

export type Daypart = (typeof DAYPARTS)[number]

export type SkyPaletteName = `${SkyCondition}-${Daypart}`

function sky(
	scheme: Palette[`scheme`],
	page: string,
	ink: string,
	tile: string,
	onTile = `#ffffff`,
): Palette {
	return {
		scheme,
		page,
		ink,
		tile,
		onTile,
		source: `overlake's sky`,
	}
}

export const SKIES = {
	// A clear sky: powder blue at dawn with the sunrise in its tiles, open blue by day, ember under violet at dusk, observatory red at night.
	"clear-dawn": sky(`light`, `#d5e4fa`, `#080d16`, `#a6635e`), // page 0.915 0.034 258, ink 0.16 0.02 258, tile 0.572 0.088 25
	"clear-day": sky(`light`, `#d2e8f8`, `#060e15`, `#4478b1`), // page 0.92 0.032 238, ink 0.16 0.02 240, tile 0.562 0.105 252
	"clear-dusk": sky(`dark`, `#1c1128`, `#f1e9e3`, `#9a4f46`), // page 0.205 0.046 304, ink 0.94 0.012 60, tile 0.517 0.102 28
	"clear-night": sky(`dark`, `#0c0b09`, `#f2e5db`, `#825349`, `#f2e5db`), // page 0.15 0.004 70, ink 0.93 0.02 60, tile 0.493 0.066 32
	// Some cloud: the clear sky's hues with less of their color.
	"partly-cloudy-dawn": sky(`light`, `#d6e1ef`, `#070e16`, `#9c6671`), // page 0.905 0.023 254, ink 0.16 0.02 254, tile 0.57 0.072 6
	"partly-cloudy-day": sky(`light`, `#d8e5ee`, `#050f15`, `#497a9e`), // page 0.915 0.019 237, ink 0.16 0.02 235, tile 0.56 0.077 242
	"partly-cloudy-dusk": sky(`dark`, `#211423`, `#f1e9e3`, `#94545d`), // page 0.215 0.035 323, ink 0.94 0.012 60, tile 0.522 0.085 12
	"partly-cloudy-night": sky(
		`dark`,
		`#0e0d0b`,
		`#f1e6dc`,
		`#775951`,
		`#f1e6dc`,
	), // page 0.16 0.004 70, ink 0.93 0.018 65, tile 0.493 0.042 36
	// Overcast: nearly grey, with only a trace of the hour's hue.
	"cloudy-dawn": sky(`light`, `#e1d5dd`, `#110b0f`, `#876e7d`), // page 0.884 0.018 335, ink 0.16 0.012 340, tile 0.567 0.039 342
	"cloudy-day": sky(`light`, `#d6dee3`, `#090e11`, `#677781`), // page 0.896 0.011 233, ink 0.16 0.01 240, tile 0.56 0.025 236
	"cloudy-dusk": sky(`dark`, `#1c1925`, `#f0eae5`, `#696670`), // page 0.222 0.024 297, ink 0.94 0.01 60, tile 0.515 0.017 300
	"cloudy-night": sky(`dark`, `#110f0e`, `#eee7dd`, `#676059`, `#eee7dd`), // page 0.17 0.004 70, ink 0.93 0.015 75, tile 0.493 0.014 66
	// Rain: violet dawn, a blue-grey day and deep slate at dusk, and a wet grey night.
	"rain-dawn": sky(`light`, `#ced2e3`, `#050c10`, `#6a7395`), // page 0.865 0.024 276, ink 0.15 0.015 228, tile 0.562 0.054 273
	"rain-day": sky(`light`, `#cbdfe6`, `#050d10`, `#537a8e`), // page 0.89 0.023 221, ink 0.15 0.015 225, tile 0.557 0.053 231
	"rain-dusk": sky(`dark`, `#0b1523`, `#f0eae4`, `#51648a`), // page 0.195 0.032 256, ink 0.94 0.01 70, tile 0.503 0.066 264
	"rain-night": sky(`dark`, `#0c0b09`, `#ede7db`, `#6a5d51`, `#ede7db`), // page 0.15 0.004 70, ink 0.93 0.018 85, tile 0.488 0.025 65
	// Snow: the brightest days, lilac at dawn, and warm grey nights the snow keeps from going black.
	"snow-dawn": sky(`light`, `#e8e1f2`, `#0e0c13`, `#7c6f94`), // page 0.92 0.024 305, ink 0.16 0.015 300, tile 0.567 0.058 300
	"snow-day": sky(`light`, `#e0e7ec`, `#070f12`, `#55798f`), // page 0.924 0.01 235, ink 0.16 0.015 230, tile 0.557 0.053 236
	"snow-dusk": sky(`dark`, `#191a31`, `#f0eae4`, `#636592`), // page 0.23 0.043 279, ink 0.94 0.01 70, tile 0.522 0.072 282
	"snow-night": sky(`dark`, `#151312`, `#f2eee6`, `#6a6257`, `#f2eee6`), // page 0.19 0.004 70, ink 0.95 0.012 85, tile 0.5 0.019 75
} as const satisfies Record<SkyPaletteName, Palette>

/** The palette for a condition at a part of the day. */
export function skyPalette(
	condition: SkyCondition,
	daypart: Daypart,
): SkyPaletteName {
	return `${condition}-${daypart}`
}

/** Light or dark: what the person asked their system for. */
export type Scheme = `light` | `dark`

/** One day's sunrise and sunset, in milliseconds since the epoch. */
export type SunDay = { sunrise: number; sunset: number }

/** The sky of nowhere in particular: what a page shows before it knows. */
export const UNKNOWN_SKY: SkyCondition = `cloudy`

/** How long the light lingers in the sky's palette past sunset or sunrise. */
export const AFTERGLOW_MS = 60 * 60 * 1000

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * The day whose sunrise last came before `now`, carried forward a whole
 * number of days when the times are out of date. `null` before the first
 * sunrise known, or with none known at all.
 */
function sunDayAt(now: number, days: readonly SunDay[]): SunDay | null {
	let latest: SunDay | null = null
	for (const day of days) {
		if (
			day.sunrise <= now &&
			(latest === null || day.sunrise > latest.sunrise)
		) {
			latest = day
		}
	}
	if (latest === null) return null
	const behind = Math.floor((now - latest.sunrise) / DAY_MS) * DAY_MS
	return { sunrise: latest.sunrise + behind, sunset: latest.sunset + behind }
}

/**
 * Whether the sun is down at `now`, or `null` with no sunrise or sunset to
 * go by.
 */
export function isDarkAt(
	now: number,
	days: readonly SunDay[] | null,
): boolean | null {
	if (days === null || days.length === 0) return null
	const day = sunDayAt(now, days)
	return day === null || now >= day.sunset
}

/**
 * The part of the day to paint at `now`. The person's scheme always wins, and
 * the sun only chooses between its two palettes:
 *
 * - Dark asks for dusk while the sun is up and for an hour after it sets,
 *   then night until sunrise.
 * - Light asks for dawn from sunset until an hour after sunrise, then day.
 *
 * With no sun times, dark is night and light is day.
 */
export function skyDaypart(
	scheme: Scheme,
	now: number,
	days: readonly SunDay[] | null,
): Daypart {
	const dark = scheme === `dark`
	if (days === null || days.length === 0) return dark ? `night` : `day`
	const day = sunDayAt(now, days)
	if (day === null) return dark ? `night` : `dawn`
	if (now < day.sunset) {
		if (dark) return `dusk`
		return now < day.sunrise + AFTERGLOW_MS ? `dawn` : `day`
	}
	if (dark) return now < day.sunset + AFTERGLOW_MS ? `dusk` : `night`
	return `dawn`
}

/** The condition for a WMO weather code, as Open-Meteo reports it. */
export function skyConditionOf(weatherCode: number): SkyCondition {
	if ((weatherCode >= 51 && weatherCode <= 67) || weatherCode >= 80) {
		if (weatherCode === 85 || weatherCode === 86) return `snow`
		return `rain`
	}
	if (weatherCode >= 71 && weatherCode <= 77) return `snow`
	if (weatherCode <= 1) return `clear`
	if (weatherCode === 2) return `partly-cloudy`
	return `cloudy`
}
