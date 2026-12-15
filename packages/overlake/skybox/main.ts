import type { Sky } from "./paint.ts"
import { paint, skies } from "./paint.ts"

const canvas = document.querySelector("canvas")!
const footer = document.querySelector("footer")!
const motion = document.querySelector<HTMLButtonElement>("#motion")!
const landscape = document.querySelector<HTMLButtonElement>("#landscape")!
const reduced = matchMedia("(prefers-reduced-motion: reduce)")
let playing = !reduced.matches
let showLand = true
let time = 0
let previous = performance.now()
let frame = 0
let renderer = paint(canvas)
let scene: Sky = skies[0]

function redraw() {
	renderer?.draw(scene, time, showLand)
}

function select() {
	scene = skies.find((s) => "#" + s === location.hash) ?? skies[0]
	for (const a of document.links) {
		if (a.hash === "#" + scene) a.setAttribute("aria-current", "page")
		else a.removeAttribute("aria-current")
	}
	redraw()
}

function run(now: number) {
	if (now - previous >= 1000 / 30 - 1) {
		time += Math.min(0.1, (now - previous) * 0.001)
		previous = now
		redraw()
	}
	frame = requestAnimationFrame(run)
}

function schedule() {
	cancelAnimationFrame(frame)
	previous = performance.now()
	if (playing && renderer && !document.hidden)
		frame = requestAnimationFrame(run)
}

function playback(play: boolean) {
	playing = play
	motion.setAttribute("aria-label", play ? "Pause" : "Play")
	motion
		.querySelector("path")!
		.setAttribute("d", play ? "M11 8v16m10-16v16" : "M11 7l13 9-13 9Z")
	schedule()
}

function start() {
	if (!renderer) {
		footer.textContent =
			"These skies need WebGL 2. Enable hardware acceleration to see them."
		return
	}
	motion.onclick = () => playback(!playing)
	landscape.onclick = () => {
		showLand = !showLand
		document.body.classList.toggle("bare", !showLand)
		landscape.setAttribute("aria-pressed", String(showLand))
		redraw()
	}
	document.querySelector<HTMLButtonElement>("#hide")!.onclick = () => {
		footer.hidden = true
	}
	canvas.onclick = () => {
		footer.hidden = !footer.hidden
	}
	window.onkeydown = (e) => {
		if (e.key === "Escape") footer.hidden = false
		if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
			const step = e.key === "ArrowLeft" ? -1 : 1
			location.hash =
				skies[(skies.indexOf(scene) + skies.length + step) % skies.length]!
		}
	}
	window.onhashchange = select
	reduced.onchange = () => playback(!reduced.matches)
	document.onvisibilitychange = schedule
	canvas.addEventListener("webglcontextlost", (event) => {
		event.preventDefault()
		renderer = null
		schedule()
	})
	canvas.addEventListener("webglcontextrestored", () => {
		renderer = paint(canvas)
		redraw()
		schedule()
	})
	new ResizeObserver(redraw).observe(canvas)
	select()
	playback(playing)
}
start()
