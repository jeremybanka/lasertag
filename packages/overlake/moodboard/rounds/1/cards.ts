import type { Daypart, SkyCondition } from "../../../src/sky.ts"
import {
	AGENDA,
	CALENDAR,
	DIALOG,
	FILES,
	hero,
	HOURS,
	JUMP,
	list,
	MAIL,
	PAGE_BEHIND,
	PALETTE,
	PLAYER,
	prose,
	rail,
	tiles,
} from "../../content.ts"
import type { Opening, Point } from "../../geometry.ts"
import { floor, rect, slant, wall } from "../../geometry.ts"
import { smooth } from "../../../src/random.ts"
import type { Card, Depth, Firs, Grain, Knob, View } from "../../scene.ts"

const ISO = Math.tan(Math.PI / 6)

const knob = (
	label: string,
	min: number,
	max: number,
	value: number,
	step = 0.01,
): Knob => ({ label, min, max, step, value })

const start = (
	condition: SkyCondition,
	daypart: Daypart,
	depth: Depth = `deep`,
	grain: Grain = `none`,
	seed = 1,
): Card[`start`] => ({ condition, daypart, depth, grain, seed })

const well = (opening: Opening, x: number, y: number): Opening => ({
	...opening,
	well: [x, y],
})

const firs = (
	view: View,
	options: Partial<Firs> & Pick<Firs, `base` | `cell` | `height` | `spacing`>,
): Firs => ({
	on: `ground`,
	tone: 0.12,
	seed: view.seed,
	left: -60,
	right: view.w + 60,
	foot: view.h + 20,
	...options,
})

const STRAIGHT: Omit<Card, `suit`>[] = [
	{
		id: `column`,
		title: `Column`,
		look: `One upright strip, top edge to bottom edge. Is a full-height window the right weight beside a page?`,
		start: start(`partly-cloudy`, `day`),
		knobs: {
			x: knob(`place`, 0.45, 0.72, 0.62),
			w: knob(`width`, 0.03, 0.24, 0.2),
		},
		openings: (v) => [rect(v, v.k(`x`), 0, v.k(`x`) + v.k(`w`), 1)],
		over:
			hero(6, 8, 50, `today`, `Tuesday 15 December`) +
			list(6, 38, 34, `next up`, AGENDA),
	},
	{
		id: `transom`,
		title: `Transom`,
		look: `Hangs from the top edge only, with flat ground on both sides and the page beneath.`,
		start: start(`clear`, `dusk`, `tile`),
		knobs: {
			h: knob(`drop`, 0.08, 0.4, 0.25),
			inset: knob(`inset`, 0.03, 0.3, 0.06),
		},
		openings: (v) => [rect(v, v.k(`inset`), 0, 1 - v.k(`inset`), v.k(`h`))],
		over:
			hero(6, 44, 60, `good evening`, `Four things left today`) +
			list(6, 68, 34, `tonight`, AGENDA.slice(0, 2)) +
			list(50, 68, 34, `tomorrow`, AGENDA.slice(2)),
	},
	{
		id: `horizon`,
		title: `Horizon slot`,
		look: `A band from left edge to right edge, splitting the title from the work.`,
		start: start(`cloudy`, `dawn`),
		knobs: {
			y: knob(`place`, 0.28, 0.42, 0.32),
			h: knob(`height`, 0.02, 0.22, 0.16),
		},
		openings: (v) => [rect(v, 0, v.k(`y`), 1, v.k(`y`) + v.k(`h`))],
		over: hero(6, 7, 80, `the north approach`) + prose(6, 60, 86, 3),
	},
	{
		id: `corner`,
		title: `Corner light`,
		look: `A large rectangle set into the top right corner, meeting two edges.`,
		start: start(`rain`, `day`),
		knobs: {
			w: knob(`width`, 0.2, 0.5, 0.42),
			h: knob(`height`, 0.2, 0.85, 0.62),
		},
		openings: (v) => [rect(v, 1 - v.k(`w`), 0, 1, v.k(`h`))],
		over:
			hero(6, 8, 48, `7° and rain`, `Easing by five, back after nine`) + HOURS,
	},
	{
		id: `notch`,
		title: `Notch`,
		look: `Cut in from the right edge alone, like a picture that keeps going off screen.`,
		start: start(`clear`, `day`),
		knobs: {
			x: knob(`reach`, 0.4, 0.85, 0.54),
			h: knob(`height`, 0.15, 0.7, 0.46),
		},
		openings: (v) => [
			rect(v, v.k(`x`), 0.5 - v.k(`h`) / 2, 1, 0.5 + v.k(`h`) / 2),
		],
		over: hero(6, 10, 46, `past the footbridge`) + prose(6, 52, 40, 1),
	},
	{
		id: `sill`,
		title: `Sill`,
		look: `Rises from the bottom edge only. Does sky work underneath the type?`,
		start: start(`snow`, `dusk`),
		knobs: {
			h: knob(`height`, 0.1, 0.5, 0.4),
			x: knob(`inset`, 0.04, 0.3, 0.06),
		},
		openings: (v) => [rect(v, v.k(`x`), 1 - v.k(`h`), 0.64, 1)],
		over:
			hero(6, 8, 60, `4:31`, `Tuesday 15 December · sunset`) +
			list(71, 12, 24, `today`, AGENDA),
	},
	{
		id: `slit`,
		title: `Slit`,
		look: `The least sky that still reads as sky: a narrow full-height slit between navigation and content.`,
		start: start(`rain`, `night`),
		knobs: { w: knob(`width`, 0.006, 0.08, 0.03, 0.002) },
		openings: (v) => [rect(v, 0.15, 0, 0.15 + v.k(`w`), 1)],
		over:
			rail() +
			list(25, 10, 24, `inbox`, MAIL) +
			hero(56, 9, 38, `sheet 14`, `Wren Okafor, 9:12`) +
			prose(56, 42, 36, 1),
	},
	{
		id: `steps`,
		title: `Steps`,
		look: `Three strips from the top edge, each shorter than the last, over one continuous sky.`,
		start: start(`partly-cloudy`, `dusk`),
		knobs: {
			gap: knob(`gap`, 0.004, 0.04, 0.012, 0.002),
			w: knob(`width`, 0.04, 0.14, 0.12),
		},
		openings: (v) =>
			[0.82, 0.56, 0.3].map((h, i) => {
				const x = 0.52 + i * (v.k(`w`) + v.k(`gap`))
				return rect(v, x, 0, x + v.k(`w`), h)
			}),
		over:
			hero(6, 8, 44, `east ridge`, `11.4 miles this week`) +
			list(6, 46, 34, `recent`, FILES),
	},
	{
		id: `tab`,
		title: `Title tab`,
		look: `A tab of sky from the left edge, with the page title inside it.`,
		start: start(`cloudy`, `dusk`, `tile`),
		knobs: {
			w: knob(`reach`, 0.3, 0.8, 0.46),
			h: knob(`height`, 0.14, 0.4, 0.24),
		},
		openings: (v) => [rect(v, 0, 0.07, v.k(`w`), 0.07 + v.k(`h`))],
		over:
			hero(6, 9.5, 40, `calendar`, ``, true) +
			list(6, 42, 38, `today`, AGENDA) +
			list(54, 42, 38, `tomorrow`, [...AGENDA].reverse()),
	},
]

const OBLIQUE: Omit<Card, `suit`>[] = [
	{
		id: `lean`,
		title: `Lean-to`,
		look: `One parallelogram hung from the top edge at the isometric angle.`,
		start: start(`clear`, `day`),
		knobs: {
			lean: knob(`lean`, 0, 1.2, 0.577),
			h: knob(`drop`, 0.2, 0.8, 0.6),
		},
		openings: (v) => [slant(v, 0.46, 0, 0.68, v.k(`h`), v.k(`lean`) * 0.9)],
		over:
			hero(6, 10, 44, `today`, `Tuesday 15 December`) +
			list(6, 42, 32, `next up`, AGENDA),
	},
	{
		id: `blade`,
		title: `Blade`,
		look: `A leaning strip from top edge to bottom edge, dividing the screen on the slant.`,
		start: start(`rain`, `dusk`),
		knobs: {
			lean: knob(`lean`, -0.6, 0.6, 0.36),
			w: knob(`width`, 0.02, 0.22, 0.14),
		},
		openings: (v) => [slant(v, 0.42, 0, 0.42 + v.k(`w`), 1, v.k(`lean`))],
		over:
			hero(6, 10, 46, `rain till nine`, `Then clearing from the west`) +
			list(72, 48, 24, `tonight`, AGENDA),
	},
	{
		id: `rooflight`,
		title: `Roof light`,
		look: `A real skylight: a pane lying in the roof, with the thickness of the roof showing.`,
		start: start(`partly-cloudy`, `day`),
		knobs: {
			depth: knob(`well`, 0, 90, 46, 1),
			size: knob(`size`, 0.4, 1, 0.78),
		},
		openings: (v) => [
			well(
				floor(
					v.w * 0.68,
					-v.h * 0.16,
					v.h * v.k(`size`),
					v.h * v.k(`size`) * 0.86,
				),
				0,
				v.k(`depth`),
			),
		],
		over:
			hero(6, 12, 40, `lookout`, `Elevation 1,240 ft`) +
			list(6, 48, 30, `recent`, FILES),
	},
	{
		id: `sash`,
		title: `Sash`,
		look: `Six panes in an isometric wall running off the right edge, with flat glazing bars between.`,
		start: start(`clear`, `dusk`),
		knobs: {
			bar: knob(`bars`, 2, 40, 12, 1),
			facing: knob(`facing`, -1, 1, -1, 2),
		},
		openings: (v) => {
			const width = v.w * 0.17
			const height = v.h * 0.25
			const bar = v.k(`bar`)
			const facing = v.k(`facing`) < 0 ? -1 : 1
			const drop = (width + bar) * ISO * facing
			const top = facing < 0 ? v.h * 0.42 : v.h * 0.12
			return [0, 1, 2].flatMap((i) =>
				[0, 1].map((j) =>
					wall(
						v.w * 0.54 + i * (width + bar),
						top + i * drop + j * (height + bar),
						width,
						height,
						facing,
					),
				),
			)
		},
		over: hero(6, 10, 46, `good evening`) + list(6, 42, 34, `tonight`, AGENDA),
	},
	{
		id: `clerestory`,
		title: `Clerestory`,
		look: `A row of small leaning panes along the top edge, high above the work.`,
		start: start(`cloudy`, `day`),
		knobs: { n: knob(`panes`, 2, 12, 7, 1), h: knob(`drop`, 0.06, 0.35, 0.2) },
		openings: (v) => {
			const n = v.k(`n`)
			const each = 0.8 / n
			return Array.from({ length: n }, (_, i) =>
				slant(v, 0.06 + i * each, 0, 0.06 + (i + 0.86) * each, v.k(`h`), 0.577),
			)
		},
		over:
			hero(6, 32, 60, `files`) +
			list(6, 54, 38, `recent`, FILES) +
			list(52, 54, 38, `shared`, [...FILES].reverse()),
	},
	{
		id: `louvers`,
		title: `Louvers`,
		look: `Thin leaning slats from the top edge. Slide them open and shut.`,
		start: start(`clear`, `dawn`),
		knobs: {
			open: knob(`open`, 0.1, 0.95, 0.5),
			lean: knob(`lean`, 0, 1, 0.577),
		},
		openings: (v) =>
			Array.from({ length: 9 }, (_, i) => {
				const x = 0.46 + i * 0.045
				// Each foot is higher than the last, which draws the slats together.
				const pitch = 0.045 - (0.05 * v.h * v.k(`lean`)) / v.w
				return slant(
					v,
					x,
					0,
					x + pitch * v.k(`open`),
					0.78 - i * 0.05,
					v.k(`lean`),
				)
			}),
		over:
			hero(6, 10, 42, `first light`, `Sunrise 7:49`) +
			list(6, 46, 32, `this morning`, AGENDA),
	},
	{
		id: `reveal`,
		title: `Deep reveal`,
		look: `A thick wall: the window's inner faces are flat tints, so the sky sits far behind the page.`,
		start: start(`snow`, `day`),
		knobs: { depth: knob(`depth`, 0, 140, 64, 1) },
		openings: (v) => [
			well(rect(v, 0.56, 0.16, 1, 0.8), v.k(`depth`), v.k(`depth`) * ISO),
		],
		over:
			hero(6, 14, 46, `snow by noon`, `Two inches on the ridge`) +
			prose(6, 54, 42, 1),
	},
	{
		id: `cast`,
		title: `Cast light`,
		look: `A window on the top edge and the flat patch of light it throws across the ground.`,
		start: start(`clear`, `day`),
		knobs: { lean: knob(`sun`, -1, 0.2, -0.577) },
		openings: (v) => [rect(v, 0.5, 0, 0.64, 0.3), rect(v, 0.65, 0, 0.79, 0.3)],
		light: (v) =>
			[0.5, 0.65].map((x) =>
				slant(
					v,
					x + v.k(`lean`) * -0.22,
					0.46,
					x + 0.14 + v.k(`lean`) * -0.22,
					1,
					v.k(`lean`),
				),
			),
		over: hero(6, 10, 42, `afternoon`) + list(6, 42, 32, `next up`, AGENDA),
	},
	{
		id: `bay`,
		title: `Bay window`,
		look: `Two isometric walls meeting at a corner, hung from the top edge.`,
		start: start(`partly-cloudy`, `dusk`),
		knobs: {
			w: knob(`width`, 0.1, 0.2, 0.18),
			bar: knob(`corner`, 0, 40, 14, 1),
		},
		openings: (v) => {
			const w = v.k(`w`) * v.w
			const x = v.w * 0.72
			return [
				wall(x - w - v.k(`bar`) / 2, -v.h * 0.3, w, v.h * 0.86, 1),
				wall(x + v.k(`bar`) / 2, -v.h * 0.3 + w * ISO, w, v.h * 0.86, -1),
			]
		},
		over:
			hero(6, 10, 44, `station`, `Northbound in 4 min`) +
			list(6, 46, 32, `departures`, [
				[`Village`, `7:46`],
				[`Meadow Loop`, `7:52`],
				[`Ridge Gate`, `8:05`],
			]),
	},
	{
		id: `fold`,
		title: `Folded ribbon`,
		look: `A strip that comes in from the left edge and turns up to the top edge, like a route on a map.`,
		start: start(`clear`, `dusk`, `tile`),
		knobs: { w: knob(`width`, 0.04, 0.22, 0.15) },
		openings: (v) => {
			const h = v.k(`w`) * v.h
			const y = v.h * 0.46
			const x = v.w * 0.56
			const bend: Point[] = [
				[-90, y],
				[x, y],
				[x - h * 0.6, y + h],
				[-90, y + h],
			]
			const rise: Point[] = [
				[x + (y + 90) * 0.6, -90],
				[x + (y + 90) * 0.6 + h * 1.35, -90],
				[x - h * 0.6 + h * 1.35, y + h],
				[x - h * 0.6, y + h],
			]
			return [{ points: bend }, { points: rise }]
		},
		over:
			hero(6, 12, 50, `the long way`, `Village to the ridge, 6.2 miles`) +
			list(6, 70, 34, `next turn`, [[`Left at the footbridge`, `0.4 mi`]]) +
			list(66, 70, 28, `then`, [[`Straight on past the tap`, `1.1 mi`]]),
	},
	{
		id: `stack`,
		title: `Stacked strips`,
		look: `Leaning strips of different lengths running off the right edge, like a departure board in perspective.`,
		start: start(`rain`, `day`),
		knobs: {
			gap: knob(`gap`, 0, 0.05, 0.018, 0.002),
			lean: knob(`lean`, 0, 1, 0.577),
		},
		openings: (v) =>
			[0.52, 0.64, 0.46, 0.72].map((x, i) => {
				const y = 0.14 + i * (0.16 + v.k(`gap`))
				const o = slant(v, x, y, 1.3, y + 0.16, v.k(`lean`))
				return o
			}),
		over:
			hero(6, 12, 38, `departures`) +
			list(6, 42, 30, `northbound`, [
				[`Village`, `7:46`],
				[`Meadow Loop`, `7:52`],
				[`Ridge Gate`, `8:05`],
				[`Lookout`, `8:20`],
			]),
	},
]

const TILE_CARDS: Omit<Card, `suit`>[] = [
	{
		id: `tiles-all`,
		title: `Every tile a window`,
		look: `Scroll it. The tiles slide over one still sky and touch no edge of their own.`,
		start: start(`partly-cloudy`, `day`, `tile`),
		over: tiles(28, 68, () => true) + hero(4, 8, 22, `start`),
	},
	{
		id: `tiles-some`,
		title: `One tile in four`,
		look: `Scroll it. Most tiles stay flat, so the windows mean something.`,
		start: start(`rain`, `night`, `tile`),
		over: tiles(28, 68, (i) => i % 4 === 0) + hero(4, 8, 22, `start`),
	},
	{
		id: `tiles-wide`,
		title: `Wide tiles only`,
		look: `Scroll it. Only the wide, live tiles open onto the sky.`,
		start: start(`clear`, `dusk`, `tile`),
		over: tiles(28, 68, (_, wide) => wide) + hero(4, 8, 22, `start`),
	},
	{
		id: `tiles-lean`,
		title: `Leaning tiles`,
		look: `Scroll it. The whole wall is sheared into parallelograms.`,
		start: start(`snow`, `dusk`, `tile`),
		over: tiles(28, 68, () => true, { lean: 0.2 }) + hero(4, 8, 22, `start`),
	},
	{
		id: `tiles-deep`,
		title: `Tiles with a reveal`,
		look: `Scroll it. Each tile is cut through a thick wall, with two flat inner faces.`,
		start: start(`clear`, `day`, `tile`),
		over:
			tiles(28, 68, () => true, { well: `14 10` }) + hero(4, 8, 22, `start`),
	},
]

const ATTENTION: Omit<Card, `suit`>[] = [
	{
		id: `pop-calendar`,
		title: `Date picker`,
		look: `The popover's head is the window and its days stay flat.`,
		start: start(`clear`, `dawn`, `tile`),
		under: PAGE_BEHIND,
		over: CALENDAR,
	},
	{
		id: `pop-jump`,
		title: `Jump list`,
		look: `Each letter you can jump to is a small window. Empty letters stay flat.`,
		start: start(`partly-cloudy`, `night`, `tile`),
		// The flat ground the letters are cut from, under the sky.
		under: PAGE_BEHIND + JUMP.replaceAll(`data-window`, ``),
		over: JUMP,
	},
	{
		id: `pop-dialog`,
		title: `Question`,
		look: `A full-width question with one leaning window running off the left edge.`,
		start: start(`rain`, `dusk`),
		under: `${PAGE_BEHIND}<div class="at slab" style="left:0;top:36%;width:100%;height:34%"></div>`,
		over: DIALOG,
	},
	{
		id: `pop-command`,
		title: `Command line`,
		look: `What you type sits on the sky; the answers sit on flat ground.`,
		start: start(`cloudy`, `day`, `tile`),
		under: PAGE_BEHIND,
		over: PALETTE,
	},
]

const grainCard = (
	grain: Grain,
	title: string,
	look: string,
): Omit<Card, `suit`> => ({
	id: `grain-${grain}`,
	title,
	look,
	start: start(`partly-cloudy`, `dusk`, `deep`, grain),
	knobs: { grain: knob(`grain strength`, 0.5, 4, 2, 0.1) },
	openings: (v) => [slant(v, 0.5, 0, 0.74, 0.7, 0.4)],
	over:
		hero(6, 10, 44, `good evening`, `Tuesday 15 December`) +
		list(6, 46, 32, `tonight`, AGENDA),
})

const GRAIN: Omit<Card, `suit`>[] = [
	grainCard(
		`none`,
		`No grain`,
		`Grain test 1 of 4: the same screen with none at all. Everything is smooth.`,
	),
	grainCard(
		`ground`,
		`Grain on the ground`,
		`Grain test 2 of 4: only the flat color is rough, so the sky looks like clean glass.`,
	),
	grainCard(
		`sky`,
		`Grain on the sky`,
		`Grain test 3 of 4: only the sky is rough, and the page stays clean.`,
	),
	grainCard(
		`both`,
		`Grain on both`,
		`Grain test 4 of 4: each surface has its own grain.`,
	),
	{
		id: `grain-coarse`,
		title: `Coarse grain, light page`,
		look: `Grain at two and a half times the size on the ground alone, more like paper than noise.`,
		start: start(`clear`, `day`, `deep`, `ground`),
		grainSize: 2560,
		knobs: { grain: knob(`grain strength`, 0.5, 4, 1.8, 0.1) },
		openings: (v) => [rect(v, 0.6, 0, 0.8, 1)],
		over: hero(6, 10, 48, `past the footbridge`) + prose(6, 52, 46, 1),
	},
	{
		id: `grain-tiles`,
		title: `Grainy windows, clean wall`,
		look: `Scroll it. Grain only on the tiles that open onto the sky.`,
		knobs: { grain: knob(`grain strength`, 0.5, 4, 1.8, 0.1) },
		start: start(`rain`, `day`, `tile`, `sky`),
		over: tiles(28, 68, (i) => i % 3 !== 1) + hero(4, 8, 22, `start`),
	},
]

const CONTOURS: Omit<Card, `suit`>[] = [
	{
		id: `topo-quiet`,
		title: `Quiet land`,
		look: `Fine contours over the whole ground, bending round the type. R grows new land.`,
		start: start(`cloudy`, `day`, `deep`, `none`, 4),
		knobs: {
			ink: knob(`ink`, 0.04, 0.4, 0.15),
			scale: knob(`size`, 140, 600, 330, 10),
		},
		topo: (v) => ({
			on: `ground`,
			ink: v.k(`ink`),
			seed: v.seed,
			scale: v.k(`scale`),
			levels: 18,
		}),
		over:
			hero(8, 14, 50, `east ridge`, `Sheet 14, surveyed December`) +
			list(8, 52, 34, `recent`, FILES),
	},
	{
		id: `topo-edge`,
		title: `Land from the edge`,
		look: `The land rises only toward the right and bottom edges and is cropped there. The type side stays empty.`,
		start: start(`clear`, `night`, `deep`, `none`, 7),
		knobs: { reach: knob(`reach`, 0.1, 0.8, 0.42) },
		topo: (v) => ({
			on: `ground`,
			ink: 0.24,
			seed: v.seed,
			scale: 300,
			levels: 22,
			relief: (x, y) =>
				smooth(v.k(`reach`), v.k(`reach`) + 0.4, x * 0.8 + y * 0.35),
		}),
		over:
			hero(8, 14, 50, `overlake`, `Stars until four`) +
			list(8, 52, 30, `tonight`, AGENDA),
	},
	{
		id: `topo-hill`,
		title: `Raise a hill`,
		look: `Move the pointer: the land rises under it.`,
		start: start(`partly-cloudy`, `dawn`, `deep`, `none`, 12),
		knobs: { levels: knob(`lines`, 8, 40, 22, 1) },
		topo: (v) => ({
			on: `ground`,
			ink: 0.2,
			seed: v.seed,
			scale: 420,
			levels: v.k(`levels`),
			hill: true,
		}),
		over: hero(8, 14, 50, `explore`, `Three trails nearby`),
	},
	{
		id: `topo-bands`,
		title: `Cut paper`,
		look: `The same land as flat steps of tint, with no lines.`,
		start: start(`snow`, `day`, `deep`, `none`, 9),
		knobs: {
			ink: knob(`contrast`, 0.04, 0.3, 0.12),
			levels: knob(`steps`, 6, 24, 14, 1),
		},
		topo: (v) => ({
			on: `ground`,
			ink: v.k(`ink`),
			seed: v.seed,
			scale: 460,
			levels: v.k(`levels`),
			style: `bands`,
		}),
		over:
			hero(8, 14, 50, `lookout`, `Elevation 1,240 ft`) +
			list(8, 52, 34, `recent`, FILES),
	},
	{
		id: `topo-ticks`,
		title: `Hachures`,
		look: `Short ticks running downhill instead of contour lines, as on old survey sheets.`,
		start: start(`rain`, `dusk`, `deep`, `none`, 3),
		knobs: { ink: knob(`ink`, 0.06, 0.5, 0.24) },
		topo: (v) => ({
			on: `ground`,
			ink: v.k(`ink`),
			seed: v.seed,
			scale: 360,
			levels: 16,
			style: `ticks`,
			width: 1.3,
		}),
		over: hero(8, 14, 50, `the north approach`) + prose(8, 58, 40, 1),
	},
	{
		id: `topo-window`,
		title: `Land beside a window`,
		look: `Contours on the ground, plain sky in the window. They should not compete.`,
		start: start(`partly-cloudy`, `day`, `deep`, `none`, 15),
		topo: (v) => ({
			on: `ground`,
			ink: 0.13,
			seed: v.seed,
			scale: 340,
			levels: 18,
		}),
		openings: (v) => [slant(v, 0.54, 0, 0.76, 0.72, 0.36)],
		over:
			hero(8, 12, 42, `east ridge`, `Sheet 14`) +
			list(8, 50, 32, `next up`, AGENDA),
	},
	{
		id: `topo-through`,
		title: `One land, two inks`,
		look: `The contours run on across the window and change ink where they cross it.`,
		start: start(`clear`, `dusk`, `tile`, `none`, 21),
		topo: (v) => ({
			on: `both`,
			ink: 0.18,
			seed: v.seed,
			scale: 360,
			levels: 20,
		}),
		openings: (v) => [rect(v, 0.56, 0, 0.84, 1)],
		over:
			hero(8, 12, 44, `ridge gate`, `Closed until Thursday`) +
			list(8, 50, 34, `nearby`, FILES),
	},
	{
		id: `topo-sky`,
		title: `Map in the window`,
		look: `Land drawn only on the sky; the page around it is plain. Every fifth line is heavier.`,
		start: start(`rain`, `day`, `tile`, `none`, 30),
		topo: (v) => ({
			on: `sky`,
			ink: 0.2,
			seed: v.seed,
			scale: 300,
			levels: 22,
			index: 5,
			width: 1,
		}),
		openings: (v) => [rect(v, 0.5, 0, 1, 0.74)],
		over:
			hero(6, 10, 42, `nearby`, `Four trails, two closed`) +
			list(6, 48, 34, `open now`, [
				[`Meadow Loop`, `1.8 mi`],
				[`Footbridge`, `0.4 mi`],
			]),
	},
]

const TREES: Omit<Card, `suit`>[] = [
	{
		id: `firs-fine`,
		title: `Fine treeline`,
		look: `Firs on the flat ground, drawn by diffusion on a lattice turned 45°. R plants a new stand.`,
		start: start(`cloudy`, `day`, `deep`, `none`, 2),
		knobs: {
			cell: knob(`cell`, 4, 16, 6, 1),
			boughs: knob(`boughs`, 0, 1, 0.45),
		},
		firs: (v) => [
			firs(v, {
				base: v.h * 0.95,
				height: v.h * 0.44,
				cell: v.k(`cell`),
				spacing: 92,
				boughs: v.k(`boughs`),
				tone: 0.14,
			}),
		],
		over: hero(8, 12, 60, `into the firs`, `The creek, then nothing else`),
	},
	{
		id: `firs-bold`,
		title: `Bold cells`,
		look: `The same idea with cells large enough to see one by one, close to abstract.`,
		start: start(`snow`, `dusk`, `deep`, `none`, 5),
		knobs: {
			cell: knob(`cell`, 12, 40, 20, 1),
			radius: knob(`round`, 0, 0.5, 0.35),
		},
		firs: (v) => [
			firs(v, {
				base: v.h * 0.97,
				height: v.h * 0.62,
				cell: v.k(`cell`),
				spacing: 230,
				spread: 0.3,
				boughs: 0.35,
				radius: v.k(`radius`),
				tone: 0.16,
			}),
		],
		over: hero(8, 10, 60, `first snow`, `Two inches on the ridge`),
	},
	{
		id: `firs-ranges`,
		title: `Three ranges`,
		look: `Three stands, paler with distance. Move the pointer and they slide past each other.`,
		start: start(`rain`, `dawn`, `deep`, `none`, 8),
		knobs: { haze: knob(`haze`, 0.2, 1, 0.6) },
		firs: (v) =>
			[
				{
					base: 0.74,
					height: 0.28,
					cell: 4,
					spacing: 52,
					tone: 0.08,
					drift: 14,
				},
				{
					base: 0.86,
					height: 0.36,
					cell: 6,
					spacing: 92,
					tone: 0.16,
					drift: 34,
				},
				{
					base: 0.99,
					height: 0.42,
					cell: 9,
					spacing: 168,
					tone: 0.28,
					drift: 70,
				},
			].map((range, i) =>
				firs(v, {
					...range,
					seed: v.seed + i * 9,
					base: range.base * v.h,
					height: range.height * v.h,
					tone: range.tone * (0.4 + v.k(`haze`)),
					roll: 16 - i * 5,
					boughs: 0.4,
				}),
			),
		over: hero(8, 9, 60, `low cloud`, `Lifting by eleven`),
	},
	{
		id: `firs-boughs`,
		title: `All boughs`,
		look: `Separate boughs at exactly 45° with the air showing between them.`,
		start: start(`clear`, `night`, `deep`, `none`, 11),
		knobs: {
			boughs: knob(`boughs`, 0, 1, 1),
			spread: knob(`width`, 0.12, 0.45, 0.3),
		},
		firs: (v) => [
			firs(v, {
				base: v.h * 0.97,
				height: v.h * 0.6,
				cell: 9,
				spacing: 210,
				spread: v.k(`spread`),
				boughs: v.k(`boughs`),
				gain: 1.25,
				tone: 0.2,
			}),
		],
		over: hero(8, 10, 60, `lights out`, `Alarm at 6:30`),
	},
	{
		id: `firs-giant`,
		title: `One old fir`,
		look: `A single tree, cropped by the bottom edge, as the page's only picture.`,
		start: start(`partly-cloudy`, `day`, `deep`, `none`, 3),
		knobs: {
			cell: knob(`cell`, 6, 36, 15, 1),
			lean: knob(`wind`, -0.15, 0.15, 0),
		},
		firs: (v) => [
			firs(v, {
				left: v.w * 0.62,
				right: v.w * 1.02,
				base: v.h * 1.25,
				foot: 0,
				height: v.h * 1.17,
				cell: v.k(`cell`),
				spacing: 9999,
				spread: 0.3,
				boughs: 0.6,
				lean: v.k(`lean`),
				ragged: 0,
				tone: 0.16,
			}),
		],
		over:
			hero(8, 12, 46, `the old fir`, `Four hundred years, give or take`) +
			prose(8, 52, 40, 1),
	},
	{
		id: `firs-sill`,
		title: `Firs on the sill`,
		look: `The stand grows inside the window in the ground's own color, so the flat page becomes the forest.`,
		start: start(`clear`, `dusk`, `deep`, `none`, 6),
		knobs: {
			cell: knob(`cell`, 3, 14, 6, 1),
			h: knob(`height`, 0.1, 0.5, 0.32),
		},
		openings: (v) => [rect(v, 0, 0.36, 1, 0.8)],
		firs: (v) => [
			firs(v, {
				on: `sky`,
				base: v.h * 0.78,
				height: v.h * v.k(`h`),
				cell: v.k(`cell`),
				spacing: 96,
				tone: 0,
			}),
		],
		over:
			hero(6, 8, 70, `last light`, `Sunset 4:18`) +
			list(6, 84, 30, `tonight`, AGENDA.slice(0, 1)),
	},
	{
		id: `firs-slant`,
		title: `Firs through the slant`,
		look: `Two ranges seen through a leaning window from the top edge. The window's edges stay crisp.`,
		start: start(`snow`, `night`, `deep`, `none`, 14),
		openings: (v) => [slant(v, 0.44, 0, 0.72, 0.82, 0.42)],
		firs: (v) => [
			firs(v, {
				on: `sky`,
				base: v.h * 0.7,
				height: v.h * 0.34,
				cell: 5,
				spacing: 70,
				tone: 0.16,
				drift: 20,
				seed: v.seed + 4,
			}),
			firs(v, {
				on: `sky`,
				base: v.h * 0.765,
				height: v.h * 0.37,
				cell: 8,
				spacing: 130,
				tone: 0,
				drift: 50,
			}),
		],
		over:
			hero(6, 10, 42, `quiet night`, `Snow until two`) +
			list(6, 48, 30, `tomorrow`, AGENDA),
	},
	{
		id: `firs-water`,
		title: `Still water`,
		look: `The stand and its reflection across a flat shoreline.`,
		start: start(`clear`, `dawn`, `deep`, `none`, 17),
		knobs: { y: knob(`shore`, 0.55, 0.8, 0.68) },
		firs: (v) => {
			const base = v.h * v.k(`y`)
			const common = {
				base,
				foot: base,
				height: v.h * 0.26,
				cell: 6,
				spacing: 84,
			}
			return [
				firs(v, { ...common, tone: 0.2 }),
				firs(v, { ...common, tone: 0.07, mirror: true }),
			]
		},
		over: hero(8, 9, 60, `the lake`, `Flat calm`),
	},
]

const TOGETHER: Omit<Card, `suit`>[] = [
	{
		id: `all-lock`,
		title: `Lock screen`,
		look: `Window, firs and quiet contours at once, with only the time to read.`,
		start: start(`partly-cloudy`, `dusk`, `deep`, `ground`, 6),
		openings: (v) => [slant(v, 0.5, 0, 0.78, 0.815, 0.36)],
		topo: (v) => ({
			on: `ground`,
			ink: 0.08,
			seed: v.seed,
			scale: 380,
			levels: 16,
		}),
		firs: (v) => [
			firs(v, {
				on: `sky`,
				base: v.h * 0.81,
				height: v.h * 0.34,
				cell: 7,
				spacing: 104,
				tone: 0,
			}),
		],
		over: hero(6, 56, 44, `4:31`, `Tuesday 15 December`),
	},
	{
		id: `all-mail`,
		title: `Mail at work`,
		look: `A busy screen with one slit of sky and contours kept to the empty right side.`,
		start: start(`rain`, `day`, `deep`, `ground`, 13),
		openings: (v) => [rect(v, 0.15, 0, 0.18, 1)],
		topo: (v) => ({
			on: `ground`,
			ink: 0.12,
			seed: v.seed,
			scale: 300,
			levels: 18,
			relief: (x) => smooth(0.5, 0.9, x),
		}),
		over:
			rail() +
			list(22, 10, 24, `inbox`, MAIL) +
			hero(52, 9, 42, `sheet 14`, `Wren Okafor, 9:12`) +
			prose(52, 42, 34, 1),
	},
	{
		id: `all-start`,
		title: `Start on the land`,
		look: `Scroll it. A few window tiles over contours that stay put.`,
		start: start(`clear`, `dusk`, `tile`, `sky`, 5),
		topo: (v) => ({
			on: `ground`,
			ink: 0.14,
			seed: v.seed,
			scale: 380,
			levels: 18,
		}),
		over: tiles(28, 68, (i) => i % 3 === 0) + hero(4, 8, 22, `start`),
	},
	{
		id: `all-player`,
		title: `Now playing`,
		look: `A roof light over a forest floor.`,
		start: start(`clear`, `night`, `deep`, `both`, 10),
		openings: (v) => [
			well(floor(v.w * 0.7, -v.h * 0.2, v.h * 0.74, v.h * 0.62), 0, 40),
		],
		firs: (v) => [
			firs(v, {
				left: v.w * 0.56,
				right: v.w + 60,
				base: v.h * 0.98,
				height: v.h * 0.3,
				cell: 6,
				spacing: 90,
				tone: 0.12,
			}),
		],
		over: hero(6, 10, 42, `music`) + PLAYER,
	},
	{
		id: `all-weather`,
		title: `Weather`,
		look: `The horizon slot with a treeline standing in it and the forecast on flat ground.`,
		start: start(`rain`, `dusk`, `deep`, `none`, 19),
		openings: (v) => [rect(v, 0, 0.34, 1, 0.68)],
		firs: (v) => [
			firs(v, {
				on: `sky`,
				base: v.h * 0.61,
				height: v.h * 0.2,
				cell: 4,
				spacing: 46,
				tone: 0.1,
				drift: 16,
				seed: v.seed + 3,
			}),
			firs(v, {
				on: `sky`,
				base: v.h * 0.65,
				height: v.h * 0.24,
				cell: 7,
				spacing: 120,
				tone: 0,
				drift: 44,
			}),
		],
		over: hero(6, 7, 70, `7° and rain`, `Easing by five`) + HOURS,
	},
	{
		id: `all-reader`,
		title: `Reading`,
		look: `Cut-paper land, a narrow blade of sky, and a long text.`,
		start: start(`snow`, `day`, `deep`, `ground`, 23),
		openings: (v) => [slant(v, 0.66, 0, 0.74, 1, 0.3)],
		topo: (v) => ({
			on: `ground`,
			ink: 0.07,
			seed: v.seed,
			scale: 480,
			levels: 12,
			style: `bands`,
		}),
		over: hero(8, 10, 50, `past the footbridge`) + prose(8, 50, 48, 2),
	},
	{
		id: `all-map`,
		title: `Trail map`,
		look: `One land across page and window, with bold firs at the foot.`,
		start: start(`partly-cloudy`, `day`, `tile`, `none`, 26),
		openings: (v) => [slant(v, 0.52, 0, 0.8, 0.66, 0.5)],
		topo: (v) => ({
			on: `both`,
			ink: 0.15,
			seed: v.seed,
			scale: 340,
			levels: 20,
			hill: true,
		}),
		firs: (v) => [
			firs(v, {
				left: v.w * 0.42,
				right: v.w + 60,
				base: v.h * 0.98,
				height: v.h * 0.24,
				cell: 10,
				spacing: 130,
				tone: 0.2,
			}),
		],
		over:
			hero(8, 12, 38, `meadow loop`, `1.8 miles, open`) +
			list(8, 52, 28, `next turn`, [
				[`Left at the footbridge`, `0.4 mi`],
				[`Past the tap`, `1.1 mi`],
			]),
	},
]

const suit = (name: string, cards: Omit<Card, `suit`>[]): Card[] =>
	cards.map((card) => ({ ...card, suit: name }))

export const CARDS: Card[] = [
	...suit(`Straight skylights`, STRAIGHT),
	...suit(`Oblique skylights`, OBLIQUE),
	...suit(`Tiles`, TILE_CARDS),
	...suit(`Popovers`, ATTENTION),
	...suit(`Grain`, GRAIN),
	...suit(`Contours`, CONTOURS),
	...suit(`Firs`, TREES),
	...suit(`All together`, TOGETHER),
]
