/* cspell:disable -- invented people and the work of an invented team */

/*
 * The sample: an invented team and what it has on its plate. Nothing else here
 * imports this file, so it can be deleted once `state.ts` has your own.
 */

import { setState } from "atom.io"

import type { Issue, Label } from "./data.ts"
import { LABELS, PRIORITIES, STATUSES } from "./data.ts"
import {
	dispatchChoiceAtom,
	dispatchFind,
	dispatchLayoutAtom,
	dispatchDeeds,
	dispatchNewAtom,
	dispatchWritingAtom,
	dispatchViews,
	issueList,
	issuesAtom,
	meAtom,
	peopleAtom,
} from "./state.ts"

/** Open Dispatch on the sample, as though for the first time. */
export function openSample(layout: `board` | `list` = `list`): void {
	setState(peopleAtom, [...PEOPLE])
	setState(meAtom, `Lin Wei`)
	setState(issuesAtom, makeIssues())
	setState(dispatchLayoutAtom, layout)
	setState(dispatchChoiceAtom, undefined)
	setState(dispatchNewAtom, ``)
	setState(dispatchWritingAtom, false)
	dispatchDeeds.reset()
	dispatchFind.reset()
	dispatchViews.reset()
	issueList.reset()
}

const PEOPLE = [
	`Ana Ferreira`,
	`Kofi Mensah`,
	`Lin Wei`,
	`Priya Raman`,
	`Tomás Ortega`,
	`Mei Tanaka`,
] as const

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
function makeIssues(seed = 3): Issue[] {
	/** The start of a day, so many days from today. */
	const dayAt = (days: number): number => {
		const day = new Date()
		day.setHours(0, 0, 0, 0)
		return day.setDate(day.getDate() + days)
	}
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
		const changed = -Math.floor(roll(7) ** 2 * 17)
		const due =
			status !== `done` && roll(8) < 0.4
				? dayAt(Math.floor(roll(9) * 14) - 3)
				: undefined
		const opener =
			PEOPLE[Math.floor(roll(10) * PEOPLE.length)] ?? `Ana Ferreira`
		const history: Issue[`history`] = [
			{ at: dayAt(changed - 6), who: opener, what: `opened it` },
		]
		if (who !== undefined) {
			history.push({
				at: dayAt(changed - 3),
				who: opener,
				what: who === opener ? `took it` : `gave it to ${who}`,
			})
		}

		if (status !== `backlog` && status !== `todo`) {
			history.push({
				at: dayAt(changed),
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
			changed: dayAt(changed),
			history,
		})
	}
	return issues
}

/** A number from 0 to 1 that is the same each time it is asked for. */
function hash(x: number, y: number, seed: number): number {
	let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 101, 668265263)
	h = Math.imul(h ^ (seed + 1), 1274126177)
	h ^= h >>> 15
	h = Math.imul(h, 2246822519)
	h ^= h >>> 13
	return (h >>> 0) / 4294967296
}
