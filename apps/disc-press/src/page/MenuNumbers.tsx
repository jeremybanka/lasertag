import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { setState } from "atom.io"
import {
	FormChoice,
	FormColumn,
	FormField,
	FormRow,
	FormSwitch,
} from "overlake/desk"

import type { Disc, Menu } from "../model/disc.ts"
import { ColorLine } from "./ColorLine.tsx"
import {
	discSelector,
	edit,
	GRID_STEPS,
	gridAtom,
	menuInHandSelector,
} from "./disc-state.ts"
import css from "./MenuNumbers.module.css"

/** With nothing in hand: the menu itself, the disc's look, and the grid. */
export function MenuNumbers(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getMenu = useGetter(menuInHandSelector) as () => Menu | undefined
	const getGrid = useGetter(gridAtom)
	const highlight = (change: Partial<Disc[`highlight`]>): void => {
		edit(`changed the highlight`, undefined, (disc) => ({
			...disc,
			highlight: { ...disc.highlight, ...change },
		}))
	}
	return (
		<menu-numbers class={css.class}>
			<FormColumn>
				<FormRow label="menu">
					<FormField
						name="menu-name"
						label="What the menu is called"
						value={getMenu()?.name ?? ``}
						onChange={(name) => {
							const id = getMenu()?.id
							edit(`named a menu`, `name/${id}`, (disc) => ({
								...disc,
								menus: disc.menus.map((menu) =>
									menu.id === id ? { ...menu, name } : menu,
								),
							}))
						}}
					/>
				</FormRow>
				<FormRow label="grid">
					<FormSwitch
						name="grid"
						label="Snap to the grid"
						value={getGrid().on}
						onChange={(on) => {
							setState(gridAtom, (now) => ({ ...now, on }))
						}}
					/>
				</FormRow>
				<FormRow label="step">
					<FormChoice
						label="How far apart the grid's lines are"
						options={GRID_STEPS}
						value={String(getGrid().step) as (typeof GRID_STEPS)[number]}
						onChange={(step) => {
							setState(gridAtom, (now) => ({ ...now, step: Number(step) }))
						}}
					/>
				</FormRow>
				<FormRow label="edges">
					<FormSwitch
						name="edges"
						label="Mark what an old television may not show"
						value={getGrid().edges}
						onChange={(edges) => {
							setState(gridAtom, (now) => ({ ...now, edges }))
						}}
					/>
				</FormRow>
				<FormRow label="lit by">
					<FormChoice
						label="How the button that the remote is on is shown"
						options={[`bar`, `frame`, `wash`]}
						value={getDisc()?.highlight.look ?? `bar`}
						onChange={(look) => highlight({ look })}
					/>
				</FormRow>
				<FormRow label="accent">
					<ColorLine
						label="The disc's color"
						value={getDisc()?.highlight.color ?? ``}
						onChange={(color) => highlight({ color })}
					/>
				</FormRow>
			</FormColumn>
		</menu-numbers>
	)
}
