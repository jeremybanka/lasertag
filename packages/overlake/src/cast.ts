import type { Lab } from "./oklab.ts"
import { fromLab, parseHex, toLab } from "./oklab.ts"
import type { Palette } from "./palettes.ts"
import type { Daypart, SkyCondition } from "./sky.ts"
import { SKIES, skyPalette } from "./sky.ts"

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

/**
 * What a picture keeps under a dull sky, of a color in the sky's own hues and
 * then of any other. It is more than a flat color keeps, so that food and
 * faces stay cheerful there.
 */
const CHEERFUL: Partial<
	Record<`${SkyCondition}-${Daypart}`, { gain: number; floor: number }>
> = {
	"cloudy-dawn": { gain: 1, floor: 0.88 },
	"cloudy-day": { gain: 0.84, floor: 0.76 },
	"rain-dawn": { gain: 0.84, floor: 0.72 },
	"rain-day": { gain: 0.88, floor: 0.8 },
	"snow-dawn": { gain: 0.9, floor: 0.8 },
	"snow-day": { gain: 0.94, floor: 0.87 },
}

/** White in a picture by day: lighter than any page, and a little warm. */
const SUNLIT: Lab = [0.97, 0.001, 0.01]

/**
 * The grade of an atmosphere for a photograph. At dusk and by night it is the
 * atmosphere's own. At dawn a picture keeps more of its color, and its white
 * is the page's: for a person who prefers light, dawn is also the evening. By
 * day its white is brighter than the page too.
 */
export function pictureGradeOf(
	condition: SkyCondition,
	daypart: Daypart,
): Grade {
	return {
		...gradeOf(condition, daypart),
		...CHEERFUL[`${condition}-${daypart}`],
		...(daypart === `day` ? { light: SUNLIT } : {}),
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
export function castLab(lab: Lab, grade: Grade): Lab {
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

/**
 * Steps along each side of a table: red, green and blue in 15s, so that every
 * color in it is one a screen has.
 */
const SIDE = 18
const STEP = 15

/**
 * A grade worked out ahead, for 18 reds by 18 greens by 18 blues. To cast a
 * pixel by it is to mix the nearest eight, which is some nine times as fast as
 * to work it out, and nearly always within a shade or two.
 */
export function castTable(grade: Grade): Uint8ClampedArray {
	return tableOf((pixels) => castPixels(pixels, grade))
}

/** The same table, of any change to a color that does not depend on place. */
export function tableOf(
	change: (pixels: Uint8ClampedArray) => void,
): Uint8ClampedArray {
	const table = new Uint8ClampedArray(SIDE ** 3 * 4)
	let at = 0
	for (let b = 0; b < SIDE; b++) {
		for (let g = 0; g < SIDE; g++) {
			for (let r = 0; r < SIDE; r++) {
				table[at] = r * STEP
				table[at + 1] = g * STEP
				table[at + 2] = b * STEP
				at += 4
			}
		}
	}
	change(table)
	return table
}

/** A picture's pixels, cast in place by a table. */
export function castByTable(
	pixels: Uint8ClampedArray,
	table: Uint8ClampedArray,
): void {
	const [right, down, back] = [4, SIDE * 4, SIDE * SIDE * 4]
	const last = SIDE - 2
	for (let at = 0; at < pixels.length; at += 4) {
		const red = (pixels[at] as number) / STEP
		const green = (pixels[at + 1] as number) / STEP
		const blue = (pixels[at + 2] as number) / STEP
		const r = Math.min(red | 0, last)
		const g = Math.min(green | 0, last)
		const b = Math.min(blue | 0, last)
		const x = red - r
		const y = green - g
		const z = blue - b
		const near = r * right + g * down + b * back
		for (let channel = 0; channel < 3; channel++) {
			const from = near + channel
			const read = (offset: number): number => table[from + offset] as number
			const top = read(0) + (read(right) - read(0)) * x
			const low = read(down) + (read(down + right) - read(down)) * x
			const farTop = read(back) + (read(back + right) - read(back)) * x
			const farLow =
				read(back + down) + (read(back + down + right) - read(back + down)) * x
			const front = top + (low - top) * y
			pixels[at + channel] =
				front + (farTop + (farLow - farTop) * y - front) * z
		}
	}
}
