import type { Silo } from "atom.io"
import {
	atom,
	atomFamily,
	getState,
	resetState,
	runTransaction,
	selector,
	setState,
	transaction,
} from "atom.io"

/**
 * The store a desk's states are in, as the few of a `Silo`'s own functions
 * that it needs. An application with a store of its own gives its `Silo`, the
 * same whose `store` it renders with; without one it is atom.io's own store.
 *
 * A transaction here reads atoms and never a selector. In atom.io 0.54.22 a
 * selector read inside one answers from before it began, and one that reads
 * other selectors, read there for the first time, keeps that answer for good.
 * What a selector knows is read outside, and given to the transaction.
 */
export type DeskStore = Pick<
	Silo,
	| `atom`
	| `atomFamily`
	| `getState`
	| `resetState`
	| `runTransaction`
	| `selector`
	| `setState`
	| `transaction`
>

export const ATOM_IO: DeskStore = {
	atom,
	atomFamily,
	getState,
	resetState,
	runTransaction,
	selector,
	setState,
	transaction,
}
