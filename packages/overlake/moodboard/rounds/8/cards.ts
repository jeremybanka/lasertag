import type { Card, Settings } from "../../scene.ts"
import { mount, sketch } from "./frame.ts"

/** Which template, in which state, a card shows, of those built into `sample.html`. */
export type ViewName =
	| `board`
	| `box`
	| `phone`
	| `phone-palette`
	| `palette`
	| `pinning`
	| `report`
	| `views-pinned`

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

const PALETTE = `The palette`
const HOTBAR = `The hotbar`
const PHONE = `The phone`
const KEYS = `Keys`

const BAR = `template-frame > footer`

export const CARDS: Sample[] = [
	sample(
		PALETTE,
		`palette-wide`,
		`As wide as the bar`,
		`It rises from the bar as one window onto the sky, as the desk's say line does. Right?`,
		[`clear`, `dusk`],
		`palette`,
		`wide`,
		{
			held: {
				says: `the other way: as wide as a column`,
				style: `${BAR} > frame-palette { right: auto !important; width: calc(400 * var(--rpx)); }`,
			},
		},
	),
	sample(
		PALETTE,
		`palette-off`,
		`What cannot be done says why`,
		`Open the letter is greyed: it is open. Better offered with why than left out?`,
		[`clear`, `day`],
		`palette`,
		`wide`,
		{
			held: {
				says: `the other way: left out`,
				style: `${BAR} > frame-palette li[aria-disabled="true"] { display: none !important; }`,
			},
		},
	),
	sample(
		PALETTE,
		`palette-named`,
		`The bar names the palette`,
		`A backtick at the end of the bar's hints says where everything else is. Wanted?`,
		[`partly-cloudy`, `day`],
		`box`,
		`wide`,
		{
			shown: `${BAR} > frame-keys::after { content: "\`\\00a0 say"; font-weight: var(--font-weight-small); }`,
			held: { says: `as it is now: not named`, style: `` },
		},
	),
	sample(
		PALETTE,
		`pin-list`,
		`Pinning shows the ten figures`,
		`Pinning a command lists every figure and what it holds now. Better than only asking for one?`,
		[`clear`, `night`],
		`pinning`,
		`wide`,
		{
			held: {
				says: `the other way: only asked for a figure`,
				style: `${BAR} > frame-palette[data-pinning] { display: none; }`,
			},
		},
	),
	sample(
		HOTBAR,
		`hotbar-plain`,
		`A pin is a figure and a word`,
		`Pinned figures are set as hints are, at the bar's end. Enough to tell them from the hints?`,
		[`clear`, `day`],
		`report`,
		`wide`,
		{
			held: {
				says: `the other way: each figure boxed`,
				style: `${BAR} > frame-hotbar > button > kbd { padding: 0 calc(4 * var(--rpx)); box-shadow: inset 0 0 0 var(--stroke) currentcolor; }`,
			},
		},
	),
	sample(
		HOTBAR,
		`hotbar-end`,
		`At the end of the bar`,
		`The figures stand at the far end, found in the same place whatever else the bar says. Right?`,
		[`cloudy`, `day`],
		`report`,
		`wide`,
		{
			held: {
				says: `the other way: after what is in view`,
				style: `${BAR} { grid-template-columns: max-content max-content minmax(0, 1fr) !important; }
					${BAR} > frame-hotbar { grid-row: 1; grid-column: 2; }
					${BAR} > frame-keys { grid-row: 1; grid-column: 3; }`,
			},
		},
	),
	sample(
		HOTBAR,
		`figures-unnumbered`,
		`The report's figures lose their keys`,
		`The bar says 1 to 4 now, and a person can pin something else there. Drop them from the figures?`,
		[`clear`, `day`],
		`report`,
		`wide`,
		{
			shown: `ride-figures > button > small > kbd { display: none !important; }`,
			held: { says: `as it is now: numbered too`, style: `` },
		},
	),
	sample(
		HOTBAR,
		`views-pinned`,
		`The views, pinned until a person pins`,
		`As the desk's figures go to its places, a template's go to its views. Pin them by default?`,
		[`clear`, `dusk`],
		`views-pinned`,
		`wide`,
		{
			held: {
				says: `as it is now: nothing pinned`,
				style: `${BAR} > frame-hotbar { display: none !important; }`,
			},
		},
	),
	sample(
		PHONE,
		`phone-four`,
		`Four icons, and the palette last`,
		`At most three commands and the palette, as the ellipsis was. Throw out is in the palette only. Right?`,
		[`partly-cloudy`, `day`],
		`phone`,
		`phone`,
	),
	sample(
		PHONE,
		`phone-rises`,
		`The palette rises from the bar`,
		`On a phone too it rises from the bar, near the thumb, the letter still in view. Better than a page?`,
		[`clear`, `day`],
		`phone-palette`,
		`phone`,
		{
			held: {
				says: `the other way: a whole page`,
				style: `${BAR} > frame-palette { position: fixed !important; top: 0; bottom: var(--touch-target) !important; }
					${BAR} > frame-palette > ol { max-height: none !important; height: 100%; padding-top: var(--space-3); }`,
			},
		},
	),
	sample(
		KEYS,
		`keys-brackets`,
		`Done is e, so views turn on [ ]`,
		`Post room takes e for done, as Superhuman does, and its bar says the views turn with [ ]. Right?`,
		[`clear`, `day`],
		`box`,
		`wide`,
	),
	sample(
		KEYS,
		`keys-chord`,
		`Two ways to open it`,
		`The backtick, as on the desk, and Command or Control, Shift and P, as elsewhere. Keep both?`,
		[`clear`, `dusk`],
		`palette`,
		`wide`,
	),
	sample(
		KEYS,
		`keys-hjkl`,
		`Dispatch moves on h j k l`,
		`Not w a s d: s, p and a change an issue. The arrows move as well. Right?`,
		[`partly-cloudy`, `dusk`],
		`board`,
		`wide`,
	),
]
