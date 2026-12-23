import type { SpaElement } from "@atom.io/spa"

import type { Phases, Signal } from "./data.ts"
import { spanOf } from "./data.ts"
import css from "./SignalWaterfall.module.css"

const PHASE_NAMES: [keyof Phases, string][] = [
	[`dns`, `look up`],
	[`connect`, `connect`],
	[`tls`, `secure`],
	[`wait`, `wait`],
	[`receive`, `receive`],
]

/**
 * Where a request's time went, as a waterfall: each part of it a bar that
 * starts where the one before it ended, on one shared scale, so the part that
 * was slow is the long one.
 */
export function SignalWaterfall(props: { signal: Signal }): SpaElement {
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
		<signal-waterfall class={css.class}>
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
		</signal-waterfall>
	)
}
