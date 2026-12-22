import type { SpaElement } from "@atom.io/spa"

import { SignalBoard } from "./SignalBoard.tsx"
import { SignalErrors } from "./SignalErrors.tsx"
import css from "./SignalLog.module.css"
import { SignalMap } from "./SignalMap.tsx"
import { SignalPage } from "./SignalPage.tsx"

/**
 * The log's column: the board to watch, across the top, and under it the page
 * to read, the map of the whole log beside that, and the errors past the map.
 */
export function SignalLog(): SpaElement {
	return (
		<signal-log
			class={css.class}
			// The keys are the frame's: a press of an error, or of what is new, must
			// not carry them off to a button.
			onMouseDown={(event) => {
				event.preventDefault()
				event.currentTarget
					.closest<HTMLElement>(`template-frame`)
					?.focus({ preventScroll: true })
			}}
		>
			<log-parts>
				<SignalBoard />
				<SignalPage />
				<SignalMap />
				<SignalErrors />
			</log-parts>
		</signal-log>
	)
}
