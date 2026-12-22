import type { Children, SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit, onMount, useGetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { CountBadge } from "../../../src/CountBadge.tsx"
import type { Hotbar } from "../../../src/foundations/index.ts"
import {
	answer,
	commandFor,
	commandKeys,
	HOTBAR_KEYS,
	hotbarOf,
	keyShortcut,
	keyShown,
	keysLeft,
	opensPalette,
	readHotbar,
	slotFor,
	strayKeys,
	unpin,
} from "../../../src/foundations/index.ts"
import { IconButton } from "../../../src/IconButton.tsx"
import { NoiseGrain } from "../../../src/NoiseGrain.tsx"
import { SkyWindow } from "../../../src/SkyWindow.tsx"
import { CommandTile } from "./CommandTile.tsx"
import type { FramePivot } from "./frame-pivot.ts"
import { framePivot } from "./frame-pivot.ts"
import type { FrameCommand } from "./frame-state.ts"
import {
	frameHotbarAtoms,
	framePaletteAtoms,
	frameShiftAtoms,
	hotbarKept,
	MAC_LIKE,
	PALETTE_AWAY,
} from "./frame-state.ts"
import { FramePalette } from "./FramePalette.tsx"
import { ShiftHotbar } from "./ShiftHotbar.tsx"
import css from "./TemplateFrame.module.css"

export type { FrameCommand } from "./frame-state.ts"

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
 * - At the top, the application's name, and its saved views as a pivot: the
 *   one in view stands first, and the rest wait after it. `q` and `e` turn
 *   it, and so do a press, the wheel, and a finger swiping the page.
 * - Under them, if there is one, the line of filters (`FilterLine`). On a
 *   phone it is over the bar instead: nothing to press but the headers is in
 *   the top half, where a thumb does not reach, and those a swipe turns.
 * - Then the columns (`FrameColumn`), as many whole ones as there is room
 *   for, measured from the frame's own box.
 * - On the bottom edge, one bar that is not content: what is in view, the
 *   commands pinned to the figures as segments of it, and the keys worth
 *   knowing, each a button as well. It opens into a line to type in (`ask`).
 *   On a phone it is an application bar, with a few commands as icons and
 *   the palette after them.
 * - Over the bar, when there is a choice to make (`choice`), the options,
 *   numbered: a number key or a press picks one, and Escape or `c` leaves it.
 *
 * Everything the template can do is one list, `commands`, and the frame
 * draws every way to do it from that list: the keys, the hints on the bar
 * (`hints`), the icons on a phone's (`acts`), the palette (`FramePalette`),
 * which finds any of them by name, and the hotbar. The frame adds its own
 * commands after the template's: turning the views, going to each, and the
 * palette. The keys that mean one thing everywhere are given by a command's
 * `role`, and a template that gives one of them another meaning is not shown
 * at all: it throws. So does one whose command has no word for a button, or
 * more than two.
 *
 * The figures, 1 to 0, are whatever a person pins to them, and so is Shift
 * and each: while it is held those ten stand on the bar. They are kept
 * between visits; `hotbar` is what they hold until then.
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
	hotbar?: readonly (string | null)[] | undefined
	ask?: FrameAsk | undefined
	choice?: FrameChoice | undefined
}): SpaElement {
	const getPalette = useGetter(framePaletteAtoms, props.title)
	const getHotbar = useGetter(frameHotbarAtoms, props.title)
	const getShift = useGetter(frameShiftAtoms, props.title)
	const holdShift = (held: boolean): void => {
		setState(frameShiftAtoms, props.title, held)
	}
	const setHotbar = (hotbar: Hotbar): void => {
		setState(frameHotbarAtoms, props.title, hotbar)
		try {
			localStorage.setItem(hotbarKept(props.title), JSON.stringify(hotbar))
		} catch {
			// A browser that keeps nothing keeps the figures for this visit only.
		}
	}
	setState(framePaletteAtoms, props.title, PALETTE_AWAY)
	holdShift(false)
	setState(
		frameHotbarAtoms,
		props.title,
		readHotbar(keptHotbar(props.title)) ?? hotbarOf(props.hotbar ?? []),
	)

	let input: HTMLInputElement | null = null
	let frame: HTMLElement | null = null
	let header: HTMLElement | null = null
	let strip: HTMLElement | null = null
	let tablist: HTMLElement | null = null
	let mirror: HTMLElement | null = null
	let body: HTMLElement | null = null
	let pivot: FramePivot | undefined
	/** How the view was last turned: a press on a header always goes forward. */
	let turning: { way: -1 | 1; by: `keys` | `pointer` } | undefined
	const home = (): void => {
		frame?.focus({ preventScroll: true })
	}
	const turnTo = (way: -1 | 1, by: `keys` | `pointer` = `keys`): void => {
		const count = props.views.length
		const next =
			props.views[(props.views.indexOf(props.view) + way + count) % count]
		if (next === undefined || next === props.view) return
		turning = { way, by }
		props.onView(next)
	}
	const goTo = (view: string): void => {
		if (view === props.view) return
		turning = { way: 1, by: `pointer` }
		props.onView(view)
	}

	/** The template's commands, then the frame's own. */
	const commands = (): FrameCommand[] => [
		...props.commands,
		{
			id: `frame:view-before`,
			name: `turn to the view before`,
			brief: `view before`,
			group: `view`,
			role: `before`,
			run: () => {
				turnTo(-1)
			},
		},
		{
			id: `frame:view-next`,
			name: `turn to the next view`,
			brief: `next view`,
			group: `view`,
			role: `after`,
			run: () => {
				turnTo(1)
			},
		},
		...props.views.map((view) => ({
			id: `frame:view:${view}`,
			name: `go to ${view}`,
			brief: view,
			group: `view`,
			off: view === props.view ? `it is in view` : undefined,
			run: () => {
				goTo(view)
			},
		})),
		{
			id: `frame:say`,
			name: `say what to do`,
			brief: `say`,
			group: `frame`,
			icon: `command`,
			role: `palette`,
			words: [`palette`, `commands`],
			run: openPalette,
		},
	]
	const stray = strayKeys(commands())
	if (stray.length > 0) {
		throw new Error(
			`${props.title} gives a key a meaning it does not have: ${stray
				.map(({ id, key, role }) => `${id} has ${key}, which is for ${role}`)
				.join(`; `)}`,
		)
	}
	const wordy = commands().filter(
		(command) => shortName(command).split(` `).length > 2,
	)
	if (wordy.length > 0) {
		throw new Error(
			`${props.title} has more than two words for a button: ${wordy
				.map((command) => `${command.id} is "${shortName(command)}"`)
				.join(`; `)}`,
		)
	}
	const byId = (id: string | null | undefined): FrameCommand | undefined =>
		id === null || id === undefined
			? undefined
			: commands().find((command) => command.id === id)

	/**
	 * What the bar says of each hint: its commands, each with a key of its own
	 * to press, and one word for them all.
	 */
	const hints = (): BarHint[] => {
		const left = keysLeft(commands())
		return props.hints.flatMap((hint) => {
			const ids = typeof hint === `string` ? [hint] : hint.of
			const found = ids.map(byId).filter((each) => each !== undefined)
			if (found.length === 0 || found.some((each) => each.off !== undefined))
				return []
			const keys = together(found, left)
			if (keys.length < found.length) return []
			return [
				{
					id: ids.join(` `),
					commands: found.map((command, index) => ({
						command,
						key: keys[index] ?? ``,
					})),
					say: typeof hint === `string` ? shortName(found[0]) : hint.say,
				},
			]
		})
	}

	/** Each key is a button that does what it does, and says so to a pointer. */
	const barHint = (hint: BarHint): SpaElement => (
		<span key={hint.id}>
			{hint.commands.map(({ command, key }) => (
				<button
					key={command.id}
					type="button"
					tabIndex={-1}
					title={command.name}
					aria-label={command.name}
					aria-keyshortcuts={keyShortcut(key)}
					onMouseDown={(event) => {
						event.preventDefault()
					}}
					onClick={() => {
						run(command)
					}}
				>
					<kbd>{keyShown(key)}</kbd>
					{hint.commands.length === 1 ? hint.say : ``}
				</button>
			))}
			{hint.commands.length === 1 ? null : hint.say}
		</span>
	)
	/** The figures that hold something this template can do. */
	const pinned = (): { figure: string; command: FrameCommand }[] =>
		getHotbar().flatMap((id, index) => {
			const command = byId(id)
			const figure = HOTBAR_KEYS[index]
			return command === undefined || figure === undefined
				? []
				: [{ figure, command }]
		})

	function openPalette(): void {
		setState(framePaletteAtoms, props.title, { ...PALETTE_AWAY, stage: `open` })
	}
	const run = (command: FrameCommand | undefined): void => {
		if (command === undefined || command.off !== undefined) return
		command.run()
	}

	onCommit(
		() => props.ask !== undefined,
		(open) => {
			if (open) input?.focus()
			else if (frame?.contains(document.activeElement) !== true) home()
		},
	)
	onMount(() => {
		if (
			header === null ||
			strip === null ||
			tablist === null ||
			mirror === null ||
			body === null
		)
			return
		pivot = framePivot(
			{ header, strip, tablist, mirror, body },
			{
				count: () => props.views.length,
				turn: (way) => {
					turnTo(way, `pointer`)
				},
			},
		)
		pivot.show(props.views.indexOf(props.view))
	})
	onCleanup(() => {
		pivot?.dispose()
	})
	// Let go of anywhere, Shift is let go of; and it may be while away.
	const letGo = (event: Event): void => {
		if (event instanceof KeyboardEvent && event.key !== `Shift`) return
		holdShift(false)
	}
	onMount(() => {
		window.addEventListener(`keyup`, letGo)
		window.addEventListener(`blur`, letGo)
	})
	onCleanup(() => {
		window.removeEventListener(`keyup`, letGo)
		window.removeEventListener(`blur`, letGo)
	})
	onCommit(
		() => props.view,
		(view, before) => {
			if (before !== undefined) {
				const { way, by } = turning ?? { way: 1, by: `pointer` }
				const from = props.views.indexOf(before)
				pivot?.turned(from, props.views.indexOf(view), way, by)
				turning = undefined
			}
			// Turning to another view takes away what had the focus, as a filter
			// that view has not got; the keys stay with the frame all the same.
			const at = document.activeElement
			if (at === null || at === document.body || !at.isConnected) home()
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
					else if (answer(event, `desk`, undefined) === `cancel`)
						choice.onLeave()
					if (!event.metaKey && !event.ctrlKey && event.key !== `Tab`) {
						event.preventDefault()
					}
					return
				}
				// An open menu has the keys to itself.
				if (event.target instanceof Element && event.target.closest(`dialog`)) {
					return
				}
				// Held with another modifier, Shift is part of somebody else's chord.
				holdShift(
					event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey,
				)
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
			<header
				ref={(element) => {
					header = element
				}}
			>
				<small>{props.title}</small>
				<frame-views>
					<views-strip
						ref={(element) => {
							strip = element
						}}
					>
						<span
							aria-hidden="true"
							ref={(element) => {
								mirror = element
							}}
						/>
						<nav
							aria-label="Views"
							ref={(element) => {
								tablist = element
							}}
						>
							{props.views.map((view) => (
								<button
									key={view}
									type="button"
									tabIndex={-1}
									aria-current={props.view === view}
									onClick={() => {
										goTo(view)
									}}
								>
									{view}
								</button>
							))}
						</nav>
					</views-strip>
				</frame-views>
			</header>
			{props.filters === undefined ? null : (
				<frame-filters>{props.filters}</frame-filters>
			)}
			<frame-body
				ref={(element) => {
					body = element
				}}
			>
				{props.children}
			</frame-body>
			<footer
				data-ask={props.ask === undefined ? undefined : ``}
				data-pinned={pinned().length === 0 ? undefined : ``}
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
				<frame-said>{props.said}</frame-said>
				<frame-pins>
					<frame-hotbar role="group" aria-label="Pinned">
						{pinned().map(({ figure, command }) => (
							<CommandTile
								key={figure}
								size="bar"
								figure={figure}
								command={command}
								disabled={command.off !== undefined}
								onPress={() => {
									run(command)
								}}
								onAsk={() => {
									setHotbar(unpin(getHotbar(), command.id))
								}}
							/>
						))}
					</frame-hotbar>
					<ShiftHotbar
						up={
							getShift() &&
							getPalette().stage !== `open` &&
							props.ask === undefined &&
							props.choice === undefined
						}
						hotbar={getHotbar()}
						commands={commands()}
						onRun={run}
						onAsk={(command) => {
							setHotbar(unpin(getHotbar(), command.id))
						}}
					/>
				</frame-pins>
				<frame-keys>
					<keys-line>{hints().map(barHint)}</keys-line>
					{[byId(`frame:say`)].map((command) =>
						command === undefined
							? null
							: barHint({
									id: command.id,
									commands: [{ command, key: commandKeys(command)[0] ?? `` }],
									say: shortName(command),
								}),
					)}
				</frame-keys>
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
				{props.ask === undefined ? null : (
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
			{getPalette().stage === `away` ? null : (
				<FramePalette
					title={props.title}
					commands={commands()}
					hotbar={getHotbar()}
					onHotbar={setHotbar}
					onRun={run}
					onLeave={home}
				/>
			)}
		</template-frame>
	)
}

/** A hint on the bar, ready to draw: see `FrameHint`. */
type BarHint = {
	id: string
	commands: { command: FrameCommand; key: string }[]
	say: string
}

function keptHotbar(title: string): string | null {
	try {
		return localStorage.getItem(hotbarKept(title))
	} catch {
		return null
	}
}

/**
 * The keys a few commands that go together are named by: the first that
 * all of them still have in the same place (`q e`, `w s`), or else the first each has.
 */
function together(
	commands: readonly FrameCommand[],
	left: Map<string, readonly string[]>,
): string[] {
	const longest = Math.max(...commands.map((each) => commandKeys(each).length))
	for (let at = 0; at < longest; at++) {
		const keys = commands.map((each) => commandKeys(each)[at])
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
