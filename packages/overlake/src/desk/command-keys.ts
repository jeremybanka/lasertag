import { onCleanup, onMount, useDisposal, useGetter, useId } from "@atom.io/spa"
import { atomFamily, setState } from "atom.io"

import type { Command, Hotbar, KeyPress } from "../foundations/index.ts"
import {
	checkCommands,
	commandFor,
	EMPTY_HOTBAR,
	hotbarOf,
	opensPalette,
	readHotbar,
} from "../foundations/index.ts"
import type { IconName } from "../icons.ts"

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

/** The bar's line to type in, while it is open. */
export type BarAsk = {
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
export type BarChoice = {
	label: string
	options: readonly string[]
	/** The option that is chosen now, if one is. */
	current?: string | undefined
	onPick: (option: string) => void
	onLeave: () => void
}

/**
 * The palette: whether it is there, what is typed, which command is offered
 * first, and, while a command is being pinned, which one. While it is
 * leaving it has done its work, and only its storyboard is left.
 */
export type PaletteState = {
	stage: `away` | `leaving` | `open`
	query: string
	index: number
	pinning: string | undefined
}

export const PALETTE_AWAY: PaletteState = {
	stage: `away`,
	query: ``,
	index: 0,
	pinning: undefined,
}

export const paletteAtoms = atomFamily<PaletteState, string>({
	key: `overlakeDeskPalette`,
	default: PALETTE_AWAY,
})
/**
 * What is pinned to the figures, and to Shift and each, by whose it is: so
 * that whatever a figure is for can say which it is.
 */
export const hotbarAtoms = atomFamily<Hotbar, string>({
	key: `overlakeDeskHotbar`,
	default: EMPTY_HOTBAR,
})
const shiftAtoms = atomFamily<boolean, string>({
	key: `overlakeDeskShift`,
	default: false,
})

/** Whether the keyboard's chords are Command's, not Control's. */
export const MAC_LIKE =
	typeof navigator !== `undefined` && /Mac|iPhone|iPad/.test(navigator.platform)

/** Where a hotbar is kept between visits. */
function keptAt(name: string): string {
	return `overlake:hotbar:${name}`
}

function keptHotbar(name: string): Hotbar | undefined {
	try {
		return readHotbar(localStorage.getItem(keptAt(name)))
	} catch {
		return undefined
	}
}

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
	const getHotbar = useGetter(hotbarAtoms, name)
	const getShift = useGetter(shiftAtoms, key)
	const holdShift = (held: boolean): void => {
		setState(shiftAtoms, key, held)
	}
	const open = (): void => {
		setState(paletteAtoms, key, { ...PALETTE_AWAY, stage: `open` })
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
	setState(hotbarAtoms, name, keptHotbar(name) ?? hotbarOf(config.hotbar ?? []))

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
		byId: (id: string | null | undefined): BarCommand | undefined =>
			commands().find((command) => command.id === id),
		getPalette,
		getHotbar,
		getShift,
		holdShift,
		setHotbar: (hotbar: Hotbar): void => {
			setState(hotbarAtoms, name, hotbar)
			try {
				localStorage.setItem(keptAt(name), JSON.stringify(hotbar))
			} catch {
				// A browser that keeps nothing keeps the figures for this visit only.
			}
		},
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
