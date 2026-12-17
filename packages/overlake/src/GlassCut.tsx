import type { SpaElement } from "@atom.io/spa"

import css from "./GlassCut.module.css"

/** What fills a shape: ink on a page, or one of three finishes on glass. */
export type CutLook = `ink` | `polished` | `frosted` | `ground`

/**
 * Fills the shape its parent sets as `--sigil-cut` with a look. It is the
 * part `SigilMark` and `CrossMarks` share, and is not exported.
 */
export function GlassCut(props: {
	look?: CutLook | undefined
	strength?: number | undefined
}): SpaElement {
	return (
		<glass-cut
			class={css.class}
			data-look={props.look ?? `ink`}
			style={{ "--sigil-strength": props.strength ?? 1 }}
		/>
	)
}
