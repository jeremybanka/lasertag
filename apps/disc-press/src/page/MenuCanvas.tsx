import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { CrossMarks } from "overlake"

import type { Edge, Guide, Rest } from "../model/boxes.ts"
import {
	around,
	levelsOf,
	meet,
	moveBox,
	scaleBox,
	sizeBox,
} from "../model/boxes.ts"
import type { Box, Disc, Item, Leaf, Menu, Words } from "../model/disc.ts"
import { MENU_HEIGHT, menuWidth, wordsName } from "../model/disc.ts"
import {
	boxOf,
	changeItems,
	findItem,
	fitItem,
	leavesOf,
	removeItems,
	takenAt,
} from "../model/tree.ts"
import { bringPart } from "./bench-state.ts"
import {
	discSelector,
	editItem,
	editItems,
	enterHeld,
	gridAtom,
	guidesAtom,
	heldAtom,
	heldItemsSelector,
	hold,
	lassoAtom,
	letGo,
	menuInHandSelector,
	reachSelector,
	scopeAtom,
	undo,
	writingAtom,
} from "./disc-state.ts"
import { graspRef } from "./grasp.ts"
import css from "./MenuCanvas.module.css"
import { MenuPicture } from "./MenuPicture.tsx"
import { fontOf, toneOf } from "./paint.ts"

const CORNERS: Edge[] = [`nw`, `ne`, `sw`, `se`]
const EDGES: Edge[] = [`n`, `e`, `s`, `w`, ...CORNERS]
/** How near, in the screen's pixels, before a thing is pulled level. */
const REACH = 6
const TYPE = { least: 14, most: 300 }

type Held = {
	cursor: string
	move: (dx: number, dy: number, event: PointerEvent | undefined) => Guide[]
}

/**
 * The menu as it is being made, worked on where it is.
 *
 * - Press a thing to take hold of it, and drag to move it. Shift takes more
 *   than one, and so does a box drawn from where there is nothing.
 * - What is in hand has a cross at each corner to size it by. All but blocks
 *   keep their shape from there, and Shift turns that about.
 * - A second press goes into a group, or writes words where they stand. A press
 *   outside the group leaves it.
 * - Everything lands on the grid while there is one. While there is not, a
 *   thing is pulled level with what it passes. Alt lets it by either way.
 */
export function MenuCanvas(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getMenu = useGetter(menuInHandSelector) as () => Menu | undefined
	const getReach = useGetter(reachSelector) as () => readonly Item[]
	const getHeld = useGetter(heldAtom)
	const getHeldItems = useGetter(heldItemsSelector) as () => Item[]
	const getScope = useGetter(scopeAtom)
	const setScope = useSetter(scopeAtom)
	const getGrid = useGetter(gridAtom)
	const getGuides = useGetter(guidesAtom)
	const setGuides = useSetter(guidesAtom)
	const getLasso = useGetter(lassoAtom)
	const setLasso = useSetter(lassoAtom)
	const getWriting = useGetter(writingAtom)
	const setWriting = useSetter(writingAtom)
	let held: Held | undefined
	/** What a press that does not move does, once it is let go of. */
	let pressed: (() => void) | undefined
	let last = { at: 0, id: `` }

	const room = (): { width: number; height: number } => ({
		width: menuWidth(getDisc() ?? { shape: `wide` }),
		height: MENU_HEIGHT,
	})
	const items = (): Item[] => getMenu()?.items ?? []
	/** A menu's units to each of the screen's pixels. */
	const scale = (): number => {
		const { width } = room()
		return width / (grasp.now()?.getBoundingClientRect().width || width)
	}
	const place = (box: Box): Record<string, string> => ({
		left: `${(box.x / room().width) * 100}%`,
		top: `${(box.y / MENU_HEIGHT) * 100}%`,
		width: `${(box.width / room().width) * 100}%`,
		height: `${(box.height / MENU_HEIGHT) * 100}%`,
	})
	const pointOf = (event: PointerEvent): { x: number; y: number } => {
		const box = grasp.now()?.getBoundingClientRect()
		return {
			x: (event.clientX - (box?.left ?? 0)) * scale(),
			y: (event.clientY - (box?.top ?? 0)) * scale(),
		}
	}
	const has = ({ height, width, x, y }: Box, at: { x: number; y: number }) =>
		at.x >= x && at.x <= x + width && at.y >= y && at.y <= y + height
	const leafAt = (at: { x: number; y: number }): Leaf | undefined =>
		leavesOf(items()).findLast((leaf) => has(leaf.box, at))
	const sizable = (item: Item | undefined): item is Leaf =>
		item !== undefined && item.kind !== `group`

	/** What steadies the hand: the grid, or what there is to be level with. */
	const restOf = (event: PointerEvent | undefined): Rest => {
		if (event?.altKey) return undefined
		const { on, step } = getGrid()
		if (on) return { grid: step }
		const ids = getHeld()
		const others = getReach().filter(({ id }) => !ids.includes(id))
		return {
			levels: levelsOf(room(), others.map(boxOf)),
			reach: REACH * scale(),
		}
	}
	const name = (held: readonly Item[]): string =>
		held.length === 1 ? held[0]!.name : `${held.length} things`
	/** Put what is in hand where a box says, from where it was. */
	const refit = (deed: string, was: readonly Item[], from: Box, to: Box) => {
		const ids = was.map(({ id }) => id)
		editItems(`${deed} ${name(was)}`, `${deed}/${ids.join()}`, (now) =>
			changeItems(now, ids, (item) =>
				fitItem(was.find(({ id }) => id === item.id) ?? item, from, to),
			),
		)
	}

	const holdMove = (): Held => {
		const was = getHeldItems()
		const from = around(was.map(boxOf))
		return {
			cursor: `move`,
			move: (dx, dy, event) => {
				const to = moveBox(from, dx, dy, room(), restOf(event))
				refit(`moved`, was, from, to.box)
				return to.guides
			},
		}
	}
	const holdSize = (edge: Edge): Held => {
		const was = getHeldItems()
		const from = around(was.map(boxOf))
		const [item] = was
		const cursor = `${edge}-resize`
		const alone = was.length === 1 && sizable(item) ? item : undefined
		/** A picture is all there at any size, and type is in its lines. */
		const shaped = alone === undefined || alone.kind !== `block`
		const words = was.flatMap((each) =>
			leavesOf([each]).filter((leaf): leaf is Words => leaf.kind === `words`),
		)
		const sizes = words.map(({ size }) => size)
		const limits = {
			least: sizes.length === 0 ? 0 : TYPE.least / Math.min(...sizes),
			most: sizes.length === 0 ? Infinity : TYPE.most / Math.max(...sizes),
		}
		const isCorner = edge.length === 2
		return {
			cursor,
			move: (dx, dy, event) => {
				const rest = restOf(event)
				// Shift does the other thing: it keeps a block's shape, and no other's.
				const keeps = shaped !== (event?.shiftKey === true)
				if (alone === undefined || (isCorner && keeps)) {
					const to = scaleBox(from, edge, dx, dy, room(), rest, limits)
					refit(`sized`, was, from, to.box)
					return []
				}
				const to = sizeBox(from, edge, dx, dy, room(), rest)
				editItems(`sized ${alone.name}`, `sized/${alone.id}`, (now) =>
					changeItems(
						now,
						[alone.id],
						(each) => ({ ...each, box: to.box }) as Item,
					),
				)
				return to.guides
			},
		}
	}
	const holdLasso = (start: { x: number; y: number }, more: boolean): Held => {
		const before = more ? getHeld() : []
		return {
			cursor: `crosshair`,
			move: (dx, dy) => {
				const box = around([
					{ ...start, width: 0, height: 0 },
					{ x: start.x + dx, y: start.y + dy, width: 0, height: 0 },
				])
				setLasso(box)
				const caught = getReach()
					.filter((item) => meet(boxOf(item), box))
					.map(({ id }) => id)
				hold([...new Set([...before, ...caught])])
				return []
			},
		}
	}

	const onPress = (event: PointerEvent): void => {
		held = undefined
		pressed = undefined
		if (!(event.target instanceof Element)) return
		if (event.target.closest(`textarea`)) return
		// What was being written is done with.
		if (getWriting() !== undefined) finishWriting()
		const edge = event.target.closest(`[data-edge]`)?.getAttribute(`data-edge`)
		if (edge) {
			held = holdSize(edge as Edge)
			return
		}
		const at = pointOf(event)
		const leaf = leafAt(at)
		const inside = has(around(getHeldItems().map(boxOf)), at)
		if (leaf === undefined) {
			// The gaps in a group are part of it.
			if (inside && getHeld().length > 0 && !event.shiftKey) {
				held = holdMove()
				return
			}
			pressed = () => {
				if (event.shiftKey) return
				hold([])
				setScope(undefined)
			}
			held = holdLasso(at, event.shiftKey)
			return
		}
		const taken = takenAt(items(), leaf.id, getScope())
		const again = getHeld().includes(taken.id)
		const second = event.timeStamp - last.at < 400 && last.id === taken.id
		last = { at: event.timeStamp, id: taken.id }
		if (taken.scope !== getScope()) setScope(taken.scope)
		if (event.shiftKey) {
			hold(
				again
					? getHeld().filter((id) => id !== taken.id)
					: [...getHeld(), taken.id],
			)
			if (again) return
		} else if (!again) hold([taken.id])
		held = holdMove()
		// A finger has no double press to speak of: a second one will do.
		const goes = second || (again && event.pointerType === `touch`)
		pressed = () => {
			if (event.shiftKey) return
			if (getHeld().length > 1) hold([taken.id])
			else if (goes) goInto(leaf)
		}
	}
	const goInto = (leaf: Leaf): void => {
		const [item] = getHeldItems()
		if (item?.kind === `footage`) bringPart(`menus`, `footage`)
		if (item?.kind !== `group`) {
			enterHeld()
			return
		}
		setScope(item.id)
		hold([takenAt(items(), leaf.id, item.id).id])
	}
	const drop = (): void => {
		letGo()
		setGuides([])
		setLasso(undefined)
		const canvas = grasp.now()
		if (canvas) canvas.style.cursor = ``
		held = undefined
	}
	const grasp = graspRef({
		onPress,
		holding: () => held !== undefined,
		onStart: () => {
			pressed = undefined
			const canvas = grasp.now()
			if (canvas && held) canvas.style.cursor = held.cursor
		},
		onMove: (dx, dy, event) => {
			if (held) setGuides(held.move(dx * scale(), dy * scale(), event))
		},
		onDrop: drop,
	})

	const writing = (): Words | undefined => {
		const item = findItem(items(), getWriting())
		return item?.kind === `words` ? item : undefined
	}
	const finishWriting = (): void => {
		const item = writing()
		setWriting(undefined)
		letGo()
		// Nothing was written, so nothing is there.
		if (item !== undefined && item.words.trim() === ``) {
			editItems(`removed words`, undefined, (now) =>
				removeItems(now, [item.id]),
			)
			hold([])
		}
	}
	let before = ``
	/** Come to the words as they appear, with all of them ready to replace. */
	const arrive = (field: HTMLTextAreaElement | null): void => {
		queueMicrotask(() => {
			if (!field?.isConnected || document.activeElement === field) return
			before = field.value
			field.focus()
			field.select()
		})
	}
	const wide = (): boolean =>
		getHeldItems().length === 1 && getHeldItems()[0]?.kind !== `group`
	const bounds = (): Box => around(getHeldItems().map(boxOf))

	return (
		<menu-canvas
			class={css.class}
			ref={grasp.ref}
			role="group"
			aria-label={`The menu ${getMenu()?.name ?? ``}`}
			data-drop="menu"
			onClick={() => {
				pressed?.()
				pressed = undefined
			}}
		>
			{getDisc() === undefined || getMenu() === undefined ? null : (
				<MenuPicture
					disc={getDisc()!}
					menu={getMenu()!}
					except={getWriting()}
					live
				/>
			)}
			{getGrid().on ? (
				<canvas-grid
					style={{
						"background-size": `${(getGrid().step / room().width) * 100}cqw ${(getGrid().step / room().width) * 100}cqw`,
					}}
				/>
			) : null}
			{getGrid().edges ? <canvas-edges /> : null}
			{findItem(items(), getScope()) === undefined ? null : (
				<canvas-shade>
					<canvas-scope style={place(boxOf(findItem(items(), getScope())!))} />
				</canvas-shade>
			)}
			{getReach().map((item) => (
				<button
					key={item.id}
					type="button"
					tabIndex={-1}
					data-content=""
					data-item={item.id}
					data-kind={item.kind}
					data-leads={item.goal === undefined ? undefined : ``}
					aria-label={item.name}
					aria-pressed={getHeld().includes(item.id)}
					style={place(boxOf(item))}
				/>
			))}
			{getHeldItems().length === 0 || writing() !== undefined ? null : (
				<canvas-hand
					style={place(bounds())}
					onMouseDown={(event) => {
						// The keys stay with what is in hand.
						event.preventDefault()
					}}
				>
					<hand-marks>
						<CrossMarks size={14} strength={1} />
					</hand-marks>
					{(wide() ? EDGES : CORNERS).map((edge) => (
						<hand-edge
							key={edge}
							data-edge={edge}
							style={{ cursor: `${edge}-resize` }}
						/>
					))}
				</canvas-hand>
			)}
			{writing() === undefined ? null : (
				<canvas-words
					style={{
						...place(writing()!.box),
						"--unit": `${100 / room().width}cqw`,
						font: fontOf(writing()!.weight, 1),
						"font-size": `calc(${writing()!.size} * var(--unit))`,
						"text-align": writing()!.align,
						color: toneOf(getDisc()!, writing()!.tone),
					}}
				>
					<textarea
						aria-label="What it says"
						rows={1}
						spellcheck={false}
						value={writing()?.words ?? ``}
						ref={arrive}
						onInput={(event) => {
							const item = writing()
							if (item === undefined) return
							const words = event.currentTarget.value
							editItem(item, `wrote`, { words, name: wordsName(words) })
						}}
						onBlur={finishWriting}
						onKeyDown={(event) => {
							event.stopPropagation()
							const over =
								event.key === `Escape` ||
								(event.key === `Enter` && !event.shiftKey)
							if (!over) return
							event.preventDefault()
							const changed = event.currentTarget.value !== before
							const root = grasp.now()?.closest(`desk-frame`)
							finishWriting()
							if (event.key === `Escape` && changed) undo()
							if (root instanceof HTMLElement)
								root.focus({ preventScroll: true })
						}}
					/>
				</canvas-words>
			)}
			{getLasso() === undefined ? null : (
				<canvas-lasso style={place(getLasso()!)} />
			)}
			{getGuides().map(({ at, axis }) => (
				<canvas-guide
					key={axis}
					data-axis={axis}
					style={{
						[axis === `x` ? `left` : `top`]:
							`${(at / (axis === `x` ? room().width : MENU_HEIGHT)) * 100}%`,
					}}
				/>
			))}
		</menu-canvas>
	)
}
