import { render } from "@atom.io/spa"
import { DAYPARTS, SKY_CONDITIONS, skyPalette } from "../src/sky.ts"
import {
	Horizon,
	LockScreen,
	Reading,
	SigilsInTheCorner,
	StartOnTheLand,
} from "../stories/Skylights.demo.tsx"
import { sceneFor } from "./scene.ts"

const studies = [
	["today", SigilsInTheCorner, "rain-day"],
	["lock", LockScreen, "rain-dusk"],
	["reading", Reading, "partly-cloudy-dawn"],
	["horizon", Horizon, "partly-cloudy-dusk"],
	["start", StartOnTheLand, "snow-day"],
] as const
const root = document.documentElement
const host = document.querySelector("main")!
const footer = document.querySelector("footer")!
const nav = document.querySelector("nav")!
const sky = document.querySelector<HTMLAnchorElement>("#sky")!
const power = document.querySelector<HTMLSelectElement>("#power")!
const weather = document.querySelector<HTMLSelectElement>("#weather")!
const time = document.querySelector<HTMLSelectElement>("#time")!
for (const value of SKY_CONDITIONS)
	weather.add(new Option(value.replace("-", " "), value))
for (const value of DAYPARTS) time.add(new Option(value, value))
for (const [name, , preset] of studies) {
	const a = document.createElement("a")
	a.textContent = name
	a.href = "#" + name + "/" + preset
	nav.append(a)
}

let view: ReturnType<typeof render> | undefined
function show() {
	const [key, palette] = location.hash.slice(1).split("/")
	const [name, component, preset] =
		studies.find(([id]) => id === key) ?? studies[0]
	const { condition, daypart } = sceneFor(palette || preset)
	const selected = skyPalette(condition, daypart)
	root.dataset.palette = selected
	weather.value = condition
	time.value = daypart
	sky.href = "./index.html#" + selected
	for (const a of nav.querySelectorAll("a")) {
		if (a.textContent === name) a.setAttribute("aria-current", "page")
		else a.removeAttribute("aria-current")
	}
	if (host.dataset.design !== name) {
		view?.dispose()
		host.dataset.design = name
		view = render(component, host)
	}
}
weather.onchange = time.onchange = () => {
	location.hash = host.dataset.design + "/" + weather.value + "-" + time.value
}
power.onchange = () => {
	document.documentElement.dataset["skyWindows"] =
		power.value === "still" ? "still" : ""
}
document.querySelector<HTMLButtonElement>("#hide")!.onclick = () =>
	(footer.hidden = true)
host.onclick = () => (footer.hidden = false)
window.onkeydown = (e) => {
	if (e.key === "Escape") footer.hidden = false
}
window.onhashchange = show
show()
