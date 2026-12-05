/* cspell:disable -- invented people, places, songs and stops */
import type { AccentHue } from "../../src/colorclock.ts"

/** One line of a timetable: a figure, a name, a remark, and a figure. */
export type DeskRowData = {
	id: string
	lead: string
	primary: string
	secondary: string
	tail: string
	flagged: boolean
	unread: boolean
}

/** One view a column can turn to: a list, or the part of one that is marked. */
export type DeskPivot = {
	name: string
	list: string
	only?: `flagged` | `unread`
}

type DeskColumnPlan = { weight: number; pivots: DeskPivot[] }

/** A place on the desk. Each has its own hour of the Colorclock. */
export type DeskSpacePlan = {
	name: string
	hue: AccentHue
	count: string
	news: [front: string, back: string]
	columns: DeskColumnPlan[]
}

const PEOPLE = [
	`Ana Ferreira`,
	`Kofi Mensah`,
	`Lin Wei`,
	`Priya Raman`,
	`Tomás Ortega`,
	`Ingrid Solberg`,
	`Yusuf Demir`,
	`Mei Tanaka`,
	`Clara Novak`,
	`Rafael Lima`,
	`Samir Haddad`,
	`Greta Lindqvist`,
	`Diego Morales`,
	`Noor Rahman`,
	`Mateo Rossi`,
	`Sana Qureshi`,
	`Jonas Weber`,
	`Aiko Mori`,
	`Lucía Vargas`,
	`Emeka Obi`,
	`Studio B`,
] as const

const SUBJECTS = [
	`Prints for six`,
	`Proofs are back from the press`,
	`Re: grid for the timetable`,
	`Type specimen, second round`,
	`Invoice 2041`,
	`Keys to the studio`,
	`Lunch on Thursday?`,
	`Signage photos from the platform`,
	`Kerning pairs to check`,
	`Poster sizes for the station`,
	`Re: Re: the blue`,
	`Rights for the cover image`,
	`No trains on Friday`,
	`Draft three, attached`,
	`Minutes from Monday`,
	`Out of the office until the 9th`,
	`Paper samples arrived`,
] as const

const PLACES = [`Mobile`, `Work`, `Home`, `Studio`, `Front desk`] as const
const CITIES = [
	`Lisbon`,
	`Accra`,
	`Taipei`,
	`Chennai`,
	`Oslo`,
	`Ankara`,
	`Kyoto`,
	`Prague`,
	`Recife`,
	`Beirut`,
] as const

const DOINGS = [
	`posted 3 photos`,
	`is at Harbour Street`,
	`changed a number`,
	`joined Type Club`,
	`shared a timetable`,
	`replied to Lin Wei`,
	`added a birthday`,
	`left a note`,
] as const

const GROUPS = [
	`Type Club`,
	`Studio B`,
	`Family`,
	`Platform 3`,
	`Print shop`,
	`Thursday lunch`,
	`Night shift`,
	`Neighbours`,
] as const

const EVENTS = [
	`Design review`,
	`Stand-up`,
	`Press check`,
	`Lunch with Ana`,
	`Type Club`,
	`Call the printer`,
	`Signage walk-through`,
	`Dentist`,
	`Train to Northgate`,
	`Portfolio hour`,
	`Budget, third pass`,
	`Pick up proofs`,
] as const

const ROOMS = [
	`Room 4`,
	`Studio B`,
	`Harbour Street`,
	`Platform 3`,
	`Canteen`,
	`By phone`,
] as const

const TASKS = [
	`Redraw the route map`,
	`Check kerning on the numerals`,
	`Send invoice 2041`,
	`Order paper samples`,
	`Book the press`,
	`Write captions for the posters`,
	`Proof the timetable`,
	`Renew the font licence`,
	`Photograph platform signs`,
	`Reply to Kofi`,
	`Archive last season`,
	`Export the specimen`,
] as const

const PROJECTS = [
	`Timetable`,
	`Signage`,
	`Specimen`,
	`Studio`,
	`Posters`,
] as const
const DAYS = [`Thu`, `Fri`, `Sat`, `Mon`, `Tue`, `Wed`] as const

const STOPS = [
	`Northgate`,
	`Harbour`,
	`Museum Quarter`,
	`Central`,
	`Overlake`,
	`Foundry Row`,
	`University`,
	`Airport`,
	`Old Mill`,
	`Riverside`,
	`Market Square`,
	`Lighthouse`,
] as const

const SERVICE = [
	`on time`,
	`on time`,
	`on time`,
	`+4`,
	`on time`,
	`+11`,
	`on time`,
	`cancelled`,
] as const

const ALERTS = [
	`Lift out of service`,
	`Shorter trains this week`,
	`Platform change`,
	`No service after 23:00`,
	`Replacement buses`,
	`Engineering works`,
] as const

const SONGS = [
	`Slow Signal`,
	`Paper Lanterns`,
	`Overlake`,
	`Night Timetable`,
	`Halftone`,
	`Second Platform`,
	`Blue Hour`,
	`Kerning`,
	`Low Tide`,
	`Glass Elevator`,
	`Ordinary Light`,
	`Last Departure`,
	`Small Hours`,
	`Foundry Row`,
] as const

const ARTISTS = [
	`The Wayfinders`,
	`Mira Sol`,
	`Half Past`,
	`Quiet Cars`,
	`Odd Numbers`,
	`Semilight`,
	`Paper Moon Club`,
] as const

const ALBUMS = [
	`Grid`,
	`All Stations`,
	`Lowercase`,
	`Margins`,
	`Northbound`,
	`Soft Edges`,
] as const

const NOTES = [
	`Timetable grid`,
	`Questions for the printer`,
	`Colour by line`,
	`Things Kofi said`,
	`Reading list`,
	`Poster copy`,
	`Signage audit`,
	`Thursday`,
	`Type sizes that worked`,
	`Ideas for the lobby`,
	`Packing`,
	`Open questions`,
] as const

const OPENINGS = [
	`Twelve columns, three for the times`,
	`Ask about the uncoated stock`,
	`Each line keeps its colour everywhere`,
	`Dense is fine if it lines up`,
	`Tschichold, then the timetable book`,
	`Fewer words. Bigger words.`,
	`Platform 3 still has the old arrows`,
	`Lunch, proofs, train at six`,
	`Fifteen for rows, thirty for heads`,
	`A departure board, but for people`,
] as const

const FILES = [
	`timetable-v7.pdf`,
	`route-map.svg`,
	`specimen.otf`,
	`platform-3.jpg`,
	`invoice-2041.pdf`,
	`poster-a1.pdf`,
	`grid.sketch`,
	`minutes.txt`,
] as const

function pick<T>(pool: readonly T[], index: number, stride = 1): T {
	return pool[(index * stride) % pool.length] as T
}

function clock(minutes: number): string {
	const wrapped = ((minutes % 1440) + 1440) % 1440
	const hours = String(Math.floor(wrapped / 60)).padStart(2, `0`)
	return `${hours}:${String(wrapped % 60).padStart(2, `0`)}`
}

type Line = [lead: string, primary: string, secondary: string, tail: string]

function list(
	name: string,
	count: number,
	line: (index: number) => Line,
): DeskRowData[] {
	return Array.from({ length: count }, (_, index) => {
		const [lead, primary, secondary, tail] = line(index)
		return {
			id: `${name}-${index}`,
			lead,
			primary,
			secondary,
			tail,
			flagged: index % 7 === 2,
			unread: index < 3 || index % 6 === 4,
		}
	})
}

/** Every list on the desk, by name. */
export const DESK_LISTS: Record<string, DeskRowData[]> = {
	inbox: list(`inbox`, 36, (i) => [
		clock(17 * 60 + 52 - i * 23),
		pick(PEOPLE, i, 5),
		pick(SUBJECTS, i, 3),
		`${4 + ((i * 7) % 60)} KB`,
	]),
	sent: list(`sent`, 22, (i) => [
		clock(16 * 60 + 40 - i * 41),
		pick(PEOPLE, i, 8),
		pick(SUBJECTS, i + 5, 7),
		`${2 + ((i * 5) % 30)} KB`,
	]),
	drafts: list(`drafts`, 5, (i) => [
		clock(11 * 60 - i * 95),
		pick(PEOPLE, i, 4),
		pick(SUBJECTS, i + 2, 5),
		`${1 + i} KB`,
	]),
	attachments: list(`attachments`, 18, (i) => [
		clock(17 * 60 + 40 - i * 37),
		pick(FILES, i, 3),
		`from ${pick(PEOPLE, i, 5)}`,
		`${(i % 9) + 1}.${(i * 3) % 10} MB`,
	]),
	senders: list(`senders`, 21, (i) => [
		String(48 - i * 2),
		pick(PEOPLE, i),
		pick(CITIES, i, 3),
		`${1 + ((i * 3) % 9)}d`,
	]),
	people: list(`people`, 21, (i) => [
		pick(PEOPLE, i).slice(0, 1),
		pick(PEOPLE, i),
		`${pick(PLACES, i, 2)} · ${pick(CITIES, i, 3)}`,
		`${1 + ((i * 4) % 28)}d`,
	]),
	news: list(`news`, 26, (i) => [
		clock(17 * 60 + 30 - i * 37),
		pick(PEOPLE, i, 11),
		pick(DOINGS, i, 3),
		``,
	]),
	groups: list(`groups`, 8, (i) => [
		String(3 + ((i * 5) % 19)),
		pick(GROUPS, i),
		`${pick(PEOPLE, i, 5)}, ${pick(PEOPLE, i + 3, 5)} and others`,
		``,
	]),
	today: list(`today`, 14, (i) => [
		clock(8 * 60 + 30 + i * 45),
		pick(EVENTS, i, 5),
		pick(ROOMS, i, 5),
		`${15 + ((i * 2) % 4) * 15}m`,
	]),
	week: list(`week`, 30, (i) => [
		`${pick(DAYS, Math.floor(i / 5))} ${clock(9 * 60 + (i % 5) * 105)}`,
		pick(EVENTS, i, 7),
		pick(ROOMS, i),
		`${30 + (i % 3) * 30}m`,
	]),
	tasks: list(`tasks`, 24, (i) => [
		pick(DAYS, i),
		pick(TASKS, i, 5),
		pick(PROJECTS, i, 3),
		`P${1 + (i % 3)}`,
	]),
	done: list(`done`, 12, (i) => [
		pick(DAYS, i + 2),
		pick(TASKS, i + 4, 7),
		pick(PROJECTS, i),
		`done`,
	]),
	invitations: list(`invitations`, 7, (i) => [
		`${pick(DAYS, i)} ${clock(10 * 60 + i * 90)}`,
		pick(EVENTS, i + 3, 5),
		`from ${pick(PEOPLE, i, 9)}`,
		``,
	]),
	departures: list(`departures`, 40, (i) => [
		clock(17 * 60 + 56 + i * 4 + (i % 3)),
		pick(STOPS, i, 5),
		`Line ${1 + ((i * 3) % 9)} · platform ${1 + (i % 6)}`,
		pick(SERVICE, i, 3),
	]),
	arrivals: list(`arrivals`, 32, (i) => [
		clock(17 * 60 + 58 + i * 5),
		pick(STOPS, i + 4, 7),
		`Line ${1 + ((i * 5) % 9)} · platform ${1 + ((i + 2) % 6)}`,
		pick(SERVICE, i + 1, 5),
	]),
	lines: list(`lines`, 9, (i) => [
		String(i + 1),
		`${pick(STOPS, i, 5)} – ${pick(STOPS, i + 6, 5)}`,
		`every ${6 + ((i * 2) % 9)} min`,
		i % 4 === 3 ? `delays` : `good`,
	]),
	stops: list(`stops`, 12, (i) => [
		String(i + 1).padStart(2, `0`),
		pick(STOPS, i),
		`Lines ${1 + (i % 9)}, ${1 + ((i + 4) % 9)}`,
		`zone ${1 + (i % 3)}`,
	]),
	alerts: list(`alerts`, 9, (i) => [
		clock(16 * 60 + 5 - i * 52),
		pick(ALERTS, i),
		`${pick(STOPS, i, 7)}, Line ${1 + ((i * 2) % 9)}`,
		``,
	]),
	songs: list(`songs`, 38, (i) => [
		`${2 + (i % 4)}:${String((i * 17) % 60).padStart(2, `0`)}`,
		pick(SONGS, i, 5),
		`${pick(ARTISTS, i, 3)} · ${pick(ALBUMS, i, 5)}`,
		String(212 - i * 5),
	]),
	albums: list(`albums`, 12, (i) => [
		String(2009 + ((i * 5) % 17)),
		pick(ALBUMS, i),
		pick(ARTISTS, i, 3),
		`${8 + (i % 6)} songs`,
	]),
	queue: list(`queue`, 16, (i) => [
		String(i + 1).padStart(2, `0`),
		pick(SONGS, i + 3, 9),
		pick(ARTISTS, i, 5),
		`${2 + (i % 3)}:${String((i * 23) % 60).padStart(2, `0`)}`,
	]),
	playlists: list(`playlists`, 10, (i) => [
		String(12 + ((i * 9) % 40)),
		[`For the train`, `Slow mornings`, `Press day`, `Lowercase`, `Late`][
			i % 5
		] as string,
		`by ${pick(PEOPLE, i, 7)}`,
		`${1 + (i % 4)}h`,
	]),
	notes: list(`notes`, 24, (i) => [
		`${String(28 - i).padStart(2, `0`)} Nov`,
		pick(NOTES, i, 5),
		pick(OPENINGS, i, 3),
		`${120 + ((i * 53) % 700)} w`,
	]),
	files: list(`files`, 16, (i) => [
		`${String(27 - i).padStart(2, `0`)} Nov`,
		pick(FILES, i, 5),
		pick(PROJECTS, i, 2),
		`${1 + ((i * 7) % 40)} MB`,
	]),
}

/** The desk: nine places, three across and three down. */
export const DESK_SPACES: DeskSpacePlan[] = [
	{
		name: `mail`,
		hue: `cyan`,
		count: `7 unread`,
		news: [`Ana Ferreira: Prints for six`, `Kofi Mensah: Invoice 2041`],
		columns: [
			{
				weight: 5,
				pivots: [
					{ name: `inbox`, list: `inbox` },
					{ name: `flagged`, list: `inbox`, only: `flagged` },
					{ name: `unread`, list: `inbox`, only: `unread` },
					{ name: `sent`, list: `sent` },
					{ name: `drafts`, list: `drafts` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `attachments`, list: `attachments` },
					{ name: `flagged`, list: `attachments`, only: `flagged` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `senders`, list: `senders` },
					{ name: `groups`, list: `groups` },
				],
			},
		],
	},
	{
		name: `people`,
		hue: `magenta`,
		count: `21 people`,
		news: [`Lin Wei posted 3 photos`, `Priya Raman is at Harbour Street`],
		columns: [
			{
				weight: 4,
				pivots: [
					{ name: `all`, list: `people` },
					{ name: `flagged`, list: `people`, only: `flagged` },
					{ name: `groups`, list: `groups` },
				],
			},
			{
				weight: 4,
				pivots: [
					{ name: `what's new`, list: `news` },
					{ name: `unread`, list: `news`, only: `unread` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `invitations`, list: `invitations` },
					{ name: `today`, list: `today` },
				],
			},
		],
	},
	{
		name: `calendar`,
		hue: `green`,
		count: `14 today`,
		news: [`Design review in 15 minutes`, `Press check, 14:30, Room 4`],
		columns: [
			{
				weight: 4,
				pivots: [
					{ name: `today`, list: `today` },
					{ name: `week`, list: `week` },
					{ name: `flagged`, list: `week`, only: `flagged` },
				],
			},
			{
				weight: 4,
				pivots: [
					{ name: `tasks`, list: `tasks` },
					{ name: `flagged`, list: `tasks`, only: `flagged` },
					{ name: `done`, list: `done` },
				],
			},
			{
				weight: 3,
				pivots: [{ name: `invitations`, list: `invitations` }],
			},
		],
	},
	{
		name: `messages`,
		hue: `pink`,
		count: `5 unread`,
		news: [`Ana: are we still on for six?`, `Kofi: bring the proofs`],
		columns: [
			{
				weight: 5,
				pivots: [
					{ name: `threads`, list: `news` },
					{ name: `unread`, list: `news`, only: `unread` },
					{ name: `flagged`, list: `news`, only: `flagged` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `people`, list: `people` },
					{ name: `groups`, list: `groups` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `shared`, list: `attachments` },
					{ name: `files`, list: `files` },
				],
			},
		],
	},
	{
		name: `departures`,
		hue: `flava`,
		count: `40 leaving`,
		news: [`18:01 Northgate, platform 2`, `Line 7: shorter trains this week`],
		columns: [
			{
				weight: 5,
				pivots: [
					{ name: `departures`, list: `departures` },
					{ name: `arrivals`, list: `arrivals` },
					{ name: `watched`, list: `departures`, only: `flagged` },
				],
			},
			{
				weight: 4,
				pivots: [
					{ name: `lines`, list: `lines` },
					{ name: `stops`, list: `stops` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `alerts`, list: `alerts` },
					{ name: `unread`, list: `alerts`, only: `unread` },
				],
			},
		],
	},
	{
		name: `music`,
		hue: `orange`,
		count: `38 songs`,
		news: [`Slow Signal · The Wayfinders`, `Next: Paper Lanterns`],
		columns: [
			{
				weight: 5,
				pivots: [
					{ name: `songs`, list: `songs` },
					{ name: `albums`, list: `albums` },
					{ name: `loved`, list: `songs`, only: `flagged` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `queue`, list: `queue` },
					{ name: `playlists`, list: `playlists` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `playlists`, list: `playlists` },
					{ name: `albums`, list: `albums` },
				],
			},
		],
	},
	{
		name: `notes`,
		hue: `violet`,
		count: `24 notes`,
		news: [`Timetable grid, edited today`, `Questions for the printer`],
		columns: [
			{
				weight: 5,
				pivots: [
					{ name: `notes`, list: `notes` },
					{ name: `flagged`, list: `notes`, only: `flagged` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `tasks`, list: `tasks` },
					{ name: `done`, list: `done` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `files`, list: `files` },
					{ name: `attachments`, list: `attachments` },
				],
			},
		],
	},
	{
		name: `files`,
		hue: `teal`,
		count: `16 files`,
		news: [`timetable-v7.pdf, saved 17:40`, `route-map.svg, shared with Lin`],
		columns: [
			{
				weight: 5,
				pivots: [
					{ name: `recent`, list: `files` },
					{ name: `attachments`, list: `attachments` },
					{ name: `flagged`, list: `files`, only: `flagged` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `projects`, list: `tasks` },
					{ name: `done`, list: `done` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `shared with`, list: `senders` },
					{ name: `groups`, list: `groups` },
				],
			},
		],
	},
	{
		name: `trips`,
		hue: `blue`,
		count: `2 this week`,
		news: [`Fri 08:12 to Northgate, Line 7`, `Tue: Airport, platform 4`],
		columns: [
			{
				weight: 5,
				pivots: [
					{ name: `arrivals`, list: `arrivals` },
					{ name: `watched`, list: `arrivals`, only: `flagged` },
					{ name: `departures`, list: `departures` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `stops`, list: `stops` },
					{ name: `lines`, list: `lines` },
				],
			},
			{
				weight: 3,
				pivots: [
					{ name: `alerts`, list: `alerts` },
					{ name: `this week`, list: `week` },
				],
			},
		],
	},
]

/** Places across the desk; the rest follows from how many there are. */
export const DESK_ACROSS = 3
