import { CARDS as FIRST } from "./rounds/1/cards.ts"
import first from "./rounds/1/verdicts.json" with { type: "json" }
import { CARDS as SECOND } from "./rounds/2/cards.ts"
import second from "./rounds/2/verdicts.json" with { type: "json" }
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
}

export const ROUNDS: Round[] = [
	{
		id: 1,
		title: `Skylights, grain, contours and firs`,
		date: `15 December 2026`,
		cards: FIRST,
		record: first as unknown as Saved,
	},
	{
		id: 2,
		title: `Sigils, oblique walls and decals`,
		date: `15 December 2026`,
		cards: SECOND,
		record: second as unknown as Saved,
	},
]

const asked = Number(new URLSearchParams(location.search).get(`round`))

/** The round in the address, or the latest. */
export const ROUND = (ROUNDS.find(({ id }) => id === asked) ??
	ROUNDS.at(-1)) as Round
