import type { Card, Settings } from "../../scene.ts"
import { mount, sketch } from "./frame.ts"

type SwitchName =
	| `corners`
	| `eye`
	| `flood`
	| `hold`
	| `jaws`
	| `ranks`
	| `tip`
type SpinName =
	| `again`
	| `counter`
	| `dissolve`
	| `outward`
	| `pair`
	| `through`
	| `trail`
type FlatName = `five` | `frieze` | `gridded` | `passing` | `slice` | `swells`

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
		{ view: `switch`, look: `tip` },
		`The square, turning through cells`,
		`You found the square that lands on its corner interesting, and loved the figure behind the cells. This is both: the cells stay put, and the square turns behind them.`,
		[`clear`, `day`],
	),
	sample(
		{ view: `switch`, look: `jaws` },
		`Brackets, no bounce`,
		`The same two brackets on the core curve. They leave at once, ease home and stop dead.`,
		[`clear`, `dusk`],
	),
	sample(
		{ view: `switch`, look: `hold` },
		`Brackets, holding cells`,
		`The brackets again, but what they hold swells shut from the middle, a cell at a time. Better than the plain block, or one idea too many?`,
		[`cloudy`, `day`],
	),
	sample(
		{ view: `switch`, look: `flood` },
		`From your finger, raggedly`,
		`The bounce is gone, and the edge of the flood is uneven, so it soaks in rather than sweeps across.`,
		[`snow`, `day`],
	),
	sample(
		{ view: `switch`, look: `eye` },
		`The eye, in strokes`,
		`No steps and no pixels. Two lids lie along one line, and part around a square. Has it lost the arcade?`,
		[`clear`, `dawn`],
	),
	sample(
		{ view: `switch`, look: `ranks` },
		`Nine that close ranks`,
		`The huddle, but its shape never changes. It is a square of nine blocks, loose when off and shut when on.`,
		[`partly-cloudy`, `day`],
	),
	sample(
		{ view: `switch`, look: `corners` },
		`The loader, at rest`,
		`Made from the bare loader that you liked so much: four corners round a speck. On, they turn to the diagonal, and the speck fills out.`,
		[`clear`, `night`],
	),

	sample(
		{ view: `spin`, look: `through` },
		`Through the cells, at every size`,
		`The one you loved, with fewer cells where it is small, and its strokes always along whole cells. The dial makes the cells finer or coarser.`,
		[`clear`, `night`],
		{ finer: FINER },
	),
	sample(
		{ view: `spin`, look: `dissolve` },
		`It comes apart as it turns`,
		`The same cells, with one motion in place of two. The ink spreads as it turns, and draws in again as another figure.`,
		[`clear`, `day`],
		{ finer: FINER },
	),
	sample(
		{ view: `spin`, look: `outward` },
		`One rule: everything moves out`,
		`At every turn each mark moves out a place, a new one is born in the middle, and the outermost is gone. Every other ring turns the other way. Can you feel the rule?`,
		[`cloudy`, `dawn`],
		{ finer: FINER },
	),
	sample(
		{ view: `spin`, look: `counter` },
		`The middle against the edge`,
		`The bare strokes, in two parts. The middle turns one way and the edge the other, each by its own amount, and they land square together.`,
		[`rain`, `day`],
		{ stroke: STROKE },
	),
	sample(
		{ view: `spin`, look: `trail` },
		`Staggered spin`,
		`Three rings go the same way, each a moment behind the one inside it. It twists, and then straightens.`,
		[`clear`, `dusk`],
		{ stroke: STROKE },
	),
	sample(
		{ view: `spin`, look: `pair` },
		`Strokes when small, cells when large`,
		`You liked two loaders. Here they are one: the same figures and the same timing, drawn as bare strokes under 40 pixels, and in cells above that.`,
		[`partly-cloudy`, `day`],
		{ stroke: STROKE, finer: FINER },
	),
	sample(
		{ view: `spin`, look: `again` },
		`Reconnecting`,
		`Your idea for the slow one. It tries, then waits one second, then two, four and eight. While it waits, its edge runs down to show how long is left.`,
		[`clear`, `night`],
		{ stroke: STROKE },
	),

	sample(
		{ view: `flat`, look: `five` },
		`Only ever five`,
		`The small row of crosses, which was the one you liked. It is always five, always this size, and in the middle however wide the page is.`,
		[`cloudy`, `day`],
		{ stroke: STROKE },
	),
	sample(
		{ view: `flat`, look: `gridded` },
		`The five, on a grid`,
		`The opened up dots, made orderly. Nothing moves sideways. Each place opens to a cross and turns as one passes, and they all turn by the same amount.`,
		[`clear`, `day`],
		{ ink: ink(40) },
	),
	sample(
		{ view: `flat`, look: `passing` },
		`Going by underneath, calmer when small`,
		`As you liked it across the page. Where there is little room there is only one, or three, instead of all five at once.`,
		[`partly-cloudy`, `dusk`],
		{ ink: ink(60) },
	),
	sample(
		{ view: `flat`, look: `frieze` },
		`The stretched sigil, faint and melting`,
		`Fainter and larger, and its cells now melt into each other. The change soaks through unevenly, where it swept across before.`,
		[`rain`, `day`],
		{ ink: ink(35) },
	),
	sample(
		{ view: `flat`, look: `swells` },
		`The wide rings, larger and ragged`,
		`More than twice as tall, and faint. Some cells catch late, so each ring frays as it goes out.`,
		[`clear`, `night`],
		{ ink: ink(45) },
	),
	sample(
		{ view: `flat`, look: `slice` },
		`A slot, with something huge behind it`,
		`The loader you loved, as wide as the page, seen through a slot. You only see a strip of it, and it flares when a long arm comes level.`,
		[`clear`, `dawn`],
		{ ink: ink(40) },
	),
]
