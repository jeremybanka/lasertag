import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { ListPicker } from "../src/ListPicker.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { StartTile } from "../src/StartTile.tsx"
import { TextBox } from "../src/TextBox.tsx"
import { ToggleSwitch } from "../src/ToggleSwitch.tsx"
import { FACES } from "../stories/pictures.ts"
import { madeTileAtom, TILE_THINGS } from "./plate-state.ts"
import css from "./TileTry.module.css"

/** A tile, and all that can be chosen about it. */
export function TileTry(): SpaElement {
	const getTile = useGetter(madeTileAtom)
	const setTile = useSetter(madeTileAtom)
	const isOn = (thing: (typeof TILE_THINGS)[number]) =>
		getTile().thing === thing
	return (
		<tile-try class={css.class}>
			<try-tile>
				<StartTile
					title={getTile().name}
					size={getTile().isWide ? `wide` : `medium`}
					count={getTile().isCounted ? 3 : 0}
					sign={isOn(`sigil`) ? getTile().name : undefined}
					image={isOn(`photograph`) ? FACES[`Ana Ferreira`] : undefined}
				>
					{isOn(`icon`) ? <MetroIcon name="mail" /> : null}
					{isOn(`number`) ? `23` : null}
				</StartTile>
			</try-tile>
			<try-choices>
				<TextBox
					header="Its name"
					defaultValue={getTile().name}
					onInput={(name) => {
						setTile((tile) => ({ ...tile, name }))
					}}
				/>
				<ListPicker
					header="On it"
					items={[...TILE_THINGS]}
					onChange={(_, at) => {
						setTile((tile) => ({ ...tile, thing: TILE_THINGS[at]! }))
					}}
				/>
				<try-switches>
					<ToggleSwitch
						header="Wide"
						checked={getTile().isWide}
						onChange={(isWide) => {
							setTile((tile) => ({ ...tile, isWide }))
						}}
					/>
					<ToggleSwitch
						header="Counted"
						checked={getTile().isCounted}
						onChange={(isCounted) => {
							setTile((tile) => ({ ...tile, isCounted }))
						}}
					/>
				</try-switches>
			</try-choices>
		</tile-try>
	)
}
