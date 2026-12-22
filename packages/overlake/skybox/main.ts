import { DAYPARTS, SKY_CONDITIONS, skyPalette } from "../src/sky.ts"
import { animateSky } from "./animate.ts"
import { DEFAULT_SCALE } from "./paint.ts"
import { sceneFor } from "./scene.ts"

const stage = document.querySelector("main")!
const canvas = document.querySelector("canvas")!
const footer = document.querySelector("footer")!
const motion = document.querySelector<HTMLButtonElement>("#motion")!
const sizes = document.querySelector<HTMLButtonElement>("#sizes")!
const settings = document.querySelector<HTMLElement>("#settings")!
const scale = document.querySelector<HTMLInputElement>("#scale")!
const output = document.querySelector("output")!
const designs = document.querySelector<HTMLAnchorElement>("#designs")!
const save = document.querySelector<HTMLInputElement>("#save")!
const reduced = matchMedia("(prefers-reduced-motion: reduce)")
let scene = sceneFor(location.hash.slice(1))
canvas.dataset.palette = skyPalette(scene.condition, scene.daypart)
const animation = animateSky(canvas)

function links(id: string, options: readonly string[]) {
	const container = document.getElementById(id)!
	return options.map((value) => {
		const a = document.createElement("a")
		a.textContent = value.replace("-", " ")
		container.append(a)
		return a
	})
}

const conditions = links("weather", SKY_CONDITIONS)
const times = links("time", DAYPARTS)

function select() {
	scene = sceneFor(location.hash.slice(1))
	const { condition, daypart } = scene
	for (const [i, a] of conditions.entries())
		a.href = "#" + skyPalette(SKY_CONDITIONS[i]!, daypart)
	for (const [i, a] of times.entries())
		a.href = "#" + skyPalette(condition, DAYPARTS[i]!)
	for (const a of document.links) {
		if (a.hash === "#" + skyPalette(condition, daypart))
			a.setAttribute("aria-current", "true")
		else a.removeAttribute("aria-current")
	}
	canvas.dataset.palette = skyPalette(condition, daypart)
	designs.href = "./designs.html#today/" + canvas.dataset.palette
}

function panel(open: boolean) {
	settings.hidden = !open
	sizes.setAttribute("aria-expanded", String(open))
}

function toggleControls() {
	panel(false)
	footer.hidden = !footer.hidden
}

function adjust() {
	output.value = scale.valueAsNumber.toFixed(2) + "×"
	if (animation) animation.scale = scale.valueAsNumber
}

function step<T>(values: readonly T[], value: T, direction: number) {
	return values[
		(values.indexOf(value) + direction + values.length) % values.length
	]!
}

function motionLabel(play = animation?.playing) {
	motion.setAttribute("aria-label", play ? "Pause" : "Play")
	motion
		.querySelector("path")!
		.setAttribute("d", play ? "M11 8v16m10-16v16" : "M11 7l13 9-13 9Z")
}

function start() {
	if (!animation) {
		footer.textContent =
			"These skies need WebGL 2. Enable hardware acceleration to see them."
		return
	}
	save.onchange = () => {
		animation.lowPower = save.checked
		motion.disabled = save.checked
		motionLabel(animation.playing && !save.checked)
	}
	motion.onclick = () => {
		animation.playing = !animation.playing
		motionLabel()
	}
	sizes.onclick = () => panel(Boolean(settings.hidden))
	const frames = document.querySelectorAll<HTMLButtonElement>("#frames button")
	for (const button of frames)
		button.onclick = () => {
			stage.dataset.frame = button.textContent
			for (const item of frames)
				item.setAttribute("aria-pressed", String(item === button))
		}
	scale.value = String(DEFAULT_SCALE)
	scale.oninput = adjust
	output.value = DEFAULT_SCALE.toFixed(2) + "×"
	document.querySelector<HTMLButtonElement>("#hide")!.onclick = toggleControls
	stage.onclick = toggleControls
	window.onkeydown = (e) => {
		if (e.key === "Escape") {
			panel(false)
			footer.hidden = false
		}
		if (e.target === scale || e.altKey || e.metaKey || e.ctrlKey) return
		const { condition, daypart } = scene
		if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
			location.hash = skyPalette(
				step(SKY_CONDITIONS, condition, e.key === "ArrowRight" ? 1 : -1),
				daypart,
			)
		}
		if (e.key === "ArrowUp" || e.key === "ArrowDown") {
			location.hash = skyPalette(
				condition,
				step(DAYPARTS, daypart, e.key === "ArrowDown" ? 1 : -1),
			)
		}
	}
	window.onhashchange = () => {
		if (reduced.matches || !document.startViewTransition) select()
		else document.startViewTransition(select)
	}
	reduced.addEventListener("change", () =>
		motionLabel(!reduced.matches && !save.checked),
	)
	select()
	motionLabel()
}
start()
