import { ROUND } from "./rounds.ts"
import type { Settings } from "./scene.ts"

export type Answer = {
	verdict: `dislike` | `like` | null
	note: string
	/** How the card was set when it was judged. */
	settings: Settings
}

export type Saved = {
	savedAt: number
	current: string
	swapped: boolean
	answers: Record<string, Answer>
}

// Each round keeps its own answers, so a new one can never touch an old one.
const KEY = `overlake-moodboard-${ROUND.id}`
const ENDPOINT = `/verdicts/${ROUND.id}`
const served = location.protocol.startsWith(`http`)

const empty = (): Saved => ({
	savedAt: 0,
	current: ``,
	swapped: false,
	answers: {},
})

/** Whichever copy is newer: this browser's, or the file beside the server. */
export async function load(): Promise<Saved> {
	if (ROUND.record) return structuredClone(ROUND.record)
	let local = empty()
	try {
		local = {
			...local,
			...(JSON.parse(localStorage.getItem(KEY) ?? `{}`) as Saved),
		}
	} catch {
		// Unreadable is the same as nothing saved.
	}
	if (!served) return local
	try {
		const response = await fetch(ENDPOINT)
		if (!response.ok) return local
		const remote = { ...empty(), ...((await response.json()) as Saved) }
		return remote.savedAt > local.savedAt ? remote : local
	} catch {
		return local
	}
}

let queue: Promise<unknown> = Promise.resolve()

/** Saves here at once, then to the file. Says whether the file has it. */
export function save(saved: Saved): Promise<boolean> {
	if (ROUND.record) return Promise.resolve(true)
	saved.savedAt = Date.now()
	const body = JSON.stringify(saved, null, `\t`)
	localStorage.setItem(KEY, body)
	if (!served) return Promise.resolve(true)
	const sent = queue.then(() =>
		fetch(ENDPOINT, {
			method: `POST`,
			headers: { "content-type": `application/json` },
			body,
		}).then(
			(response) => response.ok,
			() => false,
		),
	)
	queue = sent
	return sent
}
