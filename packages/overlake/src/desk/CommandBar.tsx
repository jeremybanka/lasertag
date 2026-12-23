import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCommit } from "@atom.io/spa"

import { CountBadge } from "../CountBadge.tsx"
import {
	commandKeys,
	HOTBAR_KEYS,
	keyShortcut,
	keyShown,
	keysLeft,
	runCommand,
	titleOf,
	unpin,
	whyOff,
} from "../foundations/index.ts"
import { IconButton } from "../IconButton.tsx"
import { SkyWindow } from "../SkyWindow.tsx"
import type {
	BarAsk,
	BarChoice,
	BarCommand,
	BarHint,
	Commands,
} from "./command-keys.ts"
import css from "./CommandBar.module.css"
import { CommandTile } from "./CommandTile.tsx"
import { ShiftHotbar } from "./ShiftHotbar.tsx"

/**
 * The one line of a page that is not content, on its bottom edge: what is in
 * view, the commands pinned to the figures as segments of it, and the keys
 * worth knowing, each a button as well. It opens into a line to type in
 * (`ask`). On a phone, which has no keys to name, it is an application bar,
 * with a few commands as icons and the palette after them.
 *
 * Over it, when there is a choice to make (`choice`), stand the options,
 * numbered, and while Shift is held the ten that are pinned to Shift and a
 * figure.
 *
 * It carries no news: what is done to something is said on that thing.
 */
export function CommandBar(
	props: ForwardableProps<{
		of: Commands
		/** What is in view. */
		name: string
		/** What there is to say of it. */
		said?: Children
		/** How many are selected. */
		count?: number
		/** Which commands are named, with their keys, where there are keys. */
		hints: readonly BarHint[]
		/** Which commands a phone's bar has as icons: three at most. */
		acts: readonly string[]
		ask?: BarAsk
		choice?: BarChoice
	}>,
): SpaElement {
	const { of } = props
	let input: HTMLInputElement | null = null
	onCommit(
		() => props.ask !== undefined,
		(open) => {
			if (open) input?.focus()
			else if (
				document.activeElement === null ||
				document.activeElement === document.body
			)
				of.home()
		},
	)

	/**
	 * What the bar says of each hint: its commands, each with a key of its own
	 * to press, and one word for them all.
	 */
	const hints = (): DrawnHint[] => {
		const all = of.commandsById()
		const left = keysLeft([...all.values()])
		return props.hints.flatMap((hint) => {
			if (typeof hint !== `string` && `keys` in hint)
				return [
					{ id: hint.keys, commands: [], named: hint.keys, say: hint.say },
				]
			const ids = typeof hint === `string` ? [hint] : hint.of
			const found = ids
				.map((id) => all.get(id))
				.filter((each) => each !== undefined)
			if (
				found.length === 0 ||
				found.some((each) => whyOff(each) !== undefined)
			)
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
					say: typeof hint === `string` ? found[0]!.label : hint.say,
				},
			]
		})
	}

	/** Each key is a button that does what it does, and says so to a pointer. */
	const barHint = (hint: DrawnHint): SpaElement => (
		<span key={hint.id}>
			{hint.named === undefined ? null : <kbd>{hint.named}</kbd>}
			{hint.commands.map(({ command, key }) => (
				<button
					key={command.id}
					type="button"
					tabIndex={-1}
					title={titleOf(command)}
					aria-label={titleOf(command)}
					aria-keyshortcuts={keyShortcut(key)}
					onMouseDown={(event) => {
						event.preventDefault()
					}}
					onClick={() => {
						runCommand(command)
					}}
				>
					<kbd>{keyShown(key)}</kbd>
					{hint.commands.length === 1 ? hint.say : ``}
				</button>
			))}
			{hint.commands.length === 1 ? null : hint.say}
		</span>
	)
	/** The figures that hold something that can be done here. */
	const pinned = (): { figure: string; command: BarCommand }[] => {
		const all = of.commandsById()
		return of.getHotbar().flatMap((id, index) => {
			const command = id === null ? undefined : all.get(id)
			const figure = HOTBAR_KEYS[index]
			return command === undefined || figure === undefined
				? []
				: [{ figure, command }]
		})
	}
	/** The commands a phone's bar has as icons, and the palette after them. */
	const acts = (): BarCommand[] => {
		const all = of.commandsById()
		return [...props.acts.slice(0, 3), of.say.id].flatMap(
			(id) => all.get(id) ?? [],
		)
	}

	return (
		<command-bar
			class={css.class}
			data-ask={props.ask === undefined ? undefined : ``}
			data-pinned={pinned().length === 0 ? undefined : ``}
		>
			<SkyWindow />
			{props.choice === undefined ? null : (
				<bar-choice role="group" aria-label={props.choice.label}>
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
				</bar-choice>
			)}
			<bar-said>
				<b>{props.name}</b>
				{props.said}
				{(props.count ?? 0) > 0 ? <b>{props.count} selected</b> : null}
			</bar-said>
			<bar-pins>
				<bar-hotbar role="group" aria-label="Pinned">
					{pinned().map(({ figure, command }) => (
						<CommandTile
							key={figure}
							size="bar"
							figure={figure}
							command={command}
							disabled={whyOff(command) !== undefined}
							onPress={() => {
								runCommand(command)
							}}
							onAsk={() => {
								of.setHotbar(unpin(of.getHotbar(), command.id))
							}}
						/>
					))}
				</bar-hotbar>
				<ShiftHotbar
					up={
						of.getShift() &&
						of.getPalette().stage !== `open` &&
						props.ask === undefined &&
						props.choice === undefined
					}
					hotbar={of.getHotbar()}
					commands={of.commands()}
					onRun={runCommand}
					onAsk={(command) => {
						of.setHotbar(unpin(of.getHotbar(), command.id))
					}}
				/>
			</bar-pins>
			<bar-keys>
				<keys-line>{hints().map(barHint)}</keys-line>
				{barHint({
					id: of.say.id,
					commands: [{ command: of.say, key: commandKeys(of.say)[0] ?? `` }],
					say: of.say.label,
				})}
			</bar-keys>
			<bar-acts>
				{acts().map((command) =>
					command.icon === undefined ? null : (
						<IconButton
							key={command.id}
							icon={command.icon}
							label={titleOf(command)}
							pressed={command.on}
							disabled={whyOff(command) !== undefined}
							onClick={() => {
								runCommand(command)
							}}
						/>
					),
				)}
			</bar-acts>
			{props.count !== undefined && props.count > 0 ? (
				<bar-count>
					<CountBadge count={props.count} label={`${props.count} selected`} />
				</bar-count>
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
		</command-bar>
	)
}

/** A hint on the bar, ready to draw: see `BarHint`. */
type DrawnHint = {
	id: string
	commands: { command: BarCommand; key: string }[]
	/** Keys that are only named, where no command has them. */
	named?: string
	say: string
}

/**
 * The keys a few commands that go together are named by: the first that
 * all of them still have in the same place (`q e`, `w s`), or else the first each has.
 */
function together(
	commands: readonly BarCommand[],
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
