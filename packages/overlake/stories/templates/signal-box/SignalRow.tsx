import type { SpaElement } from "@atom.io/spa"

import { useRow } from "../../../src/desk/record-list.ts"
import type { Signal } from "./signal-data.ts"
import { signalList } from "./signal-state.ts"
import css from "./SignalRow.module.css"

const CLOCK = new Intl.DateTimeFormat(`en-GB`, {
	hour: `2-digit`,
	minute: `2-digit`,
	second: `2-digit`,
	fractionalSecondDigits: 3,
	hour12: false,
	timeZone: `UTC`,
})

/** A moment as the log writes it: to the millisecond, in UTC. */
export function clockOf(at: number): string {
	return CLOCK.format(at)
}

/** A time as long as it took, in the fewest figures that say it. */
export function spanOf(ms: number): string {
	if (ms < 1000) return `${ms} ms`
	return `${(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)} s`
}

/** The longest a request is drawn: this long and longer, the bar is full. */
const LONGEST = 2000
/** As long as a request may take before it counts as slow. */
const SLOW = 2000

/**
 * One request, as a line of a timetable: when, how it ended, what was
 * asked of which service, and how long it took.
 *
 * The status is in the page's ink unless something went wrong: a client's
 * fault in the warning color, a server's in the error color. How long it
 * took is a figure and a hairline under it, as long as the time, so a slow
 * one is seen down the column before any figure is read; past two seconds
 * it is in the warning color too. Those are the only colors a row of the
 * log is ever given.
 *
 * The cursor and the open request are drawn as on the desk.
 */
export function SignalRow(props: {
	signal: Signal
	/** Its place in the whole log, from 1, of which only a part is drawn. */
	getPlace: () => number
	getCount: () => number
	fresh: boolean
}): SpaElement {
	const { isCursor, isOpen } = useRow(signalList, props.signal.id)
	const share = Math.min(1, props.signal.latency / LONGEST)
	return (
		<signal-row
			class={css.class}
			role="option"
			id={`signal-${props.signal.id}`}
			aria-selected={isOpen()}
			aria-posinset={props.getPlace()}
			aria-setsize={props.getCount()}
			data-id={props.signal.id}
			data-fault={
				props.signal.status >= 500
					? `server`
					: props.signal.status >= 400
						? `client`
						: undefined
			}
			data-slow={props.signal.latency >= SLOW ? `` : undefined}
			data-cursor={isCursor() ? `` : undefined}
			data-fresh={props.fresh ? `` : undefined}
		>
			<time>{clockOf(props.signal.at)}</time>
			<b>{props.signal.status}</b>
			<span data-of="method">{props.signal.method}</span>
			<span data-of="host">{props.signal.host}</span>
			<span data-of="path">{props.signal.path}</span>
			<span data-of="latency" style={{ "--share": share }}>
				{spanOf(props.signal.latency)}
			</span>
			<span data-of="region">{props.signal.region}</span>
		</signal-row>
	)
}
