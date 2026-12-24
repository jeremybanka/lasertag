import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./LoadingText.module.css"

/**
 * Text that may not be here yet. Hand it a value and whether that is still
 * `loading`, as `useLoadable` with a fallback has them:
 *
 * ```tsx
 * const total = useLoadable(totalAtom, 0)
 * <LoadingText loading={total().loading}>{total().value.toFixed(1)}</LoadingText>
 * ```
 *
 * The fallback is made up, and of the right type, so it is drawn like any
 * other value and holds the place of the one to come. While it is `loading`
 * it is faint. With `look="bars"` it is a gently pulsing bar for each line
 * of it, which suits words, since a made-up name could be read as a real one.
 *
 * It is not read aloud until it is real, and cannot be selected. `stopped` says that
 * nothing is on its way, and the bars are still.
 */
export function LoadingText(
	props: ForwardableProps<{
		loading: boolean
		look?: `bars` | `faint`
		stopped?: boolean
		children?: Children
	}>,
): SpaElement {
	return (
		<loading-text
			class={css.class}
			aria-hidden={props.loading ? `true` : undefined}
			data-loading={props.loading ? (props.look ?? `faint`) : undefined}
			data-stopped={props.stopped ? `` : undefined}
		>
			<span>{props.children}</span>
		</loading-text>
	)
}
