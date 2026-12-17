import { DAWN, DUSK, NIGHT } from "../pictures.ts"

/** The picture is 720 by 480 of the disc's own pixels, whatever size it is seen. */
export const PICTURE_WIDTH = 720
export const PICTURE_HEIGHT = 480

export const STILLS: Record<string, string> = {
	"low orbit": DAWN,
	afterglow: DUSK,
	"night transit": NIGHT,
}

/** Where a button leads: a menu, or a chapter of the feature. */
export type Goal = { menu: string } | { chapter: number }

export type Layer = {
	id: string
	kind: `art` | `button` | `label` | `rect`
	/** What a label or a button says, and what the list calls any layer. */
	words: string
	x: number
	y: number
	width: number
	height: number
	size: number
	still?: string
	goal?: Goal
}
export type Menu = { id: string; layers: Layer[] }
type Chapter = { name: string; at: number }
export type Cue = { id: string; from: number; to: number; words: string }
export type CueLook = {
	size: number
	align: `center` | `left` | `right`
	y: number
	outline: number
	shadow: number
	ground: number
}

/** All that makes a disc. Nothing about the screen it is edited on is here. */
export type Disc = {
	name: string
	from: number
	to: number
	menus: Menu[]
	chapters: Chapter[]
	cues: Cue[]
	look: CueLook
}

const layer = (
	id: string,
	kind: Layer[`kind`],
	words: string,
	[x, y, width, height]: [number, number, number, number],
	rest: Partial<Layer> = {},
): Layer => ({ id, kind, words, x, y, width, height, size: 26, ...rest })

export const SIGNAL_ARCHIVE: Disc = {
	name: `Signal Archive`,
	from: 0.5,
	to: 17.5,
	menus: [
		{
			id: `main`,
			layers: [
				layer(`hero`, `art`, `hero`, [0, 0, 720, 480], { still: `afterglow` }),
				layer(`shade`, `rect`, `shade`, [0, 0, 330, 480]),
				layer(`heading`, `label`, `signal archive`, [54, 62, 420, 64], {
					size: 52,
				}),
				layer(`feature`, `button`, `play feature`, [54, 286, 236, 44], {
					goal: { chapter: 0 },
				}),
				layer(`selection`, `button`, `scene selection`, [54, 346, 236, 44], {
					goal: { menu: `scenes` },
				}),
			],
		},
		{
			id: `scenes`,
			layers: [
				layer(`sky`, `art`, `hero`, [0, 0, 720, 480], {
					still: `night transit`,
				}),
				layer(`dim`, `rect`, `shade`, [0, 0, 720, 480]),
				layer(`title`, `label`, `scene selection`, [54, 48, 420, 52], {
					size: 42,
				}),
				layer(`one`, `art`, `still 1`, [54, 150, 192, 128], {
					still: `low orbit`,
				}),
				layer(`two`, `art`, `still 2`, [264, 150, 192, 128], {
					still: `afterglow`,
				}),
				layer(`three`, `art`, `still 3`, [474, 150, 192, 128], {
					still: `night transit`,
				}),
				layer(`go-one`, `button`, `low orbit`, [54, 290, 192, 40], {
					goal: { chapter: 0 },
					size: 22,
				}),
				layer(`go-two`, `button`, `afterglow`, [264, 290, 192, 40], {
					goal: { chapter: 1 },
					size: 22,
				}),
				layer(`go-three`, `button`, `night transit`, [474, 290, 192, 40], {
					goal: { chapter: 2 },
					size: 22,
				}),
				layer(`back`, `button`, `back`, [54, 386, 120, 40], {
					goal: { menu: `main` },
					size: 22,
				}),
			],
		},
	],
	chapters: [
		{ name: `low orbit`, at: 0.5 },
		{ name: `afterglow`, at: 6 },
		{ name: `night transit`, at: 12 },
	],
	cues: [
		{ id: `a`, from: 0.7, to: 2.9, words: `Low Orbit: carrier acquired.` },
		{ id: `b`, from: 3.2, to: 5.6, words: `Holding at four hundred km.` },
		{
			id: `c`,
			from: 6.7,
			to: 9,
			words: `Afterglow: thermal signature stable.`,
		},
		{
			id: `d`,
			from: 9.4,
			to: 11.6,
			words: `The ridge keeps the light longest.`,
		},
		{ id: `e`, from: 12.6, to: 14.8, words: `Night Transit: all bands quiet.` },
		{ id: `f`, from: 15.2, to: 17.2, words: `Nothing up here but weather.` },
	],
	look: { size: 30, align: `center`, y: 396, outline: 3, shadow: 2, ground: 0 },
}

/** Seconds as the disc counts them, to a tenth: 6.7 is `0:06.7`. */
export function clock(seconds: number): string {
	const minutes = Math.floor(seconds / 60)
	return `${minutes}:${(seconds % 60).toFixed(1).padStart(4, `0`)}`
}

/** The chapter that is on at a time. */
export function chapterAt(disc: Disc, time: number): number {
	return Math.max(
		0,
		disc.chapters.findLastIndex(({ at }) => at <= time + 1e-6),
	)
}

export function chapterEnd(disc: Disc, index: number): number {
	return disc.chapters[index + 1]?.at ?? disc.to
}

export function cueAt(disc: Disc, time: number): Cue | undefined {
	return disc.cues.find(({ from, to }) => from <= time && time < to)
}

export function goalName(goal: Goal | undefined): string {
	if (goal === undefined) return ``
	return `menu` in goal
		? goal.menu
		: (SIGNAL_ARCHIVE.chapters[goal.chapter]?.name ?? ``)
}
