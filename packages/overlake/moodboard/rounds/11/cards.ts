import type { SkyPaletteName } from "../../../src/sky.ts"
import type { Card, Settings } from "../../scene.ts"
import { mount, sketch } from "./frame.ts"
import type { Way } from "./grade.ts"
import { keeps, MORE, NOW } from "./grade.ts"

/** Which page a card shows, of those built into `sample.html`. */
export type ViewName =
	| `album`
	| `list`
	| `morning`
	| `people`
	| `skies`
	| `start`
	| `story`

export type Sample = Card & {
	view: ViewName
	/** A phone's window, or the whole stage. */
	size: `phone` | `wide`
	/** How the card has pictures graded, by where the dial is. */
	shown: (dial: number) => Way
	/** What holding Space shows instead, or pictures as they were taken. */
	held: { says: string; way: Way | undefined }
	/** What the dial comes to, said under the question. */
	reads?: (sky: SkyPaletteName, dial: number) => string
}

type At = [Settings[`condition`], Settings[`daypart`]]

function sample(
	suit: string,
	id: string,
	title: string,
	look: string,
	[condition, daypart]: At,
	view: ViewName,
	rest: Partial<
		Pick<Sample, `fixed` | `held` | `knobs` | `reads` | `shown`>
	> = {},
): Sample {
	const card: Sample = {
		id,
		suit,
		title,
		look,
		view,
		size: [`album`, `skies`].includes(view) ? `wide` : `phone`,
		start: { condition, daypart, seed: 1, depth: `deep`, grain: `both` },
		mount: (settings, parent) => mount(card, settings, parent),
		sketch: () => sketch(card),
		shown: () => MORE,
		held: { says: `as pictures are graded now`, way: NOW },
		...rest,
	}
	return card
}

const COLOR = `Color`
const WHITE = `White`
const PAGES = `On a page`
const TOGETHER = `All together`

export const CARDS: Sample[] = [
	sample(
		COLOR,
		`color-cloudy`,
		`Color back at a cloudy dawn`,
		`This is the greyest sky there is for a picture. Right amount of color? The arrows turn it.`,
		[`cloudy`, `dawn`],
		`album`,
		{
			shown: (dial) => ({ ...MORE, color: dial }),
			knobs: {
				dial: { label: `color`, min: 30, max: 100, step: 5, value: 80 },
			},
			reads: (sky, dial) =>
				`keeps ${keeps(sky, { ...MORE, color: dial })}% of its color; now it keeps ${keeps(sky, NOW)}%`,
		},
	),
	sample(
		COLOR,
		`color-rain`,
		`A rainy day, less drained`,
		`Rain takes nearly a third of a picture's color now. Here it takes about an eighth. Better?`,
		[`rain`, `day`],
		`album`,
	),
	sample(
		COLOR,
		`color-skin`,
		`People look well in the rain`,
		`At a rainy dawn a face keeps about a third of its color now, and here nearly three quarters. Healthy, and not too warm for the page?`,
		[`rain`, `dawn`],
		`people`,
	),
	sample(
		COLOR,
		`color-snow`,
		`Warm things in the snow`,
		`Snow stays the brightest of the dull skies. Do the buns look worth going out for, and does it still feel cold?`,
		[`snow`, `dawn`],
		`story`,
	),

	sample(
		WHITE,
		`white-day`,
		`White is brighter than the page`,
		`A picture's white is the page's own color now, so no picture can be brighter than the page. Here it can, by day. How bright? The arrows turn it.`,
		[`cloudy`, `day`],
		`morning`,
		{
			shown: (dial) => ({ ...MORE, white: dial }),
			knobs: {
				dial: { label: `white`, min: 90, max: 100, step: 1, value: 97 },
			},
			held: {
				says: `the other way: white stops at the page`,
				way: { ...MORE, white: `page` },
			},
		},
	),
	sample(
		WHITE,
		`white-warm`,
		`White leans to the sun`,
		`Snow, plates and paper are a little warm, as in sunlight. Better than leaning to the color of the sky?`,
		[`snow`, `day`],
		`album`,
		{
			held: {
				says: `the other way: white in the sky's own tint`,
				way: { ...MORE, warm: false },
			},
		},
	),
	sample(
		WHITE,
		`white-clear`,
		`A clear day has it too`,
		`Clear skies already keep all of a picture's color, so only its white changes. Wanted here as well?`,
		[`clear`, `day`],
		`album`,
	),
	sample(
		WHITE,
		`white-dawn`,
		`Not at dawn`,
		`For someone who likes light pages, dawn is also the whole evening, when less light is better. So the color comes back but white stops at the page. Agreed?`,
		[`cloudy`, `dawn`],
		`morning`,
		{
			held: {
				says: `the other way: brighter white at dawn too`,
				way: { ...MORE, dawn: true },
			},
		},
	),

	sample(
		PAGES,
		`page-start`,
		`Beside the tiles`,
		`Only the pictures have changed. Do the tiles and the sky still belong with them, or look dull now?`,
		[`rain`, `day`],
		`start`,
	),
	sample(
		PAGES,
		`page-rows`,
		`Small faces in a list`,
		`In a list of names the faces stand out more than they did. Easier to find people, or do they pull at your eye?`,
		[`cloudy`, `day`],
		`list`,
	),

	sample(
		TOGETHER,
		`all-skies`,
		`Ten skies, one set of pictures`,
		`Can you still tell cloud, rain and snow apart, and is each at home on its page?`,
		[`clear`, `day`],
		`skies`,
		{ fixed: true },
	),
	sample(
		TOGETHER,
		`grade-at-all`,
		`Grade an application's pictures`,
		`The library leaves a picture as it was taken today; only our own board grades them. Should it grade them, this lightly?`,
		[`rain`, `day`],
		`album`,
		{ held: { says: `the other way: as they were taken`, way: undefined } },
	),
]
