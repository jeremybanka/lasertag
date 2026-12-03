import { atom } from "atom.io"

/** Whether the message box demo is showing its box. */
export const messageBoxOpenAtom = atom<boolean>({
	key: `demoMessageBoxOpen`,
	default: false,
})

/** The last thing a demo was told to do, printed back for confirmation. */
export const lastActionAtom = atom<string>({
	key: `demoLastAction`,
	default: `nothing yet`,
})
