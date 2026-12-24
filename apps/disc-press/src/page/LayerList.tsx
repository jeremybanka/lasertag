import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { setState } from "atom.io"

import type { Disc, Item, Menu } from "../model/disc.ts"
import { goalName, isGroup } from "../model/disc.ts"
import { pathTo } from "../model/tree.ts"
import {
	discSelector,
	enterHeld,
	heldAtom,
	hold,
	menuInHandSelector,
	scopeAtom,
} from "./disc-state.ts"
import type { Line } from "./LineList.tsx"
import { LineList } from "./LineList.tsx"
import css from "./LayerList.module.css"

/** What is on the menu, from the front to the back, groups and all. */
export function LayerList(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getMenu = useGetter(menuInHandSelector) as () => Menu | undefined
	const getHeld = useGetter(heldAtom)
	const take = (item: Item, event: MouseEvent): void => {
		const items = getMenu()?.items ?? []
		const scope = pathTo(items, item.id).at(-1)
		const held = getHeld()
		// Only things that are side by side can be held together.
		const beside = held.every((id) => pathTo(items, id).at(-1) === scope)
		setState(scopeAtom, scope)
		if ((event.shiftKey || event.ctrlKey || event.metaKey) && beside)
			hold(
				held.includes(item.id)
					? held.filter((id) => id !== item.id)
					: [...held, item.id],
			)
		else hold([item.id])
	}
	const lines = (items: readonly Item[], depth = 0): Line[] =>
		items.toReversed().flatMap((item) => [
			{
				id: item.id,
				lead:
					item.kind === `footage` && item.to !== undefined ? `clip` : item.kind,
				words: item.name,
				tail:
					item.goal === undefined
						? undefined
						: `to ${goalName(getDisc()!, item.goal).split(`, `).at(-1)}`,
				depth,
				current: getHeld().includes(item.id),
				onPress: (event) => take(item, event),
				onSecond: enterHeld,
			},
			...(isGroup(item) ? lines(item.items, depth + 1) : []),
		])
	return (
		<layer-list class={css.class}>
			<LineList
				label="Layers"
				lines={lines(getMenu()?.items ?? [])}
				empty="nothing is on it yet"
			/>
		</layer-list>
	)
}
