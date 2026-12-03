import { atom } from "atom.io"

import type { IconName } from "../icons.ts"

/** The toast a `ToastBanner` is showing, or the last one it showed. */
export type ToastState = {
	title: string
	message: string
	/** The sending application's glyph, shown small at the left. */
	icon: IconName | null
	open: boolean
	/** Counts toasts, so raising the same text twice restarts the clock. */
	serial: number
}

/** The one toast on screen. A new toast replaces the old one. */
export const toastAtom = atom<ToastState>({
	key: `overlakeToast`,
	default: { title: ``, message: ``, icon: null, open: false, serial: 0 },
})

/** Raise a toast: `setState(toastAtom, raiseToast("Messaging", "1 new"))`. */
export function raiseToast(
	title: string,
	message: string,
	icon: IconName | null = null,
): (now: ToastState) => ToastState {
	return (now) => ({
		title,
		message,
		icon,
		open: true,
		serial: now.serial + 1,
	})
}

/** Put the toast away. Its text stays in place while it leaves. */
export function dismissToast(now: ToastState): ToastState {
	return now.open ? { ...now, open: false } : now
}
