import type { Card, Settings } from "../../scene.ts"
import { mount, sketch } from "./frame.ts"
import type { FlatName } from "./sample/loaders.ts"
import type { SwitchName } from "./sample/switches.ts"

/** What a card shows, and which of its kind. */
export type Shown =
	| { view: `flat`; look: FlatName }
	| { view: `set`; look: `all` }
	| { view: `switch`; look: SwitchName }
export type Sample = Card & { shown: Shown; held: string }

type At = [Settings[`condition`], Settings[`daypart`]]

const SPEED = { label: `speed`, min: 40, max: 200, step: 10, value: 100 }
const STROKE = { label: `stroke`, min: 50, max: 200, step: 10, value: 100 }
const KEEP = { label: `keep`, min: 10, max: 100, step: 5, value: 50 }
const times = (value: number) => ({
	label: `times`,
	min: 2,
	max: 10,
	step: 0.5,
	value,
})
const ink = (value: number) => ({
	label: `ink`,
	min: 10,
	max: 100,
	step: 5,
	value,
})

function sample(
	shown: Shown,
	title: string,
	look: string,
	[condition, daypart]: At,
	knobs: Card[`knobs`] = {},
): Sample {
	const card: Sample = {
		id: `${shown.view}-${shown.look}`,
		suit: { switch: `The toggle`, flat: `Along the top`, set: `The set` }[
			shown.view
		],
		title,
		look,
		shown,
		start: { condition, daypart, seed: 1, depth: `deep`, grain: `both` },
		knobs: { speed: SPEED, ...knobs },
		held: {
			switch: `as you chose it`,
			flat: `as it is now`,
			set: `as they are now`,
		}[shown.view],
		mount: (settings, parent) => mount(card, settings, parent),
		sketch: () => sketch(card),
	}
	return card
}

export const CARDS: Sample[] = [
	sample(
		{ view: `flat`, look: `cut` },
		`The stretched sigil, cut down`,
		`When it is done, whatever it has become is cut down and left in grey. It is along the very top again. The keep dial sets how much is left.`,
		[`rain`, `day`],
		{ ink: ink(45), keep: KEEP },
	),
	sample(
		{ view: `flat`, look: `globe` },
		`The sigil, through a fisheye`,
		`One lens as wide as the screen, which rises as loading starts. At each beat the sigil moves out from the middle to the ends.`,
		[`clear`, `dusk`],
		{ ink: ink(45), times: times(5) },
	),
	sample(
		{ view: `flat`, look: `bulge` },
		`Going by underneath, through a fisheye`,
		`The still cells with the five passing under them, through the same lens.`,
		[`clear`, `day`],
		{ ink: ink(35), times: times(7) },
	),
	sample(
		{ view: `flat`, look: `crosses` },
		`Five crosses, through a fisheye`,
		`The old dots, on their old timing. Each is a speck at the ends and a thin cross in the middle. At rest, all five stop halfway over.`,
		[`clear`, `night`],
		{ stroke: STROKE, times: times(4) },
	),
	sample(
		{ view: `switch`, look: `meet` },
		`Corners that meet`,
		`The toggle you chose, but its corners join when it is on. Space shows the one you chose.`,
		[`clear`, `dusk`],
	),
	sample(
		{ view: `switch`, look: `cross` },
		`A cross that fills`,
		`The toggle you chose, with the loaders' cross in it when off, which thickens into the block. Space shows the one you chose.`,
		[`cloudy`, `day`],
	),
	sample(
		{ view: `set`, look: `all` },
		`The set`,
		`All you have chosen, on one page only to judge it as a family. Does it belong together? Space shows today's.`,
		[`rain`, `day`],
		{ ink: ink(45) },
	),
]
