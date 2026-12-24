import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import type { Fault } from "../model/checks.ts"
import { faultsSelector, hold, showMenu, showTrack } from "./disc-state.ts"
import { LineList } from "./LineList.tsx"
import { deskViews } from "./views.ts"
import css from "./FaultList.module.css"

/** What is wrong with the disc. A press goes to it. */
export function FaultList(): SpaElement {
	const getFaults = useGetter(faultsSelector) as () => Fault[]
	const goTo = ({ item, menu, track }: Fault): void => {
		if (menu !== undefined) {
			deskViews.show(`menus`)
			showMenu(menu)
			if (item !== undefined) hold([item])
		} else if (track !== undefined) {
			deskViews.show(`tracks`)
			showTrack({ id: track, from: 0 })
		}
	}
	return (
		<fault-list class={css.class}>
			<LineList
				label="To fix"
				empty="ready to press"
				lines={getFaults().map((fault, at) => ({
					id: `${at}`,
					words: fault.say,
					tone: fault.kind,
					onPress:
						fault.menu === undefined && fault.track === undefined
							? undefined
							: () => goTo(fault),
				}))}
			/>
		</fault-list>
	)
}
