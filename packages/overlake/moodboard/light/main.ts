import { check } from "./proof.ts"
import { tuner } from "./tune.ts"
import { glassStrength } from "../../src/sky-windows.ts"
import { grainImage } from "../../src/grain.ts"
import {
	SKY_CONDITIONS,
	DAYPARTS,
	SKIES,
	skyPalette,
	type SkyCondition,
	type Daypart,
} from "../../src/sky.ts"
import { skyRamp } from "../../src/sky-shader.ts"
import { animateSky } from "../../src/weather/animate.ts"
import { paint } from "../../src/weather/paint.ts"
import {
	readSigilToken,
	sigilCapacity,
	sigilSize,
	sigilToken,
	sigilTokenPath,
	uuidBits,
} from "../../src/sigil-token.ts"

const get = <T extends HTMLElement = HTMLElement>(s: string) =>
	document.querySelector<T>(s)!
const all = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s))
const root = document.documentElement
const css = (name: string) =>
	getComputedStyle(root)
		.getPropertyValue("--" + name)
		.trim()
const weather = get<HTMLSelectElement>("#weather")
const intensity = get<HTMLInputElement>("#intensity")
const noise = get<HTMLInputElement>("#noise")
const format = get<HTMLSelectElement>("#format")
const payload = get<HTMLInputElement>("#payload")
const source = get<HTMLCanvasElement>("#source")
const motion = get("#motion")
const views = ["palette", "grain", "contrast", "sigils", "tune"]
const view = () =>
	views.includes(location.hash.slice(1)) ? location.hash.slice(1) : "palette"
let daypart: Daypart = "dusk"
let scene = skyPalette("partly-cloudy", daypart)
let paused = matchMedia("(prefers-reduced-motion: reduce)").matches
let live: ReturnType<typeof animateSky> = null
let frame: ReturnType<typeof paint> = null
let instant = 0
const tile = grainImage()
root.style.setProperty("--tile", tile)
const grain = new Image(1024, 1024)
grain.src = tile.slice(5, -2)
const paper = () =>
	[css("grain-ground-blend"), Number(css("grain-ground-opacity"))] as const
const glass = () =>
	[css("grain-glass-blend"), Number(css("grain-glass-opacity"))] as const
const svg = (bits: string) =>
	'<svg aria-hidden="true" viewBox="0 0 256 256"><path fill="currentColor" d="' +
	sigilTokenPath(bits, 256) +
	'"/></svg>'
const nameBits = (s: string) =>
	Array.from(new TextEncoder().encode(s.normalize()), (b) =>
		b.toString(2).padStart(8, "0"),
	).join("")
get("#logo").innerHTML = svg(nameBits("OL"))
get("#badge").innerHTML = svg(nameBits("June"))
for (const value of SKY_CONDITIONS)
	weather.add(new Option(value.replace("-", " "), value))
weather.value = "partly-cloudy"
for (const part of DAYPARTS) {
	const b = document.createElement("button")
	b.textContent = part
	b.onclick = () => {
		daypart = part
		update()
	}
	get("#day").append(b)
}
weather.onchange = () => update()
const tune = tuner(source, grain, svg(nameBits("June")), (condition, part) => {
	weather.value = condition
	daypart = part
})
function swatches() {
	const { page, ink, tile, onTile } = SKIES[scene]
	get("#swatches").innerHTML = [
		["paper", page],
		["ink", ink],
		["tile", tile],
		["on tile", onTile],
	]
		.map(
			([label, c]) =>
				'<div><i style="background:' +
				c +
				'"></i>' +
				label +
				"<code>" +
				c +
				"</code></div>",
		)
		.join("")
	get("#time").textContent = {
		dawn: "6:10",
		day: "1:35",
		dusk: "6:40",
		night: "10:25",
	}[daypart]
}
function textures() {
	const [mode, amount] = paper()
	const [blend, level] = glass()
	const options = [
		[
			"paper · " + (mode === "soft-light" ? "multiply" : "soft light"),
			mode === "soft-light" ? "multiply" : "soft-light",
			0.35,
		],
		["paper · " + mode, mode, amount],
		[
			"paper · " + (mode === "multiply" ? "multiply" : "screen"),
			mode === "multiply" ? "multiply" : "screen",
			mode === "multiply" ? 0.5 : 0.16,
		],
		["glass · multiply", "multiply", 0.34],
		["glass · " + blend, blend, level],
		["glass · overlay", "overlay", 0.34],
	] as const
	get("#textures").innerHTML = options
		.map(
			([label, method, alpha], i) =>
				"<article><div><span>" +
				label +
				'</span><small></small></div><div class="sample">' +
				(i >= 3 ? "<canvas></canvas>" : "") +
				'<i class="noise" style="mix-blend-mode:' +
				method +
				'" data-alpha="' +
				alpha +
				'"></i><span>' +
				(i < 3 ? "paper" : "") +
				"</span></div></article>",
		)
		.join("")
	strength()
	for (const [i, el] of all("#textures article").entries()) {
		const link = document.createElement("a")
		link.href = "#tune"
		link.textContent = "tune →"
		link.onclick = () =>
			tune.start(
				i < 3 ? "paper" : "open",
				options[i]![1],
				Number(el.querySelector<HTMLElement>(".noise")!.style.opacity),
			)
		el.append(link)
	}
}
function strength() {
	get("output").textContent = intensity.valueAsNumber.toFixed(2)
	for (const el of all(".noise")) {
		const alpha = Math.min(
			1,
			intensity.valueAsNumber * Number(el.dataset.alpha),
		)
		el.style.opacity = String(alpha)
		el.closest("article")!.querySelector("small")!.textContent =
			alpha.toFixed(2)
	}
}
intensity.oninput = strength
get("#reset").onclick = () => {
	intensity.value = "1"
	strength()
}
function copy(c: HTMLCanvasElement) {
	if (c.width !== source.width || c.height !== source.height) {
		c.width = source.width
		c.height = source.height
	}
	const ctx = c.getContext("2d", { willReadFrequently: view() === "contrast" })!
	ctx.drawImage(source, 0, 0)
	return ctx
}
function sample() {
	if (!frame || !source.clientWidth) return
	frame.draw(scene, instant)
	const { ink, onTile } = SKIES[scene]
	const [mode, amount] = glass()
	for (const [i, article] of all("#proof article").entries()) {
		frame.map(i === 0 ? null : skyRamp(root, "--bg-sky", i === 2))
		const ctx = copy(article.querySelector("canvas")!)
		const color = i === 2 ? onTile : ink
		if (noise.checked && grain.naturalWidth) {
			ctx.save()
			ctx.scale(
				source.width / source.clientWidth,
				source.height / source.clientHeight,
			)
			ctx.globalAlpha =
				i === 2
					? Number(css("grain-tile-opacity"))
					: amount * glassStrength(i === 0 ? "deep" : "quiet")
			ctx.globalCompositeOperation = (
				i === 2 ? css("grain-tile-blend") : mode
			) as GlobalCompositeOperation
			ctx.fillStyle = ctx.createPattern(grain, "repeat")!
			ctx.fillRect(0, 0, source.clientWidth, source.clientHeight)
			ctx.restore()
		}
		article.querySelector("span")!.style.color = color
		const { minimum, below, percent } = check(ctx, color)
		article.dataset.minimum = String(minimum)
		article.dataset.below = String(below)
		article.querySelector(".stat")!.textContent =
			(Math.floor(minimum * 100) / 100).toFixed(2) + " : 1"
		article.querySelector("output")!.textContent =
			(below && percent < 0.1 ? "<0.1" : percent.toFixed(1)) + "% below 4.5"
	}
	get("#sample").textContent = "sample　 /　" + instant + " s"
}
get("#proof").innerHTML = ["open sky", "quiet glass", "tile glass"]
	.map(
		(label, i) =>
			'<article><div class="caption">' +
			label +
			"<small>" +
			(i === 2 ? "tile ink" : "page ink") +
			'</small></div><div class="sample"><canvas></canvas><span>pier 52<small>westbound　 /　 6:40</small></span></div><div class="stat"></div><output></output></article>',
	)
	.join("")
for (const [i, el] of all("#proof article").entries()) {
	const link = document.createElement("a")
	link.href = "#tune"
	link.textContent = "tune →"
	link.onclick = () =>
		tune.start(
			(["open", "quiet", "window"] as const)[i]!,
			undefined,
			noise.checked ? undefined : 0,
			instant,
		)
	el.append(link)
}
get("#next").onclick = () => {
	instant += 4
	sample()
}
noise.onchange = sample
const size = new ResizeObserver(() => resize())
function resize() {
	const tab = view()
	if (tab === "tune") return tune.resize()
	if (tab !== "contrast" && tab !== "grain") return
	const target = get(tab === "grain" ? "#textures canvas" : "#proof canvas")
	source.style.width = target.clientWidth + "px"
	source.style.height = target.clientHeight + "px"
	if (tab === "contrast") sample()
	else live?.redraw()
}
function play() {
	if (live) live.playing = !paused
	motion.toggleAttribute("data-paused", paused)
	motion.textContent = paused ? "play" : "pause"
}
motion.onclick = () => {
	paused = !paused
	play()
}
function update() {
	const tab = view()
	instant = 0
	live?.stop()
	frame?.stop()
	live = null
	frame = null
	size.disconnect()
	scene = skyPalette(weather.value as SkyCondition, daypart)
	root.dataset.palette = scene
	get("#tools").hidden = tab === "tune"
	root.classList.toggle("tuning", tab === "tune")
	for (const section of all("section"))
		section.hidden = section.dataset.view !== tab
	for (const a of all("nav a")) {
		if (a.getAttribute("href") === "#" + tab)
			a.setAttribute("aria-current", "page")
		else a.removeAttribute("aria-current")
	}
	for (const button of all("#day button"))
		button.setAttribute("aria-pressed", String(button.textContent === daypart))
	motion.hidden = tab !== "palette" && tab !== "grain"
	get("#offline").hidden = true
	source.removeAttribute("style")
	if (tab === "palette") {
		swatches()
		get("#opening").prepend(source)
	} else document.body.append(source)
	if (tab === "sigils") return
	if (tab === "tune") {
		frame = paint(source)
		tune.show(weather.value as SkyCondition, daypart, frame)
		size.observe(get("#matrix canvas"))
		return
	}
	if (tab === "grain") textures()
	if (tab !== "palette") {
		size.observe(get(tab === "grain" ? "#textures canvas" : "#proof canvas"))
		resize()
	}
	if (tab === "contrast") {
		frame = paint(source)
		sample()
	} else {
		live = animateSky(source, {
			onDraw() {
				if (tab === "grain")
					for (const canvas of document.querySelectorAll<HTMLCanvasElement>(
						"#textures canvas",
					))
						copy(canvas)
			},
		})
		play()
	}
	get("#offline").hidden = !!(live || frame)
}
grain.onload = () => {
	if (view() === "contrast") sample()
	if (view() === "tune") tune.redraw()
}
const example = "8e323c05-b79c-4759-8552-6654d0477fed"
const presets = [8, 16, 32, 64, 128]
function tokens() {
	const out = get("#result")
	try {
		const bits =
			format.value === "UUID"
				? uuidBits(payload.value)
				: format.value === "text"
					? nameBits(payload.value)
					: payload.value
		const n = sigilSize(bits.length)
		const recovered = readSigilToken(sigilToken(bits))
		if (recovered !== bits) throw new Error("Grid verification failed")
		out.innerHTML =
			svg(bits) +
			"<div><strong>" +
			bits.length +
			" bits　 /　" +
			n +
			" × " +
			n +
			"</strong>" +
			sigilCapacity(n) +
			" usable bits · grid verified<br>" +
			2 * n +
			" px at two pixels per cell</div>"
	} catch (e) {
		out.textContent = (e as Error).message
	}
}
function setInput(type: string, value: string) {
	format.value = type
	payload.value = value
	tokens()
}
for (const count of presets) {
	const bits = uuidBits(example).slice(0, count)
	const n = sigilSize(count)
	const button = document.createElement("button")
	button.innerHTML =
		'<i style="--size:' +
		(n / 31) * 100 +
		'%">' +
		svg(bits) +
		"</i><b>" +
		count +
		" bits</b><small>" +
		n +
		" × " +
		n +
		"</small>"
	button.onclick = () => setInput("binary", bits)
	get("#tokens").append(button)
}
format.onchange = () =>
	setInput(
		format.value,
		format.value === "UUID"
			? example
			: format.value === "binary"
				? "00000101"
				: "June",
	)
get("#generate").onclick = () => {
	const uuid = crypto.randomUUID()
	setInput(
		format.value,
		format.value === "binary"
			? uuidBits(uuid).slice(0, payload.value.length || 32)
			: format.value === "text"
				? uuid.slice(0, 8)
				: uuid,
	)
}
payload.oninput = tokens
setInput("UUID", example)
window.onhashchange = update
update()
