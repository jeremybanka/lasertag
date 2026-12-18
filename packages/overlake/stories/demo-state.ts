import { atom } from "atom.io"

import type { PageTransition } from "../src/TurnstileView.tsx"

/** Which page transition the transitions demo shows. */
export const transitionKindAtom = atom<PageTransition>({
	key: `demoTransitionKind`,
	default: `slide-up`,
})

/** Whether the lockable pivot demo is held on its item. */
export const pivotLockedAtom = atom<boolean>({
	key: `demoPivotLocked`,
	default: false,
})

/** The last thing a demo was told to do, printed back for confirmation. */
export const lastActionAtom = atom<string>({
	key: `demoLastAction`,
	default: `nothing yet`,
})

/** Which message box the message box demo is showing, if any. */
export const messageBoxKindAtom = atom<`delete` | `notice` | `terms` | null>({
	key: `demoMessageBoxKind`,
	default: null,
})

/** Whether the buttons demo's pin is on. */
export const pinnedAtom = atom<boolean>({
	key: `demoPinned`,
	default: true,
})
