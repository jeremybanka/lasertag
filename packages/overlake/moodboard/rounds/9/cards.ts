import type { Card, Settings } from "../../scene.ts"
import { mount, sketch } from "./frame.ts"

/** Which template, in which state, a card shows, of those built into `sample.html`. */
export type ViewName = `post` | `report`

export type Sample = Card & {
	view: ViewName
	/** A phone's window, or the whole stage. */
	size: `phone` | `wide`
	/** What the card changes, as styles laid over the real thing. */
	shown: string
	/** What holding Space shows instead, and what it is called. */
	held?: { says: string; style: string }
}

type At = [Settings[`condition`], Settings[`daypart`]]

function sample(
	suit: string,
	id: string,
	title: string,
	look: string,
	[condition, daypart]: At,
	view: ViewName,
	size: Sample[`size`],
	rest: { shown?: string; held?: Sample[`held`] } = {},
): Sample {
	const card: Sample = {
		id,
		suit,
		title,
		look,
		view,
		size,
		shown: rest.shown ?? ``,
		start: { condition, daypart, seed: 1, depth: `deep`, grain: `both` },
		mount: (settings, parent) => mount(card, settings, parent),
		sketch: () => sketch(card),
		...(rest.held ? { held: rest.held } : {}),
	}
	return card
}

const TILES = `The tiles on the bar`

const BAR = `template-frame > footer`

/** The tiles first of all, from the bar's own left edge. */
const FIRST = `
	${BAR}[data-pinned] { grid-template-columns: max-content max-content minmax(0, 1fr) !important; padding-left: 0 !important; }
	${BAR} > frame-hotbar { order: -1; }
	${BAR} > frame-hotbar > button:first-child { border-left-width: 0 !important; }
`

/** The tiles after what is in view and how much of it there is. */
const AFTER = `
	${BAR}[data-pinned] { grid-template-columns: max-content max-content minmax(0, 1fr) !important; }
`

/** The ten that come with Shift, as they stand while it is held. */
const SHIFT = `
	shift-hotbar > shift-slot { transform: none !important; visibility: visible !important; }
`

/** And from the same edge as the tiles they stand on. */
const SHIFT_FIRST = `
	${BAR} > shift-hotbar { left: 0 !important; translate: none !important; }
	shift-hotbar > shift-slot:first-of-type > button { border-left-width: 0 !important; }
`

export const CARDS: Sample[] = [
	sample(
		TILES,
		`tiles-first`,
		`From the bar's left edge`,
		`The tiles come first and never move, and what is in view is said after them. Better than the middle?`,
		[`clear`, `dusk`],
		`post`,
		`wide`,
		{ shown: FIRST, held: { says: `as it is now: in the middle`, style: `` } },
	),
	sample(
		TILES,
		`tiles-after`,
		`After what is in view`,
		`The words stay in line with the page, and the tiles follow. They shift when the count changes. Better than first?`,
		[`clear`, `day`],
		`report`,
		`wide`,
		{
			shown: AFTER,
			held: { says: `the other way: from the left edge`, style: FIRST },
		},
	),
	sample(
		TILES,
		`tiles-shift`,
		`Shift's ten stand on them`,
		`While Shift is held its ten stand over the tiles, from the same left edge. Right?`,
		[`partly-cloudy`, `day`],
		`post`,
		`wide`,
		{
			shown: FIRST + SHIFT + SHIFT_FIRST,
			held: { says: `as it is now: both in the middle`, style: SHIFT },
		},
	),
]
