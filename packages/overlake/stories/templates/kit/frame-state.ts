import { atomFamily } from "atom.io"

import type { Hotbar } from "../../../src/foundations/index.ts"
import { EMPTY_HOTBAR } from "../../../src/foundations/index.ts"

/**
 * The palette of a frame, while it is open: what is typed, which command is
 * offered first, and, while a command is being pinned, which one.
 */
export type FramePalette = {
	open: boolean
	query: string
	index: number
	pinning: string | undefined
}

export const framePaletteAtoms = atomFamily<FramePalette, string>({
	key: `framePalette`,
	default: { open: false, query: ``, index: 0, pinning: undefined },
})

/** The commands pinned to a frame's figures, by the frame's name. */
export const frameHotbarAtoms = atomFamily<Hotbar, string>({
	key: `frameHotbar`,
	default: EMPTY_HOTBAR,
})

/** Where a frame's hotbar is kept between visits. */
export function hotbarKept(title: string): string {
	return `overlake:hotbar:${title}`
}
