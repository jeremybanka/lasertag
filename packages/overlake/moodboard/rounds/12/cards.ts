import type { Card, Settings } from "../../scene.ts"
import { mount, sketch } from "./frame.ts"

type SwitchName =
	| `code`
	| `drift`
	| `mark`
	| `pour`
	| `register`
	| `scatter`
	| `swell`
	| `words`
type LoaderName = `lap` | `ripple` | `scan` | `stream` | `tide` | `word`

/** What a card shows: `look` is a switch, and the others are loaders. */
export type Shown = {
	view: `bar` | `family` | `share` | `square` | `switch`
	look?: SwitchName
	bar?: LoaderName
	square?: LoaderName | `breathe` | `wander`
}
export type Sample = Card & { shown: Shown; held: string; reads: string }

type At = [Settings[`condition`], Settings[`daypart`]]

const CELL = { label: `cell`, min: 3, max: 6, step: 1, value: 4 }
const SPEED = { label: `speed`, min: 50, max: 200, step: 10, value: 100 }

function sample(
	suit: string,
	id: string,
	title: string,
	look: string,
	[condition, daypart]: At,
	shown: Shown,
): Sample {
	const isSwitch = shown.view === `switch`
	const card: Sample = {
		id,
		suit,
		title,
		look,
		shown,
		start: { condition, daypart, seed: 1, depth: `deep`, grain: `both` },
		knobs: { dial: isSwitch ? CELL : SPEED },
		reads: isSwitch ? `pixels to a cell` : `% of the speed it was drawn at`,
		held: isSwitch
			? `as the switch is now`
			: shown.view === `family`
				? `as both are now`
				: `as it is now`,
		mount: (settings, parent) => mount(card, settings, parent),
		sketch: () => sketch(),
	}
	return card
}

const SWITCH = `Switches`
const BAR = `Loaders across the top`
const SQUARE = `Loaders in place`
const TOGETHER = `Together`

const turns = (look: SwitchName): Shown => ({ view: `switch`, look })

export const CARDS: Sample[] = [
	sample(
		SWITCH,
		`switch-pour`,
		`The ink runs across`,
		`The thumb is a drop. It stretches over, pinches in, and ink floods the track behind it, as a sigil pours. Press any of them.`,
		[`clear`, `day`],
		turns(`pour`),
	),
	sample(
		SWITCH,
		`switch-drift`,
		`A drift of cells`,
		`There is no thumb and no outline. The cells are thick at one end and thin out toward the other, and the drift crosses over. Can you still tell on from off?`,
		[`partly-cloudy`, `dawn`],
		turns(`drift`),
	),
	sample(
		SWITCH,
		`switch-swell`,
		`Cells that swell shut`,
		`Off is a field of small dots. On, each grows until they close into one block, from left to right. Clear enough without a thumb?`,
		[`snow`, `day`],
		turns(`swell`),
	),
	sample(
		SWITCH,
		`switch-mark`,
		`One mark, and no track`,
		`A square ring that ink fills. It takes a third of the room, and sits on the grid our sigils do. Or does it look like a checkbox?`,
		[`cloudy`, `day`],
		turns(`mark`),
	),
	sample(
		SWITCH,
		`switch-code`,
		`A code that thickens`,
		`Hairlines when off, and bars of different widths when on, one after another. This is the nearest to Marathon's printed labels. Too much of a costume?`,
		[`clear`, `dusk`],
		turns(`code`),
	),
	sample(
		SWITCH,
		`switch-words`,
		`The words are the switch`,
		`Both words are always there, with a block of ink over the one that is so. The ink dissolves off one and onto the other. Nothing else has to say on or off.`,
		[`rain`, `day`],
		turns(`words`),
	),
	sample(
		SWITCH,
		`switch-register`,
		`Corner marks, and a line that opens`,
		`Four corners mark out the place, as a printer's marks do. Off is a line lying in it. On, the line opens and fills it.`,
		[`clear`, `dawn`],
		turns(`register`),
	),
	sample(
		SWITCH,
		`switch-scatter`,
		`It crosses in pieces`,
		`The block comes apart, goes over a cell at a time, and is whole again in the other place. Worth the half a second it takes?`,
		[`clear`, `night`],
		turns(`scatter`),
	),

	sample(
		BAR,
		`bar-stream`,
		`Ink in a line`,
		`A thin line with swells running along it. The fast ones catch the slow ones, join them, and part. This would go wherever the five dots go now.`,
		[`clear`, `day`],
		{ view: `bar`, bar: `stream` },
	),
	sample(
		BAR,
		`bar-tide`,
		`Dithered tides`,
		`Drifts of cells, solid in front and thinning out behind. The shape says which way it is going even when it is caught still.`,
		[`cloudy`, `dawn`],
		{ view: `bar`, bar: `tide` },
	),
	sample(
		BAR,
		`bar-scan`,
		`A code being read`,
		`A row of hairlines, which stand up and thicken as something reads along them, in a new code each time. Lively, or too busy over a page?`,
		[`partly-cloudy`, `dusk`],
		{ view: `bar`, bar: `scan` },
	),

	sample(
		SQUARE,
		`square-wander`,
		`A sigil that is nobody's`,
		`Our logo's own trick: one cell turns over each second, and it never settles. But sigils are for people and documents. May a loader borrow one?`,
		[`clear`, `dawn`],
		{ view: `square`, square: `wander` },
	),
	sample(
		SQUARE,
		`square-breathe`,
		`A drop that breathes`,
		`A drop runs out to a cross, a ring and four corners, and back to a drop. It is the same ink as a sigil's, in shapes too simple to be one.`,
		[`snow`, `dawn`],
		{ view: `square`, square: `breathe` },
	),
	sample(
		SQUARE,
		`square-ripple`,
		`Rings through a field`,
		`Seven cells by seven, which swell as a ring goes out through them. It is the calmest of these. Good at the smallest size?`,
		[`rain`, `dusk`],
		{ view: `square`, square: `ripple` },
	),
	sample(
		SQUARE,
		`square-lap`,
		`Round the edge`,
		`Ink runs round a square of small dots, and stretches and shortens as it goes. It is the nearest to a spinner as everyone knows one.`,
		[`clear`, `night`],
		{ view: `square`, square: `lap` },
	),
	sample(
		SQUARE,
		`square-word`,
		`The word itself`,
		`It says what it is. The letters are cells of ink that thin out and come back, over a faint copy that can always be read. For a page with nothing else on it yet.`,
		[`cloudy`, `day`],
		{ view: `square`, square: `word` },
	),

	sample(
		TOGETHER,
		`share`,
		`When we know how long`,
		`If a loader changes, the bar that knows how far along it is should match. It is solid as far as it has got, with a loose edge that keeps moving. Agreed?`,
		[`clear`, `day`],
		{ view: `share` },
	),
	sample(
		TOGETHER,
		`family-ink`,
		`All ink`,
		`One idea for everything: the pouring switch, the line with swells, and the drop that breathes. Is this the family?`,
		[`clear`, `dusk`],
		{ view: `family`, look: `pour`, bar: `stream`, square: `breathe` },
	),
	sample(
		TOGETHER,
		`family-dither`,
		`All dithered`,
		`The drift, the tides and the rings: nothing slides, and everything is more cells or fewer. Is this the family?`,
		[`clear`, `dawn`],
		{ view: `family`, look: `drift`, bar: `tide`, square: `ripple` },
	),
	sample(
		TOGETHER,
		`family-print`,
		`All printed`,
		`Corner marks, a code being read, and ink that laps a square. This one leans furthest toward Marathon. Is this the family?`,
		[`partly-cloudy`, `day`],
		{ view: `family`, look: `register`, bar: `scan`, square: `lap` },
	),
]
