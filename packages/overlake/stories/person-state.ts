// cspell:ignore Lindqvist
import { atomFamily } from "atom.io"

import type { SigilOwner } from "../src/sigil-alias.ts"

/** Someone who has just taken another name. */
export const personAtoms = atomFamily<SigilOwner, string>({
	key: `person`,
	default: { name: `Ana Lindqvist`, alias: `Ana Ferreira` },
})
