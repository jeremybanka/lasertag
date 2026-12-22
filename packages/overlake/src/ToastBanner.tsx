import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCommit, useGetter, useSetter } from "@atom.io/spa"

import { MetroIcon } from "./MetroIcon.tsx"
import { NoiseGrain } from "./NoiseGrain.tsx"
import { SkyWindow } from "./SkyWindow.tsx"
import { dismissToast, toastAtom } from "./state/toast.ts"
import css from "./ToastBanner.module.css"

/**
 * The place toasts appear: a band across the top of the screen, a window
 * onto the sky as a tile is, with the sender's glyph, a bold title and a line
 * of text. Mount one per page, then raise a toast from anywhere with `setState(toastAtom, raiseToast(title, text))`.
 *
 * A toast leaves by itself after `duration` milliseconds (ten seconds unless
 * you say otherwise), or at once when pressed.
 */
export function ToastBanner(
	props: ForwardableProps<{ duration?: number }>,
): SpaElement {
	const getToast = useGetter(toastAtom)
	const setToast = useSetter(toastAtom)
	onCommit(
		() => (getToast().open ? getToast().serial : 0),
		(serial) => {
			if (serial === 0) return
			const timer = setTimeout(() => {
				setToast(dismissToast)
			}, props.duration ?? 10_000)
			return () => {
				clearTimeout(timer)
			}
		},
	)
	return (
		<toast-banner
			class={css.class}
			role="status"
			data-open={getToast().open ? `` : undefined}
		>
			<button
				type="button"
				data-content=""
				tabIndex={getToast().open ? 0 : -1}
				onClick={() => {
					setToast(dismissToast)
				}}
			>
				<SkyWindow depth="tile" />
				<NoiseGrain scoped blend="tile" />
				{getToast().icon === null ? null : (
					<toast-icon>
						{/* The fallback only satisfies the type; null is handled above. */}
						<MetroIcon name={getToast().icon ?? `mail`} />
					</toast-icon>
				)}
				<strong>{getToast().title}</strong>
				<span>{getToast().message}</span>
			</button>
		</toast-banner>
	)
}
