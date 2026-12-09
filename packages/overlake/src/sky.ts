import type { Palette } from "./palettes.ts"

/**
 * Sky palettes: one for each weather condition at each part of the day, so
 * the screen takes on the light outside. Each is a fixed palette like the
 * others, set with `data-palette="rain-dusk"`, and `skyPalette` names the
 * right one.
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
	// A clear sky: apricot at dawn, open blue by day, ember under violet at dusk, observatory red at night.
	"clear-dawn": sky(`light`, `#ecd6ca`, `#140b06`, `#9a695d`), // page 0.89 0.03 50, ink 0.16 0.02 50, tile 0.57 0.066 35
	"clear-day": sky(`light`, `#d5e4ed`, `#060e15`, `#4c799f`), // page 0.91 0.02 235, ink 0.16 0.02 240, tile 0.56 0.077 245
	"clear-dusk": sky(`dark`, `#1c1023`, `#f1e9e3`, `#8e5541`), // page 0.2 0.04 310, ink 0.94 0.012 60, tile 0.51 0.083 40
	"clear-night": sky(`dark`, `#0c0b09`, `#f2e5db`, `#7a5650`, `#f2e5db`), // page 0.15 0.004 70, ink 0.93 0.02 60, tile 0.49 0.05 30
	// Some cloud: the clear sky's hues with less of their color.
	"partly-cloudy-dawn": sky(`light`, `#e4d3d0`, `#150a08`, `#8f6c6e`), // page 0.88 0.02 30, ink 0.16 0.02 30, tile 0.567 0.044 15
	"partly-cloudy-day": sky(`light`, `#d6e0e4`, `#050f15`, `#557991`), // page 0.9 0.012 230, ink 0.16 0.02 235, tile 0.557 0.055 238
	"partly-cloudy-dusk": sky(`dark`, `#1e1421`, `#f1e9e3`, `#835a63`), // page 0.21 0.03 320, ink 0.94 0.012 60, tile 0.515 0.055 5
	"partly-cloudy-night": sky(
		`dark`,
		`#0e0d0b`,
		`#f1e6dc`,
		`#705c55`,
		`#f1e6dc`,
	), // page 0.16 0.004 70, ink 0.93 0.018 65, tile 0.493 0.028 40
	// Overcast: nearly grey, with only a trace of the hour's hue.
	"cloudy-dawn": sky(`light`, `#d7ced3`, `#110b0f`, `#7b7079`), // page 0.86 0.012 340, ink 0.16 0.012 340, tile 0.557 0.019 330
	"cloudy-day": sky(`light`, `#d4d8db`, `#090e11`, `#6f767c`), // page 0.88 0.006 240, ink 0.16 0.01 240, tile 0.562 0.012 240
	"cloudy-dusk": sky(`dark`, `#1c1921`, `#f0eae5`, `#696670`), // page 0.22 0.016 300, ink 0.94 0.01 60, tile 0.515 0.017 300
	"cloudy-night": sky(`dark`, `#110f0e`, `#eee7dd`, `#64605d`, `#eee7dd`), // page 0.17 0.004 70, ink 0.93 0.015 75, tile 0.493 0.007 70
	// Rain: dimmer days of cyan and blue-grey slate, and a wet grey night.
	"rain-dawn": sky(`light`, `#c5d0d5`, `#050c10`, `#61747e`), // page 0.85 0.014 228, ink 0.15 0.015 228, tile 0.547 0.028 232
	"rain-day": sky(`light`, `#ccd6da`, `#050d10`, `#617884`), // page 0.87 0.012 225, ink 0.15 0.015 225, tile 0.56 0.033 230
	"rain-dusk": sky(`dark`, `#0b151f`, `#f0eae4`, `#56647d`), // page 0.19 0.025 250, ink 0.94 0.01 70, tile 0.5 0.044 262
	"rain-night": sky(`dark`, `#0c0b09`, `#ede7db`, `#615f5b`, `#ede7db`), // page 0.15 0.004 70, ink 0.93 0.018 85, tile 0.485 0.007 80
	// Snow: the brightest days, lilac at dawn, and warm grey nights the snow keeps from going black.
	"snow-dawn": sky(`light`, `#e2dfe9`, `#0e0c13`, `#75728c`), // page 0.91 0.014 300, ink 0.16 0.015 300, tile 0.565 0.039 290
	"snow-day": sky(`light`, `#e2e7e9`, `#070f12`, `#5d7986`), // page 0.925 0.006 230, ink 0.16 0.015 230, tile 0.56 0.039 228
	"snow-dusk": sky(`dark`, `#191e32`, `#f0eae4`, `#636988`), // page 0.24 0.04 272, ink 0.94 0.01 70, tile 0.527 0.05 276
	"snow-night": sky(`dark`, `#151312`, `#f2eee6`, `#66635d`, `#f2eee6`), // page 0.19 0.004 70, ink 0.95 0.012 85, tile 0.5 0.01 85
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
