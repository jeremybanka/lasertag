import { animateSky } from "../../../skybox/animate.ts"
import { grainImage } from "../../../src/grain.ts"
import { skyPalette } from "../../../src/sky.ts"
import { knobValue, type Settings, type Scene } from "../../scene.ts"
import { windowBox, type Study } from "./cards.ts"
import { coat, cross, engraving, mark, type Cut } from "./glass.ts"

const items = [
	["8e323c05-b79c-4759-8552-6654d0477fed", "Sound", "the narrows", "22:18"],
	["237fdb51-6601-4573-a308-74dfb57ccb67", "Tide", "port madison", "18:46"],
	["ac51dd58-a6ae-4a41-99f0-de66e966b1a4", "Drift", "cedar river", "31:05"],
] as const
const events = [
	["09:30", "studio visit"],
	["11:15", "design review"],
	["13:00", "lunch with june"],
	["15:45", "ferry home"],
]
const days = [
	"wednesday",
	"thursday",
	"friday",
	"saturday",
	"sunday",
	"monday",
	"tuesday",
]
function emblem(id: string) {
	return (
		'<svg aria-hidden="true" viewBox="0 0 150 150"><path fill="currentColor" d="' +
		engraving(id, 150) +
		'"/></svg>'
	)
}
const corners = (count = 4) =>
	Array.from(
		{ length: count },
		(_, i) =>
			'<i class="joint" style="left:' +
			(100 * (i % Math.sqrt(count))) / (Math.sqrt(count) - 1) +
			"%;top:" +
			(100 * Math.floor(i / Math.sqrt(count))) / (Math.sqrt(count) - 1) +
			'%"></i>',
	).join("")
function box(element: HTMLElement, card: Study, portrait: boolean) {
	const [x, y, r, b] = windowBox(card.layout, portrait)
	Object.assign(element.style, {
		left: x * 100 + "%",
		top: y * 100 + "%",
		width: (r - x) * 100 + "%",
		height: (b - y) * 100 + "%",
	})
}
export function sketch(card: Study, settings: Settings) {
	const mini = document.createElement("div")
	mini.className = "mini fifth-preview"
	mini.dataset.palette = skyPalette(settings.condition, settings.daypart)
	mini.innerHTML = '<i class="band"></i>'
	box(mini.firstElementChild as HTMLElement, card, false)
	const icon = document.createElement("span")
	if (card.suit === "Intervals")
		icon.textContent =
			card.layout === "corners"
				? "+   +   +\n+   +   +\n+   +   +"
				: card.layout === "ends"
					? "+             +"
					: "+ + + +\n+ + + +"
	else icon.innerHTML = emblem(items[0][0])
	icon.dataset.layout = card.layout
	mini.append(icon)
	return mini
}

export function mount(
	card: Study,
	initial: Settings,
	parent: HTMLElement,
): Scene {
	const { layout, material } = card
	const screen = document.createElement("div")
	screen.className = "screen study fifth"
	screen.dataset.layout = layout
	screen.dataset.card = card.id
	screen.dataset.surface = material
	screen.innerHTML =
		'<div class="fill grain grain-ground"></div><div class="pane"><canvas class="fill weather"></canvas><div class="fill relief"><div class="fill tint"></div></div><canvas class="fill grain grain-sky"></canvas><canvas class="fill rim"></canvas></div><div class="fill composition"></div>'
	parent.append(screen)
	const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
		screen.querySelector<T>(selector)!
	const face = get(".composition"),
		pane = get(".pane")
	get(".grain-ground").style.backgroundImage = grainImage()
	let settings = initial
	const k = (name: string) => knobValue(card, settings, name)
	const selected = () => {
		const index = Number(settings.text)
		return Number.isInteger(index) &&
			index >= 0 &&
			index < (layout === "weather" ? 7 : items.length)
			? index
			: 0
	}
	// Reuse the static glass on palette, tint and grain changes.
	let lastStamp = ""
	function paint() {
		box(pane, card, screen.clientWidth <= screen.clientHeight)
		const w = pane.clientWidth,
			h = pane.clientHeight
		if (!w || !h) return
		const stamp = [
			w,
			h,
			pane.offsetLeft,
			pane.offsetTop,
			devicePixelRatio,
			selected(),
			k("edge"),
			k("pitch"),
			k("stroke"),
		].join()
		if (stamp === lastStamp) return
		lastStamp = stamp
		const size = Math.min(w, h)
		const cuts: Cut[] = []
		const center = (id: string, ratio: number, y = 0.5) =>
			cuts.push(mark(id, w / 2, y * h, size * ratio))
		switch (layout) {
			case "sleeve":
				center(items[selected()]![0], 0.66)
				break
			case "files": {
				center(items[selected()]![0], 0.55, 0.4)
				const step = Math.min(0.22 * w, 0.31 * h)
				const buttons = face.querySelectorAll<HTMLElement>(".glass-choice")
				items.forEach(([id], i) => {
					const x = w / 2 + (i - 1) * step,
						y = h * 0.84,
						side = Math.min(
							80,
							Math.max(62, size * 0.125),
							step * 0.86,
							h * 0.26,
						)
					cuts.push(mark(id, x, y, side, true))
					const target = buttons[i]!
					target.style.left = pane.offsetLeft + x + "px"
					target.style.top = pane.offsetTop + y + "px"
					target.style.width = target.style.height =
						Math.max(44, side + 8) + "px"
				})
				break
			}
			case "field": {
				const path = new Path2D(),
					step = k("pitch")
				const nx = Math.floor(w / step),
					ny = Math.floor(h / step)
				for (let i = 0; i < nx; i++)
					for (let j = 0; j < ny; j++)
						cross(
							path,
							w / 2 + step * (i - (nx - 1) / 2),
							h / 2 + step * (j - (ny - 1) / 2),
							18,
							k("stroke"),
						)
				cuts.push({ path })
				break
			}
			case "weather":
				center("2026-12-" + (selected() + 16), 0.54)
				break
			case "letter":
				cuts.push(
					mark(items[1][0], w * 0.18, h * 0.5, Math.min(h * 0.58, w * 0.19)),
				)
				break
			case "stamp":
				center(items[2][0], 0.71)
				break
		}
		coat(pane, cuts, material, k("edge"))
	}
	const appointments = events.map(
		([time, label]) =>
			"<div><time>" + time + "</time><span>" + label + "</span></div>",
	)
	const edit =
		'<input class="set-word" aria-label="Display name" maxLength="12" spellcheck="false" autocomplete="off">'
	switch (layout) {
		case "sleeve":
			face.innerHTML =
				'<div class="sleeve">' +
				corners() +
				'<span>field recordings</span><button aria-label="Next record"><strong></strong><span></span></button><div class="track"><span></span><span></span></div></div>'
			break
		case "files":
			face.innerHTML =
				'<div class="library"><div class="library-title">collections</div>' +
				items
					.map(
						([id, name, place], i) =>
							'<button data-select="' +
							i +
							'">' +
							emblem(id) +
							"<span>" +
							name +
							"<span>" +
							place +
							"</span></span></button>",
					)
					.join("") +
				"</div>"
			for (const [i, [, name]] of items.entries()) {
				const button = document.createElement("button")
				button.className = "glass-choice"
				button.dataset.select = String(i)
				button.setAttribute("aria-label", "Select " + name)
				face.append(button)
			}
			break
		case "corners":
			face.innerHTML =
				'<div class="plan"><div class="folio">wednesday<span>16 december</span></div><div class="blocks">' +
				corners(9) +
				appointments.join("") +
				"</div></div>"
			break
		case "ends":
			face.innerHTML =
				'<div class="bookends">' +
				appointments.slice(0, 2).join("") +
				'<i class="joint"></i><i class="joint"></i></div>'
			break
		case "field":
			face.innerHTML =
				'<div class="session"><div class="lockup">' +
				emblem(items[2][0]) +
				'<span>Drift</span></div><div class="where">cedar river</div><span>field recording　 /　03</span></div>'
			break
		case "weather":
			face.innerHTML =
				'<div class="almanac"><button aria-label="Next day"></button><div class="now"></div><span class="conditions"></span></div>'
			break
		case "letter":
			face.innerHTML =
				'<div class="message"><span>16 december</span><p>I left the recorder on the sill.<br>You can hear the ferry through the snow.</p><div class="lockup">' +
				emblem(items[1][0]) +
				"<span>June</span></div></div>"
			break
		case "stamp":
			face.innerHTML = '<div class="under-seal">' + edit + "</div>"
			break
	}
	const input = screen.querySelector<HTMLInputElement>(".set-word")
	if (input) {
		input.addEventListener("input", () => {
			settings.text = input.value
			screen.style.setProperty(
				"--length",
				String(Math.max(4, input.value.length)),
			)
		})
		input.onkeydown = (e) => {
			if (e.key === "Enter" || e.key === "Escape") {
				e.stopPropagation()
				input.blur()
			}
		}
		input.onfocus = () => input.select()
	}
	function content() {
		if (layout === "sleeve") {
			const i = selected()
			const [, name, place, time] = items[i]!
			get(".sleeve strong").textContent = name
			get(".sleeve button span").textContent = place
			get(".track span").textContent = "no. 0" + (i + 1)
			get(".track span:last-child").textContent = time
		}
		if (layout === "files")
			for (const button of face.querySelectorAll<HTMLButtonElement>("button"))
				button.setAttribute(
					"aria-pressed",
					String(Number(button.dataset.select) === selected()),
				)
		if (layout === "weather") {
			const day = selected()
			get(".almanac button").textContent =
				days[day] + ", " + (16 + day) + " december"
			get(".now").textContent = {
				day: "1:12",
				night: "10:24",
				dusk: "4:18",
				dawn: "7:46",
			}[settings.daypart]
			get(".conditions").textContent =
				settings.condition.replace("-", " ") +
				"　 /　" +
				{ snow: 0, rain: 6, cloudy: 8, clear: 10, "partly-cloudy": 7 }[
					settings.condition
				] +
				"°"
		}
		if (input) {
			input.value = settings.text ?? "Drift"
			screen.style.setProperty(
				"--length",
				String(Math.max(4, input.value.length)),
			)
		}
	}
	face.addEventListener("click", (event) => {
		const button = (event.target as HTMLElement).closest("button")
		if (!button) return
		settings.text =
			button.dataset.select ??
			String((selected() + 1) % (layout === "weather" ? 7 : 3))
		content()
		paint()
	})
	function update(next: Settings) {
		settings = next
		const palette = skyPalette(settings.condition, settings.daypart)
		if (screen.dataset.palette !== palette) screen.dataset.palette = palette
		screen.dataset.grain = settings.grain
		screen.dataset.depth = settings.depth
		const style = screen.style
		for (const [key, value] of Object.entries({
			tone: k("tone"),
			strength: k("grain"),
			blur: (k("blur") || 2) + "px",
			stroke: (k("stroke") || 1.5) + "px",
		}))
			style.setProperty("--" + key, String(value))
		content()
		paint()
	}
	update(initial)
	const sky = animateSky(get<HTMLCanvasElement>(".weather"))
	if (!sky) pane.classList.add("fallback")
	const observer = new ResizeObserver(paint)
	observer.observe(screen)
	return {
		element: screen,
		update,
		cover(hidden) {
			if (sky) sky.lowPower = hidden
		},
		dispose() {
			observer.disconnect()
			sky?.stop()
			screen.remove()
		},
	}
}
