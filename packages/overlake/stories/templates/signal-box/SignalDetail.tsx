import type { SpaElement } from "@atom.io/spa"

import type { FacetName } from "./signal-state.ts"
import type { Phases, Signal } from "./signal-data.ts"
import { reasonOf } from "./signal-data.ts"
import { clockOf, spanOf } from "./signal-time.ts"
import css from "./SignalDetail.module.css"

const PHASE_NAMES: [keyof Phases, string][] = [
	[`dns`, `look up`],
	[`connect`, `connect`],
	[`tls`, `secure`],
	[`wait`, `wait`],
	[`receive`, `receive`],
]

function sizeOf(bytes: number): string {
	if (bytes === 0) return `none`
	if (bytes < 1024) return `${bytes} B`
	if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} kB`
	return `${(bytes / 1024 ** 2).toFixed(2)} MB`
}

/**
 * One request, opened beside the log: everything it said, and where its
 * time went.
 *
 * The time is drawn as a waterfall: each part of it a bar that starts where
 * the one before it ended, on one shared scale, so the part that was slow is
 * the long one. A value that the log can be narrowed by is a word to press,
 * and pressing it narrows the log to requests like this one.
 */
export function SignalDetail(props: {
	signal: Signal
	onNarrow: (name: FacetName, value: string) => void
}): SpaElement {
	const narrowTo = (
		name: FacetName,
		value: string,
		said = value,
	): SpaElement => (
		<button
			type="button"
			data-content=""
			title={`only ${said}`}
			onClick={() => {
				props.onNarrow(name, value)
			}}
		>
			{said}
		</button>
	)
	const phases = (): { name: string; from: number; ms: number }[] => {
		let from = 0
		return PHASE_NAMES.map(([key, name]) => {
			const ms = props.signal.phases[key]
			const phase = { name, from, ms }
			from += ms
			return phase
		})
	}
	return (
		<signal-detail class={css.class} data-level={props.signal.level}>
			<p>
				<b>{props.signal.status}</b> {reasonOf(props.signal.status)}
			</p>
			<dl>
				<dt>when</dt>
				<dd>{clockOf(props.signal.at)} utc</dd>
				<dt>method</dt>
				<dd>{narrowTo(`method`, props.signal.method.toLowerCase())}</dd>
				<dt>host</dt>
				<dd>{narrowTo(`host`, props.signal.host)}</dd>
				<dt>path</dt>
				<dd>{props.signal.path}</dd>
				<dt>region</dt>
				<dd>{narrowTo(`region`, props.signal.region)}</dd>
				<dt>sent</dt>
				<dd>{sizeOf(props.signal.bytes)}</dd>
				<dt>agent</dt>
				<dd>{props.signal.agent}</dd>
			</dl>
			<h3>
				took <b>{spanOf(props.signal.latency)}</b>
			</h3>
			<ol aria-label="Where the time went">
				{phases().map((phase) => (
					<li
						key={phase.name}
						style={{
							"--from": phase.from / props.signal.latency,
							"--share": phase.ms / props.signal.latency,
						}}
					>
						<span>{phase.name}</span>
						<i />
						<small>{spanOf(phase.ms)}</small>
					</li>
				))}
			</ol>
		</signal-detail>
	)
}
