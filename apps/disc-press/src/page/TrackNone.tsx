import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { LoadingMark } from "overlake"

import type { Disc } from "../model/disc.ts"
import { MENU_HEIGHT, menuWidth } from "../model/disc.ts"
import { discSelector } from "./disc-state.ts"
import css from "./TrackNone.module.css"

/** Where the picture will be, while the disc has no track to show. */
export function TrackNone(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	return (
		<track-none
			class={css.class}
			style={{
				"aspect-ratio": `${menuWidth(getDisc() ?? { shape: `wide` })} / ${MENU_HEIGHT}`,
			}}
		>
			<LoadingMark label="loading the disc" loading={getDisc() === undefined} />
			{getDisc() === undefined ? null : <p>add footage, or drop a file here</p>}
		</track-none>
	)
}
