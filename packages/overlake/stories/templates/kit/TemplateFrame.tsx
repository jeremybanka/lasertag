import type { Children, SpaElement } from "@atom.io/spa"
import { onCommit, useGetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { CountBadge } from "../../../src/CountBadge.tsx"
import type { Command, Hotbar } from "../../../src/foundations/index.ts"
import {
	asksToPin,
	commandFor,
	findCommands,
	HOTBAR_KEYS,
	hotbarOf,
	keyShortcut,
	keyShown,
	keysLeft,
	opensPalette,
	pin,
	readHotbar,
	slotFor,
	unpin,
} from "../../../src/foundations/index.ts"
import { IconButton } from "../../../src/IconButton.tsx"
import type { IconName } from "../../../src/icons.ts"
import { NoiseGrain } from "../../../src/NoiseGrain.tsx"
import { SkyWindow } from "../../../src/SkyWindow.tsx"
import type { FramePalette } from "./frame-state.ts"
import {
	frameHotbarAtoms,
	framePaletteAtoms,
	hotbarKept,
} from "./frame-state.ts"
import css from "./TemplateFrame.module.css"

/** One thing a template can do: see `Command`. */
export type FrameCommand = Command<IconName>

/**
 * A hint on the bar: a command, by its id, said with its key; or a few that
 * go together, said as one, with a key of each: `j k move`.
 */
export type FrameHint = string | { of: readonly string[]; say: string }

/** The bar's line to type in, while it is open. */
export type FrameAsk = {
	/** The word before it, set as the bar's other names are. */
	label: string
	placeholder: string
	value: string
	onInput: (value: string) => void
	/** Enter keeps what was typed; Escape takes it back. */
	onEnd: (keep: boolean) => void
}

/**
 * A few things to choose between, offered over the bar: a key and a word
 * each, near the thumb and with what they are for still in view.
 */
export type FrameChoice = {
	label: string
	options: readonly string[]
	/** The option that is chosen now, if one is. */
	current?: string | undefined
	onPick: (option: string) => void
	onLeave: () => void
}

/**
 * The frame of a template: an application on the desk, from a phone to a
 * wall. It is the desk's own furniture, for any data.
 *
 * - At the top, the application's name, and its saved views as a pivot's
 *   headers: a saved view is a pivot item that remembers its filters.
 * - Under them, if there is one, the line of filters (`FilterLine`).
 * - Then the columns (`FrameColumn`), as many whole ones as there is room
 *   for, measured from the frame's own box.
 * - On the bottom edge, one bar that is not content: what is in view, the
 *   keys worth knowing, and the commands pinned to the figures. It opens
 *   into a line to type in (`ask`). On a phone it is an application bar,
 *   with a few commands as icons and the palette after them.
 * - Over the bar, when there is a choice to make (`choice`), the options,
 *   numbered: a number key or a press picks one, and Escape leaves it.
 *
 * Everything the template can do is one list, `commands`, and the frame
 * draws every way to do it from that list: the keys, the hints on the bar
 * (`hints`), the icons on a phone's (`acts`), the palette, which finds any
 * of them by name, and the hotbar. The frame adds its own commands after the
 * template's: turning the views, going to each, and the palette. A key the
 * template has taken is not the frame's, and the hints follow.
 *
 * The palette opens with the backtick, or Command or Control with Shift and
 * P, or the last icon on a phone's bar; it rises over the bar with the line
 * to type in on the bar, as a choice does. Command or Control and Enter pins
 * the command it offers to one of the figures, 1 to 0, and the bar shows the
 * figures that have one. They are kept between visits; `hotbar` is what
 * they hold until a person pins their own.
 *
 * The frame is the window's height however short it is, keeps clear of a
 * notch and a home bar, and takes the keys.
 */
export function TemplateFrame(props: {
	title: string
	views: string[]
	view: string
	onView: (view: string) => void
	filters?: Children
	children?: Children
	/** What is in view, said on the bar. */
	said?: Children
	count?: number
	/** All the template can do, its most particular first. */
	commands: readonly FrameCommand[]
	/** Which commands the bar names, with their keys, where there are keys. */
	hints: readonly FrameHint[]
	/** Which commands a phone's bar has as icons: three at most. */
	acts: readonly string[]
	/** What the figures hold until a person pins their own: commands' ids. */
	hotbar?: readonly string[] | undefined
	ask?: FrameAsk | undefined
	choice?: FrameChoice | undefined
}): SpaElement {
	const getPalette = useGetter(framePaletteAtoms, props.title)
	const getHotbar = useGetter(frameHotbarAtoms, props.title)
	const setPalette = (change: (now: FramePalette) => FramePalette): void => {
		setState(framePaletteAtoms, props.title, change)
	}
	const setHotbar = (hotbar: Hotbar): void => {
		setState(frameHotbarAtoms, props.title, hotbar)
		try {
			localStorage.setItem(hotbarKept(props.title), JSON.stringify(hotbar))
		} catch {
			// A browser that keeps nothing keeps the figures for this visit only.
		}
	}
	setState(framePaletteAtoms, props.title, {
		open: false,
		query: ``,
		index: 0,
		pinning: undefined,
	})
	setState(
		frameHotbarAtoms,
		props.title,
		readHotbar(keptHotbar(props.title)) ?? hotbarOf(props.hotbar ?? []),
	)

	let input: HTMLInputElement | null = null
	let said: HTMLInputElement | null = null
	let frame: HTMLElement | null = null
	const home = (): void => {
		frame?.focus({ preventScroll: true })
	}

	/** The template's commands, then the frame's own. */
	const commands = (): FrameCommand[] => {
		const turnTo = (step: -1 | 1): void => {
			const at = props.views.indexOf(props.view)
			const next =
				props.views[(at + step + props.views.length) % props.views.length]
			if (next !== undefined) props.onView(next)
		}
		return [
			...props.commands,
			{
				id: `frame:view-before`,
				name: `turn to the view before`,
				group: `view`,
				keys: [`q`, `[`, `PageUp`],
				run: () => {
					turnTo(-1)
				},
			},
			{
				id: `frame:view-next`,
				name: `turn to the next view`,
				group: `view`,
				keys: [`e`, `]`, `PageDown`],
				run: () => {
					turnTo(1)
				},
			},
			...props.views.map((view) => ({
				id: `frame:view:${view}`,
				name: `go to ${view}`,
				brief: view,
				group: `view`,
				run: () => {
					props.onView(view)
				},
			})),
			{
				id: `frame:say`,
				name: `say what to do`,
				group: `frame`,
				icon: `command` as const,
				keys: [`\``],
				words: [`palette`, `commands`],
				run: openPalette,
			},
		]
	}
	const byId = (id: string | null | undefined): FrameCommand | undefined =>
		id === null || id === undefined
			? undefined
			: commands().find((command) => command.id === id)

	/** The keys each command names, once those before it have theirs. */
	const named = (): Map<string, readonly string[]> => keysLeft(commands())
	const hints = (): { keys: string; say: string }[] => {
		const left = named()
		return props.hints.flatMap((hint) => {
			const ids = typeof hint === `string` ? [hint] : hint.of
			const found = ids.map(byId).filter((each) => each !== undefined)
			if (found.length === 0 || found.some((each) => each.off !== undefined))
				return []
			const keys = together(found, left)
			if (keys.length === 0) return []
			const say =
				typeof hint === `string`
					? (found[0]?.brief ?? found[0]?.name ?? ``)
					: hint.say
			return [{ keys: keys.map(keyShown).join(` `), say }]
		})
	}

	function openPalette(): void {
		setPalette(() => ({ open: true, query: ``, index: 0, pinning: undefined }))
	}
	const closePalette = (): void => {
		setPalette(() => ({ open: false, query: ``, index: 0, pinning: undefined }))
		home()
	}
	const offered = (): FrameCommand[] =>
		findCommands(commands(), getPalette().query)
	const run = (command: FrameCommand | undefined): void => {
		if (command === undefined || command.off !== undefined) return
		if (getPalette().open) closePalette()
		command.run()
	}
	const pinTo = (index: number): void => {
		const id = getPalette().pinning
		if (id === undefined) return
		setHotbar(pin(getHotbar(), index, id))
		setPalette((now) => ({ ...now, pinning: undefined }))
		said?.focus()
	}

	onCommit(
		() => props.ask !== undefined,
		(open) => {
			if (open) input?.focus()
			else if (frame?.contains(document.activeElement) !== true) home()
		},
	)
	onCommit(
		() => getPalette().open,
		(open) => {
			if (open) said?.focus()
		},
	)
	// Turning to another view takes away what had the focus, as a filter
	// that view has not got; the keys stay with the frame all the same.
	onCommit(
		() => props.view,
		() => {
			const at = document.activeElement
			if (at === null || at === document.body || !at.isConnected) home()
		},
	)
	// The offered command, kept in sight as the arrows go past the list's end.
	onCommit(
		() => getPalette().index,
		(index) => {
			frame
				?.querySelector(`frame-palette > ol > li:nth-child(${index + 1})`)
				?.scrollIntoView({ block: `nearest` })
		},
	)

	return (
		<template-frame
			class={css.class}
			tabIndex={0}
			aria-label={props.title}
			ref={(element) => {
				frame = element
			}}
			onKeyDown={(event) => {
				if (event.defaultPrevented) return
				if (event.target instanceof HTMLInputElement) return
				if (event.target instanceof HTMLTextAreaElement) return
				const choice = props.choice
				if (choice !== undefined) {
					// While there is a choice to make, the keys make it.
					const index = Number.parseInt(event.key, 10) - 1
					const option = choice.options[index]
					if (option !== undefined) choice.onPick(option)
					else if (event.key === `Escape`) choice.onLeave()
					if (!event.metaKey && !event.ctrlKey && event.key !== `Tab`) {
						event.preventDefault()
					}
					return
				}
				// An open menu has the keys to itself.
				if (event.target instanceof Element && event.target.closest(`dialog`)) {
					return
				}
				if (opensPalette(event, MAC_LIKE)) {
					event.preventDefault()
					openPalette()
					return
				}
				const slot = slotFor(event)
				const pinned = slot === undefined ? undefined : byId(getHotbar()[slot])
				const command = pinned ?? commandFor(event, commands())
				if (command === undefined) return
				event.preventDefault()
				run(command)
			}}
		>
			<NoiseGrain />
			<header>
				<small>{props.title}</small>
				<nav aria-label="Views">
					{props.views.map((view) => (
						<button
							key={view}
							type="button"
							tabIndex={-1}
							aria-current={props.view === view}
							onClick={() => {
								props.onView(view)
							}}
						>
							{view}
						</button>
					))}
				</nav>
			</header>
			{props.filters === undefined ? null : (
				<frame-filters>{props.filters}</frame-filters>
			)}
			<frame-body>{props.children}</frame-body>
			<footer
				data-ask={
					props.ask === undefined && !getPalette().open ? undefined : ``
				}
			>
				<SkyWindow />
				{props.choice === undefined ? null : (
					<frame-choice role="group" aria-label={props.choice.label}>
						<SkyWindow />
						<small>{props.choice.label}</small>
						{props.choice.options.map((option, index) => (
							<button
								key={option}
								type="button"
								tabIndex={-1}
								aria-pressed={props.choice?.current === option}
								aria-keyshortcuts={index < 9 ? String(index + 1) : undefined}
								onMouseDown={(event) => {
									event.preventDefault()
								}}
								onClick={() => {
									props.choice?.onPick(option)
								}}
							>
								<kbd>{index < 9 ? index + 1 : ``}</kbd>
								{option}
							</button>
						))}
					</frame-choice>
				)}
				{getPalette().open ? (
					<FramePaletteList
						offered={offered()}
						index={getPalette().index}
						pinning={byId(getPalette().pinning)}
						hotbar={getHotbar()}
						named={named()}
						byId={byId}
						onRun={run}
						onPin={(command) => {
							setPalette((now) => ({ ...now, pinning: command.id }))
						}}
						onPinTo={pinTo}
						onUnpin={(command) => {
							setHotbar(unpin(getHotbar(), command.id))
						}}
					/>
				) : null}
				<frame-said>{props.said}</frame-said>
				<frame-keys>
					{hints().map((hint) => (
						<span key={hint.keys}>
							<kbd>{hint.keys}</kbd>
							{hint.say}
						</span>
					))}
				</frame-keys>
				<frame-hotbar aria-label="Pinned">
					{getHotbar().map((id, index) =>
						byId(id) === undefined ? null : (
							<button
								key={HOTBAR_KEYS[index]}
								type="button"
								tabIndex={-1}
								title={byId(id)?.off ?? byId(id)?.name}
								aria-keyshortcuts={HOTBAR_KEYS[index]}
								aria-pressed={byId(id)?.on}
								aria-disabled={byId(id)?.off === undefined ? undefined : true}
								onMouseDown={(event) => {
									event.preventDefault()
								}}
								onClick={() => {
									run(byId(id))
								}}
								onContextMenu={(event) => {
									event.preventDefault()
									if (id !== null) setHotbar(unpin(getHotbar(), id))
								}}
							>
								<kbd>{HOTBAR_KEYS[index]}</kbd>
								{shortName(byId(id))}
							</button>
						),
					)}
				</frame-hotbar>
				<frame-acts>
					{[...props.acts.slice(0, 3), `frame:say`].map((id) =>
						byId(id)?.icon === undefined ? null : (
							<IconButton
								key={id}
								icon={byId(id)!.icon!}
								label={byId(id)!.name}
								pressed={byId(id)?.on}
								disabled={byId(id)?.off !== undefined}
								onClick={() => {
									run(byId(id))
								}}
							/>
						),
					)}
				</frame-acts>
				{props.count !== undefined && props.count > 0 ? (
					<frame-count>
						<CountBadge count={props.count} label={`${props.count} selected`} />
					</frame-count>
				) : null}
				{getPalette().open ? (
					<label>
						<span>
							{getPalette().pinning === undefined
								? `say`
								: `pin ${byId(getPalette().pinning)?.name ?? ``} to`}
						</span>
						<input
							type="text"
							spellcheck={false}
							autocomplete="off"
							role="combobox"
							aria-label="Say what to do"
							aria-expanded="true"
							aria-controls="frame-palette"
							placeholder={
								getPalette().pinning === undefined
									? `what to do`
									: `a figure, 1 to 0`
							}
							value={
								getPalette().pinning === undefined ? getPalette().query : ``
							}
							ref={(element) => {
								said = element
							}}
							onInput={(event) => {
								const query = event.currentTarget.value
								setPalette((now) => ({ ...now, query, index: 0 }))
							}}
							onKeyDown={(event) => {
								event.stopPropagation()
								const now = getPalette()
								if (now.pinning !== undefined) {
									// Pinning: a figure pins, Escape goes back to the list.
									if (event.key === `Tab`) return
									event.preventDefault()
									const slot = slotFor(event)
									if (slot !== undefined) pinTo(slot)
									else if (event.key === `Escape`) {
										setPalette((was) => ({ ...was, pinning: undefined }))
									}
									return
								}
								const list = offered()
								if (event.key === `Escape`) {
									event.preventDefault()
									closePalette()
								} else if (asksToPin(event, MAC_LIKE)) {
									event.preventDefault()
									const command = list[now.index]
									if (command !== undefined) {
										setPalette((was) => ({ ...was, pinning: command.id }))
									}
								} else if (event.key === `Enter`) {
									event.preventDefault()
									run(list[now.index])
								} else if (
									event.key === `ArrowDown` ||
									event.key === `ArrowUp`
								) {
									event.preventDefault()
									const step = event.key === `ArrowDown` ? 1 : -1
									const count = Math.max(list.length, 1)
									setPalette((was) => ({
										...was,
										index: (was.index + step + count) % count,
									}))
								}
							}}
							onBlur={(event) => {
								// Pressing a command in the list keeps the line; anywhere else, it
								// goes. Leaving the window is not leaving it: it is there to come back to.
								if (!document.hasFocus()) return
								const to = event.relatedTarget
								if (to instanceof Element && to.closest(`frame-palette`)) return
								if (getState(framePaletteAtoms, props.title).open) {
									setPalette(() => ({
										open: false,
										query: ``,
										index: 0,
										pinning: undefined,
									}))
								}
							}}
						/>
						<small>
							{getPalette().pinning === undefined ? `${MOD} ↵ pin` : `esc back`}
						</small>
					</label>
				) : props.ask === undefined ? null : (
					<label>
						<span>{props.ask.label}</span>
						<input
							type="text"
							spellcheck={false}
							autocomplete="off"
							aria-label={props.ask.label}
							placeholder={props.ask.placeholder}
							value={props.ask.value}
							ref={(element) => {
								input = element
							}}
							onInput={(event) => {
								props.ask?.onInput(event.currentTarget.value)
							}}
							onKeyDown={(event) => {
								if (event.key === `Enter` || event.key === `Escape`) {
									event.preventDefault()
									event.stopPropagation()
									props.ask?.onEnd(event.key === `Enter`)
								}
							}}
						/>
					</label>
				)}
			</footer>
		</template-frame>
	)
}

/** Whether the keyboard's chords are Command's, not Control's. */
const MAC_LIKE =
	typeof navigator !== `undefined` && /Mac|iPhone|iPad/.test(navigator.platform)
const MOD = MAC_LIKE ? `⌘` : `ctrl`

function keptHotbar(title: string): string | null {
	try {
		return localStorage.getItem(hotbarKept(title))
	} catch {
		return null
	}
}

/**
 * The keys a few commands that go together are named by: the first that
 * all of them still have in the same place (`q e`, or `[ ]` where `e` is
 * taken), or else the first each has.
 */
function together(
	commands: readonly FrameCommand[],
	left: Map<string, readonly string[]>,
): string[] {
	const longest = Math.max(...commands.map((each) => each.keys?.length ?? 0))
	for (let at = 0; at < longest; at++) {
		const keys = commands.map((each) => each.keys?.[at])
		if (
			keys.every(
				(key, index) =>
					key !== undefined && left.get(commands[index]!.id)?.includes(key),
			)
		) {
			return keys as string[]
		}
	}
	return commands.flatMap((each) => left.get(each.id)?.slice(0, 1) ?? [])
}

/** A pinned command, said as briefly as the bar can. */
function shortName(command: FrameCommand | undefined): string {
	return command?.brief ?? command?.name ?? ``
}

/**
 * The palette's list, over the bar: every command the words typed find,
 * with its key where it has one, its figure where it is pinned, and what it
 * is about. One that cannot be done now says why instead. While a command is
 * being pinned, the list is the ten figures and what each holds.
 */
function FramePaletteList(props: {
	offered: readonly FrameCommand[]
	index: number
	pinning: FrameCommand | undefined
	hotbar: Hotbar
	named: Map<string, readonly string[]>
	byId: (id: string | null) => FrameCommand | undefined
	onRun: (command: FrameCommand) => void
	onPin: (command: FrameCommand) => void
	onPinTo: (index: number) => void
	onUnpin: (command: FrameCommand) => void
}): SpaElement {
	return (
		<frame-palette
			id="frame-palette"
			data-pinning={props.pinning === undefined ? undefined : ``}
		>
			<SkyWindow />
			{props.pinning === undefined ? (
				<ol role="listbox" aria-label="Commands">
					{props.offered.map((command, index) => (
						<li
							key={command.id}
							role="option"
							aria-selected={index === props.index}
							aria-disabled={command.off === undefined ? undefined : true}
							aria-keyshortcuts={
								props.named.get(command.id)?.map(keyShortcut).join(` `) ||
								undefined
							}
							onMouseDown={(event) => {
								event.preventDefault()
							}}
							onClick={() => {
								props.onRun(command)
							}}
							onContextMenu={(event) => {
								event.preventDefault()
								if (props.hotbar.includes(command.id)) props.onUnpin(command)
								else props.onPin(command)
							}}
						>
							<kbd>{keyShown(props.named.get(command.id)?.[0] ?? ``)}</kbd>
							<span>{command.name}</span>
							{props.hotbar.includes(command.id) ? (
								<b title="pinned">
									{HOTBAR_KEYS[props.hotbar.indexOf(command.id)]}
								</b>
							) : null}
							<small>{command.off ?? command.group}</small>
						</li>
					))}
					{props.offered.length === 0 ? <li>nothing by that name</li> : null}
				</ol>
			) : (
				<ol role="listbox" aria-label={`Pin ${props.pinning.name} to`}>
					{HOTBAR_KEYS.map((key, index) => (
						<li
							key={key}
							role="option"
							aria-selected={props.hotbar[index] === props.pinning?.id}
							onMouseDown={(event) => {
								event.preventDefault()
							}}
							onClick={() => {
								props.onPinTo(index)
							}}
						>
							<kbd>{key}</kbd>
							<span
								data-empty={
									props.byId(props.hotbar[index] ?? null) === undefined
										? ``
										: undefined
								}
							>
								{props.byId(props.hotbar[index] ?? null)?.name ?? `nothing`}
							</span>
						</li>
					))}
				</ol>
			)}
		</frame-palette>
	)
}
