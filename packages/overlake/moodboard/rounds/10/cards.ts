import { chromaIn } from "../../../scripts/cast.ts"
import type { SkyPaletteName } from "../../../src/sky.ts"
import type { Card, Settings } from "../../scene.ts"
import type { Accent, Ways } from "./accent.ts"
import {
	accentIn,
	accentTokens,
	fromError,
	LUNACYCLE,
	MOON,
	skysOwn,
	turned,
	WINE,
} from "./accent.ts"
import { mount, sketch } from "./frame.ts"
import { moonAt, phaseAt, stageOf } from "./moon.ts"

/** Which page a card shows, of those in `views.tsx` and `boards.ts`. */
export type ViewName =
	| `month`
	| `picker`
	| `post`
	| `report`
	| `settings`
	| `signin`
	| `skies`
	| `start`

/** The accent on the page, for a sky and where the dial is. */
export type Look = (sky: SkyPaletteName, dial: number) => string

export type Sample = Card & {
	view: ViewName
	/** A phone's window, or the whole stage. */
	size: `phone` | `wide`
	/** The accent the card is about. */
	shown: Look
	/** What holding Space shows instead, and what it is called. */
	held: { says: string; look: Look }
	/** What the dial comes to, said under the question. */
	reads?: (dial: number) => string
}

type At = [Settings[`condition`], Settings[`daypart`]]

function sample(
	suit: string,
	id: string,
	title: string,
	look: string,
	[condition, daypart]: At,
	view: ViewName,
	rest: Pick<Sample, `held` | `knobs` | `reads` | `shown`> & {
		fixed?: boolean
	},
): Sample {
	const card: Sample = {
		id,
		suit,
		title,
		look,
		view,
		size: [`month`, `post`, `report`, `skies`].includes(view)
			? `wide`
			: `phone`,
		start: { condition, daypart, seed: 1, depth: `deep`, grain: `both` },
		mount: (settings, parent) => mount(card, settings, parent),
		sketch: () => sketch(card),
		...rest,
	}
	return card
}

const wear =
	(color: string, ways: Ways = {}): Look =>
	(sky) =>
		accentTokens(accentIn(color, sky, ways), sky, ways)

const own: Look = (sky) => accentTokens(skysOwn(sky), sky)

/** The sky's own tiles, whatever the rest of the page has. */
const NOW = { says: `as it is now: the sky's own color`, look: own }

const hue = (value: number, min: number, max: number) => ({
	dial: { label: `hue`, min, max, step: 1, value },
})

const COLORS = `What it colors`
const FOUR = `The moon's four`
const MONTH = `The month`
const CHOOSING = `Choosing one`
const TOGETHER = `All together`

/** Gold as gold, with dark text on it, which stands too near a light page. */
const trueGold: Look = (sky) => {
	const solved = accentIn(MOON.citrinitas, sky)
	const gold: Accent = {
		...solved,
		tile: MOON.citrinitas,
		onTile: `#000000`,
		fill: MOON.citrinitas,
		onFill: `#000000`,
	}
	return accentTokens(gold, sky)
}

/** Tiles as the phone had them: flat, in the accent, with no sky in them. */
const plain: Look = (sky) =>
	`${accentTokens(accentIn(MOON.rubedo, sky), sky)}
	& :is(start-tile, live-tile) { --sky-window-display: none; --sky-window-tile: var(--color-tile); --sky-window-on-tile: var(--color-on-tile); }`

/** The moon's color on the day this is looked at. */
const TODAY = MOON[stageOf(phaseAt(moonAt(Date.now())), `even`)]

export const CARDS: Sample[] = [
	sample(
		COLORS,
		`colors-controls`,
		`What is on, and what you press`,
		`Your accent fills the switch, the slider and the button, and the sky keeps the page. Wanted?`,
		[`clear`, `dawn`],
		`settings`,
		{ shown: wear(MOON.albedo), held: NOW },
	),

	sample(
		COLORS,
		`colors-tiles`,
		`Tiles stay windows`,
		`Start's tiles look onto the weather, so your accent is nowhere on it. Better than plain tiles in your accent?`,
		[`clear`, `day`],
		`start`,
		{
			shown: wear(MOON.rubedo),
			held: { says: `the other way: plain tiles in your accent`, look: plain },
		},
	),

	sample(
		COLORS,
		`colors-desk`,
		`On the desk`,
		`The chosen row, the signs and what is unread are your accent, and the bar is still the sky. Enough of it, and not too much?`,
		[`partly-cloudy`, `dusk`],
		`post`,
		{ shown: wear(MOON.citrinitas), held: NOW },
	),

	sample(
		FOUR,
		`moon-blue`,
		`Blue, as the moon comes back`,
		`Albedo, at lunacycle's own hue. Right blue? The arrows turn it.`,
		[`snow`, `day`],
		`report`,
		{
			shown: (sky, dial) => wear(turned(MOON.albedo, dial))(sky, dial),
			knobs: hue(263, 220, 300),
			held: NOW,
		},
	),
	sample(
		FOUR,
		`moon-gold`,
		`By day, gold is bronze`,
		`To stand 3 to 1 from a light page, gold has to be this dark. Better than true gold, which is only 2 to 1?`,
		[`clear`, `day`],
		`settings`,
		{
			shown: wear(MOON.citrinitas),
			held: { says: `the other way: true gold`, look: trueGold },
		},
	),
	sample(
		FOUR,
		`moon-red`,
		`Red that is not an error`,
		`The filled button and the switch are your accent. The password is an error. Told apart at a glance?`,
		[`clear`, `dusk`],
		`signin`,
		{
			shown: (sky, dial) =>
				wear(turned(LUNACYCLE.rubedo, dial, WINE.keeps))(sky, dial),
			knobs: hue(WINE.hue, 0, 40),
			reads: (dial) => {
				const red = turned(LUNACYCLE.rubedo, dial, WINE.keeps)
				const times = fromError(red) / fromError(LUNACYCLE.rubedo)
				const night = chromaIn(accentIn(red, `clear-night`).fill)
				const kept = Math.round((night / chromaIn(red)) * 100)
				return `${times.toFixed(1)} times as far from an error as lunacycle's; ${kept}% of its color at night`
			},
			held: {
				says: `the other way: lunacycle's red`,
				look: wear(LUNACYCLE.rubedo),
			},
		},
	),
	sample(
		FOUR,
		`moon-grey`,
		`Grey says it with ink`,
		`Nigredo has no color, so its lines and signs are full ink and its fills are grey. Still clear what is chosen and what is new?`,
		[`partly-cloudy`, `day`],
		`post`,
		{
			shown: wear(MOON.nigredo),
			held: {
				says: `the other way: grey lines too`,
				look: wear(MOON.nigredo, { grey: `itself` }),
			},
		},
	),
	sample(
		FOUR,
		`night-blue`,
		`At night, blue is silver`,
		`There is no blue at night, so the week of blue is moonlight instead. Better than letting a little blue in?`,
		[`clear`, `night`],
		`settings`,
		{
			shown: wear(MOON.albedo),
			held: {
				says: `the other way: a little blue let in`,
				look: wear(MOON.albedo, { night: `blue` }),
			},
		},
	),
	sample(
		MONTH,
		`month-order`,
		`A week each, in order`,
		`The new moon starts the blue, so each color has a week. Better than lunacycle, where the new moon is red?`,
		[`clear`, `dusk`],
		`month`,
		{
			shown: wear(TODAY),
			held: {
				says: `the other way: a red new moon`,
				look: wear(TODAY),
			},
		},
	),
	sample(
		MONTH,
		`month-steps`,
		`Four colors, not thirty`,
		`The accent changes once a week and is the same in between. Better than moving a little every day?`,
		[`clear`, `day`],
		`month`,
		{
			shown: wear(TODAY),
			held: {
				says: `the other way: a little every day`,
				look: wear(TODAY),
			},
		},
	),
	sample(
		CHOOSING,
		`picker-true`,
		`Swatches show the true color`,
		`On an overcast page each swatch is the color itself, brighter than it will be. Better than showing it as this sky has it?`,
		[`cloudy`, `dusk`],
		`picker`,
		{
			shown: wear(TODAY),
			held: {
				says: `the other way: as this sky has them`,
				look: wear(TODAY),
			},
		},
	),
	sample(
		CHOOSING,
		`picker-red`,
		`The red on offer is wine`,
		`True red is what an error is, so the red you can choose is the moon's. Better than offering true red?`,
		[`clear`, `day`],
		`picker`,
		{
			shown: wear(TODAY),
			held: { says: `the other way: true red`, look: wear(TODAY) },
		},
	),
	sample(
		CHOOSING,
		`own-cast`,
		`Your own color is in the weather too`,
		`You chose magenta, and rain takes some of it away. Better than the same magenta in every sky?`,
		[`rain`, `day`],
		`report`,
		{
			shown: wear(`#ec008c`),
			held: {
				says: `the other way: the same in every sky`,
				look: wear(`#ec008c`, { cast: false }),
			},
		},
	),
	sample(
		TOGETHER,
		`all-skies`,
		`Four colors in twenty skies`,
		`Every sky with its four accents. Is each the same color all the way across, and at home in each sky?`,
		[`clear`, `day`],
		`skies`,
		{
			shown: () => ``,
			held: {
				says: `the other way: lunacycle's own, the same everywhere`,
				look: () => ``,
			},
			fixed: true,
		},
	),
]
