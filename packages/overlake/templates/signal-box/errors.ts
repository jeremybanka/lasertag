import { atom, getState, selector, setState } from "atom.io"

import type { Signal } from "./data.ts"
import { kindOf, troubleOf } from "./data.ts"
import { goToSignal } from "./page.ts"
import { signalList, signalLogAtom } from "./state.ts"

/** All the errors of one kind: a service, and how it failed. */
export type ErrorKind = {
	kind: string
	host: string
	status: number
	/** In the order they came. */
	hits: Signal[]
	latest: Signal
	/** How many the reader has not looked at. */
	unread: number
}

/**
 * The errors among some requests, by kind, in the order each kind was first
 * seen. One that happens again adds to its own count, where it stands.
 */
export function errorsOf(
	log: readonly Signal[],
	looked: Readonly<Record<string, number>>,
): ErrorKind[] {
	const kinds = new Map<string, ErrorKind>()
	for (const signal of log) {
		if (troubleOf(signal) !== `error`) continue
		const kind = kindOf(signal)
		const known = kinds.get(kind) ?? {
			kind,
			host: signal.host,
			status: signal.status,
			hits: [],
			latest: signal,
			unread: 0,
		}
		known.hits.push(signal)
		known.latest = signal
		if (signal.at > (looked[kind] ?? 0)) known.unread++
		kinds.set(kind, known)
	}
	return [...kinds.values()]
}

/** For each kind of error, when the last one the reader looked at was. */
export const signalLookedAtom = atom<Readonly<Record<string, number>>>({
	key: `signalLooked`,
	default: {},
})

/** The errors in view. */
export const errorsSelector = selector<ErrorKind[]>({
	key: `errors`,
	get: ({ get }) => errorsOf(get(signalList.shown), get(signalLookedAtom)),
})

function looked(
	now: Readonly<Record<string, number>>,
	signal: Signal,
): Readonly<Record<string, number>> {
	const kind = kindOf(signal)
	return { ...now, [kind]: Math.max(now[kind] ?? 0, signal.at) }
}

// To open an error is to look at it.
signalList.onOpen(({ get, set }, id) => {
	const signal = get(signalLogAtom).find((each) => each.id === id)
	if (signal === undefined || troubleOf(signal) !== `error`) return
	set(signalLookedAtom, (now) => looked(now, signal))
})

/** Look at an error: go to it, and it is no longer marked. */
export function lookAt(signal: Signal): void {
	setState(signalLookedAtom, (now) => looked(now, signal))
	goToSignal(signal)
}

/** Go to the next kind of error: one not looked at, if there is any. */
export function nextError(): void {
	const kinds = getState(errorsSelector)
	const { id } = getState(signalList.cursor)
	const at = kinds.findIndex(({ hits }) => hits.some((hit) => hit.id === id))
	const next =
		kinds.find(({ unread }, n) => unread > 0 && n !== at) ??
		kinds[(at + 1) % kinds.length]
	if (next !== undefined) lookAt(next.latest)
}
