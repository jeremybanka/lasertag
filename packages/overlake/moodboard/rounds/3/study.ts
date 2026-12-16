import { trial, count } from "./match.ts"
import { animateSky } from "../../../skybox/animate.ts"
import { grainImage } from "../../../src/grain.ts"
import { skyPalette } from "../../../src/sky.ts"
import { knobValue, type Scene, type Settings } from "../../scene.ts"
import type { Study } from "./cards.ts"
import { branches, glaze, sign } from "./glass.ts"

const files = [
	[
		"sheet-14-c",
		"east ridge",
		"Proof 3 · 4:12 pm",
		"The footbridge has moved upstream. The new crossing is marked in the margin.",
	],
	[
		"sheet-14-b",
		"east ridge",
		"Proof 2 · 1:45 pm",
		"The winter route leaves the creek just before the switchback.",
	],
	[
		"sheet-14-a",
		"east ridge",
		"Proof 1 · 9:30 am",
		"The first survey follows the old trail as far as the pass.",
	],
	["sheet-09", "cedar lake", "Field notes · yesterday", ""],
	["sheet-17", "north approach", "Contours · Monday", ""],
] as const
const people = [
	[
		"wren-o",
		"Wren Okafor",
		"11:18 am",
		"I moved the crossing on sheet 14. Could you check the bend just above the footbridge?",
	],
	[
		"wren-l",
		"Wren Lee",
		"10:42 am",
		"The prints are ready. I’ll leave them at the north desk.",
	],
	[
		"pilar",
		"Pilar Anand",
		"9:20 am",
		"The survey crew is back from Cedar Lake. We can take the east trail tomorrow.",
	],
	[
		"tom",
		"Tomas Lind",
		"Yesterday",
		"I sent you the view from the fire road. The new trail is just visible below the trees.",
	],
] as const

function ink(id: string, size: number, cells = 15, wear = 0.3) {
	return `<svg aria-hidden="true" data-identity="${id}" width="${size}" viewBox="0 0 60 60"><path fill="currentColor" d="${sign(id, 60, cells, wear)}"/></svg>`
}

export function mountStudy(
	card: Study,
	initial: Settings,
	parent: HTMLElement,
): Scene {
	const { layout, strip, finish, fir } = card
	const screen = document.createElement("div")
	screen.className = "screen study"
	screen.dataset.card = card.id
	screen.dataset.layout = layout
	if (fir) screen.dataset.fir = fir
	screen.style.setProperty("--left", strip[0] * 100 + "%")
	screen.style.setProperty("--width", strip[1] * 100 + "%")
	screen.innerHTML = `<div class="fill grain grain-ground"></div>
		<div class="pane"><canvas class="fill weather"></canvas><div class="fill cuts"></div>
		<canvas class="fill grain grain-sky"></canvas><canvas class="fill rim"></canvas></div>
		<div class="copy"></div>`
	parent.append(screen)
	const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
		screen.querySelector<T>(selector)!
	find(".grain-ground").style.backgroundImage = grainImage()
	const canvas = find<HTMLCanvasElement>(".weather")
	const pane = find(".pane")
	const cuts = find(".cuts")
	const texture = find<HTMLCanvasElement>(".grain-sky")
	const rim = find<HTMLCanvasElement>(".rim")
	const copy = find(".copy")
	if (finish === "paper") {
		rim.classList.add("paper-fir")
		screen.prepend(rim)
	}
	let settings = initial
	const k = (key: string) => knobValue(card, settings, key)
	const entries =
		layout === "people" ? people : layout === "pins" ? files.slice(0, 3) : files
	const selected = () => entries[k("item")] ?? entries[0]!
	let archived: string | undefined
	let asking = layout === "question"
	const day = () => new Date(Date.UTC(2026, 11, 15 + k("day")))

	const current = () =>
		trial(Math.min(count - 1, k("round")), card.variant ?? 0)
	function matching(size: number) {
		const { target, choices } = current()
		const round = k("round")
		const picked = settings.knobs.pick
		const finished = round === count
		const prompt =
			picked === undefined
				? "Which one matches the glass?"
				: picked === target
					? "That’s the one."
					: "Look for the underline."
		return `<h1>find it</h1><div class="quiz">
		<p aria-live="polite">${finished ? `${k("correct")} of ${count} matched` : prompt}</p>
		${finished ? "" : `<div class="choices">${choices.map((n, i) => `<button data-choice="${n}" aria-label="Choice ${i + 1}" ${picked === undefined ? "" : "disabled"} class="${picked !== undefined && target === n ? "answer" : ""} ${picked === n && n !== target ? "miss" : ""}">${ink("sheet-" + n, size, card.cells, card.ink)}</button>`).join("")}</div>`}
		${
			finished
				? '<button class="advance" data-action="retry">try again</button>'
				: `<small>${round + 1} of ${count}</small>${picked === undefined ? "" : `<button class="advance" data-action="next">${round + 1 === count ? "results" : "next"} →</button>`}`
		}
		</div>`
	}
	function content() {
		const [id, title, when, body] = selected()
		const size = k("size")
		const rows = () =>
			entries
				.map(([key, name, time], i) =>
					archived === key
						? ""
						: `<button data-item="${i}" aria-pressed="${id === key}">${ink(key, size)}<span>${name}<small>${time}</small></span></button>`,
				)
				.join("")
		if (layout === "match") copy.innerHTML = matching(size)
		else if (layout === "files" || layout === "question") {
			copy.innerHTML = `<div class="sheet-list" ${asking ? "inert" : ""}><h1>field notes</h1><div class="entries">${rows()}</div></div>
				${
					layout === "question" && asking
						? `<div class="veil"><div class="ask" role="dialog" aria-label="Archive sheet">
				${ink(id, size)}<div><h2>Archive ${title}?</h2><p>${when}</p>
				<button data-action="archive">archive</button><button data-action="keep">keep</button></div></div></div>`
						: ""
				}
				${layout === "question" && archived ? `<div class="undo">Archived ${title} · ${when} <button data-action="undo">undo</button></div>` : ""}`
		} else if (layout === "people") {
			copy.innerHTML = `<h1>people</h1><div class="entries">${rows()}</div><article aria-live="polite">
			${ink(id, 32)}<h2>${title}</h2><p>${body}</p></article>`
		} else if (layout === "pins") {
			copy.innerHTML = `<h1>${title}</h1><div class="byline">${ink(id, 32)}${when}</div><p class="extract" aria-live="polite">${body}</p>`
		} else if (layout === "clock") {
			const date = day()
			copy.innerHTML = `<div class="clock"><h1>4:31</h1><button data-action="tomorrow" title="Next day">${date.toLocaleDateString("en-GB", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" })}</button></div>`
		} else {
			copy.innerHTML = `<div class="trail-title"><h1>cedar lake</h1><p>East ridge &nbsp;·&nbsp; 6.4 km</p></div>
				<div class="trail"><h2>past the footbridge</h2><p>Follow the creek until the road falls quiet. At the second bend, take the path up through the firs.</p></div>`
		}
	}

	function stamp() {
		const { clientWidth: w, clientHeight: h } = pane
		const paths: Path2D[] = []
		cuts.replaceChildren()
		if (fir === "margin") {
			const width = rim.clientWidth
			const ctx = rim.getContext("2d")!
			const scale = Math.min(devicePixelRatio, 2)
			rim.width = Math.round(width * scale)
			rim.height = Math.round(h * scale)
			ctx.scale(scale, scale)
			ctx.fillStyle = getComputedStyle(screen).color
			ctx.globalAlpha = k("contrast")
			ctx.fill(branches(fir, width, h, settings.seed, k("boughs")))
		} else if (fir) {
			paths.push(branches(fir, w, h, settings.seed, k("boughs")))
		} else if (layout !== "people" && layout !== "question") {
			const clock = layout === "clock" || layout === "match"
			const pins = layout === "pins"
			const count = pins ? 3 : 1
			const size = Math.floor(
				clock
					? Math.min(w * 0.82, h * 0.54, layout === "match" ? 136 : Infinity)
					: pins
						? Math.min(k("size"), (w - 32) / 3)
						: Math.min(68, w * 0.48),
			)
			const gap = 7
			const pad = Math.min(22, w * 0.07)
			for (let i = 0; i < count; i++) {
				const x = Math.round(
					clock
						? (w - size) / 2
						: w - pad - size - (count - 1 - i) * (size + gap),
				)
				const y = Math.round(clock ? (h - size) / 2 : h - size - pad)
				const key =
					layout === "match"
						? "sheet-" + current().target
						: clock
							? day().toISOString().slice(0, 10)
							: pins
								? files[i]![0]
								: selected()[0]
				const shape = sign(key, size, card.cells, card.ink)
				const path = new Path2D()
				path.addPath(new Path2D(shape), new DOMMatrix().translate(x, y))
				paths.push(path)
				const mark = document.createElement(pins ? "button" : "div")
				mark.dataset.identity = key
				mark.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`
				mark.innerHTML = `<i style="clip-path:path('${shape}')"></i>`
				if (pins) {
					mark.dataset.item = String(i)
					mark.setAttribute("aria-label", files[i]![2])
					mark.setAttribute("aria-pressed", String(key === selected()[0]))
					mark.title = files[i]![2]
				}
				cuts.append(mark)
			}
		}
		glaze(
			texture,
			finish === "paper" ? undefined : rim,
			paths,
			finish,
			layout === "match" || layout === "files" ? 0.36 : k("contrast"),
		)
	}

	function update(next: Settings) {
		if (settings !== next) {
			asking = layout === "question"
			archived = undefined
		}
		settings = next
		const palette = skyPalette(settings.condition, settings.daypart)
		if (screen.dataset.palette !== palette) screen.dataset.palette = palette
		screen.dataset.grain = settings.grain
		screen.dataset.depth = settings.depth
		screen.dataset.finish = finish
		screen.style.setProperty("--strength", String(k("grain")))
		content()
		stamp()
	}
	screen.addEventListener("click", (event) => {
		const hit = (event.target as Element).closest("button")
		if (!hit) return
		const { item, action, choice } = hit.dataset
		if (layout === "match") {
			if (choice !== undefined) {
				settings.knobs.pick = Number(choice)
				if (Number(choice) === current().target)
					settings.knobs.correct = k("correct") + 1
			} else {
				delete settings.knobs.pick
				settings.knobs.round = action === "retry" ? 0 : k("round") + 1
				if (action === "retry") settings.knobs.correct = 0
			}
			content()
			if (choice === undefined) stamp()
			if (event.detail === 0)
				copy.querySelector<HTMLElement>("button:not(:disabled)")?.focus()
			return
		}
		if (item !== undefined) {
			settings.knobs.item = Number(item)
			asking = layout === "question"
			archived = undefined
		} else if (action === "tomorrow") settings.knobs.day = k("day") + 1
		else {
			asking = false
			archived = action === "archive" ? selected()[0] : undefined
		}
		update(settings)
		if (event.detail === 0) {
			const next = asking
				? '[data-action="keep"]'
				: action === "tomorrow"
					? '[data-action="tomorrow"]'
					: archived
						? '[data-action="undo"]'
						: `[data-item="${k("item")}"]`
			screen.querySelector<HTMLElement>(next)?.focus()
		}
	})
	update(settings)
	const sky = animateSky(canvas)
	if (!sky) pane.classList.add("fallback")
	const sizes = new ResizeObserver(stamp)
	sizes.observe(pane)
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
