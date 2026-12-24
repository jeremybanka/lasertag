import { atom } from "atom.io"

import type { Told } from "../frame.ts"

/** What the deck last said: the sky, the dials, and which way to show. */
export const toldAtom = atom<Told>({
	key: `told`,
	default: {
		palette: `clear-day`,
		grain: true,
		dials: {
			speed: 100,
			stroke: 100,
			ink: 100,
			finer: 0,
			spread: 100,
			change: 20,
			lens: 100,
		},
		isNow: false,
	},
})

/** How many seconds are left until it tries again, or 0 while it tries. */
export const leftAtom = atom<number>({ key: `left`, default: 0 })

/** Whether anything is loading, or for one that reconnects, lost. */
export const wantedAtom = atom<boolean>({ key: `wanted`, default: true })
