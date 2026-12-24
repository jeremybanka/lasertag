import { atom } from "atom.io"

import type { Told } from "../frame.ts"

/** What the deck last said: the sky, the dial, and which way to show. */
export const toldAtom = atom<Told>({
	key: `told`,
	default: { palette: `clear-day`, grain: true, dial: 0, isNow: false },
})

/** How far along the one download there is has got, in hundredths. */
export const shareAtom = atom<number>({ key: `share`, default: 0 })
