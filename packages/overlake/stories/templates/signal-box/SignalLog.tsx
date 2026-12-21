import type { SpaElement } from "@atom.io/spa"

import { SignalHistogram } from "./SignalHistogram.tsx"
import { SignalList } from "./SignalList.tsx"
import css from "./SignalLog.module.css"

/** The log's column: the half hour in a picture, and the requests under it. */
export function SignalLog(): SpaElement {
	return (
		<signal-log class={css.class}>
			<SignalHistogram />
			<SignalList />
		</signal-log>
	)
}
