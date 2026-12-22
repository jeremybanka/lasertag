import type { BarHint } from "../../../src/desk/command-keys.ts"

export type {
	BarAsk as FrameAsk,
	BarChoice as FrameChoice,
	BarCommand as FrameCommand,
	BarHint as FrameHint,
} from "../../../src/desk/command-keys.ts"

/** The hint for turning the views, which the frame does: `q e view`. */
export function turning(say: string): BarHint {
	return { of: [`frame:view-before`, `frame:view-next`], say }
}

/** How many of something, in words: `1 issue`, `12 issues`. */
export function countOf(count: number, one: string, many = `${one}s`): string {
	return `${count} ${count === 1 ? one : many}`
}
