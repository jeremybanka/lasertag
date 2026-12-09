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
 * - No blue at night: night is warm, down to its white, which is why a
 *   clear night is the red of an observatory rather than navy.
 * - No white backgrounds: the lightest page is short of white, and so is
 *   everything drawn on it.
 *
 * Each sky is written as intent, in Oklch: the page, the ink, and the hue
 * and chroma of the tiles. Their lightness is solved for: by day the
 * lightest tile that white text and the page both allow, by night the
 * middle of that window, each with a margin. The values beside each
 * palette are those inputs.
 */
export const SKY_CONDITIONS = [
	`clear`,
	`partly-cloudy`,
	`cloudy`,
	`rain`,
	`snow`,
	`smog`,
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
	"clear-dawn": sky(`light`, `#ecd6ca`, `#140b06`, `#b45c46`), // page 0.89 0.03 50, ink 0.16 0.02 50, tile 0.575 0.12 35
	"clear-day": sky(`light`, `#d5e4ed`, `#060e15`, `#037ac0`), // page 0.91 0.02 235, ink 0.16 0.02 240, tile 0.56 0.14 245
	"clear-dusk": sky(`dark`, `#1c1023`, `#f1e9e3`, `#b64b20`), // page 0.2 0.04 310, ink 0.94 0.012 60, tile 0.547 0.15 40
	"clear-night": sky(`dark`, `#130807`, `#f2e5db`, `#925046`, `#f2e5db`), // page 0.15 0.02 30, ink 0.93 0.02 60, tile 0.507 0.09 30
	// Some cloud: the clear sky's hues with less of their color.
	"partly-cloudy-dawn": sky(`light`, `#e4d3d0`, `#150a08`, `#a26469`), // page 0.88 0.02 30, ink 0.16 0.02 30, tile 0.572 0.08 15
	"partly-cloudy-day": sky(`light`, `#d6e0e4`, `#050f15`, `#307ba7`), // page 0.9 0.012 230, ink 0.16 0.02 235, tile 0.557 0.1 238
	"partly-cloudy-dusk": sky(`dark`, `#1e1421`, `#f1e9e3`, `#a2576a`), // page 0.21 0.03 320, ink 0.94 0.012 60, tile 0.55 0.1 5
	"partly-cloudy-night": sky(
		`dark`,
		`#120c09`,
		`#f1e6dc`,
		`#7e5b4f`,
		`#f1e6dc`,
	), // page 0.16 0.012 45, ink 0.93 0.018 65, tile 0.505 0.05 40
	// Overcast: nearly grey, with only a trace of the hour's hue.
	"cloudy-dawn": sky(`light`, `#d7ced3`, `#110b0f`, `#816d7e`), // page 0.86 0.012 340, ink 0.16 0.012 340, tile 0.56 0.035 330
	"cloudy-day": sky(`light`, `#d4d8db`, `#090e11`, `#6a7781`), // page 0.88 0.006 240, ink 0.16 0.01 240, tile 0.562 0.022 240
	"cloudy-dusk": sky(`dark`, `#1c1921`, `#f0eae5`, `#726c7f`), // page 0.22 0.016 300, ink 0.94 0.01 60, tile 0.542 0.03 300
	"cloudy-night": sky(`dark`, `#110f0d`, `#eee7dd`, `#69645d`, `#eee7dd`), // page 0.17 0.006 70, ink 0.93 0.015 75, tile 0.505 0.012 70
	// Rain: dimmer days, wet slate, and wet olive by night.
	"rain-dawn": sky(`light`, `#c4d0d3`, `#050d0f`, `#537783`), // page 0.85 0.014 215, ink 0.15 0.015 215, tile 0.547 0.045 220
	"rain-day": sky(`light`, `#ccd7d8`, `#040d0f`, `#4c7c88`), // page 0.87 0.012 210, ink 0.15 0.015 210, tile 0.557 0.055 215
	"rain-dusk": sky(`dark`, `#0b151f`, `#f0eae4`, `#536c9b`), // page 0.19 0.025 250, ink 0.94 0.01 70, tile 0.532 0.08 262
	"rain-night": sky(`dark`, `#0a0c07`, `#ebe8db`, `#5b674f`, `#ebe8db`), // page 0.15 0.012 125, ink 0.93 0.018 95, tile 0.498 0.04 130
	// Snow: the brightest days, lilac at dawn, and warm grey nights the snow keeps from going black.
	"snow-dawn": sky(`light`, `#e2dfe9`, `#0e0c13`, `#76709d`), // page 0.91 0.014 300, ink 0.16 0.015 300, tile 0.567 0.07 290
	"snow-day": sky(`light`, `#e2e7e9`, `#070f12`, `#447c94`), // page 0.925 0.006 230, ink 0.16 0.015 230, tile 0.557 0.07 228
	"snow-dusk": sky(`dark`, `#191e32`, `#f0eae4`, `#636ca5`), // page 0.24 0.04 272, ink 0.94 0.01 70, tile 0.547 0.09 276
	"snow-night": sky(`dark`, `#151411`, `#f2eee6`, `#6c675c`, `#f2eee6`), // page 0.19 0.006 85, ink 0.95 0.012 85, tile 0.515 0.018 85
	// Smog and haze: the light turned warm and brown, and nights lit by sodium.
	"smog-dawn": sky(`light`, `#dfcdbd`, `#140b05`, `#9a6846`), // page 0.86 0.03 65, ink 0.16 0.02 60, tile 0.562 0.08 55
	"smog-day": sky(`light`, `#ded7c5`, `#110d04`, `#86734c`), // page 0.88 0.025 90, ink 0.16 0.02 85, tile 0.565 0.06 85
	"smog-dusk": sky(`dark`, `#22150e`, `#f3e9e1`, `#a5593a`), // page 0.21 0.025 50, ink 0.94 0.015 60, tile 0.547 0.11 42
	"smog-night": sky(`dark`, `#110905`, `#f2e5da`, `#8e5533`, `#f2e5da`), // page 0.15 0.018 55, ink 0.93 0.02 65, tile 0.507 0.09 50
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

/**
 * The condition for a WMO weather code, as Open-Meteo reports it, and the US
 * air quality index. Rain and snow wash out smog; otherwise air that is
 * unhealthy for sensitive groups (an index over 100) reads as smog.
 */
export function skyConditionOf(
	weatherCode: number,
	airQuality: number | null = null,
): SkyCondition {
	if ((weatherCode >= 51 && weatherCode <= 67) || weatherCode >= 80) {
		if (weatherCode === 85 || weatherCode === 86) return `snow`
		return `rain`
	}
	if (weatherCode >= 71 && weatherCode <= 77) return `snow`
	if (airQuality !== null && airQuality > 100) return `smog`
	if (weatherCode <= 1) return `clear`
	if (weatherCode === 2) return `partly-cloudy`
	return `cloudy`
}
