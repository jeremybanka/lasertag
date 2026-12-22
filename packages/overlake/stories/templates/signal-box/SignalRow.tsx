import type { SpaElement } from "@atom.io/spa"

import { useRow } from "../../../src/desk/record-list.ts"
import { PixelIcon } from "../../../src/PixelIcon.tsx"
import type { Signal } from "./signal-data.ts"
import { signalList } from "./signal-state.ts"
import { clockOf, isFresh, secondOf, spanOf } from "./signal-time.ts"
import css from "./SignalRow.module.css"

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
 * In the margin before it, a server's fault has a cross, which is found by
 * running an eye down the edge of the page. A warning has its sign there too,
 * too faint to be read: it is only to be noticed that there is one.
 *
 * The cursor and the open request are drawn as on the desk. One that comes
 * while it is watched swings in on its left edge, as a page of a phone does,
 * on to the line where it stays.
 */
export function SignalRow(props: { signal: Signal }): SpaElement {
	const fresh = isFresh(props.signal.at)
	const { isCursor, isOpen } = useRow(signalList, props.signal.id)
	const share = Math.min(1, props.signal.latency / LONGEST)
	return (
		<signal-row
			class={css.class}
			role="option"
			id={`signal-${props.signal.id}`}
			aria-selected={isOpen()}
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
			data-fresh={fresh ? `` : undefined}
		>
			{props.signal.level === `info` ? null : (
				<row-mark data-of={props.signal.level}>
					<PixelIcon
						name={props.signal.level === `error` ? `error` : `warning`}
					/>
				</row-mark>
			)}
			<time>
				{secondOf(props.signal.at)}
				<i>{clockOf(props.signal.at).slice(8)}</i>
			</time>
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
