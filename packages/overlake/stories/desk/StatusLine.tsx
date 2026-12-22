import type { SpaElement } from "@atom.io/spa"
import { onCommit, useGetter, useSetter } from "@atom.io/spa"
import { setState } from "atom.io"

import type { Command } from "../../src/foundations/index.ts"
import {
	findCommands,
	runCommand,
	titleOf,
} from "../../src/foundations/index.ts"
import type { Desk } from "./desk.ts"
import { deskKey } from "./desk.ts"
import { CountBadge } from "../../src/CountBadge.tsx"
import { IconButton } from "../../src/IconButton.tsx"
import type { IconName } from "../../src/icons.ts"
import { SkyWindow } from "../../src/SkyWindow.tsx"
import css from "./StatusLine.module.css"

/** The keys worth knowing before any other, and what each is for. */
const LEGEND: { use: string; ids: string[]; keys?: string }[] = [
	{ use: `say`, ids: [], keys: `\`` },
	{ use: `move`, ids: [], keys: `wasd` },
	{ use: `turn`, ids: [`view-before`, `view-next`] },
	{ use: `zoom`, ids: [`zoom`] },
	{ use: `undo`, ids: [`undo`] },
	{ use: `redo`, ids: [`redo`] },
]

/** How many commands the line offers at once. */
const OFFERED = 7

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
export function StatusLine(props: { of: Desk }): SpaElement {
	const { of } = props
	const getCommand = useGetter(of.line)
	const setCommand = useSetter(of.line)
	const getPlace = useGetter(of.place)
	const getHints = useGetter(of.hints)
	const getView = useGetter(of.looking)
	const commands = (): Command[] => of.commands(getPlace().set)
	const matching = (query: string): Command[] =>
		findCommands(commands(), query).slice(0, OFFERED)
	const say = (): void => {
		of.closeHint()
		setState(of.line, { open: true, query: ``, index: 0 })
	}
	/** What a phone has in place of the keys: the same things, to touch. */
	const acts: [icon: IconName, label: string, act: () => void][] = [
		[`command`, `say`, say],
		[`overview`, `zoom`, of.toggleZoom],
		[`undo`, `undo`, of.undo],
		[`redo`, `redo`, of.redo],
	]
	let input: HTMLInputElement | null = null

	const close = (): void => {
		setCommand({ open: false, query: ``, index: 0 })
		input?.closest<HTMLElement>(`desk-world`)?.focus()
	}
	const run = (command: Command | undefined): void => {
		close()
		runCommand(command)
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
				{getPlace().selected > 0 ? <b>{getPlace().selected} selected</b> : null}
			</status-place>
			{/* The two that lead to all the rest come first: a narrow bar keeps them. */}
			<status-keys>
				<span>
					<button type="button" tabIndex={-1} onClick={of.toggleHints}>
						<kbd>?</kbd>
						{getHints() ? `hints` : `hints off`}
					</button>
				</span>
				{LEGEND.map(({ use, ids, keys }) => {
					const named = commands().filter(({ id }) => ids.includes(id))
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
							{named.length === 0 ? (
								<button type="button" tabIndex={-1} onClick={say}>
									<kbd>{keys}</kbd>
									{use}
								</button>
							) : (
								named.map((command) => (
									<button
										key={command.id}
										type="button"
										tabIndex={-1}
										aria-label={titleOf(command)}
										onClick={command.run}
									>
										<kbd>{deskKey(command)}</kbd>
										{named.length === 1 ? use : ``}
									</button>
								))
							)}
							{named.length > 1 ? use : null}
						</span>
					)
				})}
			</status-keys>
			<status-acts>
				{acts.map(([icon, label, act]) => (
					<IconButton
						key={label}
						icon={icon}
						label={label}
						pressed={label === `zoom` ? getView().zoom === `out` : undefined}
						onClick={act}
					/>
				))}
			</status-acts>
			{getPlace().selected > 0 ? (
				<status-count>
					<CountBadge
						count={getPlace().selected}
						label={`${getPlace().selected} selected`}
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
							{titleOf(command)}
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
