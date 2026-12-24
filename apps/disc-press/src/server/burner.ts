/** What burns a disc: a drive in this machine, or a burner somewhere else. */
import type { Burn, Drive, Media } from "../model/protocol.ts"

export type Image = {
	pressing: string
	name: string
	file: string
	bytes: number
	/** Its SHA-256. */
	digest: string
}

export type Burner = {
	drives: () => Drive[]
	burns: () => Burn[]
	/** Why the drives cannot be asked about, if they cannot. */
	error: () => string | undefined
	burn: (image: Image, drive: string) => Promise<Burn>
	/** Only one that has not begun to write can be called off. */
	cancel: (id: string) => Promise<void>
	/** Whether a drive in this machine is at work, and is not to be stopped. */
	writing: () => boolean
	close: () => void
}

/** The name that xorriso has for a disc with none. */
const UNNAMED = `ISOIMAGE`

/** What xorriso says of the disc in a drive. */
export function readMedia(said: string): Media {
	if (/no medium|not ready|no media|medium not present/i.test(said))
		return { state: `absent` }
	const find = (pattern: RegExp): string | undefined =>
		pattern.exec(said)?.[1]?.trim()
	const status = find(/Media status\s*:\s*(.+)/i) ?? ``
	const blocks = Number(find(/Media capacity\s*:\s*(\d+)s/i))
	// Before anything is on it, a disc says how much of it is free instead.
	const free = Number(find(/(\d+)s\s+(?:free|remaining)/i))
	const room = blocks > 0 ? blocks : free
	const state = /blank/i.test(status)
		? `blank`
		: /appendable/i.test(status)
			? `appendable`
			: /written|closed/i.test(status)
				? `written`
				: /cannot|unable/i.test(said)
					? `absent`
					: `unknown`
	const label = find(/Volume id\s*:\s*'?([^'\n]*)'?/i)
	return {
		state,
		type: find(/Media current\s*:\s*(.+)/i),
		bytes: room > 0 ? room * 2048 : undefined,
		label: label === `` || label === UNNAMED ? undefined : label,
	}
}

/** How much is written, from 0 to 1, if a line of xorriso's says so. */
export function readWritten(line: string): number | undefined {
	const sizes = /([\d.]+)\s+of\s+([\d.]+)\s+MB written/i.exec(line)
	if (sizes !== null) {
		const share = Number(sizes[1]) / Number(sizes[2])
		return Number.isFinite(share) ? Math.min(1, share) : undefined
	}
	const hundredths = /([\d.]+)%\s+done/i.exec(line)
	return hundredths === null ? undefined : Number(hundredths[1]) / 100
}
