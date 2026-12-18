import type { Daypart, SkyCondition } from "./sky.ts"
import { animateSky } from "./weather/animate.ts"
import type { Hold } from "./weather/hold.ts"
import { holdFor } from "./weather/hold.ts"
export type SkyScene = { condition: SkyCondition; daypart: Daypart }

export type SkyPainterOptions = {
	/** What to draw. Asked every frame, so it can follow the page. */
	scene: () => SkyScene
	/** Canvas pixels per CSS pixel. */
	scale?: number | undefined
	/** The most frames a second it draws. */
	fps?: number | undefined
	/**
	 * The token the sky starts from, where there is no weather: the page
	 * color, `--bg-color`, unless named. The washes are always the far end.
	 */
	ground?: string | undefined
	/**
	 * Keep each frame after it is shown, so it can be copied from at any
	 * time, not only as it is drawn.
	 */
	preserve?: boolean | undefined
	/** Called after each frame is drawn. */
	onDraw?: (() => void) | undefined
}

export type SkyPainter = { stop: () => void }

type Rgb = [number, number, number]

const COLOR_TOKENS = [
	`--bg-color`,
	`--bg-wash-1`,
	`--bg-wash-2`,
	`--bg-wash-3`,
] as const

let probe: CanvasRenderingContext2D | null = null

/** Any CSS color, as the browser resolves it, in 0 to 1 sRGB. */
function toRgb(color: string): Rgb {
	const direct = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(color)
	if (direct) {
		return [
			Number(direct[1]) / 255,
			Number(direct[2]) / 255,
			Number(direct[3]) / 255,
		]
	}
	probe ??= document.createElement(`canvas`).getContext(`2d`)
	if (!probe) return [0, 0, 0]
	probe.fillStyle = `#000`
	probe.fillStyle = color
	probe.fillRect(0, 0, 1, 1)
	const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data
	return [r / 255, g / 255, b / 255]
}

function skyRamp(canvas: Element, ground = "--bg-color") {
	const style = getComputedStyle(canvas)
	return COLOR_TOKENS.flatMap((token, i) =>
		toRgb(style.getPropertyValue(i === 0 ? ground : token)),
	)
}

/**
 * The hold that keeps these color tokens readable on the sky, each at its
 * ratio. White cloud turns the tile color as it darkens. `distinct` keeps the
 * darkest of it lighter than a dark page.
 */
export function skyHold(
	element: Element,
	inks: readonly [token: string, ratio: number][],
	distinct = false,
): Hold {
	const style = getComputedStyle(element)
	const color = (token: string) => toRgb(style.getPropertyValue(token))
	return holdFor(
		inks.map(([token, ratio]) => [color(token), ratio]),
		color("--color-tile"),
		distinct ? color("--bg-color") : undefined,
	)
}

/** The public backdrop keeps its wash limits while using the same weather as glass. */
export function paintSky(
	canvas: HTMLCanvasElement,
	options: SkyPainterOptions,
): SkyPainter {
	const sky = animateSky(canvas, {
		scene: options.scene,
		density: options.scale,
		fps: options.fps,
		preserve: options.preserve,
		onDraw(frame) {
			frame.map(skyRamp(canvas, options.ground))
			options.onDraw?.()
		},
	})
	if (!sky) return { stop() {} }
	// The public callback may change independently of a DOM palette, even
	// while motion is reduced. Track CSS transitions without advancing time.
	const still = matchMedia("(prefers-reduced-motion: reduce)")
	let last = ""
	const check = () => {
		if (!still.matches || document.hidden) return
		const scene = options.scene()
		const next = [
			scene.condition,
			scene.daypart,
			...skyRamp(canvas, options.ground),
		].join()
		if (last !== next) {
			last = next
			sky.redraw()
		}
	}
	let timer = 0
	const watch = () => {
		clearInterval(timer)
		if (still.matches)
			timer = window.setInterval(
				check,
				Math.max(150, 1000 / Math.max(1, options.fps ?? 30)),
			)
	}
	still.addEventListener("change", watch)
	watch()
	return {
		stop() {
			still.removeEventListener("change", watch)
			clearInterval(timer)
			sky.stop()
		},
	}
}
