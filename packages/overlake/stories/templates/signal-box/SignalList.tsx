import type { SpaElement } from "@atom.io/spa"
import { onCommit, useGetter, useSetter } from "@atom.io/spa"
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
 * The pointer moves the cursor as it passes; the keys move it and bring it
 * into view. A press, or Enter, opens a request beside the list.
 */
export function SignalList(): SpaElement {
	const getShown = useGetter(shownSignalsSelector)
	const getCursor = useGetter(signalCursorAtom)
	const setCursor = useSetter(signalCursorAtom)
	const getOpen = useGetter(signalOpenAtom)
	const getSeen = useGetter(signalSeenAtom)
	let list: HTMLElement | null = null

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
	const goUp = (): void => {
		list?.scrollTo({ top: 0, behavior: `smooth` })
		setState(signalSeenAtom, newest())
	}

	// At the top, what arrives is seen as it arrives.
	onCommit(newest, (at) => {
		if (atTop()) setState(signalSeenAtom, at)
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
				}}
				onScroll={() => {
					if (atTop()) setState(signalSeenAtom, newest())
				}}
				onPointerOver={(event) => {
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
