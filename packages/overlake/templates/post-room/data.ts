/** Someone who writes, and what the reader knows of them. */
export type Writer = {
	name: string
	role: string
	/** Where they are, if it is known. */
	place: string
}

/** One letter in the box. */
export type Letter = {
	id: string
	/** Who it is from, by name. */
	from: string
	subject: string
	/** What it says, a paragraph each. */
	body: string[]
	/** When it came, in milliseconds since the epoch. */
	at: number
	unread: boolean
	starred: boolean
	/** Where it is: in the box, put off until later, done with, or thrown out. */
	place: `box` | `done` | `later` | `out`
	/** When it comes back, for one put off. */
	back?: string | undefined
	/** From someone who matters to the reader, or not: the box is split by it. */
	important: boolean
}

/** When a letter that is put off can come back. */
export const WHEN = [
	`later today`,
	`tomorrow`,
	`next week`,
	`on reply`,
] as const
