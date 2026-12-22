/* cspell:disable -- invented people and the work of an invented team */

import { hash } from "../../../src/random.ts"

export const STATUSES = [`backlog`, `todo`, `doing`, `review`, `done`] as const
export type Status = (typeof STATUSES)[number]

/** From most to least pressing; `none` is not yet weighed. */
export const PRIORITIES = [`urgent`, `high`, `medium`, `low`, `none`] as const
export type Priority = (typeof PRIORITIES)[number]

export const LABELS = [`bug`, `feature`, `polish`, `docs`, `speed`] as const
export type Label = (typeof LABELS)[number]

export const PEOPLE = [
	`Ana Ferreira`,
	`Kofi Mensah`,
	`Lin Wei`,
	`Priya Raman`,
	`Tomás Ortega`,
	`Mei Tanaka`,
] as const

/** Something that happened to an issue, newest last. */
type Happening = { day: number; who: string; what: string }

export type Issue = {
	id: string
	title: string
	about: string
	status: Status
	priority: Priority
	labels: Label[]
	/** Who has it, or nobody. */
	who: string | undefined
	/** The day it is due, counted from the first of December, if it has one. */
	due: number | undefined
	/** The day it last changed, counted the same way. */
	changed: number
	history: Happening[]
}

/** Today, counted from the first of December: the eighteenth. */
export const TODAY = 17

/** What the team behind a timetable app has on its plate. */
const WORK: [title: string, label: Label, about: string][] = [
	[
		`Departure board drops the last train after midnight`,
		`bug`,
		`Trains leaving after 00:00 are filed under the next day and vanish from tonight's board.`,
	],
	[
		`Platform changes arrive after the train does`,
		`bug`,
		`The push for a platform change can land minutes late on a busy evening.`,
	],
	[
		`Railcard number refuses spaces`,
		`bug`,
		`People type it as it is printed, in fours. Accept any spacing.`,
	],
	[
		`Delay reasons are cut off on small phones`,
		`polish`,
		`The reason runs past the edge of the row at 320 pixels.`,
	],
	[
		`Saved journeys forget the return leg`,
		`bug`,
		`Saving a return keeps only the way out.`,
	],
	[
		`Offline timetable for the whole network`,
		`feature`,
		`Keep the week's timetable on the phone for tunnels and the underground.`,
	],
	[
		`Seat map for long-distance trains`,
		`feature`,
		`Show which coaches are quiet and where the free seats are.`,
	],
	[
		`Search suggests closed stations`,
		`bug`,
		`Stations closed for works still come up first.`,
	],
	[
		`Journey planner is slow across the border`,
		`speed`,
		`Plans that cross into the next network take seconds to come back.`,
	],
	[
		`Explain off-peak hours where they apply`,
		`docs`,
		`People ask what counts as off-peak on each line.`,
	],
	[
		`Accessibility notes per station`,
		`feature`,
		`Step-free routes, lifts out of order, staffed hours.`,
	],
	[
		`Ticket barcode too dim at night`,
		`bug`,
		`Turn the screen up while a ticket is showing.`,
	],
	[
		`Group bookings over nine people`,
		`feature`,
		`The form stops at nine travellers.`,
	],
	[
		`Cold start takes four seconds`,
		`speed`,
		`Most of it is loading every line's map at once.`,
	],
	[
		`Weekend engineering works banner`,
		`feature`,
		`Say plainly, at the top, which lines are closed this weekend.`,
	],
	[
		`Line colors differ between map and list`,
		`polish`,
		`The list uses an older palette for three of the lines.`,
	],
	[
		`Refund status shows the wrong date`,
		`bug`,
		`The date refunds were asked for is shown as the date paid.`,
	],
	[
		`Write up the timetable import`,
		`docs`,
		`How the nightly import works, and what to do when it fails.`,
	],
	[
		`Bike spaces on regional trains`,
		`feature`,
		`Let people reserve a bike space with the seat.`,
	],
	[
		`Live map stutters when zooming out`,
		`speed`,
		`Every train's marker is redrawn on each frame.`,
	],
	[
		`Arrival alarms go off twice`,
		`bug`,
		`One from the phone, one from the watch.`,
	],
	[
		`Split tickets where they are cheaper`,
		`feature`,
		`Offer two tickets where they cost less than one.`,
	],
	[
		`Strike days in the journey planner`,
		`feature`,
		`Plan around a strike timetable when one is published.`,
	],
	[
		`Tidy the settings page`,
		`polish`,
		`Group the settings and drop the two nobody uses.`,
	],
	[
		`Contactless fares guide`,
		`docs`,
		`What a tap costs on each line, and the daily cap.`,
	],
	[
		`Station search ignores accents`,
		`bug`,
		`Typing "Malmo" should find Malmö.`,
	],
	[
		`Trip sharing link expires too soon`,
		`bug`,
		`Shared trips stop opening after an hour.`,
	],
	[
		`Crowding forecast per carriage`,
		`feature`,
		`How full each carriage is likely to be.`,
	],
	[
		`Ticket wallet scrolls slowly with many tickets`,
		`speed`,
		`A season of tickets makes the wallet stutter.`,
	],
	[
		`Round the fare figures consistently`,
		`polish`,
		`Some screens round to the cent and some don't.`,
	],
	[
		`Dark mode for the departure board`,
		`polish`,
		`The board is the one bright screen left at night.`,
	],
	[
		`Replacement bus stops on the map`,
		`feature`,
		`Where the replacement bus actually stops.`,
	],
	[
		`Password reset mail lands in spam`,
		`bug`,
		`Our sender is missing a record.`,
	],
	[
		`Explain delay repay`,
		`docs`,
		`When people are owed money back, and how to claim it.`,
	],
	[
		`Next-train widget for the home screen`,
		`feature`,
		`The next three departures from a chosen stop.`,
	],
]

/** Every issue the team has, made the same way every time. */
export function makeIssues(seed = 3): Issue[] {
	const issues: Issue[] = []
	const count = WORK.length * 4
	for (let n = 0; n < count; n++) {
		const roll = (k: number): number => hash(n, k, seed)
		const [title, label, about] = WORK[n % WORK.length] ?? WORK[0]!
		const round = Math.floor(n / WORK.length)
		const status =
			STATUSES[
				Math.min(4, Math.floor(roll(1) ** (round === 0 ? 0.7 : 1.4) * 5))
			] ?? `backlog`
		const priority =
			PRIORITIES[Math.min(4, Math.floor(roll(2) ** 0.8 * 5))] ?? `none`
		const labels: Label[] = [label]
		if (roll(3) < 0.25) {
			const extra = LABELS[Math.floor(roll(4) * LABELS.length)] ?? `polish`
			if (extra !== label) labels.push(extra)
		}
		const who =
			status === `backlog` && roll(5) < 0.6
				? undefined
				: PEOPLE[Math.floor(roll(6) * PEOPLE.length)]
		const changed = Math.max(0, TODAY - Math.floor(roll(7) ** 2 * 17))
		const due =
			status !== `done` && roll(8) < 0.4
				? TODAY - 3 + Math.floor(roll(9) * 14)
				: undefined
		const opener =
			PEOPLE[Math.floor(roll(10) * PEOPLE.length)] ?? `Ana Ferreira`
		const history: Happening[] = [
			{ day: Math.max(0, changed - 6), who: opener, what: `opened it` },
		]
		if (who !== undefined) {
			history.push({
				day: Math.max(0, changed - 3),
				who: opener,
				what: who === opener ? `took it` : `gave it to ${who}`,
			})
		}

		if (status !== `backlog` && status !== `todo`) {
			history.push({
				day: changed,
				who: who ?? opener,
				what: `moved it to ${status}`,
			})
		}
		issues.push({
			id: `DSP-${101 + n}`,
			// The same work comes round on other parts of the app.
			title:
				round === 0
					? title
					: `${title} (${[`ios`, `android`, `web`][round - 1] ?? `web`})`,
			about,
			status,
			priority,
			labels,
			who,
			due,
			changed,
			history,
		})
	}
	return issues
}

/** A day counted from the first of December, as the list says it. */
export function dayOf(day: number): string {
	if (day === TODAY) return `today`
	if (day === TODAY - 1) return `yesterday`
	if (day === TODAY + 1) return `tomorrow`
	return `${day + 1} dec`
}
