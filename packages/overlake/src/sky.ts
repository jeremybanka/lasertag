import type { Palette } from "./palettes.ts"

/**
 * Sky palettes: one for each weather condition at each part of the day, so
 * the screen takes on the light outside. Each is a fixed palette like the
 * others, set with `data-palette="rain-dusk"`, and `skyPalette` names the
 * right one.
 *
 * The page carries the sky only as a cast: near white by day, near black by
 * night, and never more than a little color. The tiles carry the rest, at a
 * lightness that keeps white text on them at 4.5 to 1. Dawn and day are
 * light; dusk and night are dark.
 *
 * The four colors were laid out in Oklch, recorded beside each palette, and
 * converted to sRGB.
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
): Palette {
	return {
		scheme,
		page,
		ink,
		tile,
		onTile: `#ffffff`,
		source: `overlake's sky`,
	}
}

export const SKIES = {
	// A clear sky: apricot at dawn, open blue by day, ember under violet at dusk.
	"clear-dawn": sky(`light`, `#f9e9e2`, `#100704`, `#b05646`), // page 0.945 0.02 45, tile 0.56 0.12 32
	"clear-day": sky(`light`, `#edf7fd`, `#030a10`, `#0574b7`), // page 0.97 0.014 235, tile 0.54 0.14 245
	"clear-dusk": sky(`dark`, `#1d1327`, `#f3f0f6`, `#c1552c`), // page 0.21 0.04 305, tile 0.58 0.15 40
	"clear-night": sky(`dark`, `#060b18`, `#eff2f7`, `#3b4f8a`), // page 0.15 0.03 265, tile 0.44 0.1 268
	// Some cloud: the clear sky's hues with less of their color.
	"partly-cloudy-dawn": sky(`light`, `#ecdedb`, `#100605`, `#94585f`), // page 0.91 0.016 30, tile 0.53 0.08 12
	"partly-cloudy-day": sky(`light`, `#e8f0f4`, `#020b10`, `#317ca8`), // page 0.95 0.01 230, tile 0.56 0.1 238
	"partly-cloudy-dusk": sky(`dark`, `#1f1725`, `#f3f0f6`, `#974e66`), // page 0.22 0.03 310, tile 0.52 0.1 0
	"partly-cloudy-night": sky(`dark`, `#091019`, `#eef2f7`, `#344e73`), // page 0.17 0.022 258, tile 0.42 0.07 258
	// Overcast: nearly grey, with only a trace of the hour's hue.
	"cloudy-dawn": sky(`light`, `#dad1d7`, `#0f060c`, `#786576`), // page 0.87 0.012 340, tile 0.53 0.035 330
	"cloudy-day": sky(`light`, `#dbdee1`, `#030a11`, `#58656f`), // page 0.9 0.005 240, tile 0.5 0.022 240
	"cloudy-dusk": sky(`dark`, `#1e1b23`, `#f2f1f6`, `#585264`), // page 0.23 0.016 300, tile 0.45 0.03 300
	"cloudy-night": sky(`dark`, `#101215`, `#eff2f7`, `#3e434a`), // page 0.18 0.008 260, tile 0.38 0.014 260
	// Rain: dimmer days, and the green-grey of wet slate.
	"rain-dawn": sky(`light`, `#c7d3d7`, `#020b0e`, `#456a75`), // page 0.86 0.014 215, tile 0.5 0.045 220
	"rain-day": sky(`light`, `#ccd7d8`, `#010b0e`, `#366671`), // page 0.87 0.012 210, tile 0.48 0.055 215
	"rain-dusk": sky(`dark`, `#0d1721`, `#eef2f7`, `#3f5885`), // page 0.2 0.025 250, tile 0.46 0.08 262
	"rain-night": sky(`dark`, `#030d11`, `#ecf3f6`, `#254e5a`), // page 0.15 0.02 225, tile 0.4 0.05 220
	// Snow: the brightest days, lilac at dawn, and nights the snow keeps from going black.
	"snow-dawn": sky(`light`, `#f0edf7`, `#0a0710`, `#6e6895`), // page 0.95 0.014 300, tile 0.54 0.07 290
	"snow-day": sky(`light`, `#f5f9fc`, `#020b10`, `#457d95`), // page 0.98 0.006 230, tile 0.56 0.07 228
	"snow-dusk": sky(`dark`, `#20253a`, `#f0f2f7`, `#606aa3`), // page 0.27 0.04 272, tile 0.54 0.09 276
	"snow-night": sky(`dark`, `#141b24`, `#eef2f7`, `#455b6d`), // page 0.22 0.02 250, tile 0.46 0.04 245
	// Smog and haze: the light turned warm and brown, and nights lit by sodium.
	"smog-dawn": sky(`light`, `#e6d4c3`, `#0f0703`, `#996845`), // page 0.88 0.03 65, tile 0.56 0.08 55
	"smog-day": sky(`light`, `#e4decc`, `#0c0902`, `#796640`), // page 0.9 0.025 90, tile 0.52 0.06 85
	"smog-dusk": sky(`dark`, `#271a12`, `#f7f0ed`, `#a65a3b`), // page 0.23 0.025 50, tile 0.55 0.11 42
	"smog-night": sky(`dark`, `#150e06`, `#f6f1ec`, `#6a4b2f`), // page 0.17 0.02 65, tile 0.44 0.06 62
} as const satisfies Record<SkyPaletteName, Palette>

/** The palette for a condition at a part of the day. */
export function skyPalette(
	condition: SkyCondition,
	daypart: Daypart,
): SkyPaletteName {
	return `${condition}-${daypart}`
}

/** How long dawn and dusk last on each side of sunrise and sunset. */
export const TWILIGHT_MS = 45 * 60 * 1000

/**
 * The part of the day `now` falls in, given that day's sunrise and sunset.
 * Dawn and dusk are the `twilight` on either side of them; the hours between
 * are day, and the rest are night.
 */
export function daypartAt(
	now: Date,
	sun: { sunrise: Date; sunset: Date },
	twilight = TWILIGHT_MS,
): Daypart {
	const time = now.getTime()
	const sunrise = sun.sunrise.getTime()
	const sunset = sun.sunset.getTime()
	if (Math.abs(time - sunrise) < twilight) return `dawn`
	if (Math.abs(time - sunset) < twilight) return `dusk`
	if (time > sunrise && time < sunset) return `day`
	return `night`
}
