import type { SpaElement } from "@atom.io/spa"
import { Root } from "@atom.io/spa"
import { Silo } from "atom.io"

import { ContextMenu } from "../src/ContextMenu.tsx"
import type { DeskStore } from "../src/desk/desk-store.ts"
import { desk } from "../src/desk/desk.ts"
import { deskList, remove } from "../src/desk/desk-list.ts"
import { DeskFold } from "../src/desk/DeskFold.tsx"
import { DeskWorld } from "../src/desk/DeskWorld.tsx"
import { FormDate } from "../src/desk/FormDate.tsx"
import { FormNumber } from "../src/desk/FormNumber.tsx"
import { FormPicker } from "../src/desk/FormPicker.tsx"
import { LongList } from "../src/LongList.tsx"
import { overlakeStates } from "../src/state/all.ts"
import { deskStates } from "../src/state/desk.ts"
import { TextBox } from "../src/TextBox.tsx"

/** An application's own store, with all that overlake keeps installed in it. */
const silo = new Silo({
	name: `own`,
	lifespan: `ephemeral`,
	isProduction: false,
})
silo.install([...overlakeStates, ...deskStates])

function platforms(store: DeskStore) {
	const platformsAtom = store.atom<{ id: string }[]>({
		key: `platforms`,
		default: [`one`, `two`, `three`].map((id) => ({ id })),
	})
	const all = deskList({
		rows: platformsAtom,
		line: ({ id }) => ({ primary: `platform ${id}` }),
		commands: [remove(platformsAtom)],
	})
	return desk({
		key: `platforms`,
		store,
		places: [
			{ name: `platforms`, columns: [{ views: { all } }] },
			{ name: `yard`, columns: [] },
		],
	})
}
const own = platforms(silo)

/** A desk in an application's own store. */
export function OwnDesk(): SpaElement {
	return (
		<Root store={silo.store}>
			<DeskWorld of={own} />
		</Root>
	)
}

/** Controls that keep something to themselves, in an application's own store. */
export function OwnControls(): SpaElement {
	const nothing = (): void => {}
	return (
		<Root store={silo.store}>
			<TextBox header="Name" maxLength={20} />
			<ContextMenu trigger="press" items={[{ label: `open` }]}>
				<p>a train</p>
			</ContextMenu>
			<FormDate label="day" value="2026-12-04" onChange={nothing} />
			<FormNumber label="seats" value={2} onChange={nothing} />
			<FormPicker
				label="stop"
				items={[`Kyoto`, `Oslo`]}
				value="Oslo"
				onChange={nothing}
			/>
			<DeskFold header="more">
				<p>more of it</p>
			</DeskFold>
			<LongList
				groups={[
					{ label: `a`, rows: [() => `Ana`] },
					{ label: `b`, rows: [() => `Ben`] },
				]}
			/>
		</Root>
	)
}
