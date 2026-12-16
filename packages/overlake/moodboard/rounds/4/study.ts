import { animateSky } from "../../../skybox/animate.ts"
import { grainImage } from "../../../src/grain.ts"
import { skyPalette } from "../../../src/sky.ts"
import { knobValue, type Scene, type Settings } from "../../scene.ts"
import type { Study } from "./cards.ts"
import { crosses, print, type Print } from "./material.ts"
import {
	encode,
	cutPath,
	GRID,
	readExport,
	readPath,
	svg,
	uuidForm,
} from "./uuid.ts"

const prefix = "019b20ce-71ce-7a38-8c37-1c7c4d6b"
const twins = [prefix + "0469", prefix + "04be"]
const week = Array.from({ length: 7 }, (_, i) => prefix + (1200 + i))
const original = week[1]!
const names = [
	"monday",
	"tuesday",
	"wednesday",
	"thursday",
	"friday",
	"saturday",
	"sunday",
]
const pathFor = (id: string, radius = 0.49) => cutPath(encode(id), radius)
function drawing(path: string) {
	return (
		'<svg viewBox="0 0 117 117" aria-hidden="true"><path fill="currentColor" d="' +
		path +
		'"/></svg>'
	)
}
function sign(
	id: string,
	radius: number,
	x: number,
	y: number,
	size: number,
	alpha: number,
): Print {
	const path = new Path2D()
	path.addPath(
		new Path2D(pathFor(id, radius)),
		new DOMMatrix().translate(x - size / 2, y - size / 2).scale(size / GRID),
	)
	return { path, alpha }
}

export function sketch(card: Study, settings: Settings) {
	const mini = document.createElement("div")
	mini.className = "mini"
	mini.dataset.palette = skyPalette(settings.condition, settings.daypart)
	const [left, width] = card.strip
	mini.innerHTML =
		'<i class="band" style="left:' +
		100 * left +
		"%;width:" +
		100 * width +
		'%"></i>'
	const label = document.createElement("span")
	label.className = "sample-mini"
	if (card.suit === "Sinko")
		label.textContent = card.layout === "hours" ? "07:46" : "Aa"
	else if (card.suit === "Plus signs") {
		label.classList.add("plus-mini")
		label.textContent = card.layout === "rule" ? "+ + +" : "+ + +\n+ + +\n+ + +"
		label.style.fontWeight = String(
			knobValue(card, settings, "weight") * 120 + 100,
		)
	} else
		label.innerHTML = drawing(
			pathFor(card.layout === "twins" ? twins[0]! : original),
		)
	mini.append(label)
	return mini
}

export function mount(
	card: Study,
	initial: Settings,
	parent: HTMLElement,
): Scene {
	const { layout, finish, strip } = card
	const screen = document.createElement("div")
	screen.className = "screen study fourth"
	screen.dataset.card = card.id
	screen.dataset.layout = layout
	screen.dataset.material = finish
	screen.style.setProperty("--left", strip[0] * 100 + "%")
	screen.style.setProperty("--width", strip[1] * 100 + "%")
	screen.innerHTML =
		'<div class="fill grain grain-ground"></div><div class="pane"><canvas class="fill weather"></canvas><div class="fill diffuse"></div><canvas class="fill grain grain-sky"></canvas><canvas class="fill rim"></canvas></div><div class="sheet"></div>'
	parent.append(screen)
	const get = <T extends HTMLElement = HTMLElement>(q: string) =>
		screen.querySelector<T>(q)!
	const sheet = get(".sheet"),
		rim = get<HTMLCanvasElement>(".rim")
	get(".grain-ground").style.backgroundImage = grainImage()
	const plus = layout === "field" || layout === "rule"
	if (plus && finish === "ink") {
		rim.classList.add("on-paper")
		screen.insertBefore(rim, sheet)
	}
	let settings = initial
	const k = (key: string) => knobValue(card, settings, key)
	function stamp() {
		const w = rim.clientWidth,
			h = rim.clientHeight
		if (!w || !h) return
		const prints: Print[] = []
		if (layout === "scales") {
			const big = Math.floor(Math.min(w * 0.221, h * 0.24, 148))
			const sizes = [
				Math.min(32, Math.round(big * 0.42)),
				Math.min(72, Math.round(big * 0.66)),
				big,
			]
			sheet.innerHTML = '<div class="material-name">' + finish + "</div>"
			sizes.forEach((size, i) => {
				const alpha = [
					k("small"),
					Math.sqrt(k("small") * k("large")),
					k("large"),
				][i]!
				const levels = [
					Math.max(0.02, alpha - 0.05),
					alpha,
					Math.min(0.99, alpha + 0.1),
				]
				const y = [0.24, 0.5, 0.795][i]!
				const row = document.createElement("div")
				row.className = "scale-row"
				row.style.top = y * 100 + "%"
				row.innerHTML =
					"<span>" +
					size +
					" px</span><div>" +
					levels.map((n) => n.toFixed(2)).join("　") +
					"</div>"
				sheet.append(row)
				levels.forEach((value, j) =>
					prints.push(
						sign(original, 0.49, w * (0.18 + j * 0.32), y * h, size, value),
					),
				)
			})
		}
		if (layout === "date") {
			const day = Number(settings.text ?? "2")
			get(".calendar").innerHTML =
				names[day] + "<br>" + (day + 14) + " december"
			prints.push(
				sign(
					week[day]!,
					k("radius"),
					w / 2,
					0.43 * h,
					Math.min(w * 0.69, h * 0.57),
					k("large"),
				),
			)
			const step = Math.min(w / 8.4, h * 0.11)
			week.forEach((id, i) =>
				prints.push(
					sign(
						id,
						k("radius"),
						w / 2 + (i - 3) * step,
						h * 0.84,
						step * 0.65,
						k("small"),
					),
				),
			)
		}
		if (layout === "hours")
			prints.push(
				sign(
					original,
					0.49,
					w * 0.5,
					h * 0.5,
					Math.min(w * 0.7, h * 0.56),
					k("contrast"),
				),
			)
		if (plus)
			prints.push({
				path: crosses(w, h, k("pitch"), k("weight"), layout === "rule"),
				alpha: k("contrast"),
			})
		print(screen, finish, prints, k("blur") || 2)
	}

	const editor =
		'<input class="edit-word" aria-label="Specimen text" spellcheck="false" maxLength="16">'
	if (layout === "key") {
		sheet.innerHTML =
			'<div class="proof"><div class="hero"></div></div><div class="spec"><div class="specimens"></div><div class="key-title">identity</div><input class="identifier" aria-label="UUID" spellcheck="false" maxLength="36"><div class="reading" role="status"></div><div class="actions"><button>new UUID</button><a download="sigil.svg">save SVG</a><button class="import-mark">read SVG</button><input type="file" accept=".svg,image/svg+xml" hidden></div></div>'
		const field = get<HTMLInputElement>(".identifier")
		const refresh = () => {
			const id = field.value.trim().toLowerCase()
			const link = get<HTMLAnchorElement>(".actions a")
			const status = get(".reading")
			if (!uuidForm.test(id)) {
				delete status.dataset.decoded
				status.textContent = "Enter a UUID in 8–4–4–4–12 form"
				field.setAttribute("aria-invalid", "true")
				link.removeAttribute("href")
				return
			}
			field.removeAttribute("aria-invalid")
			settings.text = id
			const mark = encode(id)
			const path = cutPath(mark, k("radius"))
			get(".hero").innerHTML = drawing(path)
			get(".specimens").innerHTML = drawing(path).repeat(3)
			link.href =
				"data:image/svg+xml;charset=utf-8," +
				encodeURIComponent(svg(mark, k("radius")))
			link.download = "sigil.svg"
			const decoded = readPath(path)
			status.textContent =
				decoded === id
					? "128 bits recovered from the artwork"
					: "Could not verify this mark"
			status.dataset.decoded = decoded
		}
		const pick = get<HTMLInputElement>(".actions input")
		get(".import-mark").onclick = () => pick.click()
		pick.onchange = async () => {
			const file = pick.files?.[0]
			if (!file) return
			pick.value = ""
			try {
				field.value = await readExport(file)
				refresh()
				get(".reading").textContent = "128 bits recovered from the file"
			} catch {
				get(".reading").textContent =
					"Could not read that file. Try a saved sigil."
			}
		}
		field.addEventListener("input", refresh)
		get(".actions button").onclick = () => {
			if (crypto.randomUUID) field.value = crypto.randomUUID()
			else {
				// randomUUID is unavailable when previewing from a LAN address.
				const bytes = crypto.getRandomValues(new Uint8Array(16))
				bytes[6] = (bytes[6]! & 15) | 64
				bytes[8] = (bytes[8]! & 63) | 128
				field.value = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
					.join("")
					.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5")
			}
			refresh()
		}
	}
	if (layout === "date") {
		sheet.innerHTML =
			'<div class="day-copy"><div>7:46</div><button class="calendar"></button></div>'
		get(".calendar").onclick = () => {
			settings.text = String((Number(settings.text ?? "2") + 1) % 7)
			stamp()
		}
	}
	if (layout === "field")
		sheet.innerHTML =
			'<div class="field-copy"><div>east ridge</div><span>field notes　/　07</span></div>'
	if (layout === "rule")
		sheet.innerHTML =
			'<div class="agenda"><div>09:30<span>studio visit</span></div><div>11:15<span>design review</span></div></div>'
	if (layout === "pair" || layout === "weights" || layout === "counter") {
		sheet.innerHTML =
			'<div class="type-list"></div><div class="type-editor">' +
			editor +
			"<span></span></div>"
		const input = get<HTMLInputElement>(".edit-word")
		input.addEventListener("input", () => {
			settings.text = input.value
			setType()
		})
	}
	if (layout === "alphabet") {
		const alphabet = document.createElement("div")
		alphabet.className = "alphabet"
		// cspell:ignore OPQRSTUVWXYZÆÞ
		for (const row of [
			"ABCDEFGHIJKLMN",
			"OPQRSTUVWXYZÆÞ",
			"abcdefghijklmn",
			"opqrstuvwxyzæþ",
			"0123456789:;.,",
		]) {
			const line = document.createElement("div")
			line.textContent = row
			alphabet.append(line)
		}
		sheet.append(alphabet)
	}
	if (layout === "hours")
		sheet.innerHTML =
			'<div class="departure"><span>next departure</span><div>07:46</div><span>east ridge</span><p>platform 3　 /　via cedar lake</p></div>'
	function setType() {
		const list = get(".type-list")
		const input = get<HTMLInputElement>(".edit-word")
		const sample = input.value
		const lines =
			layout === "pair"
				? [k("weight"), k("weight")]
				: layout === "weights"
					? [200, k("light"), k("heavy"), 800]
					: [k("weight"), k("weight"), k("weight")]
		list.replaceChildren()
		lines.forEach((weight, i) => {
			const row = document.createElement("div")
			const face = i === 0 && layout === "pair" ? "Grid" : "Melt"
			const label = document.createElement("span")
			const letters = document.createElement("div")
			label.textContent =
				layout === "pair" ? face + "　" + weight : String(weight)
			letters.textContent = sample
			letters.style.fontFamily = "Sinko" + face + ", Brahmin, sans-serif"
			letters.style.fontWeight = String(weight)
			row.append(label, letters)
			list.append(row)
			const stack = screen.clientHeight >= screen.clientWidth
			const size = Math.min(
				(list.clientHeight / lines.length) * 0.88,
				((list.clientWidth - (stack ? 0 : label.clientWidth)) * 1.64) /
					Math.max(1, sample.length),
			)
			letters.style.fontSize =
				(layout === "counter" ? Math.min(size, [144, 52, 22][i]!) : size) + "px"
			if (letters.scrollWidth > letters.clientWidth)
				letters.style.fontSize =
					(parseFloat(letters.style.fontSize) * letters.clientWidth) /
						letters.scrollWidth +
					"px"
			if (layout === "counter")
				label.textContent =
					Math.round(parseFloat(letters.style.fontSize)) + " px"
		})
		get(".type-editor span").textContent = /[^a-zA-Z0-9æÆþÞ:.,; ]/.test(sample)
			? "Outside Sinko’s alphabet"
			: "edit specimen"
	}
	function update(next: Settings) {
		settings = next
		const palette = skyPalette(settings.condition, settings.daypart)
		if (screen.dataset.palette !== palette) screen.dataset.palette = palette
		screen.dataset.depth = settings.depth
		screen.dataset.grain = settings.grain
		screen.style.setProperty("--strength", String(k("grain")))
		screen.style.setProperty("--weight", String(k("weight")))
		if (layout === "twins") {
			sheet.innerHTML = twins
				.map((id) => {
					const path = pathFor(id, k("radius"))
					const decoded = readPath(path)
					return (
						"<div>" +
						drawing(path) +
						'<div class="serial">' +
						decoded.slice(0, -4) +
						"<b>" +
						decoded.slice(-4) +
						"</b></div></div>"
					)
				})
				.join("")
		}
		if (layout === "key") {
			const input = get<HTMLInputElement>(".identifier")
			input.value = settings.text ?? original
			input.dispatchEvent(new Event("input"))
		}
		if (screen.querySelector(".edit-word")) {
			get<HTMLInputElement>(".edit-word").value =
				settings.text ??
				{ pair: "overlake", weights: "Sinko", counter: "a8e6 rn m" }[
					layout as "pair" | "weights" | "counter"
				]
			setType()
		}
		stamp()
	}
	screen.addEventListener("keydown", (e) => {
		if (
			e.target instanceof HTMLInputElement &&
			(e.key === "Enter" || e.key === "Escape")
		) {
			e.stopPropagation()
			e.target.blur()
		}
	})
	update(initial)
	const sky = animateSky(get<HTMLCanvasElement>(".weather"))
	if (!sky) get(".pane").classList.add("fallback")
	const sizes = new ResizeObserver(() => {
		stamp()
		if (screen.querySelector(".edit-word")) setType()
	})
	sizes.observe(screen)
	if (screen.querySelector(".edit-word"))
		void Promise.all(
			["Grid", "Melt"].map((face) =>
				document.fonts.load("400 80px Sinko" + face),
			),
		).then(() => {
			if (screen.isConnected) setType()
		})
	return {
		element: screen,
		update,
		cover(hidden) {
			if (sky) sky.lowPower = hidden
		},
		dispose() {
			sizes.disconnect()
			sky?.stop()
			screen.remove()
		},
	}
}
