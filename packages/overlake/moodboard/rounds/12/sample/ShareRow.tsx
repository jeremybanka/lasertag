import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { InkLoader } from "./InkLoader.tsx"
import css from "./ShareRow.module.css"
import { shareAtom } from "./told.ts"

/** Something on its way, how far along it is, and the bar that says so. */
export function ShareRow(props: { header: string; speed: number }): SpaElement {
	const getShare = useGetter(shareAtom)
	const setShare = useSetter(shareAtom)
	return (
		<share-row class={css.class}>
			<span>{props.header}</span>
			<b>{getShare()}%</b>
			<div>
				<InkLoader
					look="share"
					speed={props.speed}
					onShare={(share) => {
						setShare(Math.round(share * 100))
					}}
				/>
			</div>
		</share-row>
	)
}
