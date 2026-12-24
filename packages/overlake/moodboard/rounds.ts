import { CARDS as SIXTEENTH } from "./rounds/16/cards.ts"
import sixteenth from "./rounds/16/verdicts.json" with { type: "json" }
import { CARDS as FIFTEENTH } from "./rounds/15/cards.ts"
import fifteenth from "./rounds/15/verdicts.json" with { type: "json" }
import { CARDS as FOURTEENTH } from "./rounds/14/cards.ts"
import fourteenth from "./rounds/14/verdicts.json" with { type: "json" }
import { CARDS as THIRTEENTH } from "./rounds/13/cards.ts"
import thirteenth from "./rounds/13/verdicts.json" with { type: "json" }
import { CARDS as TWELFTH } from "./rounds/12/cards.ts"
import twelfth from "./rounds/12/verdicts.json" with { type: "json" }
import { CARDS as ELEVENTH } from "./rounds/11/cards.ts"
import eleventh from "./rounds/11/verdicts.json" with { type: "json" }
import { CARDS as TENTH } from "./rounds/10/cards.ts"
import tenth from "./rounds/10/verdicts.json" with { type: "json" }
import { CARDS as NINTH } from "./rounds/9/cards.ts"
import ninth from "./rounds/9/verdicts.json" with { type: "json" }
import { CARDS as EIGHTH } from "./rounds/8/cards.ts"
import eighth from "./rounds/8/verdicts.json" with { type: "json" }
import { CARDS as SEVENTH } from "./rounds/7/cards.ts"
import seventh from "./rounds/7/verdicts.json" with { type: "json" }
import { CARDS as SIXTH } from "./rounds/6/cards.ts"
import sixth from "./rounds/6/verdicts.json" with { type: "json" }
import { CARDS as FIFTH } from "./rounds/5/cards.ts"
import fifth from "./rounds/5/verdicts.json" with { type: "json" }
import fourth from "./rounds/4/verdicts.json" with { type: "json" }
import { CARDS as FOURTH } from "./rounds/4/cards.ts"
import { CARDS as FIRST } from "./rounds/1/cards.ts"
import first from "./rounds/1/verdicts.json" with { type: "json" }
import { CARDS as SECOND } from "./rounds/2/cards.ts"
import second from "./rounds/2/verdicts.json" with { type: "json" }
import { CARDS as THIRD } from "./rounds/3/cards.ts"
import third from "./rounds/3/verdicts.json" with { type: "json" }
import type { Card } from "./scene.ts"
import type { Saved } from "./store.ts"

/**
 * One sitting of the moodboard. A round that has been judged carries its
 * record, and opens to look through rather than to judge again.
 */
export type Round = {
	id: number
	title: string
	date: string
	cards: Card[]
	record?: Saved
	picks?: string[]
}

export const ROUNDS: Round[] = [
	{
		id: 1,
		title: `Skylights, grain, contours and firs`,
		date: `15 December 2026`,
		cards: FIRST,
		picks: ["column", "horizon", "grain-both", "grain-coarse", "firs-boughs"],
		record: first as unknown as Saved,
	},
	{
		id: 2,
		title: `Sigils, oblique walls and decals`,
		date: `15 December 2026`,
		cards: SECOND,
		picks: [
			"sigil-coarse",
			"sigil-fine",
			"glass-clear",
			"glass-frost",
			"job-people",
			"job-lock",
			"job-question",
			"decal-fir",
		],
		record: second as unknown as Saved,
	},
	{
		id: 3,
		title: "Recognition, polished glass and Douglas firs",
		date: "15 December 2026",
		cards: THIRD,
		record: third as unknown as Saved,
		picks: [
			"compact",
			"senders",
			"confirm",
			"pinned",
			"polished",
			"satin",
			"fine",
		],
	},
	{
		id: 4,
		title: "Identity, plus signs and Sinko",
		date: "16 December 2026",
		cards: FOURTH,
		record: fourth as unknown as Saved,
		picks: [
			"field-ink",
			"field-satin",
			"sinko",
			"weights",
			"counter",
			"alphabet",
		],
	},
	{
		id: 5,
		title: "Glass and composition",
		date: "16 December 2026",
		cards: FIFTH,
		record: fifth as unknown as Saved,
		picks: [
			"sound-polish",
			"sound-burn",
			"files-polish",
			"junctions",
			"endpoints",
			"veil",
			"almanac",
			"letter",
			"label",
		],
	},
	{
		id: 6,
		title: "Texture and contrast",
		date: "17 December 2026",
		cards: SIXTH,
		record: sixth as unknown as Saved,
		picks: [
			"paper-day",
			"paper-dusk",
			"paper-twenty",
			"glass-twenty",
			"type-window",
			"tiles-color",
			"list-glass",
			"seals-lift",
			"whole-dusk",
			"whole-snow",
		],
	},
	{
		id: 7,
		title: "Corrections, and what was left open",
		date: "18 December 2026",
		cards: SEVENTH,
		record: seventh as unknown as Saved,
		picks: [
			"rail-cut",
			"desk-words",
			"picker-page",
			"jump-solid",
			"hover",
			"faces-cast",
		],
	},
	{
		id: 8,
		title: "Commands: the palette and the hotbar",
		date: "21 December 2026",
		cards: EIGHTH,
		record: eighth as unknown as Saved,
		picks: [
			"palette-off",
			"palette-named",
			"phone-four",
			"phone-rises",
			"keys-chord",
		],
	},
	{
		id: 9,
		title: "The tiles on the bar: left or middle",
		date: "21 December 2026",
		cards: NINTH,
		record: ninth as unknown as Saved,
		picks: ["tiles-after", "tiles-shift"],
	},
	{
		id: 10,
		title: "Your accent, and the moon's until you choose",
		date: "22 December 2026",
		cards: TENTH,
		record: tenth as unknown as Saved,
		picks: [
			"colors-controls",
			"colors-tiles",
			"colors-desk",
			"moon-blue",
			"moon-gold",
			"moon-grey",
			"night-blue",
			"month-steps",
			"own-cast",
			"all-skies",
		],
	},
	{
		id: 11,
		title: "Brighter pictures by day and at dawn",
		date: "23 December 2026",
		cards: ELEVENTH,
		record: eleventh as unknown as Saved,
		picks: [
			"color-cloudy",
			"color-skin",
			"white-day",
			"white-dawn",
			"all-skies",
		],
	},
	{
		id: 12,
		title: "Switches and loaders",
		date: "23 December 2026",
		cards: TWELFTH,
		record: twelfth as unknown as Saved,
		picks: ["switch-swell", "switch-mark", "switch-words", "square-ripple"],
	},
	{
		id: 13,
		title: "Stranger toggles, and loaders that turn",
		date: "23 December 2026",
		cards: THIRTEENTH,
		record: thirteenth as unknown as Saved,
		picks: [
			"switch-tip",
			"switch-jaws",
			"switch-flood",
			"spin-bare",
			"spin-through",
			"flat-crosses",
			"flat-passing",
			"flat-frieze",
		],
	},
	{
		id: 14,
		title: "Through the cells, and no bounce",
		date: "23 December 2026",
		cards: FOURTEENTH,
		record: fourteenth as unknown as Saved,
		picks: [
			"switch-jaws",
			"switch-hold",
			"switch-flood",
			"switch-eye",
			"switch-corners",
			"spin-through",
			"spin-counter",
			"spin-pair",
			"spin-again",
			"flat-five",
			"flat-passing",
			"flat-frieze",
			"flat-swells",
		],
	},
	{
		id: 15,
		title: "The finalists, at rest and under a lens",
		date: "23 December 2026",
		cards: FIFTEENTH,
		record: fifteenth as unknown as Saved,
		picks: [
			"switch-nudge",
			"spin-counter",
			"spin-again",
			"flat-five",
			"flat-frieze",
		],
	},
	{
		id: 16,
		title: "One fisheye, and the set",
		date: "23 December 2026",
		cards: SIXTEENTH,
		record: sixteenth as unknown as Saved,
		picks: ["flat-cut", "switch-meet", "switch-cross", "set-all"],
	},
]

const asked = Number(new URLSearchParams(location.search).get(`round`))

/** The round in the address, or the latest. */
export const ROUND = (ROUNDS.find(({ id }) => id === asked) ??
	ROUNDS.at(-1)) as Round
