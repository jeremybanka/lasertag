import { atomFamily } from "atom.io"

import type { Command, Hotbar } from "../../../src/foundations/index.ts"
import { EMPTY_HOTBAR } from "../../../src/foundations/index.ts"
import type { IconName } from "../../../src/icons.ts"

/** One thing a template can do: see `Command`. */
export type FrameCommand = Command<IconName>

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
