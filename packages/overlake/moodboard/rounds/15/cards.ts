import type { Card, Settings } from "../../scene.ts"
import { mount, sketch } from "./frame.ts"

type SwitchName = `corners` | `eye` | `flood` | `hold` | `iris` | `nudge`
type SpinName = `again` | `counter` | `pair` | `pulse` | `through`
type FlatName = `five` | `frieze` | `glass` | `lenses` | `peer` | `ripple`

/** What a card shows, and which of its kind. */
export type Shown =
	| { view: `flat`; look: FlatName }
	| { view: `spin`; look: SpinName }
	| { view: `switch`; look: SwitchName }
export type Sample = Card & { shown: Shown; held: string }

type At = [Settings[`condition`], Settings[`daypart`]]

const SPEED = { label: `speed`, min: 40, max: 200, step: 10, value: 100 }
const STROKE = { label: `stroke`, min: 50, max: 200, step: 10, value: 100 }
const FINER = { label: `finer cells`, min: -2, max: 5, step: 1, value: 0 }
const SPREAD = { label: `spread`, min: 0, max: 100, step: 10, value: 100 }
const CHANGE = { label: `change`, min: 5, max: 60, step: 5, value: 20 }
const LENS = { label: `lens`, min: 20, max: 200, step: 10, value: 100 }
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
	const isSwitch = shown.view === `switch`
	const card: Sample = {
		id: `${shown.view}-${shown.look}`,
		suit: { switch: `Toggles`, spin: `Spinning`, flat: `Wide and flat` }[
			shown.view
		],
		title,
		look,
		shown,
		start: { condition, daypart, seed: 1, depth: `deep`, grain: `both` },
		knobs: { speed: SPEED, ...knobs },
		held: isSwitch ? `as the switch is now` : `as it is now`,
		mount: (settings, parent) => mount(card, settings, parent),
		sketch: () => sketch(card),
	}
	return card
}

export const CARDS: Sample[] = [
	sample(
		{ view: `switch`, look: `eye` },
		`The eye`,
		`It now leans under your finger as a tile does, and the lids part a little while you hold it.`,
		[`clear`, `dawn`],
	),
	sample(
		{ view: `switch`, look: `iris` },
		`The eye, with the flood in it`,
		`Your two favorites in one. Cells swell shut between the lids, from where you pressed. Or is that one idea too many?`,
		[`cloudy`, `day`],
	),
	sample(
		{ view: `switch`, look: `flood` },
		`The flood, from the first touch`,
		`It leans as a tile does, and the cells under your finger begin to swell as you touch it. Let go, and the rest follow.`,
		[`snow`, `day`],
	),
	sample(
		{ view: `switch`, look: `corners` },
		`Four corners, no turn`,
		`Only the speck changes. The corners close in slightly while you hold it.`,
		[`clear`, `night`],
	),
	sample(
		{ view: `switch`, look: `nudge` },
		`Four corners, an eighth of a turn`,
		`The same, but it turns 45 degrees at every press, and always the same way, on or off.`,
		[`clear`, `dusk`],
	),
	sample(
		{ view: `switch`, look: `hold` },
		`Brackets, holding cells`,
		`The better of the two brackets. It leans, and the brackets give a little while you hold it.`,
		[`partly-cloudy`, `day`],
	),

	sample(
		{ view: `spin`, look: `counter` },
		`The middle against the edge`,
		`At rest it is a plain grey cross, as you suggested. When it is done, both parts turn upright and join up again.`,
		[`rain`, `day`],
		{ stroke: STROKE },
	),
	sample(
		{ view: `spin`, look: `through` },
		`Through the cells`,
		`The one you loved, now with a resting state: one still figure, in grey, among its cells.`,
		[`clear`, `night`],
		{ finer: FINER },
	),
	sample(
		{ view: `spin`, look: `pair` },
		`Strokes when small, cells when large`,
		`The two above as one: bare strokes under 40 pixels, and the same turns behind cells above that.`,
		[`partly-cloudy`, `day`],
		{ stroke: STROKE, finer: FINER },
	),
	sample(
		{ view: `spin`, look: `pulse` },
		`Everything moves out, on a heartbeat`,
		`You said the middle could blink. It now beats twice, and then everything moves out a place.`,
		[`cloudy`, `dawn`],
		{ finer: FINER },
	),
	sample(
		{ view: `spin`, look: `again` },
		`Reconnecting, and connected`,
		`It waits as it did before. When a try works, it now opens to a cross and stays.`,
		[`clear`, `night`],
		{ stroke: STROKE },
	),

	sample(
		{ view: `flat`, look: `five` },
		`Only five, spread out`,
		`They divide the width evenly, and never grow. When nothing is loading they are upright and grey. The spread dial brings them together.`,
		[`cloudy`, `day`],
		{ stroke: STROKE, spread: SPREAD },
	),
	sample(
		{ view: `flat`, look: `frieze` },
		`The stretched sigil, on a heartbeat`,
		`At rest it is simple, still and grey. While it loads, a little of it changes at each beat, and then it goes back. The change dial sets how much.`,
		[`rain`, `day`],
		{ ink: ink(45), change: CHANGE },
	),
	sample(
		{ view: `flat`, look: `peer` },
		`The stretched sigil, under a lens`,
		`The same one, with a lens that leaves the middle for each end, on the timing of the old dots. Does it need it?`,
		[`clear`, `dusk`],
		{ ink: ink(45), lens: LENS },
	),
	sample(
		{ view: `flat`, look: `lenses` },
		`The dots, as lenses`,
		`Your lensing idea. The specks stay put, and each dot that passes swells what is under it and pinches what is beside it.`,
		[`rain`, `dusk`],
		{ ink: ink(55), lens: LENS },
	),
	sample(
		{ view: `flat`, look: `glass` },
		`One large lens`,
		`The second take: one lens, taller than the strip, that crosses a field of specks.`,
		[`clear`, `day`],
		{ ink: ink(45), lens: LENS },
	),
	sample(
		{ view: `flat`, look: `ripple` },
		`One ripple at a time`,
		`The wide rings, toned down. There is only ever one, it is smooth, and it lifts the specks it passes as a lens would.`,
		[`clear`, `night`],
		{ ink: ink(45), lens: LENS },
	),
]
