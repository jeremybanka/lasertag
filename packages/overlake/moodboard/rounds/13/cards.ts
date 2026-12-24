import type { Card, Settings } from "../../scene.ts"
import { mount, sketch } from "./frame.ts"

type SwitchName =
	| `eye`
	| `flood`
	| `gather`
	| `jaws`
	| `stand`
	| `teeth`
	| `tip`
	| `word`
type SpinName = `bare` | `drift` | `redraw` | `rings` | `through` | `wind`
type FlatName = `crosses` | `five` | `frieze` | `part` | `passing` | `swells`

/** What a card shows, and which of its kind. */
export type Shown =
	| { view: `flat`; look: FlatName }
	| { view: `spin`; look: SpinName }
	| { view: `switch`; look: SwitchName }
export type Sample = Card & { shown: Shown; held: string }

type At = [Settings[`condition`], Settings[`daypart`]]

const SPEED = { label: `speed`, min: 40, max: 200, step: 10, value: 100 }
const STROKE = { label: `stroke`, min: 50, max: 200, step: 10, value: 100 }
/** These are cells, and have no lines to thicken. */
const CELLS = [`rings`, `through`, `passing`, `frieze`, `swells`]

function sample(
	shown: Shown,
	title: string,
	look: string,
	[condition, daypart]: At,
): Sample {
	const isSwitch = shown.view === `switch`
	const isLined = !isSwitch && !CELLS.includes(shown.look)
	const card: Sample = {
		id: `${shown.view}-${shown.look}`,
		suit: { switch: `Toggles`, spin: `Spinning`, flat: `Wide and flat` }[
			shown.view
		],
		title,
		look,
		shown,
		start: { condition, daypart, seed: 1, depth: `deep`, grain: `both` },
		knobs: { speed: SPEED, ...(isLined ? { stroke: STROKE } : {}) },
		held: isSwitch ? `as the switch is now` : `as it is now`,
		mount: (settings, parent) => mount(card, settings, parent),
		sketch: () => sketch(card),
	}
	return card
}

export const CARDS: Sample[] = [
	sample(
		{ view: `switch`, look: `tip` },
		`A square that lands on its corner`,
		`Off is an open square. Press it, and it spins, fills, and comes to rest as a diamond. Square or diagonal is the whole of it.`,
		[`clear`, `day`],
	),
	sample(
		{ view: `switch`, look: `eye` },
		`An eye`,
		`Off, it is shut, and is only a line. On, it is looking at you. Strange in a good way, or just strange?`,
		[`cloudy`, `day`],
	),
	sample(
		{ view: `switch`, look: `jaws` },
		`Two brackets that part`,
		`Off, they stand back to back with nothing to hold. On, they fly apart, turn to face each other, and have something between them.`,
		[`clear`, `dusk`],
	),
	sample(
		{ view: `switch`, look: `stand` },
		`Five that stand up`,
		`Off, five bars lie end to end and make one flat line. On, they get to their feet, one after another.`,
		[`rain`, `day`],
	),
	sample(
		{ view: `switch`, look: `gather` },
		`Nine specks that huddle`,
		`Off, they keep as far apart as they can. On, they rush together and are one block. What is on is smaller than what is off. Does that matter?`,
		[`clear`, `dawn`],
	),
	sample(
		{ view: `switch`, look: `teeth` },
		`Teeth that shut`,
		`Two rows of teeth, open when off. They bite from the middle out, and shut, they are solid.`,
		[`partly-cloudy`, `day`],
	),
	sample(
		{ view: `switch`, look: `flood` },
		`It swells from your finger`,
		`You liked the cells that swell shut. These are fewer and larger, and they start from wherever you press. Try the left end, then the right.`,
		[`snow`, `day`],
	),
	sample(
		{ view: `switch`, look: `word` },
		`One word that changes`,
		`You liked the words. Here is only one. The two stems of “ff” are the two stems of “n”, so “off” folds down into “on”, and the “o” rolls.`,
		[`clear`, `night`],
	),

	sample(
		{ view: `spin`, look: `redraw` },
		`Stop, redraw, spin`,
		`Closest to what you described. It is flung round by 45, 135, 225 or 315 degrees, so it goes from square to diagonal and back. Between turns its strokes rearrange into another figure.`,
		[`clear`, `day`],
	),
	sample(
		{ view: `spin`, look: `wind` },
		`Winds up, lets go`,
		`One figure that never changes. It coils in and pulls back, is let go, and rings as it lands. All of the life is in the timing.`,
		[`cloudy`, `dawn`],
	),
	sample(
		{ view: `spin`, look: `drift` },
		`Dart, drift, dart`,
		`The old dots' own timing, bent into a turn: half a second fast, a second and a half slow, half a second fast. It rearranges while it drifts, and hardly ever stops.`,
		[`clear`, `dusk`],
	),
	sample(
		{ view: `spin`, look: `bare` },
		`Hardly anything`,
		`The same idea with two strokes and their mirrors, and quicker. Look at the smallest size: this one is meant to sit in a line of text.`,
		[`rain`, `day`],
	),
	sample(
		{ view: `spin`, look: `rings` },
		`Your rings, and a turn`,
		`The loader you said yes to, on the old timing. Two rings go out through the cells, then the whole block spins to the diagonal, and they go again.`,
		[`clear`, `dawn`],
	),
	sample(
		{ view: `spin`, look: `through` },
		`Turning through the cells`,
		`The cells never move. The figure turns behind them, and each swells as a stroke goes by. On the diagonal it goes grainy. Is that the charm of it, or a fault?`,
		[`clear`, `night`],
	),

	sample(
		{ view: `flat`, look: `five` },
		`The five, opened up`,
		`Still five, on the same path and the same timing. Each comes in as a dot, opens into a cross as it drifts, turns by a different amount, and shuts again to leave.`,
		[`clear`, `day`],
	),
	sample(
		{ view: `flat`, look: `crosses` },
		`A row that turns over`,
		`Crosses all the way across. A wave goes from the middle to both ends, and each one spins to the diagonal as it passes. The next wave turns them back.`,
		[`cloudy`, `day`],
	),
	sample(
		{ view: `flat`, look: `passing` },
		`Something going by underneath`,
		`Nothing here moves sideways. The five go by out of sight, and the cells swell over them, bunched in the middle just as the dots were.`,
		[`partly-cloudy`, `dusk`],
	),
	sample(
		{ view: `flat`, look: `part` },
		`A line that parts`,
		`It opens from the middle, parts, and leaves by both ends as the next one sets out. The ends stand up while they drift, and lie down to dart.`,
		[`clear`, `dawn`],
	),
	sample(
		{ view: `flat`, look: `frieze` },
		`A sigil, stretched`,
		`One wide figure, the same in both mirrors. It is redrawn from the middle out, over and over, and is never the same twice.`,
		[`rain`, `day`],
	),
	sample(
		{ view: `flat`, look: `swells` },
		`Your rings, let out`,
		`The rings again, three cells deep and as wide as the page. They dart out from the middle, bunch up as they drift, and dart off the ends.`,
		[`clear`, `night`],
	),
]
