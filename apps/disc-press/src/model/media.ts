/** What is in a drive, and whether it will do. */
import type { Drive, Media } from "./protocol.ts"

/** Why a disc will not do, if it will not. */
export function whyNot(media: Media, bytes: number): string | undefined {
	if (media.state === `absent`) return `put in a blank disc`
	if (media.state !== `blank`) return `the disc in it is not blank`
	if (media.bytes !== undefined && media.bytes < bytes)
		return `the disc in it is too small`
	return undefined
}

/** What is in a drive, in words: `blank DVD+R, 4.7 GB`. */
export function mediaSaid({ media, online }: Drive): string {
	if (!online) return `away`
	const kind = media.type ?? `disc`
	if (media.state === `absent`) return `empty`
	if (media.state === `unknown`) return `a disc that cannot be read`
	if (media.state === `blank`)
		return [
			`blank ${kind}`,
			...(media.bytes ? [sizeSaid(media.bytes)] : []),
		].join(`, `)
	return [kind, media.label ?? `already written`].join(`, `)
}

export function sizeSaid(bytes: number): string {
	if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`
	if (bytes >= 1e6) return `${Math.round(bytes / 1e6)} MB`
	return `${Math.max(1, Math.round(bytes / 1e3))} kB`
}
