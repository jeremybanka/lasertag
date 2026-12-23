/* cspell:disable -- invented people, their work and their letters */

/*
 * The sample: an invented box of letters. Nothing else here imports this file,
 * so it can be deleted once `state.ts` has your own.
 */

import { getState, setState } from "atom.io"

import type { Letter, Writer } from "./data.ts"
import {
	letterList,
	lettersAtom,
	postChoosingAtom,
	postFind,
	postHistoryAtom,
	postNoteAtom,
	postReplyAtom,
	postViews,
	writersAtom,
} from "./state.ts"

/** Open Post room on the sample, as though for the first time. */
export function openSample({ open = false } = {}): void {
	setState(writersAtom, WRITERS)
	setState(lettersAtom, makeLetters())
	setState(postHistoryAtom, { past: [], future: [] })
	setState(postChoosingAtom, false)
	setState(postReplyAtom, undefined)
	setState(postNoteAtom, undefined)
	postFind.reset()
	postViews.reset()
	letterList.reset()
	if (open) letterList.open(getState(letterList.cursor).id)
}

const WRITERS: (Writer & { important: boolean })[] = [
	{
		name: `Ana Ferreira`,
		role: `timetable planning`,
		place: `Central`,
		important: true,
	},
	{
		name: `Kofi Mensah`,
		role: `stations, north`,
		place: `Northfield`,
		important: true,
	},
	{
		name: `Lin Wei`,
		role: `rolling stock`,
		place: `Ashby Junction`,
		important: true,
	},
	{ name: `Priya Raman`, role: `finance`, place: `Central`, important: true },
	{
		name: `Tomás Ortega`,
		role: `signalling`,
		place: `Kelso Road`,
		important: true,
	},
	{
		name: `Mei Tanaka`,
		role: `the app`,
		place: `Harbour East`,
		important: true,
	},
	{
		name: `Wren Okafor`,
		role: `the night mail`,
		place: `Saltings`,
		important: false,
	},
	{
		name: `Pilar Anand`,
		role: `community rail`,
		place: `Fallow Cross`,
		important: false,
	},
	{ name: `Rail news`, role: `a weekly letter`, place: ``, important: false },
	{
		name: `Ticket office`,
		role: `sent by the system`,
		place: ``,
		important: false,
	},
]

/** A letter as it is written: who from, about what, and what it says. */
const LETTERS: [from: number, subject: string, body: string[]][] = [
	[
		0,
		`Winter timetable: the last changes`,
		[
			`The last of the winter changes are in. The 23:40 from Central now runs through to Saltings on Fridays, and the Coast stopping service moves four minutes later from Ashby.`,
			`Could you look over the Northfield pages before Thursday? They go to print on Monday.`,
		],
	],
	[
		1,
		`Lift at Northfield out again`,
		[
			`The lift on platform 2 has stopped again. Engineers are booked for tomorrow morning.`,
			`I've put the step-free notice back up and told the app team. Should we run the shuttle bus from Gorse Hill as before?`,
		],
	],
	[
		2,
		`Two units back from overhaul`,
		[
			`Units 214 and 217 are back from overhaul and passed their tests this afternoon.`,
			`They can go into service on the Harbour loop from Monday, which frees two for the Christmas extras.`,
		],
	],
	[
		3,
		`December figures, first look`,
		[
			`First look at December: fares are up six percent on last year, mostly contactless. Season tickets are flat.`,
			`The full report is due on the 4th. Anything you want in it this time?`,
		],
	],
	[
		4,
		`Signal fault at Kelso Road`,
		[
			`We had a signal fault at Kelso Road between 07:10 and 07:52. Eleven trains were held, the longest for nineteen minutes.`,
			`It was a failed track circuit. Replaced, and running normally since. Report attached.`,
		],
	],
	[
		5,
		`Platform changes on the lock screen`,
		[
			`We'd like to show platform changes on the lock screen, as a live notice. It needs the platform feed about a minute sooner than we get it now.`,
			`Can we talk to the signalling team about it this week?`,
		],
	],
	[
		6,
		`Night mail: carriage heating`,
		[
			`The heating in the third carriage of the night mail failed again last night. Passengers were moved forward at Dunmere.`,
			`It's the same fault as in November.`,
		],
	],
	[
		7,
		`Station garden at Fallow Cross`,
		[
			`The volunteers have finished the garden at Fallow Cross, and the school is painting the fence next week.`,
			`Would you come to open it on the 9th? Twenty minutes, and there will be cake.`,
		],
	],
	[
		8,
		`This week on the rails`,
		[
			`A new viaduct for the valley line, the return of the observation car, and what the timetable of 1962 can teach us about the one of today.`,
		],
	],
	[
		9,
		`Refunds waiting for approval`,
		[
			`Fourteen refunds are waiting for approval, the oldest from the 2nd.`,
			`Approve them from the back office before the end of the week.`,
		],
	],
	[
		0,
		`Christmas Eve last trains`,
		[
			`Last trains on Christmas Eve leave about an hour earlier than usual. The notices are drafted.`,
			`I've kept the 21:15 to Saltings, as we promised the harbour last year.`,
		],
	],
	[
		1,
		`Ticket machines at Harbour East`,
		[
			`Both machines on the east side are taking cards again. The fault was in the reader, not the network.`,
		],
	],
	[
		3,
		`Budget for the new year`,
		[
			`The board meets on the 15th. I need your three things for the new year by the 10th, with a rough cost for each.`,
		],
	],
	[
		4,
		`Resignalling plans, Ashby branch`,
		[
			`The plans for resignalling the Ashby branch are ready to go out for comment.`,
			`It closes the line for four weekends in March. Can we agree the dates before they go?`,
		],
	],
	[
		5,
		`App: crash on older phones`,
		[
			`A crash on older phones when opening saved journeys. About two in a thousand opens.`,
			`The fix is in review and should ship on Thursday.`,
		],
	],
	[
		2,
		`Wheel lathe booked`,
		[
			`The wheel lathe is booked for the 22nd and 23rd. Two units out each day.`,
		],
	],
	[
		7,
		`Thank you from the volunteers`,
		[
			`Just a note to say thank you for the new benches. They are already the most popular thing on the platform.`,
		],
	],
	[
		9,
		`Your season ticket renews soon`,
		[
			`Your season ticket renews on the 1st. Nothing to do if you want it to carry on.`,
		],
	],
	[
		6,
		`Night mail timings in the new year`,
		[
			`From January the night mail leaves Central at 23:55, ten minutes later, to meet the last Coast train.`,
		],
	],
	[
		8,
		`Letters: the lost branch lines`,
		[
			`Readers write in about the branch lines they miss, and the ones they are glad to see the back of.`,
		],
	],
]

/** The box, made the same way every time. */
function makeLetters(seed = 9): Letter[] {
	const now = Date.now()
	const letters: Letter[] = []
	/** Minutes before now. */
	let ago = 4
	for (let n = 0; n < 44; n++) {
		const [from, subject, body] = LETTERS[n % LETTERS.length] ?? LETTERS[0]!
		const writer = WRITERS[from] ?? WRITERS[0]!
		const round = Math.floor(n / LETTERS.length)
		letters.push({
			id: `L${n + 1}`,
			from: writer.name,
			subject: round === 0 ? subject : `Re: ${subject}`,
			body,
			at: now - ago * 60_000,
			unread: ago < 300 && hash(n, 1, seed) < 0.7,
			starred: hash(n, 2, seed) < 0.12,
			place: ago > 1800 && hash(n, 3, seed) < 0.6 ? `done` : `box`,
			important: writer.important,
		})
		ago += Math.round(6 + hash(n, 4, seed) ** 2 * 190)
	}
	return letters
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
