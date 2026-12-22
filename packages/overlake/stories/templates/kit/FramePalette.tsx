import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit, useGetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { featherTurnstile } from "../../../src/feather.ts"
import type { Hotbar } from "../../../src/foundations/index.ts"
import {
	asksToPin,
	commandKeys,
	findCommands,
	HOTBAR_KEYS,
	keyShortcut,
	keyShown,
	pin,
	ROLE_KEYS,
	settled,
	slotFor,
	slotKey,
	titleOf,
	unpin,
	whyOff,
} from "../../../src/foundations/index.ts"
import { SkyWindow } from "../../../src/SkyWindow.tsx"
import { CommandTile } from "./CommandTile.tsx"
import type { FrameCommand } from "./frame-state.ts"
import {
	framePaletteAtoms,
	frameShiftAtoms,
	MAC_LIKE,
	PALETTE_AWAY,
} from "./frame-state.ts"
import css from "./FramePalette.module.css"

const MOD = MAC_LIKE ? `⌘` : `ctrl`

/** The figures as a number pad has them: nought is as wide as two. */
const PAD = [`7`, `8`, `9`, `4`, `5`, `6`, `1`, `2`, `3`, `0`]

/** What a command does, in full, or nothing where there is none. */
function nameOf(command: FrameCommand | undefined): string {
	return command === undefined ? `` : titleOf(command)
}

/** How long after one row the next begins to leave. */
const FEATHER = 24

/**
 * Everything a template can do, found by name: a line to type in, and under
 * it the commands the words find, each with its key, the figure it is
 * pinned to, and what it is about. One that cannot be done now says why.
 *
 * With a keyboard it hangs near the top of the frame, in the middle, no
 * wider than it is easy to read across. On a phone it stands on the bottom
 * edge, over the bar, with its line to type in lowest, where the thumb is.
 * It swivels in and out about that edge. When a command is taken, the rest
 * turn away one after another and the one taken goes last.
 *
 * Command or Control and Enter pins the command to a figure: the list gives
 * way to the ten figures as tiles, laid out as on a number pad, each with
 * what it holds. A figure or a press puts the command there, and `x` takes
 * it off again. While Shift is held they are the ten that go with Shift.
 */
export function FramePalette(props: {
	title: string
	commands: readonly FrameCommand[]
	hotbar: Hotbar
	onHotbar: (hotbar: Hotbar) => void
	onRun: (command: FrameCommand) => void
	/** It is on its way out: the keys go back to the frame. */
	onLeave: () => void
}): SpaElement {
	const getPalette = useGetter(framePaletteAtoms, props.title)
	const change = (to: Partial<ReturnType<typeof getPalette>>): void => {
		setState(framePaletteAtoms, props.title, (now) => ({ ...now, ...to }))
	}
	const getShift = useGetter(frameShiftAtoms, props.title)
	const holdShift = (held: boolean): void => {
		setState(frameShiftAtoms, props.title, held)
	}
	/** The slot a figure of the pad is, with Shift held or without. */
	const slotOf = (figure: string): number =>
		(HOTBAR_KEYS as readonly string[]).indexOf(figure) +
		(getShift() ? HOTBAR_KEYS.length : 0)
	let panel: HTMLElement | null = null
	let input: HTMLInputElement | null = null
	let stopFeathering: (() => void) | undefined

	/** The list as it was when it was done with: it leaves unchanged. */
	let leaving: FrameCommand[] = []
	const offered = (): FrameCommand[] =>
		getPalette().stage === `leaving`
			? leaving
			: findCommands(props.commands, getPalette().query)
	const byId = (id: string | null | undefined): FrameCommand | undefined =>
		props.commands.find((command) => command.id === id)
	const pinning = (): FrameCommand | undefined => byId(getPalette().pinning)

	const leave = (): void => {
		if (getPalette().stage !== `open`) return
		leaving = offered()
		change({ stage: `leaving` })
		props.onLeave()
	}
	const take = (command: FrameCommand | undefined): void => {
		if (command === undefined || whyOff(command) !== undefined) return
		if (panel !== null) {
			const rows = panel.querySelectorAll(`ol > li`)
			const pressed = rows[offered().indexOf(command)] ?? null
			const seen = Math.min(rows.length, 10)
			panel.style.setProperty(`--feather-exit-delay`, `${FEATHER}ms`)
			panel.style.setProperty(`--rows-leave`, `${FEATHER * seen + 80}ms`)
			stopFeathering?.()
			stopFeathering = featherTurnstile(panel, panel, null, `forward`, pressed)
		}
		leave()
		props.onRun(command)
	}
	const pinTo = (slot: number): void => {
		const command = pinning()
		if (command === undefined) return
		props.onHotbar(pin(props.hotbar, slot, command.id))
		change({ pinning: undefined })
	}
	const takeOff = (): void => {
		const command = pinning()
		if (command === undefined) return
		props.onHotbar(unpin(props.hotbar, command.id))
		change({ pinning: undefined })
	}

	onCommit(
		() => getPalette().stage,
		(stage) => {
			if (stage === `open`) {
				// Asked for again before it had gone: every row is put back.
				stopFeathering?.()
				stopFeathering = undefined
				panel?.style.removeProperty(`--rows-leave`)
				input?.focus({ preventScroll: true })
			}
			if (stage !== `leaving` || panel === null) return
			void settled(panel, { subtree: false }).then(() => {
				if (getState(framePaletteAtoms, props.title).stage !== `leaving`) return
				setState(framePaletteAtoms, props.title, PALETTE_AWAY)
			})
		},
	)
	onCleanup(() => {
		stopFeathering?.()
	})
	// The offered command, kept in sight as the arrows go past the list's end.
	onCommit(
		() => getPalette().index,
		(index) => {
			panel
				?.querySelector(`ol > li:nth-child(${index + 1})`)
				?.scrollIntoView({ block: `nearest` })
		},
	)

	const onKeyDown = (event: KeyboardEvent): void => {
		event.stopPropagation()
		if (event.key === `Tab`) return
		if (pinning() !== undefined) {
			// Pinning: a figure pins, x takes it off, Escape goes back to the list.
			event.preventDefault()
			holdShift(event.shiftKey)
			const slot = slotFor(event)
			if (slot !== undefined) pinTo(slot)
			else if (event.key === `Escape`) change({ pinning: undefined })
			else if (ROLE_KEYS.remove.includes(event.key)) takeOff()
			return
		}
		const list = offered()
		const at = getPalette().index
		if (event.key === `Escape`) leave()
		else if (asksToPin(event, MAC_LIKE)) change({ pinning: list[at]?.id })
		else if (event.key === `Enter`) take(list[at])
		else if (event.key === `ArrowDown` || event.key === `ArrowUp`) {
			const step = event.key === `ArrowDown` ? 1 : -1
			const count = Math.max(list.length, 1)
			change({ index: (at + step + count) % count })
		} else return
		event.preventDefault()
	}

	return (
		<frame-palette
			class={css.class}
			data-stage={getPalette().stage}
			ref={(element) => {
				panel = element
			}}
		>
			<SkyWindow />
			<label>
				<span>
					{pinning() === undefined ? `say` : `pin ${nameOf(pinning())} to`}
				</span>
				<input
					type="text"
					spellcheck={false}
					autocomplete="off"
					role="combobox"
					aria-label="Say what to do"
					aria-expanded="true"
					aria-controls="frame-palette-list"
					placeholder={
						pinning() === undefined
							? `what to do`
							: getShift()
								? `shift and a figure`
								: `a figure, or shift and one`
					}
					value={pinning() === undefined ? getPalette().query : ``}
					ref={(element) => {
						input = element
					}}
					onInput={(event) => {
						if (pinning() !== undefined) return
						change({ query: event.currentTarget.value, index: 0 })
					}}
					onKeyDown={onKeyDown}
					onBlur={(event) => {
						// Pressing a command keeps the line; anywhere else, it goes. Leaving
						// the window is not leaving it: it is there to come back to.
						if (!document.hasFocus()) return
						const to = event.relatedTarget
						if (to instanceof Element && to.closest(`frame-palette`)) return
						leave()
					}}
				/>
				<small>{pinning() === undefined ? `${MOD} ↵ pin` : `esc back`}</small>
			</label>
			{pinning() === undefined ? (
				<ol
					id="frame-palette-list"
					role="listbox"
					aria-label="Commands"
					data-feather="0"
				>
					{offered().map((command, index) => (
						<li
							key={command.id}
							role="option"
							aria-selected={index === getPalette().index}
							aria-disabled={whyOff(command) === undefined ? undefined : true}
							aria-keyshortcuts={
								commandKeys(command).map(keyShortcut).join(` `) || undefined
							}
							onMouseDown={(event) => {
								event.preventDefault()
							}}
							onClick={() => {
								take(command)
							}}
							onContextMenu={(event) => {
								event.preventDefault()
								change({ pinning: command.id })
							}}
						>
							<kbd>{keyShown(commandKeys(command)[0] ?? ``)}</kbd>
							<span>{titleOf(command)}</span>
							{props.hotbar.includes(command.id) ? (
								<b title="pinned">
									{(slotKey(props.hotbar.indexOf(command.id)) ?? ``).replace(
										`shift `,
										`⇧`,
									)}
								</b>
							) : null}
							<small>{whyOff(command) ?? command.group}</small>
						</li>
					))}
					{offered().length === 0 ? <li>nothing by that name</li> : null}
				</ol>
			) : (
				<palette-pad role="group" aria-label={`Pin ${nameOf(pinning())} to`}>
					{PAD.map((figure) => {
						const held = (): FrameCommand | undefined =>
							byId(props.hotbar[slotOf(figure)])
						return (
							<pad-place key={figure} data-figure={figure}>
								<CommandTile
									size="pad"
									figure={figure}
									shifted={getShift()}
									command={held()}
									label={`${getShift() ? `shift ` : ``}${figure}: ${nameOf(held()) || `nothing`}`}
									marked={held()?.id === pinning()?.id}
									onPress={() => {
										pinTo(slotOf(figure))
									}}
								/>
							</pad-place>
						)
					})}
					{props.hotbar.includes(getPalette().pinning ?? ``) ? (
						<pad-place>
							<CommandTile
								size="pad"
								figure="x"
								command={undefined}
								say="unpin"
								label="unpin"
								onPress={takeOff}
							/>
						</pad-place>
					) : null}
				</palette-pad>
			)}
		</frame-palette>
	)
}
