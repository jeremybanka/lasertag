import { grainImage } from "../../../src/grain.ts"
import type { Daypart, SkyCondition } from "../../../src/sky.ts"
import {
	AGENDA,
	FILES,
	hero,
	list,
	MAIL,
	PAGE_BEHIND,
	planeTiles,
	prose,
	tiles,
} from "../../content.ts"
import { rect, slant } from "../../geometry.ts"
import type { Card, Depth, Grain, Knob } from "../../scene.ts"
import type { Family } from "../../sigils.ts"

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
	grain: Grain = `both`,
	seed = 1,
): Card[`start`] => ({ condition, daypart, depth, grain, seed })

type Look = `clear` | `cut` | `etched` | `faint` | `frost` | `ink`
type Sign = {
	family?: Family
	cells?: number
	ink?: number
	turned?: boolean
	/** Give it a name and it is always the same one. */
	name?: string
	seed?: number
}

const etching = grainImage({ frequency: 0.5, mono: true })
	.replaceAll(`'`, `%27`)
	.replaceAll(`"`, `'`)

/** One sigil, filling whatever it is put in. */
const sign = (look: Look, options: Sign = {}): string =>
	`<i class="sign" data-look="${look}" data-sigil="${options.name ?? ``}" ${
		options.name ? `` : `data-seed="${options.seed ?? 0}"`
	} ${options.family ? `data-family="${options.family}"` : ``} ${
		options.cells ? `data-cells="${options.cells}"` : ``
	} ${options.ink === undefined ? `` : `data-ink="${options.ink}"`} ${
		options.turned ? `data-turned` : ``
	} ${look === `etched` ? `style="--etching:${etching}"` : ``}></i>`

/** One fir, as a decal. */
const fir = (look: Look, seed = 1, cells = 60): string =>
	`<i class="sign" data-look="${look}" data-fir data-seed="${seed}" data-cells="${cells}"></i>`

/**
 * Something square, placed by its middle in percents of the screen. `size`
 * is a share of the screen's height.
 */
const put = (x: number, y: number, size: number | string, html: string) =>
	`<div class="at" style="left:${x}%;top:${y}%;width:${typeof size === `number` ? `${size}cqh` : size};translate:-50% -50%">${html}</div>`

const sheet = (
	options: Sign,
	across = 8,
	down = 3,
	look: Look = `ink`,
): string =>
	`<div class="at sheet" style="--across:${across};left:50%;top:54%;width:min(88cqw, ${((76 / down) * across * 1.1).toFixed(0)}cqh);translate:-50% -50%">${Array.from(
		{ length: across * down },
		(_, i) => sign(look, { ...options, seed: i * 37 + 1 }),
	).join(``)}</div>`

const shape = (
	family: Family,
	title: string,
	look: string,
	sky: [SkyCondition, Daypart],
	ink: number,
): Omit<Card, `suit`> => ({
	id: `sigil-${family}`,
	title,
	look: `${look} R deals new ones.`,
	start: start(...sky, `deep`, `none`),
	knobs: {
		cells: knob(`cells`, 13, 45, 27, 2),
		ink: knob(`ink`, 0, 1, ink),
	},
	over:
		`<h2 class="at" style="left:4%;top:3%">${title.toLowerCase()}</h2>` +
		sheet({ family }),
})

const SHAPES: Omit<Card, `suit`>[] = [
	shape(
		`wheel`,
		`Square wheels`,
		`Rim, hub and spokes, with the wheel squared off. Closest to the old carved signs.`,
		[`cloudy`, `night`],
		0.12,
	),
	shape(
		`stave`,
		`Staves`,
		`Arms from the middle with bars across them, like marks on a calendar stick.`,
		[`clear`, `dawn`],
		0.1,
	),
	shape(
		`knot`,
		`Knots`,
		`Rings inside rings, each cut where the next is joined.`,
		[`rain`, `dusk`],
		0.15,
	),
	shape(
		`bough`,
		`Boughs`,
		`Everything at 45°: lozenges and chevrons, the relatives of the firs.`,
		[`snow`, `day`],
		0.2,
	),
	shape(
		`blot`,
		`Blots`,
		`No lines at all, only ink folded eight ways. Closest to Rorschach.`,
		[`cloudy`, `dawn`],
		1,
	),
	shape(
		`between`,
		`Halfway`,
		`Wheels and staves with the ink let in: worn in places, pooled in others. Slide the ink both ways.`,
		[`clear`, `dusk`],
		0.55,
	),
	{
		id: `sigil-turned`,
		title: `Turned lattice`,
		look: `The same signs on a lattice turned 45°, as the firs are drawn. The squares go serrated.`,
		start: start(`partly-cloudy`, `night`, `deep`, `none`, 3),
		knobs: {
			cells: knob(`cells`, 13, 45, 29, 2),
			ink: knob(`ink`, 0, 1, 0.3),
		},
		over:
			`<h2 class="at" style="left:4%;top:3%">turned lattice</h2>` +
			sheet({ family: `between`, turned: true }),
	},
	{
		id: `sigil-coarse`,
		title: `Very few cells`,
		look: `Thirteen cells a side, small enough for an icon. Is there still enough sign in it?`,
		start: start(`clear`, `day`, `deep`, `none`, 4),
		over:
			`<h2 class="at" style="left:4%;top:3%">thirteen cells</h2>` +
			sheet({ cells: 13, ink: 0.3 }, 14, 5),
	},
	{
		id: `sigil-fine`,
		title: `One, very fine`,
		look: `Forty-nine cells a side and all the room it wants.`,
		start: start(`rain`, `night`, `deep`, `none`, 7),
		knobs: {
			cells: knob(`cells`, 21, 61, 49, 2),
			ink: knob(`ink`, 0, 1, 0.5),
		},
		over: put(50, 50, 84, sign(`ink`, { seed: 5 })),
	},
]

const PANE = {
	grain: knob(`grain`, 0.5, 4, 2.4, 0.1),
	cells: knob(`cells`, 13, 49, 27, 2),
}

const onColumn = (look: Look) =>
	hero(6, 8, 50, `today`, `Tuesday 15 December`) +
	list(6, 40, 34, `next up`, AGENDA) +
	put(74, 50, `min(19cqw, 40cqh)`, sign(look, { seed: 2 }))

const column: NonNullable<Card[`openings`]> = (v) => [rect(v, 0.62, 0, 0.86, 1)]

const GLASS: Omit<Card, `suit`>[] = [
	{
		id: `glass-clear`,
		title: `Polished into the noise`,
		look: `The noise is wiped off the glass inside the sign, and the glass darkens slightly there. Your idea, as literally as I could draw it.`,
		start: start(`rain`, `dusk`, `tile`, `both`, 2),
		knobs: { ...PANE, press: knob(`multiply`, 0.5, 1, 0.78) },
		openings: column,
		over: onColumn(`clear`),
	},
	{
		id: `glass-frost`,
		title: `Frosted`,
		look: `The sign is frosted glass: the weather behind it blurs and it catches a little light.`,
		start: start(`partly-cloudy`, `day`, `tile`, `both`, 2),
		knobs: {
			...PANE,
			milk: knob(`milk`, 0, 0.6, 0.2),
			blur: knob(`blur`, 2, 40, 14, 1),
		},
		openings: column,
		over: onColumn(`frost`),
	},
	{
		id: `glass-etched`,
		title: `Etched`,
		look: `The other way about: the glass is clean, and only the sign is rough.`,
		start: start(`clear`, `dusk`, `tile`, `ground`, 2),
		knobs: { cells: PANE.cells, etch: knob(`roughness`, 0.2, 1, 0.9) },
		openings: column,
		over: onColumn(`etched`),
	},
	{
		id: `glass-cut`,
		title: `Cut from the page`,
		look: `The sign is the window. Nothing else shows the sky.`,
		start: start(`partly-cloudy`, `dusk`, `tile`, `sky`, 6),
		knobs: { grain: PANE.grain, cells: PANE.cells },
		// Kept a little inside the sign's square, whose rim the ground covers.
		openings: (v) => [
			{
				points: [
					[v.w * 0.7 - v.h * 0.359, v.h * 0.141],
					[v.w * 0.7 + v.h * 0.359, v.h * 0.141],
					[v.w * 0.7 + v.h * 0.359, v.h * 0.859],
					[v.w * 0.7 - v.h * 0.359, v.h * 0.859],
				],
			},
		],
		over:
			hero(6, 10, 36, `overlake`, `Good evening`) +
			put(70, 50, 72, sign(`cut`, { family: `wheel`, seed: 9 })),
	},
	{
		id: `glass-giant`,
		title: `Too big for the window`,
		look: `One huge polished sign, cropped by the strip. Is it still a sign, or is it texture?`,
		start: start(`cloudy`, `day`, `tile`, `both`, 5),
		knobs: {
			...PANE,
			press: knob(`multiply`, 0.5, 1, 0.8),
		},
		openings: (v) => [rect(v, 0, 0.3, 1, 0.56)],
		over:
			hero(6, 6, 80, `the north approach`) +
			`<div class="at" style="left:0;top:30%;width:100%;height:26%;overflow:hidden">${put(68, 50, 92, sign(`clear`, { seed: 4 }))}</div>` +
			prose(6, 64, 86, 3),
	},
	{
		id: `glass-row`,
		title: `A row down the strip`,
		look: `Five different polished signs down a narrow window, like stamps on a spine.`,
		start: start(`rain`, `night`, `tile`, `both`, 3),
		knobs: { ...PANE, press: knob(`multiply`, 0.5, 1.4, 0.74) },
		openings: (v) => [rect(v, 0.5, 0, 0.6, 1)],
		over:
			hero(6, 8, 42, `sheet 14`, `Wren Okafor, 9:12`) +
			list(6, 42, 34, `recent`, FILES) +
			list(68, 42, 26, `next`, AGENDA) +
			[10, 30, 50, 70, 90]
				.map((y, i) =>
					put(55, y, `min(7cqw, 14cqh)`, sign(`clear`, { seed: i * 13 })),
				)
				.join(``),
	},
	{
		id: `glass-blade`,
		title: `On the slant`,
		look: `A frosted sign on a leaning window, kept upright.`,
		start: start(`snow`, `dusk`, `tile`, `both`, 8),
		knobs: {
			...PANE,
			milk: knob(`milk`, 0, 0.6, 0.16),
			blur: knob(`blur`, 2, 40, 12, 1),
		},
		openings: (v) => [slant(v, 0.42, 0, 0.66, 1, 0.3)],
		over:
			hero(6, 10, 40, `first snow`, `Two inches on the ridge`) +
			list(79, 46, 19, `tonight`, AGENDA) +
			put(63, 46, `min(17cqw, 30cqh)`, sign(`frost`, { family: `bough` })),
	},
	{
		id: `glass-astride`,
		title: `Astride the edge`,
		look: `Half on the glass and half on the page: frosted on one side, flat ink on the other.`,
		start: start(`clear`, `day`, `tile`, `sky`, 12),
		knobs: {
			...PANE,
			milk: knob(`milk`, 0, 0.8, 0.34),
			blur: knob(`blur`, 2, 40, 14, 1),
		},
		openings: (v) => [rect(v, 0.66, 0, 0.9, 1)],
		over:
			hero(6, 10, 46, `lookout`, `Elevation 1,240 ft`) +
			list(6, 46, 34, `recent`, FILES) +
			put(
				66,
				50,
				50,
				`<div style="clip-path:inset(0 50% 0 0)">${sign(`faint`, { family: `wheel` })}</div><div style="position:absolute;inset:0;clip-path:inset(0 0 0 50%)">${sign(`frost`, { family: `wheel` })}</div>`,
			),
	},
]

const people: [string, string][] = [
	...MAIL,
	[`Ana Ferreira`, `Print queue is clear again`],
	[`Kofi Mensah`, `See you at the boathouse`],
]

const signedTiles = (look: Look, pick: (i: number, wide: boolean) => boolean) =>
	tiles(28, 68, pick, {
		art: (name, open) =>
			sign(open ? look : `ink`, { name, cells: 17, ink: 0.35 }),
	})

const JOBS: Omit<Card, `suit`>[] = [
	{
		id: `job-tiles-frost`,
		title: `Start, frosted signs`,
		look: `Scroll it. Each app has a sign of its own, frosted into its window.`,
		start: start(`partly-cloudy`, `day`, `tile`, `both`),
		knobs: {
			grain: PANE.grain,
			milk: knob(`milk`, 0, 0.8, 0.4),
			blur: knob(`blur`, 2, 30, 8, 1),
		},
		over: signedTiles(`frost`, () => true) + hero(4, 8, 22, `start`),
	},
	{
		id: `job-tiles-clear`,
		title: `Start, polished signs`,
		look: `Scroll it. The same tiles with the signs polished out of the noise.`,
		start: start(`rain`, `dusk`, `tile`, `both`),
		knobs: {
			grain: knob(`grain`, 0.5, 4, 2.8, 0.1),
			press: knob(`multiply`, 0.4, 1, 0.66),
		},
		over: signedTiles(`clear`, () => true) + hero(4, 8, 22, `start`),
	},
	{
		id: `job-people`,
		title: `Faces without photos`,
		look: `A sign made from each person's name. The same name is always the same sign.`,
		start: start(`cloudy`, `dawn`, `deep`, `both`),
		openings: (v) => [rect(v, 0.5, 0, 0.53, 1)],
		over:
			hero(6, 8, 42, `people`) +
			`<ul class="at people" style="left:6%;top:32%;width:38%">${people
				.map(
					([name, said]) =>
						`<li>${sign(`ink`, { name, cells: 15, ink: 0.35 })}<div><b>${name}</b><span>${said}</span></div></li>`,
				)
				.join(``)}</ul>` +
			`<div class="at" style="left:60%;top:12%;width:34cqh">${sign(`ink`, { name: people[0]?.[0] ?? ``, cells: 15, ink: 0.35 })}</div>` +
			list(60, 58, 34, `Wren Okafor`, [
				[`Contours for sheet 14 are in`, `9:12`],
				[`Lunch at the boathouse`, `12:45`],
			]),
	},
	{
		id: `job-lock`,
		title: `The day's sign`,
		look: `A lock screen. Each day deals one sign; today's is polished into the window.`,
		start: start(`clear`, `night`, `tile`, `both`, 15),
		knobs: { ...PANE, press: knob(`multiply`, 0.4, 1.6, 0.7) },
		openings: (v) => [rect(v, 0.52, 0, 0.88, 1)],
		over:
			hero(6, 56, 42, `4:31`, `Tuesday 15 December`) +
			put(70, 50, `min(31cqw, 62cqh)`, sign(`clear`, {})),
	},
	{
		id: `job-arrive`,
		title: `Arriving`,
		look: `For waiting: the sign fills in from the middle in the dither's own order, rests, and goes.`,
		start: start(`rain`, `day`, `tile`, `both`, 9),
		arrives: true,
		knobs: {
			grain: PANE.grain,
			milk: knob(`milk`, 0, 0.8, 0.36),
			blur: knob(`blur`, 2, 30, 10, 1),
		},
		openings: (v) => [rect(v, 0.4, 0, 0.6, 1)],
		over:
			put(50, 46, `min(16cqw, 32cqh)`, sign(`frost`, { cells: 21 })) +
			hero(6, 72, 32, `opening`, `The north approach`),
	},
	{
		id: `job-question`,
		title: `On a question`,
		look: `One sign on the window of a dialog, where an icon would be.`,
		start: start(`partly-cloudy`, `dusk`, `tile`, `both`, 4),
		knobs: { ...PANE, press: knob(`multiply`, 0.4, 1, 0.7) },
		under: `${PAGE_BEHIND}<div class="at slab" style="left:0;top:33%;width:100%;height:34%"></div>`,
		over:
			`<div class="at pop dialog" style="left:0;top:33%;width:100%"><i class="slot" data-window style="left:0;width:28%"></i><div class="dialog-body"><h2>Delete sheet 14?</h2><p>It goes from every device, and the contours with it.</p><p class="buttons"><button tabindex="-1" class="solid">delete</button><button tabindex="-1">keep</button></p></div></div>` +
			put(14, 50, `min(18cqw, 25cqh)`, sign(`clear`, { family: `stave` })),
	},
	{
		id: `job-land`,
		title: `A mark on the map`,
		look: `No window: contours on the flat ground bending round one sign in ink.`,
		start: start(`snow`, `dawn`, `deep`, `ground`, 21),
		knobs: { cells: PANE.cells, ink: knob(`ink`, 0, 1, 0.3) },
		topo: (v) => ({
			on: `ground`,
			ink: 0.16,
			seed: v.seed,
			scale: 330,
			levels: 20,
		}),
		over:
			hero(8, 12, 44, `ridge gate`, `Closed until Thursday`) +
			`<div class="at" style="left:62%;top:34%;width:30cqh"><div data-clear>${sign(`ink`, { family: `wheel` })}</div></div>`,
	},
]

const LEAN = 0.364

const WALLS: Omit<Card, `suit`>[] = [
	{
		id: `wall-lean`,
		title: `Leaning wall, even gaps`,
		look: `Scroll it. Round 1's leaning tiles done again: one sheared plane, the same gap every way, and it scrolls along the slant.`,
		start: start(`snow`, `dusk`, `tile`, `both`),
		knobs: { grain: PANE.grain },
		over:
			planeTiles({
				place: `left:44%;top:0;width:52%;height:107%`,
				transform: `matrix(1,0,${-LEAN},1,0,0)`,
				// Measured square to its slanted sides, so it looks like the other.
				gaps: [`${(0.6 * Math.hypot(1, LEAN)).toFixed(3)}em`, `0.6em`],
				columns: 5,
			}) + hero(4, 8, 18, `start`),
	},
	{
		id: `wall-upright`,
		title: `Leaning wall, upright words`,
		look: `Scroll it. The same wall with the words standing straight.`,
		start: start(`clear`, `day`, `tile`, `both`),
		knobs: {
			grain: PANE.grain,
		},
		over:
			planeTiles({
				place: `left:44%;top:0;width:52%;height:107%`,
				transform: `matrix(1,0,${-LEAN},1,0,0)`,
				gaps: [`${(0.6 * Math.hypot(1, LEAN)).toFixed(3)}em`, `0.6em`],
				columns: 5,
				upright: Math.atan(LEAN),
			}) + hero(4, 8, 18, `start`),
	},
	{
		id: `wall-side`,
		title: `Wall seen from the side`,
		look: `Scroll it. True isometric: plumb sides, 30° rows, running off the right edge.`,
		start: start(`clear`, `dusk`, `tile`, `both`),
		knobs: { grain: PANE.grain },
		over:
			planeTiles({
				place: `left:40%;top:32%;width:80%;height:160%`,
				transform: `matrix(0.866,-0.5,0,1,0,0)`,
				gaps: [`0.65em`, `0.6em`],
				columns: 6,
			}) + hero(4, 8, 30, `start`),
	},
	{
		id: `wall-floor`,
		title: `Laid on the floor`,
		look: `Scroll it. The tiles lie flat in isometric and slide away from you along the floor.`,
		start: start(`partly-cloudy`, `dawn`, `tile`, `both`),
		knobs: { grain: PANE.grain },
		over:
			planeTiles({
				place: `left:72%;top:-28%;width:60%;height:180%`,
				transform: `matrix(0.866,0.5,-0.866,0.5,0,0)`,
				gaps: [`0.6em`, `0.6em`],
				columns: 5,
			}) + hero(4, 8, 30, `start`),
	},
]

const DECALS: Omit<Card, `suit`>[] = [
	{
		id: `decal-fir`,
		title: `Fir, polished`,
		look: `One fir as a decal on the glass, wiped out of the noise. Nothing stands on a ground line.`,
		start: start(`rain`, `dusk`, `tile`, `both`, 3),
		knobs: {
			grain: PANE.grain,
			cells: knob(`cells`, 30, 90, 56, 1),
			boughs: knob(`boughs`, 0, 1, 1),
			press: knob(`multiply`, 0.4, 1, 0.74),
		},
		openings: column,
		over:
			hero(6, 8, 50, `into the firs`, `The creek, then nothing else`) +
			put(74, 52, `min(17cqw, 44cqh)`, fir(`clear`)),
	},
	{
		id: `decal-frost`,
		title: `Fir, frosted`,
		look: `The same decal as frosted glass.`,
		start: start(`snow`, `day`, `tile`, `both`, 3),
		knobs: {
			grain: PANE.grain,
			cells: knob(`cells`, 30, 90, 56, 1),
			boughs: knob(`boughs`, 0, 1, 0.7),
			milk: knob(`milk`, 0, 0.8, 0.3),
			blur: knob(`blur`, 2, 40, 12, 1),
		},
		openings: column,
		over:
			hero(6, 8, 50, `first snow`, `Two inches on the ridge`) +
			put(74, 52, `min(17cqw, 44cqh)`, fir(`frost`)),
	},
	{
		id: `decal-row`,
		title: `Firs along the strip`,
		look: `Seven small decals in a level row, spaced like print rather than like a forest.`,
		start: start(`clear`, `dawn`, `tile`, `both`, 5),
		knobs: {
			grain: PANE.grain,
			cells: knob(`cells`, 20, 70, 38, 1),
			boughs: knob(`boughs`, 0, 1, 1),
			press: knob(`multiply`, 0.4, 1, 0.76),
		},
		openings: (v) => [rect(v, 0, 0.34, 1, 0.62)],
		over:
			hero(6, 8, 80, `the north approach`) +
			Array.from({ length: 7 }, (_, i) =>
				put(8 + i * 14, 48, 14, fir(`clear`, i * 7)),
			).join(``) +
			prose(6, 70, 86, 3),
	},
]

const SPLASH: Omit<Card, `suit`>[] = [
	{
		id: `splash-lean`,
		title: `Splash, leaning window`,
		look: `The leaning window where you said it belongs: a splash page, with the name and one sign.`,
		start: start(`clear`, `dusk`, `tile`, `both`, 11),
		knobs: { ...PANE, press: knob(`multiply`, 0.4, 1, 0.74) },
		openings: (v) => [slant(v, 0.4, 0, 0.74, 1, 0.364)],
		over:
			hero(6, 72, 34, `overlake`) +
			put(68, 46, `min(22cqw, 40cqh)`, sign(`clear`, { family: `wheel` })),
	},
	{
		id: `splash-roof`,
		title: `Splash, roof light`,
		look: `The roof light you found compelling, without its thick walls, and a sign lying in the same plane.`,
		start: start(`partly-cloudy`, `day`, `tile`, `both`, 14),
		knobs: {
			...PANE,
			milk: knob(`milk`, 0, 0.8, 0.3),
			blur: knob(`blur`, 2, 40, 12, 1),
		},
		openings: (v) => {
			const a = v.h * 0.98
			const x = v.w * 0.62
			const y = -v.h * 0.16
			return [
				{
					points: [
						[x, y],
						[x + a * 0.866, y + a * 0.5],
						[x, y + a],
						[x - a * 0.866, y + a * 0.5],
					],
				},
			]
		},
		over:
			hero(6, 74, 60, `overlake`) +
			`<div class="at" style="left:62%;top:33%;width:56cqh;translate:-50% -50%"><div style="transform:matrix(0.866,0.5,-0.866,0.5,0,0)">${sign(`frost`, { family: `wheel` })}</div></div>`,
	},
]

const suit = (name: string, cards: Omit<Card, `suit`>[]): Card[] =>
	cards.map((card) => ({ ...card, suit: name }))

export const CARDS: Card[] = [
	...suit(`Sigil shapes`, SHAPES),
	...suit(`Sigils on the glass`, GLASS),
	...suit(`Sigils at work`, JOBS),
	...suit(`Oblique walls`, WALLS),
	...suit(`Decals`, DECALS),
	...suit(`Splash pages`, SPLASH),
]
