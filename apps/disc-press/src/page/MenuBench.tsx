import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import type { Disc } from "../model/disc.ts"
import { MENU_HEIGHT, menuWidth } from "../model/disc.ts"
import { discSelector } from "./disc-state.ts"
import { FaultList } from "./FaultList.tsx"
import { FootageReel } from "./FootageReel.tsx"
import { LayerList } from "./LayerList.tsx"
import css from "./MenuBench.module.css"
import { MenuCanvas } from "./MenuCanvas.tsx"
import { MenuHand } from "./MenuHand.tsx"
import { MenuList } from "./MenuList.tsx"
import { WorkBench } from "./WorkBench.tsx"

/** The menus: one on the canvas, and all that goes into it. */
export function MenuBench(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	return (
		<menu-bench class={css.class}>
			<WorkBench
				id="menus"
				shape={menuWidth(getDisc() ?? { shape: `wide` }) / MENU_HEIGHT}
				stage={<MenuCanvas />}
				parts={[
					{
						id: `footage`,
						name: `footage`,
						at: `under`,
						view: <FootageReel />,
					},
					{ id: `hand`, name: `in hand`, at: `right`, view: <MenuHand /> },
					{ id: `menus`, name: `menus`, at: `left`, view: <MenuList /> },
					{ id: `layers`, name: `layers`, at: `left`, view: <LayerList /> },
					{ id: `faults`, name: `to fix`, at: `right`, view: <FaultList /> },
				]}
			/>
		</menu-bench>
	)
}
