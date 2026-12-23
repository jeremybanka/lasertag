import type { Children } from "@atom.io/spa"

import { WORDS } from "./words.tsx"

/** One drawing of a rule, with the real components, and what to see in it. */
export type Plate = { draw: () => Children; see: string }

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

/** A chapter's own text: how it opens, and each rule's by its id. */
export type ChapterText = {
	opening: readonly string[]
	rules: Readonly<Record<string, RuleText>>
}

/** The chapters that are written, by id. */
export const WRITTEN: Readonly<Record<string, ChapterText>> = { words: WORDS }
