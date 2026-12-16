import { animateSky } from "./animate.ts"

let sky: ReturnType<typeof animateSky> = null
let lowPower = false

export function savePower(value: boolean) {
	lowPower = value
	if (sky) sky.lowPower = value
}

// The showcase mounts one Skylights story at a time. A single opening uses
// its own canvas. On Start, clip one continuous pane to all five tiles.
export function openSkyWindow(canvas: HTMLCanvasElement) {
	const grid = canvas.closest("tile-grid")
	let pane = canvas
	let sizes: ResizeObserver | undefined
	if (grid) {
		if (grid.querySelector(":scope > canvas")) return () => {}
		pane = document.createElement("canvas")
		pane.setAttribute("aria-hidden", "true")
		grid.prepend(pane)
		const clip = () => {
			const paths = Array.from(
				grid.querySelectorAll<HTMLElement>("start-tile"),
				(tile) =>
					`M${tile.offsetLeft} ${tile.offsetTop}h${tile.offsetWidth}v${tile.offsetHeight}h-${tile.offsetWidth}Z`,
			)
			pane.style.clipPath = `path("${paths.join(" ")}")`
		}
		sizes = new ResizeObserver(clip)
		sizes.observe(grid)
		clip()
	}
	sky = animateSky(pane)
	if (sky) sky.lowPower = lowPower
	else pane.closest("main")?.setAttribute("data-unavailable", "")
	return () => {
		sizes?.disconnect()
		if (grid) pane.remove()
		sky?.stop()
		sky = null
	}
}
