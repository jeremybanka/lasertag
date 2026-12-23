import {
	onCleanup,
	onMount,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import type { Command, Hotbar, KeyPress } from "../foundations/index.ts"
import {
	checkCommands,
	commandFor,
	hotbarOf,
	opensPalette,
	slotKey,
} from "../foundations/index.ts"
import type { IconName } from "../icons.ts"
import {
	hotbarAtoms,
	PALETTE_AWAY,
	paletteAtoms,
	shiftAtoms,
} from "../state/desk.ts"

/** One thing that can be done, with an icon of ours if it has one. */
export type BarCommand = Command<IconName>

/**
 * A hint on the bar: a command, by its id, said with its key; a few that go
 * together, said as one, with a key of each: `w s move`; or keys that are no
 * command's, which are only named.
 */
export type BarHint =
	| string
	| { of: readonly string[]; say: string }
	| { keys: string; say: string }

/** The hint for moving through a list: `w s move`. */
export function moving(say = `move`): BarHint {
	return { of: [`previous`, `next`], say }
}

/** The hint for turning a frame's views: `q e view`. */
export function turning(say = `view`): BarHint {
	return { of: [`frame:view-before`, `frame:view-next`], say }
}

/** The bar's line to type in, while it is open. */
export type BarAsk = {
	/** The word before it, set as the bar's other names are. */
	label: string
	placeholder: string
	value: string
	onInput: (value: string) => void
	/**
	 * Enter is done with what was typed, and Escape leaves the line. If they
	 * wrote something, and did not only look for it, keep it for when they are
	 * back.
	 */
	onEnd: (keep: boolean) => void
}

/**
 * A few things to choose between, offered over the bar: a key and a word
 * each, near the thumb and with what they are for still in view.
 */
export type BarChoice = {
	label: string
	options: readonly string[]
	/** The option that is chosen now, if one is. */
	current?: string | undefined
	onPick: (option: string) => void
	onLeave: () => void
}

/** Whether the keyboard's chords are Command's, not Control's. */
export const MAC_LIKE =
	typeof navigator !== `undefined` && /Mac|iPhone|iPad/.test(navigator.platform)

/** Everything that can be done somewhere, and the ways to it: `useCommands`. */
export type Commands = ReturnType<typeof useCommands>

/**
 * One list of commands, and every way a person has to them: their keys, the
 * figures they are pinned to, the palette and the bar. `CommandBar` and
 * `CommandPalette` draw it, and `press` hears the keys.
 *
 * To the commands it is given it adds `say`, which opens the palette. A list
 * with a fault in it, such as a label of three words, throws and says so.
 */
export function useCommands(config: {
	/** Whose they are: what the hotbar is kept under between visits. */
	name: string
	/** All that can be done, the most particular first. */
	commands: () => readonly BarCommand[]
	/** What the figures hold until a person pins their own: commands' ids. */
	hotbar?: readonly (string | null)[] | undefined
	/** Give the keys back to whatever they belong to. */
	home: () => void
}) {
	const { name, home } = config
	const key = useId()
	const dispose = useDisposal()
	const getPalette = useGetter(paletteAtoms, key)
	const setPalette = useSetter(paletteAtoms, key)
	const getPinned = useGetter(hotbarAtoms, name)
	const setHotbar = useSetter(hotbarAtoms, name)
	const offered = hotbarOf(config.hotbar ?? [])
	const getHotbar = (): Hotbar => getPinned() ?? offered
	const getShift = useGetter(shiftAtoms, key)
	const holdShift = useSetter(shiftAtoms, key)
	const open = (): void => {
		setPalette({ ...PALETTE_AWAY, stage: `open` })
	}
	const say: BarCommand = {
		id: `say`,
		label: `say`,
		title: `say what to do`,
		icon: `command`,
		role: `palette`,
		words: [`palette`, `commands`],
		run: open,
	}
	const commands = (): BarCommand[] => [...config.commands(), say]
	const wrong = checkCommands(commands())
	if (wrong.length > 0) throw new Error(`${name}: ${wrong.join(`; `)}`)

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
		for (const family of [paletteAtoms, shiftAtoms]) dispose(family, key)
	})

	return {
		key,
		home,
		say,
		commands,
		/**
		 * The same by their ids, to look up several: `commands` makes the list
		 * anew each time it is asked for, and `byId` asks for it each time.
		 */
		commandsById: (): ReadonlyMap<string, BarCommand> =>
			new Map(commands().map((command) => [command.id, command])),
		byId: (id: string | null | undefined): BarCommand | undefined =>
			commands().find((command) => command.id === id),
		getPalette,
		getHotbar,
		getShift,
		holdShift,
		setPalette,
		setHotbar,
		/** A key went down: the command it is for, to run, if there is one. */
		press: (
			event: KeyPress & { code?: string | undefined },
		): BarCommand | undefined => {
			// Held with another modifier, Shift is part of somebody else's chord.
			holdShift(
				event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey,
			)
			return opensPalette(event, MAC_LIKE)
				? say
				: commandFor(event, commands(), getHotbar())
		},
	}
}

/**
 * The figure that does a command, for as long as that is what is pinned to it:
 * `1`. It is for what does the same as a command and would say its key.
 * `name` and `hotbar` are those of the frame that has the command.
 */
export function useFigures(
	name: string,
	hotbar: readonly (string | null)[],
): (command: string) => string | undefined {
	const getPinned = useGetter(hotbarAtoms, name)
	const offered = hotbarOf(hotbar)
	return (command) => slotKey((getPinned() ?? offered).indexOf(command))
}
