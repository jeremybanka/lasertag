import type { SpaElement } from "@atom.io/spa"

import { DataChart } from "../src/DataChart.tsx"
import { DataTable } from "../src/DataTable.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { PageGround } from "../src/PageGround.tsx"

type Track = {
	id: string
	title: string
	artist: string
	album: string
	seconds: number
	plays: number
}

const TRACKS: Track[] = [
	{
		id: `t1`,
		title: `Hollow Bells`,
		artist: `Lin Wei`,
		album: `Overlake`,
		seconds: 214,
		plays: 1284,
	},
	{
		id: `t2`,
		title: `Quiet Hours`,
		artist: `Ana Ferreira`,
		album: `Night Bus`,
		seconds: 187,
		plays: 320,
	},
	{
		id: `t3`,
		title: `Turnstile`,
		artist: `Kofi Mensah`,
		album: `Overlake`,
		seconds: 251,
		plays: 2210,
	},
	{
		id: `t4`,
		title: `Pivot`,
		artist: `Studio B`,
		album: `Panorama`,
		seconds: 165,
		plays: 96,
	},
	{
		id: `t5`,
		title: `Jump List`,
		artist: `Lin Wei`,
		album: `Panorama`,
		seconds: 302,
		plays: 845,
	},
	{
		id: `t6`,
		title: `Live Tile`,
		artist: `Arjun Rao`,
		album: `Night Bus`,
		seconds: 228,
		plays: 1530,
	},
	{
		id: `t7`,
		title: `Accent`,
		artist: `Kirra Jones`,
		album: `Overlake`,
		seconds: 199,
		plays: 412,
	},
]

function minutes(seconds: number): string {
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, `0`)}`
}

const PLAYS = new Intl.NumberFormat(`en-US`)

export function Tables(): SpaElement {
	return (
		<demo-page data-wide>
			<PageGround />
			<PageHeader application="Data" title="tables" />
			<DataTable
				label="Tracks"
				name="demo-tracks"
				search="Search tracks"
				selectable
				rowKey={(track: Track) => track.id}
				rows={TRACKS}
				columns={[
					{ key: `title`, header: `title`, text: (track) => track.title },
					{ key: `artist`, header: `artist`, text: (track) => track.artist },
					{ key: `album`, header: `album`, text: (track) => track.album },
					{
						key: `length`,
						header: `length`,
						text: (track) => minutes(track.seconds),
						sortBy: (track) => track.seconds,
						align: `end`,
					},
					{
						key: `plays`,
						header: `plays`,
						text: (track) => PLAYS.format(track.plays),
						sortBy: (track) => track.plays,
						align: `end`,
					},
				]}
			/>
		</demo-page>
	)
}

const MONTHS = [
	`jan`,
	`feb`,
	`mar`,
	`apr`,
	`may`,
	`jun`,
	`jul`,
	`aug`,
	`sep`,
	`oct`,
	`nov`,
	`dec`,
]

export function Charts(): SpaElement {
	return (
		<demo-page data-wide>
			<PageGround />
			<PageHeader application="Data" title="charts" />
			<demo-charts>
				<DataChart
					title="Plays a month"
					kind="column"
					categoryLabel="month"
					categories={MONTHS}
					series={[
						{
							label: `plays`,
							values: [
								820, 760, 910, 1180, 1320, 1240, 1510, 1630, 1420, 1290, 1105,
								1480,
							],
						},
					]}
				/>
				<DataChart
					title="Listeners by album"
					kind="line"
					categoryLabel="month"
					categories={MONTHS}
					area
					series={[
						{
							label: `Overlake`,
							values: [12, 14, 15, 19, 24, 26, 31, 33, 30, 28, 27, 34],
						},
						{
							label: `Night Bus`,
							values: [20, 19, 18, 17, 17, 16, 18, 20, 22, 21, 19, 18],
						},
						{
							label: `Panorama`,
							values: [3, 4, 6, 8, 9, 9, 10, 12, 11, 10, 9, 8],
						},
					]}
				/>
				<DataChart
					title="Downloads and returns"
					kind="column"
					categoryLabel="quarter"
					categories={[`q1`, `q2`, `q3`, `q4`]}
					series={[
						{ label: `downloads`, values: [24_000, 31_500, 28_200, 40_100] },
						{ label: `returns`, values: [1_200, 2_100, 1_800, 2_600] },
					]}
				/>
			</demo-charts>
		</demo-page>
	)
}
