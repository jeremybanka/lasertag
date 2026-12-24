import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { heldItemsSelector } from "./disc-state.ts"
import { ItemNumbers } from "./ItemNumbers.tsx"
import { MenuNumbers } from "./MenuNumbers.tsx"
import css from "./MenuHand.module.css"

/** What is in hand, in figures, or the menu itself while nothing is. */
export function MenuHand(): SpaElement {
	const getHeld = useGetter(heldItemsSelector)
	return (
		<menu-hand class={css.class}>
			{getHeld().length === 0 ? <MenuNumbers /> : <ItemNumbers />}
		</menu-hand>
	)
}
