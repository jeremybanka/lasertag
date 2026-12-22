import { atom, resetState } from "atom.io"

import { desk } from "../../src/desk/desk.ts"
import type { DeskList } from "../../src/desk/desk-list.ts"
import { deskList, duplicate, mark, remove } from "../../src/desk/desk-list.ts"
import type { MailRow } from "./mail-data.ts"
import { MAIL_LISTS } from "./mail-data.ts"

/* cspell:disable -- invented people, places, songs and stops */

const names = Object.keys(MAIL_LISTS) as (keyof typeof MAIL_LISTS)[]
const atoms = names.map((name) =>
	atom<MailRow[]>({ key: `mail/${name}`, default: MAIL_LISTS[name] }),
)
/** Every list there is, each with the same things that can be done to it. */
const lists = Object.fromEntries(
	atoms.map((rows, index) => [
		names[index],
		deskList({
			rows,
			line: (row) => row,
			commands: [
				remove(rows),
				duplicate(rows),
				mark(rows, {
					id: `flag`,
					label: `flag`,
					keys: [`f`],
					field: `flagged`,
					said: [`flagged`, `unflagged`],
				}),
				mark(rows, {
					id: `read`,
					label: `read`,
					keys: [`r`],
					field: `unread`,
					said: [`marked unread`, `marked read`],
				}),
			],
		}),
	]),
) as Record<keyof typeof MAIL_LISTS, DeskList<MailRow>>

const isFlagged = (row: MailRow): boolean => row.flagged
const isUnread = (row: MailRow): boolean => row.unread

/** Somebody's day, on a desk of nine places, three across and three down. */
export const mail = desk({
	key: `mail`,
	places: [
		{
			name: `mail`,
			count: `7 unread`,
			news: [`Ana Ferreira: Prints for six`, `Kofi Mensah: Invoice 2041`],
			columns: [
				{
					weight: 5,
					views: {
						inbox: lists.inbox,
						flagged: lists.inbox.only(isFlagged),
						unread: lists.inbox.only(isUnread),
						sent: lists.sent,
						drafts: lists.drafts,
					},
				},
				{
					weight: 3,
					views: {
						attachments: lists.attachments,
						flagged: lists.attachments.only(isFlagged),
					},
				},
				{
					weight: 3,
					views: {
						senders: lists.senders,
						groups: lists.groups,
					},
				},
			],
		},
		{
			name: `people`,
			count: `21 people`,
			news: [`Lin Wei posted 3 photos`, `Priya Raman is at Harbour Street`],
			columns: [
				{
					weight: 4,
					views: {
						all: lists.people,
						flagged: lists.people.only(isFlagged),
						groups: lists.groups,
					},
				},
				{
					weight: 4,
					views: {
						"what's new": lists.news,
						unread: lists.news.only(isUnread),
					},
				},
				{
					weight: 3,
					views: {
						invitations: lists.invitations,
						today: lists.today,
					},
				},
			],
		},
		{
			name: `calendar`,
			count: `14 today`,
			news: [`Design review in 15 minutes`, `Press check, 14:30, Room 4`],
			columns: [
				{
					weight: 4,
					views: {
						today: lists.today,
						week: lists.week,
						flagged: lists.week.only(isFlagged),
					},
				},
				{
					weight: 4,
					views: {
						tasks: lists.tasks,
						flagged: lists.tasks.only(isFlagged),
						done: lists.done,
					},
				},
				{
					weight: 3,
					views: { invitations: lists.invitations },
				},
			],
		},
		{
			name: `messages`,
			count: `5 unread`,
			news: [`Ana: are we still on for six?`, `Kofi: bring the proofs`],
			columns: [
				{
					weight: 5,
					views: {
						threads: lists.news,
						unread: lists.news.only(isUnread),
						flagged: lists.news.only(isFlagged),
					},
				},
				{
					weight: 3,
					views: {
						people: lists.people,
						groups: lists.groups,
					},
				},
				{
					weight: 3,
					views: {
						shared: lists.attachments,
						files: lists.files,
					},
				},
			],
		},
		{
			name: `departures`,
			count: `40 leaving`,
			news: [`18:01 Northgate, platform 2`, `Line 7: shorter trains this week`],
			columns: [
				{
					weight: 5,
					views: {
						departures: lists.departures,
						arrivals: lists.arrivals,
						watched: lists.departures.only(isFlagged),
					},
				},
				{
					weight: 4,
					views: {
						lines: lists.lines,
						stops: lists.stops,
					},
				},
				{
					weight: 3,
					views: {
						alerts: lists.alerts,
						unread: lists.alerts.only(isUnread),
					},
				},
			],
		},
		{
			name: `music`,
			count: `38 songs`,
			news: [`Slow Signal · The Wayfinders`, `Next: Paper Lanterns`],
			columns: [
				{
					weight: 5,
					views: {
						songs: lists.songs,
						albums: lists.albums,
						loved: lists.songs.only(isFlagged),
					},
				},
				{
					weight: 3,
					views: {
						queue: lists.queue,
						playlists: lists.playlists,
					},
				},
				{
					weight: 3,
					views: {
						playlists: lists.playlists,
						albums: lists.albums,
					},
				},
			],
		},
		{
			name: `notes`,
			count: `24 notes`,
			news: [`Timetable grid, edited today`, `Questions for the printer`],
			columns: [
				{
					weight: 5,
					views: {
						notes: lists.notes,
						flagged: lists.notes.only(isFlagged),
					},
				},
				{
					weight: 3,
					views: {
						tasks: lists.tasks,
						done: lists.done,
					},
				},
				{
					weight: 3,
					views: {
						files: lists.files,
						attachments: lists.attachments,
					},
				},
			],
		},
		{
			name: `files`,
			count: `16 files`,
			news: [`timetable-v7.pdf, saved 17:40`, `route-map.svg, shared with Lin`],
			columns: [
				{
					weight: 5,
					views: {
						recent: lists.files,
						attachments: lists.attachments,
						flagged: lists.files.only(isFlagged),
					},
				},
				{
					weight: 3,
					views: {
						projects: lists.tasks,
						done: lists.done,
					},
				},
				{
					weight: 3,
					views: {
						"shared with": lists.senders,
						groups: lists.groups,
					},
				},
			],
		},
		{
			name: `trips`,
			count: `2 this week`,
			news: [`Fri 08:12 to Northgate, Line 7`, `Tue: Airport, platform 4`],
			columns: [
				{
					weight: 5,
					views: {
						arrivals: lists.arrivals,
						watched: lists.arrivals.only(isFlagged),
						departures: lists.departures,
					},
				},
				{
					weight: 3,
					views: {
						stops: lists.stops,
						lines: lists.lines,
					},
				},
				{
					weight: 3,
					views: {
						alerts: lists.alerts,
						"this week": lists.week,
					},
				},
			],
		},
	],
})

/** Put every list back as it was, and the reader at the first. */
export function resetMail(zoom: `in` | `out` = `in`): void {
	for (const rows of atoms) resetState(rows)
	mail.reset(zoom)
}
