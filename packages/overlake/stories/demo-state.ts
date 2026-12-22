import { atom } from "atom.io"

import type { PageTransition } from "../src/TurnstileView.tsx"

/** Which page transition the transitions demo shows. */
export const transitionKindAtom = atom<PageTransition>({
	key: `transitionKind`,
	default: `slide-up`,
})

/** Whether the lockable pivot demo is held on its item. */
export const pivotLockedAtom = atom<boolean>({
	key: `pivotLocked`,
	default: false,
})

/** The last thing a demo was told to do, printed back for confirmation. */
export const lastActionAtom = atom<string>({
	key: `lastAction`,
	default: `nothing yet`,
})

/** Which message box the message box demo is showing, if any. */
export const messageBoxKindAtom = atom<`delete` | `notice` | `terms` | null>({
	key: `messageBoxKind`,
	default: null,
})

/** Whether the buttons demo's pin is on. */
export const pinnedAtom = atom<boolean>({
	key: `pinned`,
	default: true,
})
