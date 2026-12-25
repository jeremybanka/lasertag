import { castByTable, tableOf } from "./cast.ts"
import { skyPalette } from "./sky.ts"
import type { Daypart, SkyCondition } from "./sky.ts"
import type { SkyScene } from "./sky-shader.ts"
import { STILLS } from "./stills.ts"
import type { Hold } from "./weather/hold.ts"
import { holdPixels, presence } from "./weather/hold.ts"

/**
 * The sky for low power: pictures of the weather, rendered ahead, and drawn by
 * the browser alone. Nothing here starts a GPU renderer, and nothing is drawn
 * unless a skylight has moved over the sky.
 *
 * There are two layers, as there are when it moves. The sky is far away and
 * stays where it is on the screen. What is on the glass, water that has
 * gathered or frost, belongs to the surface, and goes where it goes.
 */

/** The side of a square of glass, in CSS pixels. `skybox/stills.ts` has it too. */
const GLASS = 900

/** Each sky is kept in three shapes, so that no screen crops away its light. */
type Shape = "wide" | "square" | "tall"
export type Screen = { width: number; height: number }

function shapeOf({ width, height }: Screen): Shape {
	const ratio = width / height
	return ratio > Math.SQRT2 ? "wide" : ratio < Math.SQRT1_2 ? "tall" : "square"
}

type Rgb = readonly [number, number, number]

/**
 * What light on the glass is, at each hour: `skylight` in `weather/sky.ts`.
 * Ice is whiter than water, which only sends on what is behind it.
 */
const LIGHT: Record<Daypart, Rgb> = {
	dawn: [1, 0.89, 0.83],
	day: [0.93, 0.975, 1],
	dusk: [1, 0.68, 0.575],
	night: [0.82, 0.752, 0.692],
}
const ICE: Record<Daypart, { light: Rgb; shade: Rgb; strength: number }> = {
	dawn: { light: [1, 0.95, 0.94], shade: [0.14, 0.15, 0.2], strength: 0.62 },
	day: { light: [0.96, 0.985, 1], shade: [0.1, 0.14, 0.18], strength: 0.62 },
	dusk: {
		light: [0.99, 0.84, 0.82],
		shade: [0.075, 0.075, 0.14],
		strength: 0.42,
	},
	night: {
		light: [0.82, 0.752, 0.692],
		shade: [0.012, 0.009, 0.007],
		strength: 0.34,
	},
}
/**
 * Around the far side of a drop, where no light comes through: `shaded` in
 * `weather/weather.ts`, a deep tone of each rainy sky.
 */
const SHADE: Record<Daypart, Rgb> = {
	dawn: [0.146, 0.149, 0.211],
	day: [0.101, 0.138, 0.166],
	dusk: [0.128, 0.062, 0.142],
	night: [0.012, 0.009, 0.007],
}
/**
 * Behind light ink a sky is as light as it may be, and ice cannot be lighter.
 * There the clear glass is this much deeper, for the ice to stand out from.
 */
const DEEPER = 0.34

/** The middle grey that clear glass is kept as, and how far from it is noise. */
const CLEAR = 128
const NOISE = 2

/** Turns a picture of light and shade into those colors, as thin as it says. */
function tint(
	pixels: Uint8ClampedArray,
	{ condition, daypart }: SkyScene,
	hold: Hold | null,
) {
	const icy = condition === "snow"
	const light = icy ? ICE[daypart].light : LIGHT[daypart]
	const strength = icy ? ICE[daypart].strength : 1
	const shade = icy ? ICE[daypart].shade : SHADE[daypart]
	const deeper = icy && hold?.light ? DEEPER * hold.amount : 0
	// Each step of light and of shade there is, as a color and how it covers.
	const steps = Array.from({ length: 256 }, (_, value) => {
		const from = value - CLEAR
		const color = from > 0 ? light : shade
		const share = (Math.max(0, Math.abs(from) - NOISE) / 126) * strength
		const cover = presence(color, hold, Math.min(1, share))
		const under = (1 - cover) * deeper
		const whole = cover + under
		return [
			...[0, 1, 2].map((i) =>
				whole ? (255 * (color[i]! * cover + shade[i]! * under)) / whole : 0,
			),
			255 * whole,
		]
	})
	for (let at = 0; at < pixels.length; at += 4)
		for (const [channel, value] of steps[pixels[at + 1]!]!.entries())
			pixels[at + channel] = value
}

/** Lets the page have a turn, so that no frame waits on a whole picture. */
const rest = (): Promise<void> => new Promise((done) => setTimeout(done))
/** As many bytes of a picture as are worked out at a time. */
const SLICE = 2 ** 20

/** A picture from the set, changed pixel by pixel, ready to draw from. */
async function develop(
	name: keyof typeof STILLS,
	hold: Hold | null,
	first?: (pixels: Uint8ClampedArray) => void,
): Promise<ImageBitmap> {
	const image = new Image()
	image.src = (await STILLS[name]()).default
	await image.decode()
	if (!hold && !first) return createImageBitmap(image)
	const { naturalWidth: width, naturalHeight: height } = image
	const context = new OffscreenCanvas(width, height).getContext("2d", {
		willReadFrequently: true,
	})
	if (!context) throw new Error("No canvas to read a sky on.")
	context.drawImage(image, 0, 0)
	const pixels = context.getImageData(0, 0, width, height)
	const table = hold && tableOf((colors) => holdPixels(colors, hold))
	for (let at = 0; at < pixels.data.length; at += SLICE) {
		const slice = pixels.data.subarray(at, at + SLICE)
		first?.(slice)
		if (table) castByTable(slice, table)
		await rest()
	}
	return createImageBitmap(pixels)
}

/** The few pictures last asked for. What was dropped is fetched again. */
const KEPT = 12
const kept = new Map<string, Promise<ImageBitmap>>()

function ask(
	name: keyof typeof STILLS,
	key: string,
	make: () => Promise<ImageBitmap>,
): Promise<ImageBitmap> {
	const id = `${name} ${key}`
	const made = kept.get(id) ?? make()
	kept.delete(id)
	kept.set(id, made)
	made.catch(() => kept.delete(id))
	for (const old of kept.keys()) {
		if (kept.size <= KEPT) break
		kept.delete(old)
	}
	return made
}

const glazed = (
	condition: SkyCondition,
): condition is Extract<SkyCondition, "rain" | "snow"> =>
	condition === "rain" || condition === "snow"

/** What is on the glass in this weather, held to where ink reads over it. */
export function stillGlass(
	scene: SkyScene,
	hold: Hold | null,
): Promise<ImageBitmap | null> {
	const { condition, daypart } = scene
	if (!glazed(condition)) return Promise.resolve(null)
	const name = `${condition}-glass` as const
	return ask(name, daypart + JSON.stringify(hold), () =>
		develop(name, hold, (pixels) => tint(pixels, scene, hold)),
	)
}

export type StillView = { sky: ImageBitmap; glass: ImageBitmap | null }

/** What a skylight shows of a sky, on a screen of this shape. */
export async function stillView(
	scene: SkyScene,
	hold: Hold | null,
	screen: Screen,
): Promise<StillView> {
	const name =
		`${skyPalette(scene.condition, scene.daypart)}-${shapeOf(screen)}` as const
	const [sky, glass] = await Promise.all([
		ask(name, JSON.stringify(hold), () => develop(name, hold)),
		stillGlass(scene, hold),
	])
	return { sky, glass }
}

/** What a view is asked for by: the same, for the same picture. */
export const stillKey = (
	{ condition, daypart }: SkyScene,
	screen: Screen,
): string => `${skyPalette(condition, daypart)}-${shapeOf(screen)}`

/**
 * The sky reaches a little past the screen, for a surface that is scrolled on
 * before it can be drawn again.
 */
const SPARE = 1.08

type Place = { left: number; top: number; width: number; height: number }

/** Draws the part of the sky that is behind `place`, to fill the canvas. */
export function drawStillSky(
	context: CanvasRenderingContext2D,
	sky: ImageBitmap,
	screen: Screen,
	{ left, top, width, height }: Place,
): void {
	const scale =
		SPARE * Math.max(screen.width / sky.width, screen.height / sky.height)
	context.drawImage(
		sky,
		(left - (screen.width - sky.width * scale) / 2) / scale,
		(top - (screen.height - sky.height * scale) / 2) / scale,
		width / scale,
		height / scale,
		0,
		0,
		context.canvas.width,
		context.canvas.height,
	)
}

/**
 * Lays the glass over a canvas, `density` pixels to a CSS pixel. `seat` is
 * where on the endless pane this surface was cut from, and it keeps it.
 */
export function drawStillGlass(
	context: CanvasRenderingContext2D,
	glass: ImageBitmap,
	seat: readonly [x: number, y: number],
	density: number,
): void {
	const pattern = context.createPattern(glass, "repeat")
	if (!pattern) return
	const scale = (GLASS / glass.width) * density
	pattern.setTransform(
		new DOMMatrix([
			scale,
			0,
			0,
			scale,
			-(seat[0] % GLASS) * density,
			-(seat[1] % GLASS) * density,
		]),
	)
	context.fillStyle = pattern
	context.fillRect(0, 0, context.canvas.width, context.canvas.height)
}
