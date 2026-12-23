import type { SpaElement } from "@atom.io/spa"
import type { RecordFact } from "overlake/desk"
import { RecordSheet } from "overlake/desk"

import type { Signal } from "./data.ts"
import { clockOf, levelOf, reasonOf, sizeOf, spanOf } from "./data.ts"
import { SignalWaterfall } from "./SignalWaterfall.tsx"
import { signalViews } from "./state.ts"

const LEVEL_COLOR = {
	info: `var(--fg-color)`,
	warn: `var(--color-warning)`,
	error: `var(--color-error)`,
}

/**
 * One request, opened beside the log: everything it said, and where its time
 * went. A value that the log can be narrowed by is a word to press, and
 * pressing it narrows the log to requests like this one.
 */
export function SignalSheet(props: { signal: Signal }): SpaElement {
	const only = (
		name: `host` | `method` | `region`,
		value: string,
	): RecordFact => [
		name,
		value,
		{ title: `only ${value}`, run: () => signalViews.set(name, value) },
	]
	return (
		<RecordSheet
			lead={
				<>
					<b style={{ color: LEVEL_COLOR[levelOf(props.signal)] }}>
						{props.signal.status}
					</b>
					{` `}
					{reasonOf(props.signal.status)}
				</>
			}
			facts={[
				[`when`, `${clockOf(props.signal.at)} utc`],
				only(`method`, props.signal.method.toLowerCase()),
				only(`host`, props.signal.host),
				[`path`, props.signal.path],
				only(`region`, props.signal.region),
				[`sent`, sizeOf(props.signal.bytes)],
				[`agent`, props.signal.agent],
			]}
			parts={[
				{
					heading: `took ${spanOf(props.signal.latency)}`,
					body: <SignalWaterfall signal={props.signal} />,
				},
			]}
		/>
	)
}
