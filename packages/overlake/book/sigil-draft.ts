import { useGetter } from "@atom.io/spa"

import { condensedName } from "../src/sigil-alias.ts"
import { draftAtoms } from "./plate-state.ts"

/** The name that is written at the top of the page on sigils. */
export const SIGIL_DRAFT = `sigil`
/** Whose sigil is shown until there is another name, and when there is none. */
export const FIRST_NAME = `Ana Ferreira`

/** The name whose sigil the figures draw. */
export function useDrawnName(): () => string {
	const getDraft = useGetter(draftAtoms, SIGIL_DRAFT)
	return () => (condensedName(getDraft()) === `` ? FIRST_NAME : getDraft())
}
