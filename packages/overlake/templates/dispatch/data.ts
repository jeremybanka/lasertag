/** The places an issue can be, in the order the work goes. */
export const STATUSES = [`backlog`, `todo`, `doing`, `review`, `done`] as const
export type Status = (typeof STATUSES)[number]

/**
 * Work that is over. It is out of view until it is asked for, and is never late.
 * If your work has no such place, make this `undefined`.
 */
export const DONE: Status | undefined = `done`

/** From most to least pressing; `none` is not yet weighed. */
export const PRIORITIES = [`urgent`, `high`, `medium`, `low`, `none`] as const
export type Priority = (typeof PRIORITIES)[number]

/** The mark each has on its row: so many bars, or an alarm. */
export const PRIORITY_MARKS: Record<Priority, 0 | 1 | 2 | 3 | `alarm`> = {
	urgent: `alarm`,
	high: 3,
	medium: 2,
	low: 1,
	none: 0,
}

export const LABELS = [`bug`, `feature`, `polish`, `docs`, `speed`] as const
export type Label = (typeof LABELS)[number]

/** One issue. Its moments are in milliseconds since the epoch. */
export type Issue = {
	id: string
	title: string
	about: string
	status: Status
	priority: Priority
	labels: Label[]
	/** Who has it, by name, or nobody. */
	who: string | undefined
	/** The day it is due, if it has one. */
	due: number | undefined
	/** When it last changed. */
	changed: number
	/** What has happened to it, newest last. */
	history: { at: number; who: string; what: string }[]
}

/** Whether an issue was due before today, and is not over. */
export function isLate({ due, status }: Issue): boolean {
	return (
		due !== undefined &&
		status !== DONE &&
		due < new Date().setHours(0, 0, 0, 0)
	)
}
