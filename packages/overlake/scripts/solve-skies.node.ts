#!/usr/bin/env node
/**
 * Writes the `SKIES` table in `src/sky.ts` from the intent below.
 *
 * Each sky is given in Oklch as a page, an ink, and the hue and chroma of
 * its tiles. The tiles' lightness is solved for: it has to leave the text on
 * a tile at 4.5 to 1 and the tile itself at 3 to 1 from the page, each with
 * a margin. By dawn and day the lightest tile that does is taken, and by
 * dusk and night the middle of the window. Night tiles carry the night's
 * warm ink instead of white.
 *
 * Run with `pnpm skies`, then `pnpm tokens`, which checks the rest of the
 * principles on everything the palettes become.
 */
import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

import { contrast, fromLab, inGamut, toHex } from "./color.ts"
import { SHAPE_CONTRAST, TEXT_CONTRAST } from "./principles.ts"

type Oklch = [lightness: number, chroma: number, hue: number]
type Intent = { page: Oklch; ink: Oklch; tile: [chroma: number, hue: number] }
type Daypart = `dawn` | `day` | `dusk` | `night`

/** How far past each contrast the solved tile has to stand. */
const MARGIN = 1.02

const SKIES: Record<string, { note: string } & Record<Daypart, Intent>> = {
	clear: {
		note: `A clear sky: apricot at dawn, open blue by day, ember under violet at dusk, observatory red at night.`,
		dawn: { page: [0.89, 0.03, 50], ink: [0.16, 0.02, 50], tile: [0.12, 35] },
		day: { page: [0.91, 0.02, 235], ink: [0.16, 0.02, 240], tile: [0.14, 245] },
		dusk: { page: [0.2, 0.04, 310], ink: [0.94, 0.012, 60], tile: [0.15, 40] },
		night: { page: [0.15, 0.02, 30], ink: [0.93, 0.02, 60], tile: [0.09, 30] },
	},
	"partly-cloudy": {
		note: `Some cloud: the clear sky's hues with less of their color.`,
		dawn: { page: [0.88, 0.02, 30], ink: [0.16, 0.02, 30], tile: [0.08, 15] },
		day: { page: [0.9, 0.012, 230], ink: [0.16, 0.02, 235], tile: [0.1, 238] },
		dusk: { page: [0.21, 0.03, 320], ink: [0.94, 0.012, 60], tile: [0.1, 5] },
		night: {
			page: [0.16, 0.012, 45],
			ink: [0.93, 0.018, 65],
			tile: [0.05, 40],
		},
	},
	cloudy: {
		note: `Overcast: nearly grey, with only a trace of the hour's hue.`,
		dawn: {
			page: [0.86, 0.012, 340],
			ink: [0.16, 0.012, 340],
			tile: [0.035, 330],
		},
		day: {
			page: [0.88, 0.006, 240],
			ink: [0.16, 0.01, 240],
			tile: [0.022, 240],
		},
		dusk: {
			page: [0.22, 0.016, 300],
			ink: [0.94, 0.01, 60],
			tile: [0.03, 300],
		},
		night: {
			page: [0.17, 0.006, 70],
			ink: [0.93, 0.015, 75],
			tile: [0.012, 70],
		},
	},
	rain: {
		note: `Rain: dimmer days, wet slate, and wet olive by night.`,
		dawn: {
			page: [0.85, 0.014, 215],
			ink: [0.15, 0.015, 215],
			tile: [0.045, 220],
		},
		day: {
			page: [0.87, 0.012, 210],
			ink: [0.15, 0.015, 210],
			tile: [0.055, 215],
		},
		dusk: {
			page: [0.19, 0.025, 250],
			ink: [0.94, 0.01, 70],
			tile: [0.08, 262],
		},
		night: {
			page: [0.15, 0.012, 125],
			ink: [0.93, 0.018, 95],
			tile: [0.04, 130],
		},
	},
	snow: {
		note: `Snow: the brightest days, lilac at dawn, and warm grey nights the snow keeps from going black.`,
		dawn: {
			page: [0.91, 0.014, 300],
			ink: [0.16, 0.015, 300],
			tile: [0.07, 290],
		},
		day: {
			page: [0.925, 0.006, 230],
			ink: [0.16, 0.015, 230],
			tile: [0.07, 228],
		},
		dusk: { page: [0.24, 0.04, 272], ink: [0.94, 0.01, 70], tile: [0.09, 276] },
		night: {
			page: [0.19, 0.006, 85],
			ink: [0.95, 0.012, 85],
			tile: [0.018, 85],
		},
	},
	smog: {
		note: `Smog and haze: the light turned warm and brown, and nights lit by sodium.`,
		dawn: { page: [0.86, 0.03, 65], ink: [0.16, 0.02, 60], tile: [0.08, 55] },
		day: { page: [0.88, 0.025, 90], ink: [0.16, 0.02, 85], tile: [0.06, 85] },
		dusk: { page: [0.21, 0.025, 50], ink: [0.94, 0.015, 60], tile: [0.11, 42] },
		night: { page: [0.15, 0.018, 55], ink: [0.93, 0.02, 65], tile: [0.09, 50] },
	},
}

/** An Oklch color as sRGB hex, giving up chroma until a screen can show it. */
function oklch([lightness, chroma, hue]: Oklch): string {
	const angle = (hue * Math.PI) / 180
	for (let keep = 1; keep > 0; keep -= 0.02) {
		const rgb = fromLab([
			lightness,
			chroma * keep * Math.cos(angle),
			chroma * keep * Math.sin(angle),
		])
		if (inGamut(rgb)) return toHex(rgb)
	}
	return toHex(fromLab([lightness, 0, 0]))
}

const format = (values: number[]) => values.map((v) => +v.toFixed(3)).join(` `)

const lines: string[] = []
for (const [condition, { note, ...parts }] of Object.entries(SKIES)) {
	lines.push(`\t// ${note}`)
	for (const [daypart, intent] of Object.entries(parts) as [
		Daypart,
		Intent,
	][]) {
		const name = `${condition}-${daypart}`
		const page = oklch(intent.page)
		const ink = oklch(intent.ink)
		const light = intent.page[0] > 0.5
		const onTile = daypart === `night` ? ink : `#ffffff`
		const window: { lightness: number; tile: string }[] = []
		for (let lightness = 0.3; lightness <= 0.75; lightness += 0.0025) {
			const tile = oklch([lightness, ...intent.tile])
			if (
				contrast(onTile, tile) >= TEXT_CONTRAST * MARGIN &&
				contrast(tile, page) >= SHAPE_CONTRAST * MARGIN
			) {
				window.push({ lightness, tile })
			}
		}
		const solved = light ? window.at(-1) : window[Math.floor(window.length / 2)]
		if (solved === undefined) {
			throw new Error(`${name}: no tile lightness keeps both contrasts`)
		}
		const args = [light ? `light` : `dark`, page, ink, solved.tile]
		if (onTile !== `#ffffff`) args.push(onTile)
		lines.push(
			`\t"${name}": sky(${args.map((arg) => `\`${arg}\``).join(`, `)}), // page ${format(intent.page)}, ink ${format(intent.ink)}, tile ${format([solved.lightness, ...intent.tile])}`,
		)
	}
}

const path = resolve(import.meta.dirname, `../src/sky.ts`)
const source = readFileSync(path, `utf8`)
const start = source.indexOf(`export const SKIES = {\n`)
const end = source.indexOf(`} as const satisfies`, start)
if (start === -1 || end === -1) throw new Error(`no SKIES table in ${path}`)
writeFileSync(
	path,
	`${source.slice(0, start)}export const SKIES = {\n${lines.join(`\n`)}\n${source.slice(end)}`,
)
