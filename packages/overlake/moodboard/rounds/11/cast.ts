/* The grade as it was when this round was judged. Pictures have their own since. */
import type { Lab } from "../../../scripts/color.ts"
import {
	fromLab,
	inGamut,
	parseHex,
	toHex,
	toLab,
} from "../../../scripts/color.ts"
import type { Palette } from "../../../src/palettes.ts"
import type { Daypart, SkyCondition } from "../../../src/sky.ts"
import { SKIES, skyPalette } from "../../../src/sky.ts"

/**
 * A color grade: what an atmosphere does to any color brought into it.
 *
 * A color that is cast keeps its hue, so red is still red and the twelve
 * hues of the colorclock stay in their order. What changes is how much of
 * its color it may keep, which depends on its hue, and where it sits between
 * the darkest and the lightest things in that light.
 */
export type Grade = {
	/** The hues let saturate here, in degrees of Oklch, and how fully. */
	keys: readonly { hue: number; weight: number }[]
	/** The share of its chroma a color in a key hue keeps. */
	gain: number
	/** The share a color in any other hue keeps. */
	floor: number
	/** The darkest thing here and the lightest: black and white land on them. */
	dark: Lab
	light: Lab
	/** Above 1 the middle tones sit lower, as they do after sunset. */
	gamma: number
	/**
	 * There is no blue at night. A warm grade takes the blue out of a color,
	 * and lets it keep the red that was in it: a pink is a red there, and a
	 * blue, with no red in it, goes to the grey of that night.
	 */
	warm: boolean
}

/** Within this many degrees of a key hue, a color keeps all the gain. */
const FULL = 15
/** Past this many degrees from every key hue, it is down to the floor. */
const NONE = 75

const clamp = (value: number): number => Math.min(1, Math.max(0, value))
const chroma = ([, a, b]: Lab): number => Math.hypot(a, b)
const hue = ([, a, b]: Lab): number =>
	((Math.atan2(b, a) * 180) / Math.PI + 360) % 360
const apart = (a: number, b: number): number =>
	Math.abs(((a - b + 540) % 360) - 180)

/** How much color each weather lets through at all. */
const OPEN: Record<SkyCondition, number> = {
	clear: 1,
	"partly-cloudy": 0.9,
	cloudy: 0.7,
	rain: 0.8,
	snow: 0.85,
}

/**
 * What each part of the day does: how much of that it keeps, how much of it
 * the hues outside its own are let have, and how low the middle tones sit.
 * Daylight is the broadest, and night the narrowest and the dimmest.
 */
const HOURS: Record<
	Daypart,
	{ keeps: number; breadth: number; gamma: number }
> = {
	dawn: { keeps: 0.95, breadth: 0.5, gamma: 1 },
	day: { keeps: 1, breadth: 0.75, gamma: 1 },
	dusk: { keeps: 1, breadth: 0.5, gamma: 1.12 },
	night: { keeps: 0.85, breadth: 0.25, gamma: 1.2 },
}

/**
 * The brightest atmospheres are told one by one. Under a clear sky by day
 * every hue keeps all of its color, and dawn and a few clouds take only a
 * little from it.
 */
const BRIGHT: Partial<
	Record<`${SkyCondition}-${Daypart}`, { gain: number; floor: number }>
> = {
	"clear-day": { gain: 1, floor: 1 },
	"partly-cloudy-day": { gain: 0.97, floor: 0.94 },
	"clear-dawn": { gain: 0.96, floor: 0.92 },
	"partly-cloudy-dawn": { gain: 0.94, floor: 0.88 },
}

/** The red a night is lit with, between a pink and an ember. */
const NIGHT_RED = 15

/**
 * The grade of an atmosphere. Its own colors say which hues saturate: its
 * tiles' hue most, and its page's as far as the page has one, so a grey
 * night page adds nothing. The weather and the hour say how much.
 */
export function gradeOf(condition: SkyCondition, daypart: Daypart): Grade {
	const palette: Palette = SKIES[skyPalette(condition, daypart)]
	const page = toLab(parseHex(palette.page))
	const ink = toLab(parseHex(palette.ink))
	const tile = toLab(parseHex(palette.tile))
	const light = palette.scheme === `light`
	const hour = HOURS[daypart]
	const { gain, floor } = BRIGHT[`${condition}-${daypart}`] ?? {
		gain: OPEN[condition] * hour.keeps,
		floor: OPEN[condition] * hour.keeps * hour.breadth,
	}
	return {
		keys: [
			{ hue: hue(tile), weight: 1 },
			{ hue: hue(page), weight: clamp(chroma(page) / 0.03) },
			// A night is lit red, whatever its weather has made of its tiles.
			...(daypart === `night` ? [{ hue: NIGHT_RED, weight: 1 }] : []),
		],
		gain,
		floor,
		dark: light ? ink : page,
		light: light ? page : ink,
		gamma: hour.gamma,
		warm: daypart === `night`,
	}
}

/** In a warm grade, a hue this many degrees clear of blue keeps its share. */
const CLEAR = 20

/**
 * The share of its chroma a color of this hue keeps: from the floor to the
 * gain, and in a warm grade down to nothing as the hue nears blue.
 */
export function allowance(grade: Grade, degrees: number): number {
	let most = 0
	for (const key of grade.keys) {
		const away = apart(degrees, key.hue)
		const near =
			away <= FULL
				? 1
				: away >= NONE
					? 0
					: 0.5 * (1 + Math.cos((Math.PI * (away - FULL)) / (NONE - FULL)))
		most = Math.max(most, near * key.weight)
	}
	return (
		(grade.floor + (grade.gain - grade.floor) * most) * clear(grade, degrees)
	)
}

/** A pink within this many degrees of red is one to a warm grade, and past
 * twice that it is a violet, which keeps nothing. */
const ROSY = 20

/** The red in a pink, as a direction: a hair warm, so rounding keeps it so. */
const ONLY_RED = [Math.cos(0.05), Math.sin(0.05)] as const

/**
 * How clear of blue a hue is in a warm grade, from 0 to 1. Else always 1.
 * It ends on the green side at blue itself. On the red side it goes on past
 * it, through the pinks, for the red that they have in them.
 */
function clear(grade: Grade, degrees: number): number {
	if (!grade.warm) return 1
	const past = (360 - degrees) % 360
	if (degrees <= 90 || past < 90) {
		return degrees <= 90 ? 1 : clamp((ROSY * 2 - past) / ROSY)
	}
	const turn = Math.PI / 180
	return clamp(Math.sin(degrees * turn) / Math.sin(CLEAR * turn))
}

/** A color with this much chroma or more keeps its hue exactly. */
const SURE = 0.08

/**
 * A color in Oklab, cast. Its lightness is placed between the grade's dark
 * and light, and a grey takes the tint those two have. A color keeps the
 * share of its own chroma that its hue is allowed, and of the tint only what
 * runs along its own hue, so that the tint cannot turn it into another.
 */
function castLab(lab: Lab, grade: Grade): Lab {
	const along = clamp(lab[0]) ** grade.gamma
	const mix = (index: 0 | 1 | 2): number =>
		grade.dark[index] + (grade.light[index] - grade.dark[index]) * along
	const own = chroma(lab)
	if (own < 1e-6) return [mix(0), mix(1), mix(2)]
	// A warm grade has no blue to show, so a pink there is only its red.
	const [x, y] =
		grade.warm && lab[1] > 0 && lab[2] < 0
			? ONLY_RED
			: [lab[1] / own, lab[2] / own]
	// A color that may keep none of its own is a grey, and takes the tint.
	const sure = clamp(own / SURE) * clear(grade, hue(lab))
	const faded = 1 - sure
	const alongHue = Math.max(mix(1) * x + mix(2) * y, 0) * (1 - faded)
	const kept = own * allowance(grade, hue(lab)) + alongHue
	return [mix(0), x * kept + mix(1) * faded, y * kept + mix(2) * faded]
}

/** A hex color, cast. Color the screen cannot show is given up evenly. */
export function cast(hex: string, grade: Grade): string {
	const [lightness, a, b] = castLab(toLab(parseHex(hex)), grade)
	let low = 0
	let high = 1
	if (inGamut(fromLab([lightness, a, b])))
		return toHex(fromLab([lightness, a, b]))
	for (let step = 0; step < 16; step++) {
		const middle = (low + high) / 2
		if (inGamut(fromLab([lightness, a * middle, b * middle]))) low = middle
		else high = middle
	}
	return toHex(fromLab([lightness, a * low, b * low]))
}

/**
 * How much color a signal has, as Oklch chroma: at least this, or a dull sky
 * would leave an error too faint to be told from the ink or from a warning;
 * and at most this, or a clear one would let it shout over the page.
 */
const SIGNAL = { least: 0.125, most: 0.165 } as const

/**
 * A color that says how something went, cast. It is in the light of its
 * atmosphere as every other color is, and is never lost in it nor louder than
 * it needs to be.
 */
export function castSignal(hex: string, grade: Grade): string {
	const [lightness, a, b] = toLab(parseHex(cast(hex, grade)))
	const now = Math.hypot(a, b)
	const held = Math.min(SIGNAL.most, Math.max(SIGNAL.least, now)) / now
	return toHex(fromLab([lightness, a * held, b * held]))
}

const DECODE = Float64Array.from({ length: 256 }, (_, byte) => {
	const value = byte / 255
	return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
})
const encode = (value: number): number => {
	const held = clamp(value)
	return Math.round(
		255 *
			(held <= 0.0031308 ? held * 12.92 : 1.055 * held ** (1 / 2.4) - 0.055),
	)
}

/** A picture's pixels, as a canvas gives them, cast in place. */
export function castPixels(
	pixels: Uint8ClampedArray | number[],
	grade: Grade,
): void {
	for (let at = 0; at < pixels.length; at += 4) {
		const [r, g, b] = fromLab(
			castLab(
				toLab([
					DECODE[pixels[at] as number] as number,
					DECODE[pixels[at + 1] as number] as number,
					DECODE[pixels[at + 2] as number] as number,
				]),
				grade,
			),
		)
		pixels[at] = encode(r)
		pixels[at + 1] = encode(g)
		pixels[at + 2] = encode(b)
	}
}

/** The hue of a hex color, in degrees of Oklch. */
export function hueOf(hex: string): number {
	return hue(toLab(parseHex(hex)))
}

/** How much color a hex color has, as Oklch chroma. */
export function chromaIn(hex: string): number {
	return chroma(toLab(parseHex(hex)))
}
