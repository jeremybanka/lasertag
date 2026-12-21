import type { SpaElement } from "@atom.io/spa"
import { onCommit, useGetter, useSetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { findCommands } from "../../src/foundations/index.ts"
import type { DeskCommand } from "./desk-state.ts"
import {
	closeHint,
	DESK_COMMANDS,
	deskKey,
	deskCommandAtom,
	deskHintsAtom,
	deskPlaceSelector,
	deskSelectionAtom,
	deskViewAtom,
	redo,
	toggleHints,
	toggleZoom,
	undo,
} from "./desk-state.ts"
import { CountBadge } from "../../src/CountBadge.tsx"
import { IconButton } from "../../src/IconButton.tsx"
import type { IconName } from "../../src/icons.ts"
import { SkyWindow } from "../../src/SkyWindow.tsx"
import css from "./StatusLine.module.css"

/** The keys worth knowing before any other, and what each is for. */
const LEGEND: { use: string; ids: string[]; keys?: string }[] = [
	{ use: `say`, ids: [], keys: `\`` },
	{ use: `move`, ids: [], keys: `wasd` },
	{ use: `turn`, ids: [`turn to the view before`, `turn to the next view`] },
	{ use: `zoom`, ids: [`zoom out or in`] },
	{ use: `undo`, ids: [`undo`] },
	{ use: `redo`, ids: [`redo`] },
]

function say(): void {
	closeHint()
	setState(deskCommandAtom, { open: true, query: ``, index: 0 })
}

/** What a phone has in place of the keys: the same things, to touch. */
const ACTS: [icon: IconName, label: string, act: () => void][] = [
	[`command`, `say`, say],
	[`overview`, `zoom`, toggleZoom],
	[`undo`, `undo`, undo],
	[`redo`, `redo`, redo],
]

/** How many commands the line offers at once. */
const OFFERED = 7

function matching(query: string): DeskCommand[] {
	return findCommands(DESK_COMMANDS, query).slice(0, OFFERED)
}

/**
 * The one line of the desk that is not content. It says where the cursor is
 * and which keys to start with. It does not carry news: whatever is done to
 * a row is said on that row, where the eyes already are.
 *
 * The backtick turns it into a command line, the third route to every
 * command after the pointer and the keys. Each command it offers is printed
 * with its key, so asking by name teaches the key.
 *
 * A phone has no keys to name. There the line is an application bar, with
 * the same few things as icons, and the first of them opens the command
 * line. The place is named at the top of the window already, so the bar does
 * not say it again; it only counts what is selected.
 */
export function StatusLine(): SpaElement {
	const getSelection = useGetter(deskSelectionAtom)
	const getCommand = useGetter(deskCommandAtom)
	const setCommand = useSetter(deskCommandAtom)
	const getPlace = useGetter(deskPlaceSelector)
	const getHints = useGetter(deskHintsAtom)
	const getView = useGetter(deskViewAtom)
	let input: HTMLInputElement | null = null

	const close = (): void => {
		setCommand({ open: false, query: ``, index: 0 })
		input?.closest<HTMLElement>(`desk-world`)?.focus()
	}
	const run = (command: DeskCommand | undefined): void => {
		close()
		command?.run()
	}

	onCommit(
		() => getCommand().open,
		(open) => {
			if (open) input?.focus()
		},
	)

	return (
		<status-line
			class={css.class}
			data-command={getCommand().open ? `` : undefined}
		>
			<SkyWindow />
			<status-place>
				<small>{getPlace().space}</small>
				<span>{getPlace().view}</span>
				<span>{getPlace().position}</span>
				{getSelection().length > 0 ? (
					<b>{getSelection().length} selected</b>
				) : null}
			</status-place>
			{/* The two that lead to all the rest come first: a narrow bar keeps them. */}
			<status-keys>
				<span>
					<button type="button" tabIndex={-1} onClick={toggleHints}>
						<kbd>?</kbd>
						{getHints() ? `hints` : `hints off`}
					</button>
				</span>
				{LEGEND.map(({ use, ids, keys }) => {
					const commands = DESK_COMMANDS.filter(({ id }) => ids.includes(id))
					// Moving is the pointer's already: it is only named.
					if (use === `move`) {
						return (
							<span key={use}>
								<kbd>{keys}</kbd>
								{use}
							</span>
						)
					}
					return (
						<span key={use}>
							{commands.length === 0 ? (
								<button type="button" tabIndex={-1} onClick={say}>
									<kbd>{keys}</kbd>
									{use}
								</button>
							) : (
								commands.map((command) => (
									<button
										key={command.id}
										type="button"
										tabIndex={-1}
										aria-label={command.name}
										onClick={command.run}
									>
										<kbd>{deskKey(command)}</kbd>
										{commands.length === 1 ? use : ``}
									</button>
								))
							)}
							{commands.length > 1 ? use : null}
						</span>
					)
				})}
			</status-keys>
			<status-acts>
				{ACTS.map(([icon, label, act]) => (
					<IconButton
						key={label}
						icon={icon}
						label={label}
						pressed={label === `zoom` ? getView().zoom === `out` : undefined}
						onClick={act}
					/>
				))}
			</status-acts>
			{getSelection().length > 0 ? (
				<status-count>
					<CountBadge
						count={getSelection().length}
						label={`${getSelection().length} selected`}
					/>
				</status-count>
			) : null}
			<command-line>
				<ol role="listbox" aria-label="Commands">
					<SkyWindow />
					{matching(getCommand().query).map((command, index) => (
						<li
							key={command.id}
							role="option"
							aria-selected={index === getCommand().index}
							onClick={() => {
								run(command)
							}}
						>
							<kbd>{deskKey(command)}</kbd>
							{command.name}
						</li>
					))}
				</ol>
				<label>
					<span>say</span>
					<input
						type="text"
						spellcheck={false}
						autocomplete="off"
						aria-label="Command"
						placeholder="what to do"
						value={getCommand().query}
						ref={(element) => {
							input = element
						}}
						onInput={(event) => {
							setCommand({
								open: true,
								query: event.currentTarget.value,
								index: 0,
							})
						}}
						onKeyDown={(event) => {
							event.stopPropagation()
							const offered = matching(getCommand().query)
							if (event.key === `Escape`) {
								close()
							} else if (event.key === `Enter`) {
								run(offered[getCommand().index])
							} else if (event.key === `ArrowDown` || event.key === `ArrowUp`) {
								event.preventDefault()
								const step = event.key === `ArrowDown` ? 1 : -1
								const count = Math.max(offered.length, 1)
								setCommand((now) => ({
									...now,
									index: (now.index + step + count) % count,
								}))
							}
						}}
						onBlur={() => {
							if (getCommand().open)
								setCommand({ open: false, query: ``, index: 0 })
						}}
					/>
				</label>
			</command-line>
		</status-line>
	)
}
