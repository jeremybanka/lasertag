import { atom } from "atom.io"

import type { Told } from "../frame.ts"

/** What the deck last said: the sky, the dials, and which way to show. */
export const toldAtom = atom<Told>({
	key: `told`,
	default: {
		palette: `clear-day`,
		grain: true,
		speed: 100,
		stroke: 100,
		isNow: false,
	},
})
