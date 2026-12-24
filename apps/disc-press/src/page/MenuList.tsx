import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import type { Disc, Menu } from "../model/disc.ts"
import { counted } from "../model/disc.ts"
import {
	buttonCount,
	discSelector,
	menuInHandSelector,
	showMenu,
} from "./disc-state.ts"
import type { Line } from "./LineList.tsx"
import { LineList } from "./LineList.tsx"
import { MenuPicture } from "./MenuPicture.tsx"
import css from "./MenuList.module.css"

/** Every menu of the disc, small. The first is the one a player opens at. */
export function MenuList(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getMenu = useGetter(menuInHandSelector) as () => Menu | undefined
	const lines = (): Line[] =>
		(getDisc()?.menus ?? []).map((menu, at) => ({
			id: menu.id,
			words: menu.name,
			under: `${at === 0 ? `opens here, ` : ``}${counted(buttonCount(menu), `button`)}`,
			picture: <MenuPicture disc={getDisc()!} menu={menu} detail={240} />,
			current: menu.id === getMenu()?.id,
			onPress: () => showMenu(menu.id),
		}))
	return (
		<menu-list class={css.class}>
			<LineList label="Menus" lines={lines()} />
		</menu-list>
	)
}
