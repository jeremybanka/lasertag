import type { Card, Knob, Settings } from "../../scene.ts"
import { mount, sketch } from "./frame.ts"

/** Which part of the library or the desk a card shows, in `views.tsx`. */
export type ViewName =
	| `choices`
	| `counts`
	| `date`
	| `desk`
	| `faces`
	| `headings`
	| `hover`
	| `jump`
	| `overview`
	| `pictures`
	| `progress`
	| `rail`
	| `retired`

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
	rest: {
		shown?: string
		held?: Sample[`held`]
		/** One dial, which the styles read as `--dial`. */
		dial?: Knob
		fixed?: boolean
	} = {},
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
		...(rest.dial ? { knobs: { dial: rest.dial } } : {}),
		...(rest.fixed ? { fixed: true } : {}),
	}
	return card
}

const DESK = `The desk`
const PHONE = `The phone`
const MARKS = `Marks and type`
const LEAVING = `Color, and what leaves`

/** A hard line of the page's color all the way round the type of a hint. */
const ROUND = [
	[-2, 0],
	[2, 0],
	[0, -2],
	[0, 2],
	[-2, -2],
	[2, -2],
	[-2, 2],
	[2, 2],
	[-3, 0],
	[3, 0],
]
	.map(([x, y]) => `${x}px ${y}px 0 var(--bg-color)`)
	.join(`, `)

/** The page's own grain, for a surface made plain that had none of its own. */
function grained(surface: string): string {
	return `${surface}::before, ${surface}::after { content: ""; position: absolute; inset: 0; z-index: -2; display: var(--grain-display, none); background-size: calc(1280 * var(--rpx)); filter: brightness(var(--grain-step)); }
		${surface}::before { background-image: var(--grain-light); mix-blend-mode: plus-lighter; }
		${surface}::after { background-image: var(--grain-dark); mix-blend-mode: difference; }`
}

export const CARDS: Sample[] = [
	sample(
		DESK,
		`rail-part`,
		`The rows part for the hints`,
		`Nothing fades and nothing is covered: the rows below move down. Right?`,
		[`clear`, `day`],
		`rail`,
		`wide`,
		{
			held: {
				says: `as it was: the row under them faded`,
				style: `desk-row { translate: none !important; }
					desk-row[data-cursor][data-rail="under"] + desk-row > * { opacity: 0.2; }`,
			},
		},
	),
	sample(
		DESK,
		`rail-cut`,
		`Or the hints cut through`,
		`Nothing moves either. A hard line of page color cuts the hints out. Better?`,
		[`clear`, `day`],
		`rail`,
		`wide`,
		{
			shown: `desk-row { translate: none !important; }
				action-rail button:not(:hover) { text-shadow: ${ROUND} !important; }
				action-rail button:not(:hover) > kbd { background: var(--bg-color); box-shadow: 0 0 0 2px var(--bg-color) !important; }`,
			held: { says: `as it is now: the rows part`, style: `` },
		},
	),
	sample(
		DESK,
		`zoom-faint`,
		`Every row, far away`,
		`All of each place is there, first row to last. Is it faint enough? Try ↑ ↓.`,
		[`clear`, `dusk`],
		`overview`,
		`wide`,
		{
			shown: `desk-columns { opacity: var(--dial) !important; }`,
			held: {
				says: `as it was: the upper half gone`,
				style: `desk-columns { opacity: 0.65 !important; mask-image: linear-gradient(to bottom, transparent 52%, #000 62%); }`,
			},
			dial: { label: `strength`, value: 0.2, min: 0.06, max: 0.6, step: 0.02 },
		},
	),
	sample(
		PHONE,
		`desk-words`,
		`Words where the keys were`,
		`On a phone the desk's bar has four things to touch. Are these the four?`,
		[`partly-cloudy`, `day`],
		`desk`,
		`phone`,
	),
	sample(
		PHONE,
		`bar-hairline`,
		`What is left is a hairline`,
		`Done is a bar, the rest a thin line along its foot. Clear at a glance?`,
		[`partly-cloudy`, `dusk`],
		`progress`,
		`phone`,
		{
			held: {
				says: `the other way: one thickness, two tones`,
				style: `progress { background: color-mix(in srgb, var(--fg-color) 14%, transparent) !important; }`,
			},
		},
	),
	sample(
		PHONE,
		`picker-page`,
		`A picker on the page`,
		`Skylights may not take a corner. So the page is plain, and only its bar is sky.`,
		[`clear`, `dusk`],
		`date`,
		`phone`,
		{
			shown: `picker-page { background: var(--bg-color) !important; }
				${grained(`picker-page`)}
				picker-page > header { color: var(--fg-color); }
				picker-page sky-window { inset: auto var(--space-2) 0 !important; height: calc(var(--touch-target) + 2 * var(--space-1)); }`,
			held: { says: `as it is now: the whole screen is sky`, style: `` },
		},
	),
	sample(
		PHONE,
		`jump-solid`,
		`Nothing behind the letters`,
		`The empty letters are fainter, so here the list behind is put away. Better?`,
		[`clear`, `day`],
		`jump`,
		`phone`,
		{
			shown: `long-list dialog, long-list [role="dialog"] { background: var(--bg-color) !important; }
				${grained(`long-list [role="dialog"]`)}`,
			held: { says: `as it is now: a tenth of the list shows`, style: `` },
		},
	),
	sample(
		PHONE,
		`wheel-ink`,
		`The chosen day is paper`,
		`The chosen day is a piece of the page, in its ink. Better than light on blue?`,
		[`clear`, `day`],
		`date`,
		`phone`,
		{
			shown: `looping-selector li[aria-selected="true"] { background: var(--bg-color) !important; border-color: transparent !important; color: var(--fg-color) !important; }`,
			held: { says: `as it is now: light on the fill`, style: `` },
		},
	),
	sample(
		PHONE,
		`hover`,
		`Phone buttons answer a mouse`,
		`Point at a button. It opens on the sky, as the desk's do. Wanted here too?`,
		[`partly-cloudy`, `dusk`],
		`hover`,
		`phone`,
		{
			shown: `@media (hover: hover) { push-button > button:hover:not(:disabled, :active) { background: var(--bg-sky) !important; color: var(--fg-color) !important; } }`,
			held: { says: `as it is now: nothing until it is pressed`, style: `` },
		},
	),
	sample(
		MARKS,
		`sign-under`,
		`A count over a small sign`,
		`Over a picture the sign is so small that a count hides all of it. Let it?`,
		[`clear`, `day`],
		`pictures`,
		`phone`,
		{
			shown: `start-tile > button[data-picture] > data + tile-sign { right: var(--space-1) !important; }`,
			held: { says: `as it is now: it stands beside the count`, style: `` },
		},
	),
	sample(
		MARKS,
		`counts-square`,
		`Counts are square`,
		`I squared these off, with everything else. Right?`,
		[`clear`, `dawn`],
		`counts`,
		`phone`,
		{
			held: {
				says: `as they were: round`,
				style: `count-badge, start-tile > button > data { border-radius: 999px; }`,
			},
		},
	),
	sample(
		MARKS,
		`radio-round`,
		`Radio buttons stay round`,
		`Round says pick one, square says pick any. Keep the exception?`,
		[`cloudy`, `day`],
		`choices`,
		`phone`,
		{
			held: {
				says: `the other way: square, with a square in it`,
				style: `radio-mark, radio-mark::after { border-radius: 0 !important; }`,
			},
		},
	),
	sample(
		MARKS,
		`title-strong`,
		`Title three is strong`,
		`It is barely larger than the text under it, so weight does the leading.`,
		[`snow`, `day`],
		`headings`,
		`phone`,
		{
			held: {
				says: `the other way: the plain weight`,
				style: `text-block > [data-variant="title-3"], text-block[data-variant="title-3"] > *, text-block[data-variant="title-3"], h3 { font-weight: var(--font-weight-medium) !important; }`,
			},
		},
	),
	sample(
		LEAVING,
		`faces-cast`,
		`Faces in every weather`,
		`Three people, graded twenty ways. Are they all still themselves?`,
		[`clear`, `day`],
		`faces`,
		`wide`,
		{ fixed: true },
	),
	sample(
		LEAVING,
		`retired`,
		`These leave the library`,
		`Dither, frost and the sky behind a page have lost their stories. Remove them?`,
		[`clear`, `dusk`],
		`retired`,
		`phone`,
	),
]
