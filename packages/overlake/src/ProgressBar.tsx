import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./ProgressBar.module.css"

/**
 * Progress. With a `value` it is a thin accent line growing across its track.
 * Without one it is indeterminate: five dots that cross the page, bunching in
 * the middle. This is the library's spinner and its loading skeleton.
 */
export function ProgressBar(
	props: ForwardableProps<{
		label: string
		value?: number
		max?: number
	}>,
): SpaElement {
	return (
		<progress-bar class={css.class}>
			{props.value === undefined ? (
				<dot-track role="progressbar" aria-label={props.label}>
					<progress-dot />
					<progress-dot />
					<progress-dot />
					<progress-dot />
					<progress-dot />
				</dot-track>
			) : (
				<progress
					aria-label={props.label}
					value={props.value}
					max={props.max ?? 100}
				/>
			)}
		</progress-bar>
	)
}
