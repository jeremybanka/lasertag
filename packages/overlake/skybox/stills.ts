import type { Daypart, SkyCondition } from "../src/sky.ts"
import { DAYPARTS, SKY_CONDITIONS, skyPalette } from "../src/sky.ts"
import { paint } from "../src/weather/paint.ts"
import { beadData, MARGIN, restingBeads } from "./beads.ts"
import { frostLight } from "./frost.ts"

/**
 * Renders every sky as pictures that hold still, for low power, and gives them
 * to the server this page came from, which keeps them in `src/stills`.
 *
 * They come from the renderer of the moving sky, so if that changes, run it
 * again: `pnpm stills`, then open the page it names.
 */

/** Each sky is drawn for three shapes of screen, in CSS pixels. */
const SHAPES = {
	wide: [1600, 800],
	square: [1000, 1000],
	tall: [500, 1000],
} as const

/** The side of a square of glass, in CSS pixels. `src/still-sky.ts` has it too. */
const GLASS = 900

const only = new URLSearchParams(location.search).get("only")
const state = document.querySelector("#state")!
let bytes = 0

async function keep(
	name: string,
	from: HTMLCanvasElement,
	[x, y, w, h]: readonly [number, number, number, number],
	[width, height]: readonly [number, number],
	quality: number,
) {
	const picture = document.createElement("canvas")
	picture.width = width
	picture.height = height
	const context = picture.getContext("2d")!
	context.imageSmoothingQuality = "high"
	context.drawImage(from, x, y, w, h, 0, 0, width, height)
	const blob = await new Promise<Blob>((resolve) =>
		picture.toBlob((made) => resolve(made!), "image/webp", quality),
	)
	const answer = await fetch(`/save/${name}.webp`, {
		method: "POST",
		body: blob,
	})
	if (!answer.ok) throw new Error(`${name} was not saved`)
	bytes += blob.size
	const shown = new Image()
	shown.src = URL.createObjectURL(blob)
	shown.title = `${name} ${Math.round(blob.size / 1000)} kB`
	document.body.append(shown)
	state.textContent = `${name}, ${Math.round(bytes / 1000)} kB so far`
}

function stage(width: number, height: number, density: number) {
	const canvas = document.createElement("canvas")
	canvas.style.width = `${width}px`
	canvas.style.height = `${height}px`
	document.body.append(canvas)
	const painter = paint(canvas, {
		preserve: true,
		density,
		calm: { beads: beadData(restingBeads()) },
	})
	if (!painter) throw new Error("Stills need WebGL 2 to be rendered.")
	return {
		canvas,
		painter,
		strike() {
			painter.stop()
			canvas
				.getContext("webgl2")
				?.getExtension("WEBGL_lose_context")
				?.loseContext()
			canvas.remove()
		},
	}
}

/** Stars are points, and are lost in a picture as small as cloud can be. */
const starry = (condition: SkyCondition, daypart: Daypart) =>
	daypart === "night" &&
	(condition === "clear" || condition === "partly-cloudy")

for (const [shape, [width, height]] of Object.entries(SHAPES)) {
	const { canvas, painter, strike } = stage(width, height, 2)
	for (const condition of SKY_CONDITIONS) {
		for (const daypart of DAYPARTS) {
			const name = `${skyPalette(condition, daypart)}-${shape}`
			if (only && !name.includes(only)) continue
			painter.draw({ condition, daypart }, 0)
			painter.map(null, "sky")
			const scale = starry(condition, daypart) ? 1.25 : 0.8
			await keep(
				name,
				canvas,
				[0, 0, canvas.width, canvas.height],
				[width * scale, height * scale],
				starry(condition, daypart) ? 0.8 : 0.9,
			)
		}
	}
	strike()
}

/**
 * Glass is kept as light and shade on a middle grey, and takes its colors from
 * the hour when it is shown, so that one picture serves them all.
 */
function onGrey(side: number): CanvasRenderingContext2D {
	const sheet = document.createElement("canvas")
	sheet.width = side
	sheet.height = side
	const context = sheet.getContext("2d")!
	context.fillStyle = "#808080"
	context.fillRect(0, 0, side, side)
	return context
}

if (!only || "rain-glass".includes(only)) {
	const side = GLASS * (1 + 2 * MARGIN)
	const { canvas, painter, strike } = stage(side, side, 2)
	painter.draw({ condition: "rain", daypart: "day" }, 0)
	painter.map(null, "glass")
	const sheet = onGrey(GLASS * 2)
	const inset = (canvas.width - GLASS * 2) / 2
	sheet.filter = "grayscale(1)"
	sheet.drawImage(canvas, -inset, -inset)
	await keep(
		"rain-glass",
		sheet.canvas,
		[0, 0, GLASS * 2, GLASS * 2],
		[GLASS, GLASS],
		0.8,
	)
	strike()
}
if (!only || "snow-glass".includes(only)) {
	const side = GLASS * 2
	const sharp = onGrey(side)
	const pixels = sharp.getImageData(0, 0, side, side)
	for (const [i, light] of frostLight(side).entries()) {
		const value = 128 + 127 * Math.min(1, light)
		pixels.data.set([value, value, value, 255], i * 4)
	}
	sharp.putImageData(pixels, 0, 0)
	// Out of focus, as the water is, though not so far: it has less to lose.
	const sheet = onGrey(side)
	sheet.filter = "blur(2px)"
	for (const x of [-side, 0, side])
		for (const y of [-side, 0, side]) sheet.drawImage(sharp.canvas, x, y)
	await keep(
		"snow-glass",
		sheet.canvas,
		[0, 0, side, side],
		[GLASS, GLASS],
		0.8,
	)
}
state.textContent = `done, ${Math.round(bytes / 1000)} kB`
