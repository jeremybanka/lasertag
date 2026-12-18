import type { SpaElement } from "@atom.io/spa"

import { NoiseGrain } from "./NoiseGrain.tsx"
import css from "./PageGround.module.css"

/**
 * The page's own grain. Experimental.
 *
 * Tiles, bars and pickers carry their grain with them, but the page is the
 * application's, so its grain has to be asked for: put one `PageGround`
 * first in a page. It lies behind everything else there, in the page color,
 * and fills the window, or the nearest element that contains fixed children.
 * It stays put while the page scrolls over it.
 *
 * `data-grain="off"` on an element around it takes it away with the rest of
 * the grain. It is not for a page with the sky painted behind it, which it
 * would cover.
 */
export function PageGround(): SpaElement {
	return (
		<page-ground class={css.class} aria-hidden="true">
			<NoiseGrain />
		</page-ground>
	)
}
