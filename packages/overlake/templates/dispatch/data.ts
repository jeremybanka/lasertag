/** The places an issue can be, in the order the work goes. */
export const STATUSES = [`backlog`, `todo`, `doing`, `review`, `done`] as const
export type Status = (typeof STATUSES)[number]

/** From most to least pressing; `none` is not yet weighed. */
export const PRIORITIES = [`urgent`, `high`, `medium`, `low`, `none`] as const
export type Priority = (typeof PRIORITIES)[number]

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

/** Whether an issue was due before today, and is not done. */
export function isLate({ due, status }: Issue): boolean {
	return (
		due !== undefined &&
		status !== `done` &&
		due < new Date().setHours(0, 0, 0, 0)
	)
}
