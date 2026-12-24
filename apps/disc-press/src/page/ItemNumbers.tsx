import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import {
	FormChoice,
	FormColumn,
	FormField,
	FormNumber,
	FormPair,
	FormPicker,
	FormRow,
} from "overlake/desk"

import { around } from "../model/boxes.ts"
import type { Box, Disc, Goal, Item, Tone } from "../model/disc.ts"
import {
	goalName,
	MENU_HEIGHT,
	menuWidth,
	wordsName,
	toOneLine,
	toLines,
} from "../model/disc.ts"
import { boxOf, changeItems, fitItem } from "../model/tree.ts"
import {
	discSelector,
	editItem,
	editItems,
	heldItemsSelector,
	letGo,
} from "./disc-state.ts"
import css from "./ItemNumbers.module.css"

const TONES: readonly Tone[] = [`light`, `dark`, `accent`]

/** Everywhere that a button can lead, each by a name of its own. */
function goalsOf(disc: Disc): [name: string, goal: Goal | undefined][] {
	const goals: [string, Goal | undefined][] = [[`nowhere`, undefined]]
	for (const { id, name } of disc.menus) goals.push([name, { menu: id }])
	for (const track of disc.tracks)
		for (const chapter of track.chapters.keys()) {
			const goal = { track: track.id, chapter }
			goals.push([goalName(disc, goal), goal])
		}
	const seen = new Map<string, number>()
	return goals.map(([name, goal]) => {
		const times = (seen.get(name) ?? 0) + 1
		seen.set(name, times)
		return [times === 1 ? name : `${name} (${times})`, goal]
	})
}

/** What is in hand on the menu, in figures. The canvas has handles for most. */
export function ItemNumbers(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getHeld = useGetter(heldItemsSelector) as () => Item[]
	const only = (): Item | undefined =>
		getHeld().length === 1 ? getHeld()[0] : undefined
	const box = (): Box => around(getHeld().map(boxOf))
	const wide = (): number => menuWidth(getDisc() ?? { shape: `wide` })
	const words = () => {
		const item = only()
		return item?.kind === `words` ? item : undefined
	}
	const block = () => {
		const item = only()
		return item?.kind === `block` ? item : undefined
	}
	/** Put what is in hand at a place or a size, all of it together. */
	const fit = (deed: string, change: Partial<Box>): void => {
		const was = getHeld()
		const from = box()
		const to = { ...from, ...change }
		const ids = was.map(({ id }) => id)
		const name = only()?.name ?? `${was.length} things`
		// A box by itself is only the box. A group is all that is in it.
		const alone = only() !== undefined && only()!.kind !== `group`
		editItems(
			`${deed} ${name}`,
			`figures/${ids.join()}/${Object.keys(change).join()}`,
			(items) =>
				changeItems(items, ids, (item) =>
					alone ? ({ ...item, box: to } as Item) : fitItem(item, from, to),
				),
		)
	}
	const goals = () => goalsOf(getDisc()!)
	const goalNow = (): string =>
		goals().find(
			([, goal]) => JSON.stringify(goal) === JSON.stringify(only()?.goal),
		)?.[0] ?? goalName(getDisc()!, only()?.goal)
	return (
		<item-numbers class={css.class}>
			<FormColumn>
				{words() === undefined ? null : (
					<>
						<FormRow label="says">
							<FormField
								name="words"
								label="What it says"
								value={toOneLine(words()?.words ?? ``)}
								onChange={(line) => {
									const text = toLines(line)
									editItem(words()!, `wrote`, {
										words: text,
										name: wordsName(text),
									})
								}}
							/>
						</FormRow>
						<FormRow label="type">
							<FormPair>
								<FormNumber
									label="Size of the type"
									min={14}
									max={300}
									value={words()?.size ?? 0}
									onChange={(size) => {
										editItem(words()!, `set`, { size })
									}}
									onSettle={letGo}
								/>
							</FormPair>
						</FormRow>
						<FormRow label="weight">
							<FormChoice
								label="Weight of the type"
								options={[`light`, `regular`, `bold`]}
								value={words()?.weight ?? `regular`}
								onChange={(weight) => {
									editItem(words()!, `set`, { weight })
									letGo()
								}}
							/>
						</FormRow>
						<FormRow label="set">
							<FormChoice
								label="Where the words are set"
								options={[`left`, `center`, `right`]}
								value={words()?.align ?? `left`}
								onChange={(align) => {
									editItem(words()!, `set`, { align })
									letGo()
								}}
							/>
						</FormRow>
					</>
				)}
				{only()?.kind === `group` ? (
					<FormRow label="name">
						<FormField
							name="group-name"
							label="What the group is called"
							value={only()?.name ?? ``}
							onChange={(name) => {
								editItem(only()!, `named`, { name })
							}}
						/>
					</FormRow>
				) : null}
				{words() === undefined && block() === undefined ? null : (
					<FormRow label="color">
						<FormChoice
							label="Color"
							options={TONES}
							value={(words() ?? block())?.tone ?? `light`}
							onChange={(tone) => {
								editItem((words() ?? block())!, `colored`, { tone })
								letGo()
							}}
						/>
					</FormRow>
				)}
				{block() === undefined ? null : (
					<FormRow label="cover">
						<FormNumber
							label="How much it hides of what is under it"
							unit="%"
							min={5}
							max={100}
							value={block()?.cover ?? 100}
							onChange={(cover) => {
								editItem(block()!, `faded`, { cover })
							}}
							onSettle={letGo}
						/>
					</FormRow>
				)}
				<FormRow label="place">
					<FormPair>
						<FormNumber
							label="Across"
							mark="x"
							min={0}
							max={Math.max(0, wide() - box().width)}
							value={Math.round(box().x)}
							onChange={(x) => fit(`moved`, { x })}
							onSettle={letGo}
						/>
						<FormNumber
							label="Down"
							mark="y"
							min={0}
							max={Math.max(0, MENU_HEIGHT - box().height)}
							value={Math.round(box().y)}
							onChange={(y) => fit(`moved`, { y })}
							onSettle={letGo}
						/>
					</FormPair>
				</FormRow>
				<FormRow label="size">
					<FormPair>
						<FormNumber
							label="Width"
							mark="w"
							min={16}
							max={wide() - box().x}
							value={Math.round(box().width)}
							onChange={(width) => fit(`sized`, { width })}
							onSettle={letGo}
						/>
						<FormNumber
							label="Height"
							mark="h"
							min={16}
							max={MENU_HEIGHT - box().y}
							value={Math.round(box().height)}
							onChange={(height) => fit(`sized`, { height })}
							onSettle={letGo}
						/>
					</FormPair>
				</FormRow>
				{only() === undefined ? null : (
					<FormRow label="leads to">
						<FormPicker
							name="goal"
							label="Where it leads"
							items={goals().map(([name]) => name)}
							value={goalNow()}
							onChange={(name) => {
								const goal = goals().find(([each]) => each === name)?.[1]
								editItem(only()!, `led`, { goal })
								letGo()
							}}
						/>
					</FormRow>
				)}
			</FormColumn>
		</item-numbers>
	)
}
