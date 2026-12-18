#!/usr/bin/env node
/**
 * Writes the `SKIES` table in `src/sky.ts` from the intent below.
 *
 * Each sky is given in Oklch as a page, an ink, and the hue and chroma of
 * its tiles. Every night page is grey, only just on the warm side: the
 * night's color is in its tiles and in the glow the sky draws from below. The tiles' lightness is solved for: it has to leave the text on
 * a tile at 4.5 to 1 and the tile itself at 3 to 1 from the page, each with
 * a margin. Of the lightnesses that do, the one nearest the page is
 * taken, and the tile keeps only part of the chroma asked for, so tiles sit
 * close to the sky they are on rather than standing out from it. Night tiles
 * carry the night's warm ink instead of white.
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

/** How much of the chroma asked for a tile keeps. */
const TILE_CHROMA = 0.55

const SKIES: Record<string, { note: string } & Record<Daypart, Intent>> = {
	clear: {
		note: `A clear sky: powder blue at dawn with the sunrise in its tiles, open blue by day, ember under violet at dusk, observatory red at night.`,
		dawn: {
			page: [0.915, 0.034, 258],
			ink: [0.16, 0.02, 258],
			tile: [0.16, 25],
		},
		day: {
			page: [0.92, 0.032, 238],
			ink: [0.16, 0.02, 240],
			tile: [0.19, 252],
		},
		dusk: {
			page: [0.205, 0.046, 304],
			ink: [0.94, 0.012, 60],
			tile: [0.185, 28],
		},
		night: { page: [0.15, 0.004, 70], ink: [0.93, 0.02, 60], tile: [0.12, 32] },
	},
	"partly-cloudy": {
		note: `Some cloud: the clear sky's hues with less of their color.`,
		dawn: {
			page: [0.905, 0.023, 254],
			ink: [0.16, 0.02, 254],
			tile: [0.13, 6],
		},
		day: {
			page: [0.915, 0.019, 237],
			ink: [0.16, 0.02, 235],
			tile: [0.14, 242],
		},
		dusk: {
			page: [0.215, 0.035, 323],
			ink: [0.94, 0.012, 60],
			tile: [0.154, 12],
		},
		night: {
			page: [0.16, 0.004, 70],
			ink: [0.93, 0.018, 65],
			tile: [0.076, 36],
		},
	},
	cloudy: {
		note: `Overcast: nearly grey, with only a trace of the hour's hue.`,
		dawn: {
			page: [0.884, 0.018, 335],
			ink: [0.16, 0.012, 340],
			tile: [0.07, 342],
		},
		day: {
			page: [0.896, 0.011, 233],
			ink: [0.16, 0.01, 240],
			tile: [0.045, 236],
		},
		dusk: {
			page: [0.222, 0.024, 297],
			ink: [0.94, 0.01, 60],
			tile: [0.03, 300],
		},
		night: {
			page: [0.17, 0.004, 70],
			ink: [0.93, 0.015, 75],
			tile: [0.026, 66],
		},
	},
	rain: {
		note: `Rain: violet dawn, a blue-grey day and deep slate at dusk, and a wet grey night.`,
		dawn: {
			page: [0.865, 0.024, 276],
			ink: [0.15, 0.015, 228],
			tile: [0.098, 273],
		},
		day: {
			page: [0.89, 0.023, 221],
			ink: [0.15, 0.015, 225],
			tile: [0.097, 231],
		},
		dusk: {
			page: [0.195, 0.032, 256],
			ink: [0.94, 0.01, 70],
			tile: [0.12, 264],
		},
		night: {
			page: [0.15, 0.004, 70],
			ink: [0.93, 0.018, 85],
			tile: [0.045, 65],
		},
	},
	snow: {
		note: `Snow: the brightest days, lilac at dawn, and warm grey nights the snow keeps from going black.`,
		dawn: {
			page: [0.92, 0.024, 305],
			ink: [0.16, 0.015, 300],
			tile: [0.105, 300],
		},
		day: {
			page: [0.924, 0.01, 235],
			ink: [0.16, 0.015, 230],
			tile: [0.096, 236],
		},
		dusk: {
			page: [0.23, 0.043, 279],
			ink: [0.94, 0.01, 70],
			tile: [0.13, 282],
		},
		night: {
			page: [0.19, 0.004, 70],
			ink: [0.95, 0.012, 85],
			tile: [0.035, 75],
		},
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
			const tile = oklch([
				lightness,
				intent.tile[0] * TILE_CHROMA,
				intent.tile[1],
			])
			if (
				contrast(onTile, tile) >= TEXT_CONTRAST * MARGIN &&
				contrast(tile, page) >= SHAPE_CONTRAST * MARGIN
			) {
				window.push({ lightness, tile })
			}
		}
		const solved = light ? window.at(-1) : window[0]
		if (solved === undefined) {
			throw new Error(`${name}: no tile lightness keeps both contrasts`)
		}
		const args = [light ? `light` : `dark`, page, ink, solved.tile]
		if (onTile !== `#ffffff`) args.push(onTile)
		lines.push(
			`\t"${name}": sky(${args.map((arg) => `\`${arg}\``).join(`, `)}), // page ${format(intent.page)}, ink ${format(intent.ink)}, tile ${format([solved.lightness, intent.tile[0] * TILE_CHROMA, intent.tile[1]])}`,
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
