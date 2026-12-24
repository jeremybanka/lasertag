import type { SpaElement } from "@atom.io/spa"

import css from "./SwitchMark.module.css"

/**
 * What a switch looks like: four corners around the cross the loaders have.
 * On, it is turned onto its corner, the corners have joined, and the cross
 * has filled out. The control it is in says whether it is on, with
 * `--switch-on`, 0 or 1, and how large it is, with `--switch-size`. While it
 * is pressed, `switchPress` marks it as held.
 */
export function SwitchMark(): SpaElement {
	return (
		<switch-mark class={css.class}>
			<mark-turn>
				<mark-pane>
					<mark-sky data-opens="" />
				</mark-pane>
				<svg viewBox="0 0 48 48" aria-hidden="true">
					<path d="M24 9H39V39H9V9Z" />
				</svg>
				<mark-block />
			</mark-turn>
		</switch-mark>
	)
}
