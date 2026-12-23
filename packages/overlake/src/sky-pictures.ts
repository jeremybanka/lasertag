import { castByTable, castTable, pictureGradeOf } from "./cast.ts"
import { skyPalette } from "./sky.ts"
import type { SkyScene } from "./sky-shader.ts"
import { skySceneAt } from "./weather/location.ts"

/**
 * Pictures, cast in the sky they are under. An image keeps its own address,
 * and the cast is painted on a canvas over it. One that cannot be read,
 * because it is from elsewhere and is not shared with this page, is seen as
 * it was taken.
 */

/** The most pixels a picture is cast at. A larger one is made smaller first. */
const MOST = 1_600_000

const tables = new Map<string, Uint8ClampedArray>()

function tableOf({ condition, daypart }: SkyScene): Uint8ClampedArray {
	const sky = skyPalette(condition, daypart)
	let table = tables.get(sky)
	if (!table) {
		table = castTable(pictureGradeOf(condition, daypart))
		tables.set(sky, table)
	}
	return table
}

let desk: CanvasRenderingContext2D | null = null

/** What is in an image, pixel by pixel. It throws if that is kept from us. */
function pixelsOf(image: HTMLImageElement): ImageData {
	desk ??= document
		.createElement(`canvas`)
		.getContext(`2d`, { willReadFrequently: true })
	if (!desk) throw new Error(`No canvas to read a picture on.`)
	const { naturalWidth, naturalHeight } = image
	const scale = Math.min(1, Math.sqrt(MOST / (naturalWidth * naturalHeight)))
	const width = Math.max(1, Math.round(naturalWidth * scale))
	const height = Math.max(1, Math.round(naturalHeight * scale))
	desk.canvas.width = width
	desk.canvas.height = height
	desk.imageSmoothingQuality = `high`
	desk.drawImage(image, 0, 0, width, height)
	try {
		return desk.getImageData(0, 0, width, height)
	} catch (thrown) {
		// Once it has held what it may not read, it may never be read again.
		desk = null
		throw thrown
	}
}

/** A picture's pixels, asked for again as shared if they are from elsewhere. */
async function read(image: HTMLImageElement): Promise<ImageData> {
	const { src } = image
	await image.decode()
	if (new URL(src, location.href).origin === location.origin)
		return pixelsOf(image)
	const shared = new Image()
	shared.crossOrigin = `anonymous`
	shared.src = src
	await shared.decode()
	return pixelsOf(shared)
}

type Picture = {
	image: HTMLImageElement
	canvas: HTMLCanvasElement
	/** The sky and the picture on the canvas, or on their way to it. */
	key?: string
}

const pictures = new Set<Picture>()
let stopWatching = (): void => {}

/** The attribute an image has while its picture is not ready to be seen. */
const WAITING = `data-casting`

async function relight(picture: Picture): Promise<void> {
	const { image, canvas } = picture
	const scene = skySceneAt(image)
	const sky = skyPalette(scene.condition, scene.daypart)
	const key = `${sky} ${image.src}`
	if (key === picture.key) return
	picture.key = key
	const pixels = await read(image).catch(() => null)
	// The sky, the picture or the page may have changed while it was read.
	if (picture.key !== key) return
	if (pixels) {
		castByTable(pixels.data, tableOf(scene))
		canvas.width = pixels.width
		canvas.height = pixels.height
		canvas.getContext(`2d`)?.putImageData(pixels, 0, 0)
		// It says which sky it is in, and has the canvas seen in its place.
		image.dataset[`cast`] = sky
	} else {
		delete image.dataset[`cast`]
	}
	image.removeAttribute(WAITING)
}

/** Casts every picture again whenever a palette near it changes. */
function watch(): () => void {
	const all = (): void => {
		for (const picture of pictures)
			if (picture.key !== undefined) void relight(picture)
	}
	const palettes = new MutationObserver(all)
	palettes.observe(document, {
		attributeFilter: [`data-palette`],
		subtree: true,
	})
	// With no palette the page is dark or light, as the person prefers.
	const light = matchMedia(`(prefers-color-scheme: light)`)
	light.addEventListener(`change`, all)
	return () => {
		palettes.disconnect()
		light.removeEventListener(`change`, all)
	}
}

/**
 * Keeps an image's picture cast on the canvas over it, in the sky they are
 * under, and returns a function that stops. The image may be given another
 * picture at any time.
 */
export function castPicture(
	image: HTMLImageElement,
	canvas: HTMLCanvasElement,
): () => void {
	const picture: Picture = { image, canvas }
	const take = (): void => void relight(picture)
	const fail = (): void => {
		delete picture.key
		delete image.dataset[`cast`]
		image.removeAttribute(WAITING)
	}
	image.addEventListener(`load`, take)
	image.addEventListener(`error`, fail)
	if (pictures.size === 0) stopWatching = watch()
	pictures.add(picture)
	const failed = image.complete && image.naturalWidth === 0
	image.toggleAttribute(WAITING, !failed)
	if (image.complete && !failed) take()
	return () => {
		image.removeEventListener(`load`, take)
		image.removeEventListener(`error`, fail)
		pictures.delete(picture)
		delete picture.key
		if (pictures.size === 0) stopWatching()
	}
}
