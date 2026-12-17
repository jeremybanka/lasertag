import { grainImage } from "../../src/grain.ts"
import {
	DAYPARTS,
	SKY_CONDITIONS,
	SKIES,
	skyPalette,
	type Daypart,
	type SkyCondition,
} from "../../src/sky.ts"
import { skyRamp } from "../../src/sky-shader.ts"
import { glassStrength } from "../../src/sky-windows.ts"
import type { paint } from "../../src/weather/paint.ts"
import {
	picks,
	surfaces,
	type Picked,
	type Slot,
	type Surface,
	type Treatment,
} from "./picks.ts"
import { adjustDetail, check } from "./proof.ts"

const el = <T extends HTMLElement = HTMLElement>(id: string) =>
	document.getElementById(id) as T
const button = (id: string) => el<HTMLButtonElement>(id)
const input = (id: string) => el<HTMLInputElement>(id)
const colors = {
	page: "paper",
	tile: "tile",
	ink: "page ink",
	onTile: "tile ink",
	white: "white",
	black: "black",
}
const modes = [
	"multiply",
	"screen",
	"soft-light",
	"overlay",
	"hard-light",
	"color-burn",
	"color-dodge",
	"difference",
	"luminosity",
	"source-over",
]
const measurements = [
	["grain", "opacity", 0, 100, 0.1],
	["scale", "size", 25, 250, 1],
	["detail", "detail", 0, 200, 0.1],
	["veil", "tint", 0, 100, 0.1],
	["strength", "ink", 0, 100, 0.1],
] as const
const ratio = (value: number) => (Math.floor(value * 100) / 100).toFixed(2)
const label = (condition: SkyCondition, part: Daypart) =>
	condition.replace("-", " ") + " · " + part

function pane(condition: SkyCondition, part: Daypart, mark: string) {
	const scene = skyPalette(condition, part)
	const node = document.createElement("button")
	node.dataset.palette = scene
	node.setAttribute("aria-label", label(condition, part))
	node.innerHTML =
		'<canvas></canvas><span class="imprint"><span>6:40</span><small>westbound</small>' +
		mark +
		'</span><output></output><i aria-hidden="true">✓</i>'
	const canvas = node.querySelector("canvas")!
	return {
		condition,
		part,
		scene,
		node,
		canvas,
		base: document.createElement("canvas"),
		ctx: canvas.getContext("2d", { willReadFrequently: true })!,
		imprint: node.querySelector<HTMLElement>(".imprint")!,
		stat: node.querySelector("output")!,
		result: { minimum: 0, percent: 0 },
	}
}
type Pane = ReturnType<typeof pane>

function library(cell: Pane, surface: Surface): Treatment {
	const tile = surface === "tile" || surface === "window"
	const token = tile ? "tile" : surface === "paper" ? "ground" : "glass"
	const style = getComputedStyle(cell.node)
	const grain = (name: string) =>
		style.getPropertyValue("--grain-" + token + "-" + name).trim()
	return {
		blend: grain("blend"),
		grain:
			Math.round(
				1000 *
					Number(grain("opacity")) *
					(surface === "quiet" ? glassStrength("quiet") : 1),
			) / 10,
		scale: 100,
		mono: false,
		tint: tile ? "tile" : "page",
		veil: 0,
		ink: tile ? "onTile" : "ink",
		strength: 100,
		detail: 100,
		note: "",
	}
}

/** One frozen weather pass per pane. Slider edits only composite the selected pane. */
export function tuner(
	source: HTMLCanvasElement,
	grain: HTMLImageElement,
	mark: string,
	select: (condition: SkyCondition, part: Daypart) => void,
) {
	const matrix = el("matrix")
	const book = picks(el("sync"))
	const draftKey = "overlake-light-trials-1"
	const trials = new Map<Slot, Treatment>()
	try {
		const cached = sessionStorage.getItem(draftKey)
		if (cached)
			for (const [key, value] of JSON.parse(cached) as [Slot, Treatment][])
				trials.set(key, value)
	} catch {
		/* Editing also works with storage disabled. */
	}
	function draft(slot: Slot, value?: Treatment) {
		if (value) trials.set(slot, value)
		else trials.delete(slot)
		try {
			sessionStorage.setItem(draftKey, JSON.stringify([...trials]))
		} catch {
			/* Keep the trial in memory. */
		}
	}
	const history = new Map<Slot, Picked | undefined>()
	const cells: Pane[] = []
	let surface: Surface = "open"
	let active: Pane
	let frame: ReturnType<typeof paint> = null
	let seconds = 0
	let mode = "trials"
	let loaded = false
	const slot = (cell: Pane): Slot => `${surface}/${cell.scene}`
	const saved = (cell: Pane) => book.get(slot(cell))
	const trial = (cell: Pane) =>
		trials.get(slot(cell)) ?? saved(cell)?.treatment ?? library(cell, surface)
	function visible(cell: Pane) {
		if (mode === "trials") return trial(cell)
		if (mode === "winners" && saved(cell)) return saved(cell)!.treatment
		return library(cell, surface)
	}
	const mono = new Image(1024, 1024)
	const patterns = new Map<HTMLImageElement, HTMLCanvasElement>()
	function texture(image: HTMLImageElement) {
		let tile = patterns.get(image)
		if (!tile) {
			tile = document.createElement("canvas")
			tile.width = tile.height = 1024
			tile.getContext("2d")!.drawImage(image, 0, 0, 1024, 1024)
			patterns.set(image, tile)
		}
		return tile
	}
	function draw(cell: Pane) {
		const { ctx, canvas, base, imprint, node, stat } = cell
		const recipe = visible(cell)
		const palette = { ...SKIES[cell.scene], white: "#ffffff", black: "#000000" }
		const ink = palette[recipe.ink as keyof typeof colors]
		const { width, height } = canvas
		ctx.drawImage(base, 0, 0)
		adjustDetail(ctx, recipe.detail)
		ctx.save()
		ctx.globalAlpha = recipe.veil / 100
		ctx.fillStyle = palette[recipe.tint as keyof typeof colors]
		ctx.fillRect(0, 0, width, height)
		const image = recipe.mono ? mono : grain
		if (image.naturalWidth && recipe.grain) {
			const pattern = ctx.createPattern(texture(image), "repeat")!
			pattern.setTransform(
				new DOMMatrix().scale(
					((recipe.scale / 100) * width) / canvas.clientWidth,
					((recipe.scale / 100) * height) / canvas.clientHeight,
				),
			)
			ctx.fillStyle = pattern
			ctx.globalAlpha = recipe.grain / 100
			ctx.globalCompositeOperation = recipe.blend as GlobalCompositeOperation
			ctx.fillRect(0, 0, width, height)
		}
		ctx.restore()
		imprint.style.color = ink
		imprint.style.opacity = String(recipe.strength / 100)
		stat.style.color = ink
		cell.result = check(ctx, ink, recipe.strength / 100)
		stat.textContent = ratio(cell.result.minimum)
		node.toggleAttribute("data-picked", !!saved(cell))
		node.dataset.minimum = String(cell.result.minimum)
		node.title =
			label(cell.condition, cell.part) +
			" · " +
			recipe.blend +
			" " +
			recipe.grain +
			"%" +
			(saved(cell) ? " · winner saved" : "")
	}
	function flat() {
		return surface === "paper" || surface === "tile"
	}
	let stamp = ""
	function resize() {
		if (!matrix.clientWidth) return
		const { clientWidth: w, clientHeight: h } = active.canvas
		const key = [w, h, surface, seconds, devicePixelRatio].join()
		if (key === stamp) return
		stamp = key
		source.style.width = w + "px"
		source.style.height = h + "px"
		const available = flat() || !!frame
		el("offline").hidden = available
		button("advance").disabled = flat() || !frame
		button("advance").textContent = flat()
			? "still surface"
			: seconds + " s　 next frame →"
		for (const cell of cells) {
			const { base, canvas, scene, node } = cell
			if (!flat() && frame) {
				frame.draw(scene, seconds)
				if (surface !== "open")
					frame.map(skyRamp(node, "--bg-sky", surface === "window"))
				base.width = canvas.width = source.width
				base.height = canvas.height = source.height
				base.getContext("2d")!.drawImage(source, 0, 0)
			} else {
				const density = Math.min(devicePixelRatio, 2)
				base.width = canvas.width = Math.round(w * density)
				base.height = canvas.height = Math.round(h * density)
				const ctx = base.getContext("2d")!
				ctx.fillStyle =
					surface === "tile" ? SKIES[scene].tile : SKIES[scene].page
				ctx.fillRect(0, 0, base.width, base.height)
			}
		}
		redraw()
	}
	function redraw() {
		for (const cell of cells) draw(cell)
		readout()
	}
	function readout() {
		const { minimum, percent } = active.result
		el("reading").textContent =
			ratio(minimum) +
			" ∶ 1 minimum　 " +
			(percent > 0 && percent < 0.1 ? "<0.1" : percent.toFixed(1)) +
			"% below 4.5"
		button("choose").disabled =
			!loaded ||
			(!flat() && !frame) ||
			!(visible(active).mono ? mono : grain).naturalWidth ||
			mode === "winners"
	}
	function sync() {
		const recipe = visible(active)
		el("selected").textContent = label(active.condition, active.part)
		for (const cell of cells)
			cell.node.setAttribute("aria-pressed", String(cell === active))
		for (const b of document.querySelectorAll("#surfaces button"))
			b.setAttribute(
				"aria-pressed",
				String(b.textContent === surfaces[surface]),
			)
		for (const b of document.querySelectorAll("#compare button"))
			b.setAttribute("aria-pressed", String(b.textContent === mode))
		for (const field of ["blend", "ink", "tint"] as const)
			el<HTMLSelectElement>(field).value = recipe[field]
		input("mono").checked = recipe.mono
		input("detail").parentElement!.hidden = flat()
		input("note").value = recipe.note
		for (const [key] of measurements) {
			input(key).value = input(key + "-value").value = String(recipe[key])
		}
		button("restore").disabled = !saved(active)
		button("undo").disabled = !history.has(slot(active)) && !saved(active)
		button("undo").textContent = history.has(slot(active))
			? "undo pick"
			: "unpick"
		button("choose").textContent =
			mode === "winners"
				? saved(active)
					? "winner"
					: "unpicked"
				: saved(active)
					? "replace winner"
					: "pick " + (mode === "library" ? "library" : "trial")
		el("count").textContent = cells.filter((c) => saved(c)).length + " / 20"
		button("export").textContent = "download winners (" + book.count() + ") ↓"
		el("receipt").textContent = saved(active)
			? "winner · " +
				saved(active)!.treatment.blend +
				" " +
				saved(active)!.treatment.grain +
				"%"
			: ""
		readout()
	}
	function edit(changes: Partial<Treatment>) {
		const recipe = { ...visible(active), ...changes }
		draft(slot(active), recipe)
		if (mode !== "trials") {
			mode = "trials"
			sync()
			redraw()
		} else {
			draw(active)
			readout()
		}
	}
	for (const [key, name, min, max, step] of measurements) {
		const row = document.createElement("div")
		row.className = "fine"
		row.innerHTML =
			'<label for="' +
			key +
			'">' +
			name +
			'</label><input type="range" id="' +
			key +
			'"><input type="number" aria-label="' +
			name +
			' percent" id="' +
			key +
			'-value"><span>%</span>'
		el(
			key === "grain" || key === "scale"
				? "texture-controls"
				: "contrast-controls",
		).append(row)
		const slider = input(key),
			number = input(key + "-value")
		for (const field of [slider, number]) {
			field.min = String(min)
			field.max = String(max)
			field.step = String(step)
			field.oninput = () => {
				if (!field.value || !field.validity.valid) return
				const other = field === slider ? number : slider
				other.value = field.value
				edit({ [key]: field.valueAsNumber })
			}
			field.onchange = () => {
				field.value = String(visible(active)[key])
			}
		}
	}
	for (const key of ["blend", "tint", "ink"] as const) {
		const control = el<HTMLSelectElement>(key)
		if (key === "blend") {
			for (const value of modes)
				control.add(
					new Option(
						value === "source-over" ? "normal" : value.replace("-", " "),
						value,
					),
				)
		} else {
			for (const [value, name] of Object.entries(colors))
				control.add(new Option(name, value))
		}
		control.onchange = () => edit({ [key]: control.value })
	}
	input("note").oninput = () => edit({ note: input("note").value })
	input("mono").onchange = () => edit({ mono: input("mono").checked })
	input("bare").onchange = () =>
		matrix.classList.toggle("bare", input("bare").checked)
	input("ratios").onchange = () =>
		matrix.classList.toggle("no-ratios", !input("ratios").checked)
	button("advance").onclick = () => {
		seconds += 4
		resize()
	}
	button("reset-trial").onclick = () => edit(library(active, surface))
	button("restore").onclick = () => edit(saved(active)!.treatment)
	button("choose").onclick = () => {
		const treatment = visible(active)
		history.set(slot(active), saved(active))
		book.set(slot(active), {
			treatment,
			seconds,
			width: active.canvas.width,
			height: active.canvas.height,
			minimum: active.result.minimum,
			belowPercent: active.result.percent,
		})
		draft(slot(active))
		draw(active)
		sync()
	}
	button("undo").onclick = () => {
		// Unpicking a winner leaves its adjustments available as a trial.
		draft(slot(active), trial(active))
		if (history.has(slot(active))) {
			book.set(slot(active), history.get(slot(active)))
			history.delete(slot(active))
		} else {
			history.set(slot(active), saved(active))
			book.set(slot(active), undefined)
		}
		draw(active)
		sync()
	}
	button("export").onclick = () => book.download()
	for (const b of document.querySelectorAll<HTMLButtonElement>(
		"#compare button",
	))
		b.onclick = () => {
			mode = b.textContent
			sync()
			redraw()
		}
	for (const key of Object.keys(surfaces) as Surface[]) {
		const b = document.createElement("button")
		b.textContent = surfaces[key]
		b.onclick = () => {
			surface = key
			sync()
			resize()
		}
		el("surfaces").append(b)
	}
	matrix.append(document.createElement("span"))
	for (const part of DAYPARTS) {
		const title = document.createElement("span")
		title.textContent = part
		matrix.append(title)
	}
	for (const condition of SKY_CONDITIONS) {
		const title = document.createElement("span")
		title.textContent = condition.replace("-", " ")
		matrix.append(title)
		for (const part of DAYPARTS) {
			const cell = pane(condition, part, mark)
			cells.push(cell)
			matrix.append(cell.node)
			cell.node.onclick = () => {
				active = cell
				select(condition, part)
				sync()
			}
		}
	}
	matrix.onkeydown = (e) => {
		const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[
			e.key
		]
		if (!delta) return
		e.preventDefault()
		const next = cells[cells.indexOf(active) + delta]
		next?.node.focus()
		next?.node.click()
	}
	mono.onload = () => {
		if (matrix.clientWidth) redraw()
	}
	let request:
		| { blend?: string | undefined; amount?: number | undefined }
		| undefined
	return {
		start(key: Surface, blend?: string, amount?: number, time = 0) {
			surface = key
			seconds = time
			mode = "trials"
			request = { blend, amount }
		},
		show(condition: SkyCondition, part: Daypart, painter: typeof frame) {
			active = cells.find((c) => c.condition === condition && c.part === part)!
			frame = painter
			stamp = ""
			if (!mono.src) mono.src = grainImage({ mono: true }).slice(5, -2)
			if (request) {
				const recipe = library(active, surface)
				if (request.blend) recipe.blend = request.blend
				if (request.amount !== undefined)
					recipe.grain = Math.round(request.amount * 1000) / 10
				draft(slot(active), recipe)
				request = undefined
			}
			sync()
			resize()
			if (!loaded)
				void book.load().then(() => {
					loaded = true
					if (matrix.clientWidth) {
						sync()
						redraw()
					}
				})
		},
		resize,
		redraw,
	}
}
