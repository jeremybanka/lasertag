import type { Card, Knob, Settings } from "../../scene.ts"
import type { Look } from "./press.ts"
import { mount, sketch } from "./study.ts"

export type Layout = `list` | `lock` | `page` | `seals` | `tiles`
/** What each of the twenty cells shows. */
export type Wall = `paper` | `seals` | `split` | `type`
export type Study = Card & {
	layout: Layout
	wall?: Wall
	look6: Partial<Look>
	/** Light ink, whatever the palette's own is. */
	white?: boolean
	/** A hard shadow in the ground color under type on the sky. */
	shadow?: boolean
	coarse?: number
}

const knob = (
	label: string,
	value: number,
	min: number,
	max: number,
	step: number,
): Knob => ({ label, value, min, max, step })

const grain = (value: number, label = `grain`) => knob(label, value, 0, 6, 0.2)
const ratio = (value: number) => knob(`contrast`, value, 2, 10, 0.5)
const step = (value: number, label = `step`) => knob(label, value, 1, 20, 0.5)

type Scene = [Settings[`condition`], Settings[`daypart`]]

function study(
	suit: string,
	id: string,
	title: string,
	look: string,
	[condition, daypart]: Scene,
	layout: Layout,
	knobs: Record<string, Knob>,
	rest: Partial<Study> = {},
): Study {
	const card: Study = {
		id,
		suit,
		title,
		look,
		layout,
		look6: {},
		knobs,
		fixed: rest.wall !== undefined,
		start: { condition, daypart, seed: 3, depth: `deep`, grain: `both` },
		mount: (settings, parent) => mount(card, settings, parent),
		sketch: (settings) => sketch(card, settings),
		...rest,
	}
	return card
}

const PAPER = `Grain on paper`
const GLASS = `Grain on glass`
const TYPE = `Type on the sky`
const SURFACE = `Tiles and lists`
const SEAL = `Seals`
const WHOLE = `All together`

export const CARDS: Study[] = [
	study(
		PAPER,
		`paper-day`,
		`Paper by day`,
		`The grain no longer dulls the page. Is there enough of it?`,
		[`partly-cloudy`, `day`],
		`page`,
		{ paper: grain(1.8) },
	),
	study(
		PAPER,
		`paper-dusk`,
		`The same grain at dusk`,
		`The strength you just saw, on a dark page. Does it look the same?`,
		[`partly-cloudy`, `dusk`],
		`page`,
		{ paper: grain(1.8) },
	),
	study(
		PAPER,
		`paper-bold`,
		`Paper you can feel`,
		`Twice as strong. A feature, or too much to read on?`,
		[`cloudy`, `day`],
		`page`,
		{ paper: grain(3.6) },
	),
	study(
		PAPER,
		`paper-coarse`,
		`Coarse paper`,
		`Bigger flecks, like the coarse sample you loved in round one.`,
		[`clear`, `day`],
		`page`,
		{ paper: grain(1.8) },
		{ coarse: 2.5 },
	),
	study(
		PAPER,
		`paper-grey`,
		`Grey grain`,
		`The flecks have no color of their own here. Cleaner, or duller?`,
		[`clear`, `dawn`],
		`page`,
		{ paper: grain(1.8) },
		{ look6: { speckle: 0 } },
	),
	study(
		PAPER,
		`paper-twenty`,
		`Twenty papers`,
		`The same step is harder to see in the dark, so dark pages get more. Even?`,
		[`cloudy`, `day`],
		`page`,
		{ paper: grain(1.8, `light pages`), dark: grain(2.8, `dark pages`) },
		{ wall: `paper` },
	),
	study(
		GLASS,
		`glass-even`,
		`Glass and paper alike`,
		`The same strength on both. Do they belong together?`,
		[`partly-cloudy`, `dusk`],
		`page`,
		{ glass: grain(1.8, `glass`), paper: grain(1.8, `paper`) },
	),
	study(
		GLASS,
		`glass-loud`,
		`Glass carries the grain`,
		`Rough glass beside quiet paper. Is the difference worth having?`,
		[`clear`, `dusk`],
		`page`,
		{ glass: grain(4, `glass`), paper: grain(1, `paper`) },
	),
	study(
		GLASS,
		`glass-twenty`,
		`Twenty windows`,
		`Paper on the left, glass on the right, in every sky.`,
		[`cloudy`, `day`],
		`page`,
		{
			glass: grain(2.6, `glass`),
			paper: grain(1.8, `light`),
			dark: grain(2.8, `dark`),
		},
		{ wall: `split` },
	),
	study(
		TYPE,
		`type-window`,
		`Hold the whole window`,
		`The sky keeps its hues and gives up brightness. Is it still a sunset?`,
		[`partly-cloudy`, `dusk`],
		`lock`,
		{ contrast: ratio(4.5) },
		{ look6: { whole: true } },
	),
	study(
		TYPE,
		`type-words`,
		`Hold only behind the words`,
		`The same contrast, fading back to the full sky. Can you see the patch?`,
		[`partly-cloudy`, `dusk`],
		`lock`,
		{ contrast: ratio(4.5) },
	),
	study(
		TYPE,
		`type-calm`,
		`Calm behind the words`,
		`Less dimming, and the clouds go soft there instead.`,
		[`partly-cloudy`, `dusk`],
		`lock`,
		{ contrast: ratio(3.5), calm: knob(`softness`, 20, 0, 48, 2) },
	),
	study(
		TYPE,
		`type-shadow`,
		`Hard shadow, full sky`,
		`Nothing is dimmed. The offset from the desk hints does all the work.`,
		[`partly-cloudy`, `dusk`],
		`lock`,
		{ offset: knob(`offset`, 2, 0, 6, 0.5) },
		{ shadow: true },
	),
	study(
		TYPE,
		`type-rain`,
		`Words in the rain`,
		`The worst case: drops are both light and dark. Read the small text.`,
		[`rain`, `day`],
		`lock`,
		{ contrast: ratio(4.5), calm: knob(`softness`, 10, 0, 48, 2) },
	),
	study(
		TYPE,
		`type-white`,
		`White on a blue day`,
		`Light ink by day, which deepens the sky instead of bleaching it.`,
		[`partly-cloudy`, `day`],
		`lock`,
		{ contrast: ratio(4.5) },
		{ white: true, look6: { whole: true, exposed: true } },
	),
	study(
		TYPE,
		`type-twenty`,
		`Twenty skies to read on`,
		`Each is held to the same contrast. Which sky suffers for it?`,
		[`cloudy`, `day`],
		`lock`,
		{ contrast: ratio(4.5) },
		{ wall: `type` },
	),
	study(
		SURFACE,
		`tiles-color`,
		`Tiles with the sky's own color`,
		`Today a tile turns the sky into one hue. These keep its color.`,
		[`partly-cloudy`, `dusk`],
		`tiles`,
		{ contrast: ratio(4.5), color: knob(`sky color`, 1, 0, 1, 0.05) },
		{ look6: { whole: true }, white: true },
	),
	study(
		SURFACE,
		`list-glass`,
		`A list on the glass`,
		`Body text at 7 to 1, over moving weather. Would you read here?`,
		[`clear`, `dawn`],
		`list`,
		{ contrast: ratio(7), color: knob(`sky color`, 1, 0, 1, 0.05) },
		{ look6: { whole: true } },
	),
	study(
		SEAL,
		`seals-even`,
		`One step, two sizes`,
		`Large and small move the sky by the same amount. Do they match now?`,
		[`rain`, `dusk`],
		`seals`,
		{ seal: step(7) },
	),
	study(
		SEAL,
		`seals-lift`,
		`A little more for the small ones`,
		`The small seals take a bigger step. Matched, or too obvious again?`,
		[`partly-cloudy`, `dawn`],
		`seals`,
		{ seal: step(6, `large`), small: step(9, `small`) },
	),
	study(
		SEAL,
		`seals-twenty`,
		`Twenty seals`,
		`One step in every sky, toward the color of the page.`,
		[`cloudy`, `day`],
		`seals`,
		{ seal: step(7) },
		{ wall: `seals` },
	),
	study(
		WHOLE,
		`whole-dusk`,
		`Everything, at dusk`,
		`Grain, held type and a seal at middling strength. Does one shout?`,
		[`cloudy`, `dusk`],
		`lock`,
		{
			contrast: ratio(4.5),
			glass: grain(2.6, `glass`),
			paper: grain(1.8, `paper`),
		},
		{ look6: { seal: 7 } },
	),
	study(
		WHOLE,
		`whole-snow`,
		`Everything, in snow`,
		`The same settings on the palest sky. Try T and W as well.`,
		[`snow`, `day`],
		`lock`,
		{
			contrast: ratio(4.5),
			glass: grain(2.6, `glass`),
			paper: grain(1.8, `paper`),
		},
		{ look6: { seal: 7 } },
	),
]
