import { sigilTokenPath } from "../../../src/sigil-token.ts"
import type { Daypart, SkyCondition } from "../../../src/sky.ts"
import {
	DAYPARTS,
	SKIES,
	SKY_CONDITIONS,
	skyPalette,
} from "../../../src/sky.ts"
import { animateSky } from "../../../src/weather/animate.ts"
import { paint } from "../../../src/weather/paint.ts"
import type { Scene, Settings } from "../../scene.ts"
import { knobValue } from "../../scene.ts"
import type { Study } from "./cards.ts"
import type { Box, Cell, Look, Rgb, Tokens } from "./press.ts"
import { hexToRgb, noiseAt, press } from "./press.ts"

const FACES: Record<Study[`layout`], string> = {
	page: `<div class="column"><h1>thursday</h1><ul>
		<li><b>Studio visit</b><span>9:30, second floor</span></li>
		<li><b>Design review</b><span>11:15, with June</span></li>
		<li><b>Lunch</b><span>13:00, the market</span></li>
		<li><b>Ferry home</b><span>18:40, pier 52</span></li></ul></div>
		<div class="strip" data-pane></div>`,
	lock: `<div class="window" data-pane><div class="words" data-words>
		<strong>6:40</strong><p>westbound, pier 52</p>
		<small>Boarding now. Walk-on passengers use the upper gate until five minutes before departure.</small></div>
		<i class="corner" data-seal="pier 52"></i></div>
		<div class="aside"><h2>later today</h2><ul>
		<li><b>7:30</b><span>westbound</span></li>
		<li><b>8:20</b><span>westbound</span></li>
		<li><b>9:05</b><span>eastbound</span></li></ul></div>`,
	tiles: `<h2>start</h2><div class="tiles6">${[
		`Departures`,
		`Tickets`,
		`Weather`,
		`Messages`,
		`Map`,
		`Photos`,
		`Field recordings`,
	]
		.map(
			(name, i) =>
				`<div data-pane class="${i === 0 || i === 6 ? `wide` : ``}"><span data-words>${name}</span></div>`,
		)
		.join(``)}</div>`,
	list: `<div class="column"><h1>messages</h1></div><div class="window" data-pane><ul data-words>
		<li><b>June Park</b><span>I left the recorder on the sill. You can hear the ferry.</span></li>
		<li><b>Harbor office</b><span>The upper gate is closed until Monday. Use the ramp.</span></li>
		<li><b>Sam Lind</b><span>Can we move the review to four? The light is better.</span></li>
		<li><b>Ada Moss</b><span>Three new photographs from the ridge.</span></li></ul></div>`,
	seals: `<div class="column"><h1>field notes</h1><ul>
		<li><b>The narrows</b><span>22 minutes</span></li>
		<li><b>Port Madison</b><span>18 minutes</span></li>
		<li><b>Cedar River</b><span>31 minutes</span></li></ul></div>
		<div class="window" data-pane><i class="large" data-seal="the narrows"></i>
		<div class="row"><i data-seal="the narrows" data-small></i><i data-seal="port madison" data-small></i><i data-seal="cedar river" data-small></i></div></div>`,
}
const WALLS: Record<NonNullable<Study[`wall`]>, string> = {
	paper: `<p>6:40</p><small>westbound</small>`,
	split: `<p>6:40</p><small>westbound</small><div class="half" data-pane></div>`,
	type: `<div class="all" data-pane></div><div class="words" data-words><p>6:40</p><small>westbound</small></div>`,
	seals: `<div class="all" data-pane></div><i class="large" data-seal="the narrows"></i><i class="little" data-seal="cedar river" data-small></i>`,
}

/** A name as 32 bits, which fills a 15 by 15 seal. */
function bitsOf(name: string): string {
	let hash = 2166136261
	for (const letter of name)
		hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619)
	return (hash >>> 0).toString(2).padStart(32, `0`)
}

const WHITE = `#ffffff`

/** Registered colors compute to `rgb()`, and the rest stay as written. */
function toRgb(color: string): Rgb {
	if (color.startsWith(`#`)) return hexToRgb(color)
	return (color.match(/[\d.]+/g) ?? [0, 0, 0])
		.slice(0, 3)
		.map((v) => Number(v) / 255) as Rgb
}

export function sketch(card: Study, settings: Settings): HTMLElement {
	const mini = document.createElement(`div`)
	mini.className = `mini sixth-mini`
	if (card.wall) {
		mini.dataset[`wall`] = card.wall
		for (const daypart of DAYPARTS)
			for (const condition of SKY_CONDITIONS) {
				const dot = document.createElement(`i`)
				dot.dataset[`palette`] = skyPalette(condition, daypart)
				mini.append(dot)
			}
		return mini
	}
	mini.dataset[`palette`] = skyPalette(settings.condition, settings.daypart)
	mini.dataset[`layout`] = card.layout
	mini.innerHTML = `<i></i><span>Aa</span>`
	return mini
}

/** What the library's grain does to a color now: texture, and drift. */
function grainNow(
	noise: HTMLCanvasElement,
	page: string,
	blend: string,
	opacity: number,
): { texture: number; drift: number } {
	const canvas = document.createElement(`canvas`)
	canvas.width = canvas.height = 128
	const ctx = canvas.getContext(`2d`, { willReadFrequently: true })
	if (!ctx) return { texture: 0, drift: 0 }
	const lightness = () => {
		const { data } = ctx.getImageData(0, 0, 128, 128)
		let sum = 0
		let squares = 0
		for (let i = 0; i < data.length; i += 4) {
			const [r = 0, g = 0, b = 0] = [0, 1, 2].map((at) => {
				const v = (data[i + at] ?? 0) / 255
				return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
			})
			const l =
				0.2104542553 *
					Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) +
				0.793617785 *
					Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) -
				0.0040720468 *
					Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
			sum += l
			squares += l * l
		}
		const count = data.length / 4
		const mean = sum / count
		return [
			mean,
			Math.sqrt(Math.max(0, squares / count - mean * mean)),
		] as const
	}
	ctx.fillStyle = page
	ctx.fillRect(0, 0, 128, 128)
	const [before] = lightness()
	ctx.globalAlpha = opacity
	ctx.globalCompositeOperation = blend as GlobalCompositeOperation
	ctx.drawImage(noise, 0, 0)
	const [after, spread] = lightness()
	return { texture: spread * 100, drift: (after - before) * 100 }
}

type Place = {
	element: HTMLElement
	condition: SkyCondition
	daypart: Daypart
	cell: Cell
}

export function mount(
	card: Study,
	initial: Settings,
	parent: HTMLElement,
): Scene {
	const screen = document.createElement(`div`)
	screen.className = `screen sixth`
	screen.dataset[`card`] = card.id
	const weather = document.createElement(`canvas`)
	weather.className = `weather`
	const sheet = document.createElement(`canvas`)
	sheet.className = `fill sheet6`
	screen.append(weather, sheet)
	parent.append(screen)

	let settings = initial
	let comparing = false
	let disposed = false
	let pass = 0
	let tell: (text: string) => void = () => {}
	let measured = 0
	const plate = press(sheet)
	const seals = document.createElement(`canvas`)
	const places: Place[] = []
	const k = (name: string) => knobValue(card, settings, name)
	const has = (name: string) => card.knobs?.[name] !== undefined

	const face = document.createElement(`div`)
	face.className = card.wall ? `fill wall` : `fill face`
	screen.append(face)
	const add = (
		html: string,
		kind: string,
		condition: SkyCondition,
		daypart: Daypart,
	) => {
		const element = document.createElement(`section`)
		element.className = `cell6`
		element.dataset[`kind`] = kind
		element.innerHTML = html
		face.append(element)
		places.push({ element, condition, daypart, cell: {} as Cell })
	}
	if (card.wall) {
		for (const condition of SKY_CONDITIONS)
			for (const daypart of DAYPARTS)
				add(WALLS[card.wall], card.wall, condition, daypart)
	} else
		add(FACES[card.layout], card.layout, initial.condition, initial.daypart)
	if (!card.look6.seal && !has(`seal`))
		for (const seal of screen.querySelectorAll(`[data-seal]`)) seal.remove()

	const look = (now: boolean, dark: boolean): Look => {
		const paper = settings.grain === `both` || settings.grain === `ground`
		const glass = settings.grain === `both` || settings.grain === `sky`
		const plain = { paper: 1.8, glass: 2.2 }
		return {
			speckle: 1,
			whole: false,
			exposed: false,
			...card.look6,
			now,
			paperGrain: paper
				? dark && has(`dark`)
					? k(`dark`)
					: has(`paper`)
						? k(`paper`)
						: plain.paper
				: 0,
			glassGrain: glass
				? has(`glass`)
					? k(`glass`)
					: has(`paper`)
						? k(`paper`)
						: plain.glass
				: 0,
			hold: k(`contrast`),
			calm: k(`calm`),
			color: has(`color`) ? k(`color`) : 1,
			seal: card.look6.seal ?? k(`seal`),
			smallSeal: has(`small`) ? k(`small`) : k(`seal`),
		}
	}

	const read = ({ element, condition, daypart }: Place): Tokens => {
		const sky = SKIES[skyPalette(condition, daypart)]
		const style = getComputedStyle(element)
		const token = (name: string) => style.getPropertyValue(name).trim()
		const tiles = card.layout === `tiles`
		const ramp = tiles
			? [1, 2, 3, 4].map((i) => `--sky-tile-${i}`)
			: [`--bg-sky`, `--bg-wash-1`, `--bg-wash-2`, `--bg-wash-3`]
		const kind = tiles ? `tile` : `glass`
		// Compared with now, a card with light ink goes back to the palette's.
		const ink = tiles ? sky.onTile : card.white && !comparing ? WHITE : sky.ink
		element.style.setProperty(`--ink6`, ink)
		return {
			page: hexToRgb(sky.page),
			ink: hexToRgb(ink),
			shade: hexToRgb(sky.tile),
			ramp: ramp.map((name) => toRgb(token(name))),
			paperBlend: token(`--grain-ground-blend`),
			paperOpacity: Number(token(`--grain-ground-opacity`)),
			glassBlend: token(`--grain-${kind}-blend`),
			glassOpacity:
				Number(token(`--grain-${kind}-opacity`)) *
				(card.layout === `list` ? 0.45 : 1),
		}
	}

	const layOut = () => {
		const bounds = screen.getBoundingClientRect()
		const boxOf = ({ left, top, width, height }: DOMRect): Box => [
			left - bounds.left,
			top - bounds.top,
			width,
			height,
		]
		const tight = (element: Element) => {
			const range = document.createRange()
			range.selectNodeContents(element)
			return boxOf(range.getBoundingClientRect())
		}
		for (const place of places) {
			const { element } = place
			const condition = card.wall ? place.condition : settings.condition
			const daypart = card.wall ? place.daypart : settings.daypart
			Object.assign(place, { condition, daypart })
			const name = skyPalette(condition, daypart)
			if (element.dataset[`palette`] !== name) element.dataset[`palette`] = name
			element.style.setProperty(
				`--offset6`,
				`${card.shadow && !comparing ? k(`offset`) : 0}px`,
			)
			const panes = [...element.querySelectorAll(`[data-pane]`)].map((pane) =>
				boxOf(pane.getBoundingClientRect()),
			)
			const left = Math.min(...panes.map(([x]) => x))
			const top = Math.min(...panes.map(([, y]) => y))
			const sky: Box = panes.length
				? [
						left,
						top,
						Math.max(...panes.map(([x, , w]) => x + w)) - left,
						Math.max(...panes.map(([, y, , h]) => y + h)) - top,
					]
				: [0, 0, 1, 1]
			place.cell = {
				box: boxOf(element.getBoundingClientRect()),
				panes,
				sky,
				words: [...element.querySelectorAll(`[data-words]`)].map(tight),
				look: look(comparing, SKIES[name].scheme === `dark`),
				tokens: read(place),
				ramped: card.layout === `tiles` || card.layout === `list`,
			}
		}
		const [x = 0, y = 0, w = 1, h = 1] = places[0]?.cell.sky ?? []
		Object.assign(weather.style, {
			left: `${x}px`,
			top: `${y}px`,
			width: `${w}px`,
			height: `${h}px`,
		})
		plate?.size(bounds.width, bounds.height)
		// Large seals in red and small ones in green, for the shader to tell apart.
		const ratio = plate?.ratio ?? 1
		seals.width = sheet.width
		seals.height = sheet.height
		const ctx = seals.getContext(`2d`)
		if (ctx) {
			ctx.fillStyle = `#000`
			ctx.fillRect(0, 0, seals.width, seals.height)
			for (const seal of screen.querySelectorAll<HTMLElement>(`[data-seal]`)) {
				const [sx, sy, side] = boxOf(seal.getBoundingClientRect())
				ctx.setTransform(ratio, 0, 0, ratio, sx * ratio, sy * ratio)
				ctx.fillStyle = seal.dataset[`small`] === undefined ? `#f00` : `#0f0`
				ctx.fill(
					new Path2D(sigilTokenPath(bitsOf(seal.dataset[`seal`] ?? ``), side)),
				)
			}
		}
		plate?.seals(seals)
	}

	const figure = (value: number) => value.toFixed(1)
	const span = (values: number[]) => {
		const [low, high] = [Math.min(...values), Math.max(...values)].map(figure)
		return low === high ? String(low) : `${low} to ${high}`
	}
	let noise: HTMLCanvasElement | undefined
	/** Both readings come from the frame on the screen, at its own density. */
	const measure = () => {
		if (!plate || comparing) return
		measured = performance.now()
		const cells = places.map(({ cell }) => cell)
		const parts: string[] = []
		if (cells[0]?.words.length) {
			const held = cells.map(plate.contrast)
			plate.draw(
				cells.map((cell) => ({ ...cell, look: { ...cell.look, now: true } })),
			)
			const now = cells.map(plate.contrast)
			plate.draw(cells)
			parts.push(`behind the words ${span(held)} to 1, now ${span(now)}`)
		} else if (has(`paper`) && noise) {
			const found = places.map(({ condition, daypart, cell }) =>
				grainNow(
					noise as HTMLCanvasElement,
					SKIES[skyPalette(condition, daypart)].page,
					cell.tokens.paperBlend,
					cell.tokens.paperOpacity,
				),
			)
			const drift = Math.max(...found.map((each) => Math.abs(each.drift)))
			parts.push(
				`paper grain ${figure(k(`paper`))}${has(`dark`) ? ` and ${figure(k(`dark`))}` : ``}, now ${span(found.map((each) => each.texture))} and the page shifts ${figure(drift)}`,
			)
		}
		if (!parts.length) return tell(``)
		settings.text = `${parts.join(`, `)}, ${screen.clientWidth}x${screen.clientHeight} at ${plate.ratio}x`
		tell(parts.join(`, `))
	}
	const draw = (fresh = false) => {
		if (!plate) return
		plate.draw(places.map(({ cell }) => cell))
		if (fresh || performance.now() - measured > 1500) measure()
	}

	// One sky moves. Twenty are each painted once and kept.
	let painter: ReturnType<typeof paint> = null
	let moving: ReturnType<typeof animateSky> = null
	let painted = ``
	const wallpaper = async () => {
		const mine = ++pass
		const key = `${weather.style.width} ${weather.style.height} ${devicePixelRatio}`
		if (!places[0]?.cell.panes.length || painted === key) return draw(true)
		painter ??= paint(weather, { preserve: true })
		for (const [i, { condition, daypart }] of places.entries()) {
			if (i % 4 === 0) await new Promise(requestAnimationFrame)
			if (disposed || mine !== pass) return
			painter?.draw({ condition, daypart }, 12)
			plate?.sky(i, weather)
			if (i % 4 === 3) plate?.draw(places.map(({ cell }) => cell))
		}
		painted = key
		draw(true)
	}
	const refresh = () => {
		if (disposed || !screen.clientWidth) return
		layOut()
		measured = 0
		if (card.wall) void wallpaper()
		else if (moving) moving.redraw()
		else draw(true)
	}

	const start = async () => {
		const [found] = await Promise.all([
			noiseAt(Math.min(2, devicePixelRatio || 1), card.coarse ?? 1),
			document.fonts.ready,
		])
		if (disposed || !plate) return
		noise = found.canvas
		plate.noise(found)
		layOut()
		if (!card.wall)
			moving = animateSky(weather, {
				scene: () => ({
					condition: settings.condition,
					daypart: settings.daypart,
				}),
				onDraw() {
					plate.sky(0, weather)
					draw()
				},
			})
		refresh()
	}
	void start()
	const sizes = new ResizeObserver(refresh)
	sizes.observe(screen)

	return {
		element: screen,
		update(next) {
			settings = next
			refresh()
		},
		cover(hidden) {
			if (moving) moving.lowPower = hidden
		},
		compare(on) {
			if (comparing === on) return
			comparing = on
			screen.toggleAttribute(`data-now`, on)
			refresh()
		},
		watch(listener) {
			tell = listener
		},
		dispose() {
			disposed = true
			sizes.disconnect()
			moving?.stop()
			painter?.stop()
			weather
				.getContext(`webgl2`)
				?.getExtension(`WEBGL_lose_context`)
				?.loseContext()
			plate?.stop()
			screen.remove()
		},
	}
}
