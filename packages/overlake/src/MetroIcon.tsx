import type { SpaElement } from "@atom.io/spa"

import type { IconName } from "./icons.ts"
import { iconPath } from "./icons.ts"
import css from "./MetroIcon.module.css"

/** A monochrome line glyph. It takes its color and size from the text around it. */
export function MetroIcon(props: { name: IconName }): SpaElement {
	return (
		<metro-icon class={css.class} aria-hidden="true">
			<svg viewBox="0 0 26 26">
				<path d={iconPath(props.name)} />
			</svg>
		</metro-icon>
	)
}
