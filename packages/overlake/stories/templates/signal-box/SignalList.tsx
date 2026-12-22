import type { SpaElement } from "@atom.io/spa"
import { onCommit, useGetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { useRecords } from "../kit/record-list.ts"
import { rowEvents } from "../kit/row-events.ts"
import { rowWindow } from "../kit/row-window.ts"
import { signalList, signalSeenAtom } from "./signal-state.ts"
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
 * to them. Only the rows in view are drawn (`rowWindow`), so the log is as
 * quick with thousands of requests in it as with a few.
 *
 * The pointer moves the cursor as it moves over a row (a row that comes
 * to lie under a still pointer does not take it); the keys move it and
 * bring it into view. A press, or Enter, opens a request beside the list.
 */
export function SignalList(): SpaElement {
	const { getShown, getCursor, getOpen } = useRecords(signalList)
	const getSeen = useGetter(signalSeenAtom)
	const rows = rowWindow(getShown)
	const events = rowEvents(signalList, { reveal: rows.reveal })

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
		rows.goToTop()
		setState(signalSeenAtom, newest())
	}

	// At the top, what arrives is seen as it arrives.
	onCommit(newest, (at) => {
		if (rows.atTop()) setState(signalSeenAtom, at)
	})

	return (
		<signal-list class={css.class}>
			<ol
				role="listbox"
				aria-label="Requests"
				aria-activedescendant={
					getCursor().id === undefined ? undefined : `signal-${getCursor().id}`
				}
				ref={(element) => {
					rows.attach(element)
					events.attach(element)
				}}
				onScroll={() => {
					rows.onScroll()
					if (rows.atTop()) setState(signalSeenAtom, newest())
				}}
				onPointerMove={events.onPointerMove}
				onClick={events.onClick}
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
				<list-gap style={{ height: rows.before() }} />
				{rows.drawn().map(({ row: signal, index }) => (
					<SignalRow
						key={signal.id}
						signal={signal}
						place={index + 1}
						of={getShown().length}
						cursor={getCursor().id === signal.id}
						open={getOpen() === signal.id}
						fresh={Date.now() - signal.at < FRESH}
					/>
				))}
				<list-gap style={{ height: rows.after() }} />
			</ol>
			{unseen() > 0 ? (
				<button type="button" onClick={goUp}>
					{`${unseen()} new`}
				</button>
			) : null}
			{getShown().length === 0 ? (
				<p>No request matches. Take a filter off, or change the query.</p>
			) : null}
		</signal-list>
	)
}
