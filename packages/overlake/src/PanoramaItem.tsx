import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./PanoramaItem.module.css"

/**
 * One section of a `PanoramaView`. It is 48 reference pixels narrower than
 * the window, which is what lets the next section peek in from the right.
 */
export function PanoramaItem(
	props: ForwardableProps<{
		header: string
		children?: Children
	}>,
): SpaElement {
	return (
		<panorama-item class={css.class}>
			<header>
				<h2>{props.header}</h2>
			</header>
			<main>{props.children}</main>
		</panorama-item>
	)
}
