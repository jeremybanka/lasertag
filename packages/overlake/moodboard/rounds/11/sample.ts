import "../../../src/globals.css"
import "../../../stories/stage.css"
import "./views.css"

import { floatingCapability } from "@atom.io/spa/floating"
import { stage } from "@atom.io/spa/storybook"

import { castPixels } from "../../../scripts/cast.ts"
import type { SkyPaletteName } from "../../../src/sky.ts"
import type { ViewName } from "./cards.ts"
import type { SampleWindow } from "./frame.ts"
import type { Way } from "./grade.ts"
import { gradeIn } from "./grade.ts"
import { VIEWS } from "./views.tsx"

const name = new URLSearchParams(location.search).get(`view`) as ViewName
const root = document.documentElement

/** The most pixels across that a picture is graded at. */
const ACROSS = name === `skies` ? 300 : 480

const taken = new Map<string, Promise<ImageData>>()

/** A picture as it was taken. */
function pixelsOf(src: string): Promise<ImageData> {
	let found = taken.get(src)
	if (!found) {
		found = (async () => {
			const image = new Image()
			image.src = src
			await image.decode()
			const scale = Math.min(1, ACROSS / image.naturalWidth)
			const width = Math.round(image.naturalWidth * scale)
			const height = Math.round(image.naturalHeight * scale)
			const context = new OffscreenCanvas(width, height).getContext(
				`2d`,
			) as OffscreenCanvasRenderingContext2D
			context.imageSmoothingQuality = `high`
			context.drawImage(image, 0, 0, width, height)
			return context.getImageData(0, 0, width, height)
		})()
		taken.set(src, found)
	}
	return found
}

const made = new Map<string, Promise<string>>()

/** The address of a picture, graded for a sky some way. */
function graded(src: string, sky: SkyPaletteName, way: Way): Promise<string> {
	const grade = gradeIn(sky, way)
	const key = `${src} ${JSON.stringify(grade)}`
	let found = made.get(key)
	if (!found) {
		found = (async () => {
			const { data, width, height } = await pixelsOf(src)
			const pixels = new ImageData(new Uint8ClampedArray(data), width, height)
			castPixels(pixels.data, grade)
			const canvas = new OffscreenCanvas(width, height)
			canvas.getContext(`2d`)?.putImageData(pixels, 0, 0)
			return URL.createObjectURL(await canvas.convertToBlob())
		})()
		made.set(key, found)
	}
	return found
}

/** Where each picture on the page was before it was graded. */
const sources = new WeakMap<HTMLImageElement, string>()

const skyOf = (image: HTMLImageElement): SkyPaletteName =>
	image.closest<HTMLElement>(`[data-palette]`)?.dataset[
		`palette`
	] as SkyPaletteName

/** Every picture on the page with the address it would have, some way. */
function addresses(
	way: Way | undefined,
): Promise<(readonly [HTMLImageElement, string])[]> {
	return Promise.all(
		[...document.querySelectorAll(`img`)].map(async (image) => {
			const src = sources.get(image) ?? image.src
			sources.set(image, src)
			return [image, way ? await graded(src, skyOf(image), way) : src] as const
		}),
	)
}

let asked: Way | undefined
let other: Way | undefined
let turn = 0

/** Puts every picture on the page in the way asked for, all at once. */
async function paint(): Promise<void> {
	const mine = ++turn
	const found = await addresses(asked)
	if (mine !== turn) return
	for (const [image, address] of found)
		if (image.src !== address) image.src = address
	await Promise.all(found.map(([image]) => image.decode().catch(() => {})))
	root.toggleAttribute(`data-graded`, true)
	// The other way is got ready, so that holding Space shows it at once.
	if (mine === turn) await addresses(other)
}

const self = window as SampleWindow
self.tell = ({ palette, grain, way, waiting }) => {
	root.dataset[`palette`] = palette
	if (grain) delete root.dataset[`grain`]
	else root.dataset[`grain`] = `off`
	asked = way
	other = waiting
	void paint()
}

document.body.append(
	stage(VIEWS[name], { capabilities: [floatingCapability()] })(
		{},
		{ canvasElement: document.body, abortSignal: new AbortController().signal },
	),
)

// A page may bring in a picture later than it is shown.
new MutationObserver((changes) => {
	const late = changes.some(({ addedNodes }) =>
		[...addedNodes].some(
			(node) =>
				node instanceof Element &&
				(node.matches(`img`) || node.querySelector(`img`)),
		),
	)
	if (late) void paint()
}).observe(document.body, { childList: true, subtree: true })
