import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit, useGetter, useSetter } from "@atom.io/spa"
import { setState } from "atom.io"

import type { Signal } from "./signal-data.ts"
import {
	shownSignalsSelector,
	signalCursorAtom,
	signalOpenAtom,
	signalSeenAtom,
} from "./signal-state.ts"
import css from "./SignalList.module.css"
import { SignalRow } from "./SignalRow.tsx"

/** How long a request counts as just arrived, for drawing it coming in. */
const FRESH = 1500

/**
 * The log, newest at the top, under its column names.
 *
 * While the reader is at the top, what arrives comes in above them and
 * the list moves down to make room. Scrolled away, it stays where it is:
 * new requests are counted on a line at the top, and a press on it goes up
 * to them.
 *
 * The pointer moves the cursor as it moves over a row (a row that comes
 * to lie under a still pointer does not take it); the keys move it and
 * bring it into view. A press, or Enter, opens a request beside the list.
 */
export function SignalList(): SpaElement {
	const getShown = useGetter(shownSignalsSelector)
	const getCursor = useGetter(signalCursorAtom)
	const setCursor = useSetter(signalCursorAtom)
	const getOpen = useGetter(signalOpenAtom)
	const getSeen = useGetter(signalSeenAtom)
	let list: HTMLElement | null = null
	/** The reader's row, while they are away from the top (`noteAnchor`). */
	let anchor: { id: string; offset: number } | undefined

	const atTop = (): boolean => (list?.scrollTop ?? 0) < 4
	const newest = (): number => getShown()[0]?.at ?? 0
	const unseen = (): number => {
		const seen = getSeen()
		let count = 0
		for (const signal of getShown()) {
			if (signal.at <= seen) break
			count++
		}
		return count
	}
	// Straight to the top: a glide there would be stopped by what arrives.
	const goUp = (): void => {
		anchor = undefined
		if (list !== null) list.scrollTop = 0
		setState(signalSeenAtom, newest())
	}

	/**
	 * The row at the top of the view, and how far below the top it was, kept
	 * as the reader scrolls. When requests arrive above it, the list is moved
	 * so that row is where it was: the browser's own anchoring cannot be
	 * relied on to do it every time.
	 */
	const noteAnchor = (): void => {
		if (list === null || atTop()) {
			anchor = undefined
			return
		}
		const head = list.firstElementChild?.getBoundingClientRect().height ?? 0
		for (const row of list.querySelectorAll<HTMLElement>(`[data-id]`)) {
			if (row.offsetTop + row.offsetHeight > list.scrollTop + head) {
				anchor = {
					id: row.dataset[`id`] ?? ``,
					offset: row.offsetTop - list.scrollTop,
				}
				return
			}
		}
	}

	// Away from the top, the reader's row stays put as rows go in above it.
	const keepPlace = (): void => {
		if (anchor === undefined || list === null) return
		const row = list.querySelector<HTMLElement>(`[data-id="${anchor.id}"]`)
		if (row !== null) list.scrollTop = row.offsetTop - anchor.offset
	}
	const watcher = new MutationObserver(keepPlace)
	onCleanup(() => {
		watcher.disconnect()
	})

	// At the top, what arrives is seen as it arrives.
	onCommit(newest, (at) => {
		if (anchor === undefined && atTop()) setState(signalSeenAtom, at)
	})

	// The keys can move the cursor out of sight; bring its row back.
	onCommit(
		() => (getCursor().by === `keys` ? getCursor().id : undefined),
		(id) => {
			if (id === undefined || list === null) return
			const row = list.querySelector<HTMLElement>(`[data-id="${id}"]`)
			if (row === null) return
			const head = list.firstElementChild?.getBoundingClientRect().height ?? 0
			const top = row.offsetTop - head
			const bottom = row.offsetTop + row.offsetHeight
			if (top < list.scrollTop) list.scrollTop = top
			else if (bottom > list.scrollTop + list.clientHeight) {
				list.scrollTop = bottom - list.clientHeight
			}
		},
	)

	const rowOf = (event: Event): Signal | undefined => {
		const row =
			event.target instanceof Element
				? event.target.closest<HTMLElement>(`[data-id]`)
				: null
		const id = row?.dataset[`id`]
		return getShown().find((signal) => signal.id === id)
	}

	return (
		<signal-list class={css.class}>
			<ol
				role="listbox"
				aria-label="Requests"
				aria-activedescendant={
					getCursor().id === undefined ? undefined : `signal-${getCursor().id}`
				}
				ref={(element) => {
					list = element
					watcher.disconnect()
					if (element !== null) watcher.observe(element, { childList: true })
				}}
				onScroll={() => {
					noteAnchor()
					if (atTop()) setState(signalSeenAtom, newest())
				}}
				onPointerMove={(event) => {
					const signal = rowOf(event)
					if (signal !== undefined && signal.id !== getCursor().id) {
						setCursor({ id: signal.id, by: `pointer` })
					}
				}}
				onClick={(event) => {
					const signal = rowOf(event)
					if (signal === undefined) return
					setCursor({ id: signal.id, by: `pointer` })
					setState(signalOpenAtom, (open) =>
						open === signal.id ? undefined : signal.id,
					)
				}}
			>
				<li role="presentation" aria-hidden="true">
					<span>time</span>
					<span>code</span>
					<span data-of="method">method</span>
					<span data-of="host">host</span>
					<span>path</span>
					<span data-of="latency">took</span>
					<span data-of="region">at</span>
				</li>
				{getShown().map((signal) => (
					<SignalRow
						key={signal.id}
						signal={signal}
						cursor={getCursor().id === signal.id}
						open={getOpen() === signal.id}
						fresh={Date.now() - signal.at < FRESH}
					/>
				))}
			</ol>
			{unseen() > 0 ? (
				<button type="button" onClick={goUp}>
					{unseen() === 1 ? `1 new request` : `${unseen()} new requests`}
				</button>
			) : null}
			{getShown().length === 0 ? (
				<p>No request matches. Take a filter off, or change the query.</p>
			) : null}
		</signal-list>
	)
}
