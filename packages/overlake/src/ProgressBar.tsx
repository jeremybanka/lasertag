import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import { CrossTrack } from "./CrossTrack.tsx"
import css from "./ProgressBar.module.css"

/**
 * Progress. With a `value` it is a thin accent line growing across its track.
 * Without one it is for a wait of unknown length: five crosses, evenly spread,
 * that turn over from the middle out. `idle` leaves them there, upright and
 * grey, for when nothing is loading. In a line of text use `LoadingMark`, and
 * along the top of a page `LoadingBand`. Where what is coming has a place on
 * the page, `LoadingText` holds it instead.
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
		idle?: boolean
		captioned?: boolean
		stopped?: `paused` | `failed`
	}>,
): SpaElement {
	const share = (): string =>
		`${Math.round(((props.value ?? 0) / (props.max ?? 100)) * 100)}%`
	/** What has stopped is not going on either. */
	const isIdle = (): boolean =>
		props.idle === true || props.stopped !== undefined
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
				<bar-crosses
					role="progressbar"
					aria-label={props.label}
					aria-hidden={isIdle() ? `true` : undefined}
				>
					<CrossTrack idle={isIdle()} />
				</bar-crosses>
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
