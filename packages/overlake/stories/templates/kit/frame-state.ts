import { atomFamily } from "atom.io"

import type { Command, Hotbar } from "../../../src/foundations/index.ts"
import { EMPTY_HOTBAR } from "../../../src/foundations/index.ts"
import type { IconName } from "../../../src/icons.ts"

/** One thing a template can do: see `Command`. */
export type FrameCommand = Command<IconName>

/**
 * A hint on the bar: a command, by its id, said with its key; or a few that
 * go together, said as one, with a key of each: `w s move`.
 */
export type FrameHint = string | { of: readonly string[]; say: string }

/** The hint for turning the views, which the frame does: `q e view`. */
export function turning(say: string): FrameHint {
	return { of: [`frame:view-before`, `frame:view-next`], say }
}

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

/** How many of something, in words: `1 issue`, `12 issues`. */
export function countOf(count: number, one: string, many = `${one}s`): string {
	return `${count} ${count === 1 ? one : many}`
}

/**
 * The palette of a frame: whether it is there, what is typed, which command
 * is offered first, and, while a command is being pinned, which one. While
 * it is leaving it has done its work, and only its storyboard is left.
 */
export type FramePaletteState = {
	stage: `away` | `leaving` | `open`
	query: string
	index: number
	pinning: string | undefined
}

export const PALETTE_AWAY: FramePaletteState = {
	stage: `away`,
	query: ``,
	index: 0,
	pinning: undefined,
}

export const framePaletteAtoms = atomFamily<FramePaletteState, string>({
	key: `framePalette`,
	default: PALETTE_AWAY,
})

/** The commands pinned to a frame's figures, and to Shift and each, by the frame's name. */
export const frameHotbarAtoms = atomFamily<Hotbar, string>({
	key: `frameHotbar`,
	default: EMPTY_HOTBAR,
})

/** Whether Shift is held in a frame, by the frame's name. */
export const frameShiftAtoms = atomFamily<boolean, string>({
	key: `frameShift`,
	default: false,
})

/** Where a frame's hotbar is kept between visits. */
export function hotbarKept(title: string): string {
	return `overlake:hotbar:${title}`
}

/** Whether the keyboard's chords are Command's, not Control's. */
export const MAC_LIKE =
	typeof navigator !== `undefined` && /Mac|iPhone|iPad/.test(navigator.platform)
