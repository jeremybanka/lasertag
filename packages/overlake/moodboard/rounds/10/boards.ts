import { fromLab, parseHex, toHex, toLab } from "../../../scripts/color.ts"
import { COLORCLOCK } from "../../../src/colorclock.ts"
import type { Palette } from "../../../src/palettes.ts"
import type { SkyPaletteName } from "../../../src/sky.ts"
import {
	DAYPARTS,
	SKIES,
	SKY_CONDITIONS,
	skyPalette,
} from "../../../src/sky.ts"
import chromata from "../../../src/tokens/chromata.json" with { type: "json" }
import type { Stage } from "./accent.ts"
import { accentIn, LUNACYCLE, MOON } from "./accent.ts"
import type { ViewName } from "./cards.ts"
import { litPath, moonAt, phaseAt, stageOf, SYNODIC } from "./moon.ts"

const STAGES = [`albedo`, `citrinitas`, `rubedo`, `nigredo`] as const
const WORDS: Record<Stage, string> = {
	albedo: `blue`,
	citrinitas: `gold`,
	rubedo: `red`,
	nigredo: `grey`,
}
const DAY = 86_400_000

/** Draws a board again, for a sky and for which way it is being shown. */
type Board = (
	board: HTMLElement,
	sky: SkyPaletteName,
	held: boolean,
	card: string,
) => void

const moon = (age: number): string =>
	`<svg viewBox="-1.06 -1.06 2.12 2.12" aria-hidden="true"><circle r="1"/><path d="${litPath(age)}"/></svg>`

/** A color partway between two, as Oklab has it. */
function between(a: string, b: string, share: number): string {
	const [x, y] = [toLab(parseHex(a)), toLab(parseHex(b))]
	const at = (i: 0 | 1 | 2) => x[i] + (y[i] - x[i]) * share
	return toHex(fromLab([at(0), at(1), at(2)]))
}

/** The moon's color when it moves a little every day, a week from each to the next. */
function drifted(age: number): string {
	// Each is at its fullest in the middle of its own week.
	const at = (age * 4 - 0.25 + 4) % 4
	const from = Math.floor(at)
	return between(
		MOON[STAGES[from] as Stage],
		MOON[STAGES[(from + 1) % 4] as Stage],
		at - from,
	)
}

/** A month of days, from this new moon to the next. */
const month: Board = (board, sky, held, card) => {
	const now = Date.now()
	const start = now - moonAt(now) * SYNODIC * DAY
	const days = Array.from({ length: 30 }, (_, day) => {
		// The moon at noon of each day, or near enough to it.
		const time = start + (day + 0.5) * DAY
		const age = moonAt(time)
		const phase = phaseAt(age)
		const color =
			card === `month-steps` && held
				? drifted(age)
				: card === `month-order` && held
					? MOON[stageOf(phase, `lunacycle`)]
					: MOON[stageOf(phase, `even`)]
		const { tile, onTile } = accentIn(color, sky)
		const date = new Date(time)
		const today = new Date(now).toDateString() === date.toDateString()
		return `<li style="--tile:${tile};--on:${onTile}"${today ? ` data-today` : ``}>${moon(age)}<b>${date.getDate()}</b><small>${today ? `today` : phase}</small></li>`
	})
	board.innerHTML = `<h1>this moon</h1><ol data-month>${days.join(``)}</ol>`
}

/** The moon first, and then the twelve. Red is the moon's, which is no error. */
const picker: Board = (board, sky, held, card) => {
	const shown = (hex: string) =>
		held && card === `picker-true` ? accentIn(hex, sky).fill : hex
	const age = moonAt(Date.now())
	const swatches = COLORCLOCK.map((name) => {
		const hex =
			name === `red` && !(held && card === `picker-red`)
				? MOON.rubedo
				: chromata.true[name].hex
		return `<li><i style="--tile:${shown(hex)}"></i><small>${name}</small></li>`
	})
	board.innerHTML = `<p data-moon><span>${moon(age)}<b>the moon</b><small>${phaseAt(age)}</small></span><i>${STAGES.map((stage) => `<u style="--tile:${shown(MOON[stage])}"></u>`).join(``)}</i></p><ul data-swatches>${swatches.join(``)}</ul>`
}

/** Every sky, with the four in it, filled and as a word. */
const skies: Board = (board, _, held) => {
	const cells = DAYPARTS.flatMap((daypart) =>
		SKY_CONDITIONS.map((condition) => {
			const name = skyPalette(condition, daypart)
			const { page, ink }: Palette = SKIES[name]
			const four = STAGES.map((stage) => {
				const accent = accentIn(MOON[stage], name)
				const hex = LUNACYCLE[stage]
				const { fill, onFill, text } = held
					? { fill: hex, onFill: `#ffffff`, text: hex }
					: accent
				return `<li><b style="background:${fill};color:${onFill}">${WORDS[stage]}</b><span style="color:${text}">open</span></li>`
			})
			return `<section style="--page:${page};--ink:${ink}"><h2>${condition.replace(`-`, ` `)} ${daypart}</h2><ul>${four.join(``)}</ul></section>`
		}),
	)
	board.innerHTML = `<div data-skies>${cells.join(``)}</div>`
}

export const BOARDS: Partial<Record<ViewName, Board>> = {
	month,
	picker,
	skies,
}
