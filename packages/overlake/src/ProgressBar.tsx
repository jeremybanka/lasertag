import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./ProgressBar.module.css"

/**
 * Progress. With a `value` it is a thin accent line growing across its track.
 * Without one it is indeterminate: five dots that cross the page, bunching in
 * the middle. This is the library's spinner. Where what is
 * coming has a place on the page, `LoadingText` holds it instead.
 *
 * `captioned` writes the label over the bar, and how far along it is at the
 * bar's end. `stopped` says the work is not going on: `paused` greys the
 * line where it stands, `failed` turns it the error color, and either is
 * named in the caption.
 */
export function ProgressBar(
	props: ForwardableProps<{
		label: string
		value?: number
		max?: number
		captioned?: boolean
		stopped?: `paused` | `failed`
	}>,
): SpaElement {
	const share = (): string =>
		`${Math.round(((props.value ?? 0) / (props.max ?? 100)) * 100)}%`
	return (
		<progress-bar class={css.class} data-stopped={props.stopped}>
			{props.captioned ? (
				<bar-caption aria-hidden="true">
					<span>{props.label}</span>
					{props.stopped === undefined ? null : <em>{props.stopped}</em>}
					{props.value === undefined ? null : <b>{share()}</b>}
				</bar-caption>
			) : null}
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
