import type { Children } from "@atom.io/spa"

import { CONTROLS } from "./controls.tsx"
import { KEYS } from "./keys.tsx"
import { LIGHT } from "./light.tsx"
import { MOTION } from "./motion.tsx"
import { NEWS } from "./news.tsx"
import type { Outlined } from "./outline.ts"
import { RECORDS } from "./records.tsx"
import { ROOM } from "./room.tsx"
import { SIGILS } from "./sigils.tsx"
import { SKYLIGHTS } from "./skylights.tsx"
import { TILES } from "./tiles.tsx"
import { TYPE } from "./type.tsx"
import { WORDS } from "./words.tsx"

/** One drawing of a rule, with the real components, and what to see in it. */
export type Plate = {
	draw: () => Children
	see: string
	/**
	 * It is about a sky, which holds still: until it is played, or for good
	 * where it has too many to move at once.
	 */
	sky?: `plays` | `still`
}

/** What a chapter says of a rule, under its sentence. */
export type RuleText = {
	/** The reason, a paragraph at a time. */
	why: readonly string[]
	well: Plate
	badly: Plate
	/** Where the rule stops. */
	except?: string
	/** What in the library keeps it, so that nobody has to remember. */
	kept?: string
}

/** What the page of an element has besides rules, before them and after. */
type Notes = { before?: () => Children; after?: () => Children }

/** A chapter's own text: how it opens, and all of its rules, by their ids. */
export type ChapterText<Id extends Outlined["id"]> = Notes & {
	opening: readonly string[]
	rules: Readonly<
		Record<Extract<Outlined, { id: Id }>["rules"][number]["id"], RuleText>
	>
}

/** The same, of whichever chapter is open. */
export type AnyChapterText = Notes & {
	opening: readonly string[]
	rules: Readonly<Record<string, RuleText>>
}

/** What every chapter says. One without its text does not compile. */
export const TEXTS: { [Id in Outlined["id"]]: ChapterText<Id> } = {
	light: LIGHT,
	type: TYPE,
	room: ROOM,
	motion: MOTION,
	controls: CONTROLS,
	words: WORDS,
	keys: KEYS,
	records: RECORDS,
	news: NEWS,
	sigils: SIGILS,
	skylights: SKYLIGHTS,
	tiles: TILES,
}
