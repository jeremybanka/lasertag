import { skyPalette } from "../../../src/sky.ts"
import type { Scene, Settings } from "../../scene.ts"
import { knobValue } from "../../scene.ts"
import type { Sample } from "./cards.ts"
import type { Way } from "./grade.ts"
import SAMPLE from "./sample.html?raw"

/** What a sample is told, whenever the deck turns something. */
export type Told = {
	palette: string
	grain: boolean
	/** How pictures are graded, or as they were taken. */
	way: Way | undefined
	/** What they would be with the key held, or let go. */
	waiting: Way | undefined
}

export type SampleWindow = Window & { tell?: (told: Told) => void }

/**
 * A sample is the real thing in a window of its own, so that it is as wide
 * as a phone is, or as the stage is, and folds where it would.
 */
export function mount(
	card: Sample,
	initial: Settings,
	parent: HTMLElement,
): Scene {
	let settings = initial
	let comparing = false
	const screen = document.createElement(`div`)
	screen.className = `live ${card.size}`
	const frame = document.createElement(`iframe`)
	frame.title = card.title
	frame.dataset[`card`] = card.id
	frame.dataset[`view`] = card.view
	frame.srcdoc = SAMPLE
	screen.append(frame)
	parent.append(screen)

	let listener: ((reading: string) => void) | undefined
	const tell = (): void => {
		const palette = skyPalette(settings.condition, settings.daypart)
		screen.dataset[`palette`] = palette
		const dial = knobValue(card, settings, `dial`)
		const inside = frame.contentWindow as SampleWindow | null
		inside?.tell?.({
			palette,
			grain: settings.grain !== `none`,
			way: comparing ? card.held.way : card.shown(dial),
			waiting: comparing ? card.shown(dial) : card.held.way,
		})
		listener?.(card.reads?.(palette, dial) ?? ``)
	}
	// The deck's keys work wherever the last press was, even on the sample,
	// until it is given them. Then it has them all but the one that takes
	// them back.
	let given = false
	const pass = (event: KeyboardEvent): void => {
		if (given && event.key !== `\\`) return
		if (event.metaKey || event.ctrlKey || event.altKey) return
		event.preventDefault()
		event.stopImmediatePropagation()
		const { key, repeat, shiftKey } = event
		window.dispatchEvent(
			new KeyboardEvent(event.type, { key, repeat, shiftKey }),
		)
	}
	frame.addEventListener(`load`, () => {
		frame.contentWindow?.addEventListener(`keydown`, pass, true)
		frame.contentWindow?.addEventListener(`keyup`, pass, true)
		tell()
		screen.toggleAttribute(`data-ready`, true)
	})

	return {
		element: screen,
		update(next) {
			settings = next
			tell()
		},
		held: card.held.says,
		compare(on: boolean) {
			if (comparing === on) return
			comparing = on
			tell()
		},
		give(on: boolean) {
			given = on
			if (!on) {
				frame.blur()
				window.focus()
				return
			}
			frame.contentWindow?.focus()
			frame.contentDocument
				?.querySelector<HTMLElement>(`[tabindex="0"]`)
				?.focus({ preventScroll: true })
		},
		// A dial is turned with the arrows wherever a sample says it listens.
		...(card.knobs
			? {
					watch(hears: (reading: string) => void) {
						listener = hears
						tell()
					},
				}
			: {}),
		dispose() {
			screen.remove()
		},
	}
}

/** What stands for the card in the overview: its window, in outline. */
export function sketch(card: Sample): HTMLElement {
	const holder = document.createElement(`i`)
	holder.className = `live-sketch ${card.size}`
	return holder
}
