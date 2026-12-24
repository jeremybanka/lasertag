import { atom, atomFamily } from "atom.io"

import type { SkyCondition } from "../src/sky.ts"

/** How often the button of a plate has been pressed, or how far it has got. */
export const stepAtoms = atomFamily<number, string>({ key: `step`, default: 0 })
/** What is written in the field of a plate. */
export const draftAtoms = atomFamily<string, string>({
	key: `draft`,
	default: `Thursday works for me, if`,
})
/** The one example whose sky is moving, if any is. */
export const movingExampleAtom = atom<string | undefined>({
	key: `movingExample`,
	default: undefined,
})

/** The weather of the four skies on the page on skylights. */
export const weatherOfPlatesAtom = atom<SkyCondition>({
	key: `weatherOfPlates`,
	default: `clear`,
})

/** What can be on a tile, one of them at a time. */
export const TILE_THINGS = [`icon`, `number`, `sigil`, `photograph`] as const
export type TileThing = (typeof TILE_THINGS)[number]

/** The tile that is made on the page on tiles. */
export const madeTileAtom = atom<{
	name: string
	thing: TileThing
	isWide: boolean
	isCounted: boolean
}>({
	key: `madeTile`,
	default: { name: `Messages`, thing: `icon`, isWide: false, isCounted: true },
})
