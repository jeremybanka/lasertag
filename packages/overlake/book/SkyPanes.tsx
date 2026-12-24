import type { SpaElement } from "@atom.io/spa"

import type { PaletteName } from "../src/palettes.ts"
import type { SkyDepth } from "../src/sky-windows.ts"
import { SkyWindow } from "../src/SkyWindow.tsx"
import css from "./SkyPanes.module.css"

/** One skylight: what is written on it, and what is behind and on its glass. */
export type SkyPane = {
	text?: string
	depth?: SkyDepth
	palette?: PaletteName
	/** Wiped clean of its grain. */
	clean?: boolean
}

/** Skylights side by side, with a strip of page between them. */
export function SkyPanes(props: {
	panes: readonly SkyPane[]
	/** Two by two, as small as a part of a figure. */
	square?: boolean
}): SpaElement {
	return (
		<sky-panes class={css.class} data-square={props.square ? `` : undefined}>
			{props.panes.map((pane, at) => (
				<sky-pane
					key={at}
					data-palette={pane.palette}
					data-grain={pane.clean ? `off` : undefined}
				>
					<SkyWindow depth={pane.depth ?? `tile`} />
					{pane.text}
				</sky-pane>
			))}
		</sky-panes>
	)
}
