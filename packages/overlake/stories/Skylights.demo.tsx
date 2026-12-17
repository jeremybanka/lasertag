import type { Children, SpaElement } from "@atom.io/spa"

import { ContactAvatar } from "../src/ContactAvatar.tsx"
import { ContourBackdrop } from "../src/ContourBackdrop.tsx"
import { reliefToward } from "../src/contours.ts"
import { CrossMarks } from "../src/CrossMarks.tsx"
import { ListRow } from "../src/ListRow.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { NoiseGrain } from "../src/NoiseGrain.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { SigilMark } from "../src/SigilMark.tsx"
import { SkyLight } from "../src/SkyLight.tsx"
import { StartTile } from "../src/StartTile.tsx"
import { TileGrid } from "../src/TileGrid.tsx"

const AGENDA = [
	[`Standup`, `9:30 – 9:45`],
	[`Trail survey, east ridge`, `10:00 – 12:30`],
	[`Lunch with Wren`, `12:45 · the boathouse`],
	[`Map proofs due`, `4:00`],
] as const

const MAIL = [
	[`Wren Okafor`, `Contours for sheet 14 are in`],
	[`Ridge Office`, `Gate closed until Thursday`],
	[`Pilar Anand`, `Re: the north approach`],
	[`Tomas Lind`, `Three photos from the lookout`],
	[`Station Desk`, `Your parcel is at window 2`],
] as const

function Screen(props: { children?: Children }): SpaElement {
	return (
		<demo-light>
			<NoiseGrain />
			{props.children}
		</demo-light>
	)
}

/** Something on the screen, placed in percents of it. */
function Place(props: {
	x: number
	y: number
	width: number
	children?: Children
}): SpaElement {
	return (
		<demo-place
			style={{
				left: `${props.x}%`,
				top: `${props.y}%`,
				width: `${props.width}%`,
			}}
		>
			{props.children}
		</demo-place>
	)
}

function Title(props: { title: string; note?: string }): SpaElement {
	return (
		<>
			<h1 data-clear="">{props.title}</h1>
			{props.note ? <p data-clear="">{props.note}</p> : null}
		</>
	)
}

function Rows(props: {
	head: string
	rows: readonly (readonly [string, string])[]
}): SpaElement {
	return (
		<demo-stack data-clear="">
			<h2>{props.head}</h2>
			{props.rows.map(([primary, secondary]) => (
				<ListRow key={primary} primary={primary} secondary={secondary} />
			))}
		</demo-stack>
	)
}

function Prose(): SpaElement {
	return (
		<demo-prose data-clear="">
			<p>
				The trail leaves the village behind the station, drops under the highway
				and then takes its time. For the first mile there is always the sound of
				the road, and after that there is only the creek.
			</p>
			<p>
				Most people turn round at the footbridge. Past it the path narrows, the
				cedars give way to fir, and the land starts to climb in long, even steps
				that look gentle on the map.
			</p>
		</demo-prose>
	)
}

/** One strip of sky, top edge to bottom edge. */
export function Column(): SpaElement {
	return (
		<Screen>
			<SkyLight x={[0.62, 0.82]} />
			<Place x={6} y={8} width={50}>
				<Title title="today" note="Tuesday 15 December" />
			</Place>
			<Place x={6} y={40} width={34}>
				<Rows head="next up" rows={AGENDA} />
			</Place>
		</Screen>
	)
}

/** The same strip lying down, left edge to right edge. */
export function Horizon(): SpaElement {
	return (
		<Screen>
			<SkyLight x={[0, 1]} y={[0.32, 0.48]} />
			<Place x={6} y={7} width={80}>
				<Title title="the north approach" />
			</Place>
			<Place x={6} y={58} width={60}>
				<Prose />
			</Place>
		</Screen>
	)
}

/** A strip on the slant. One parallelogram, and nothing else beside it. */
export function Blade(): SpaElement {
	return (
		<Screen>
			<SkyLight x={[0.42, 0.56]} lean={0.36} />
			<Place x={6} y={10} width={44}>
				<Title title="till nine" note="Then clearing from the west" />
			</Place>
			<Place x={72} y={46} width={24}>
				<Rows head="tonight" rows={AGENDA} />
			</Place>
		</Screen>
	)
}

/** Land that rises toward the far corner and is cropped there. */
export function LandFromTheEdge(): SpaElement {
	return (
		<Screen>
			<ContourBackdrop
				seed={7}
				scale={300}
				levels={22}
				strength={0.24}
				relief={reliefToward(`corner`)}
			/>
			<Place x={8} y={14} width={50}>
				<Title title="overlake" note="Stars until four" />
			</Place>
			<Place x={8} y={48} width={30}>
				<Rows head="tonight" rows={AGENDA} />
			</Place>
		</Screen>
	)
}

/** Move the pointer: the land rises under it. */
export function RaiseAHill(): SpaElement {
	return (
		<Screen>
			<ContourBackdrop hill seed={12} scale={420} levels={22} strength={0.2} />
			<Place x={8} y={14} width={50}>
				<Title title="explore" note="Three trails nearby" />
			</Place>
		</Screen>
	)
}

/** The same kind of land as flat steps of tint. */
export function CutPaper(): SpaElement {
	return (
		<Screen>
			<ContourBackdrop form="bands" seed={9} />
			<Place x={8} y={14} width={50}>
				<Title title="lookout" note="Elevation 1,240 ft" />
			</Place>
		</Screen>
	)
}

/** A slit of sky on a busy screen, and land kept to its empty side. */
export function MailAtWork(): SpaElement {
	return (
		<Screen>
			<ContourBackdrop
				seed={13}
				scale={300}
				strength={0.12}
				relief={reliefToward(`right`, 0.5)}
			/>
			<SkyLight x={[0.15, 0.18]} />
			<Place x={3} y={10} width={10}>
				<Rows
					head="mail"
					rows={[
						[`inbox`, `5 new`],
						[`flagged`, `2`],
						[`sent`, ``],
					]}
				/>
			</Place>
			<Place x={22} y={10} width={24}>
				<Rows head="inbox" rows={MAIL} />
			</Place>
			<Place x={52} y={9} width={42}>
				<Title title="sheet 14" note="Wren Okafor, 9:12" />
			</Place>
			<Place x={52} y={42} width={34}>
				<Prose />
			</Place>
		</Screen>
	)
}

/** Window tiles and flat ones, over contours that stay put. */
export function StartOnTheLand(): SpaElement {
	return (
		<Screen>
			<ContourBackdrop seed={5} scale={380} strength={0.14} />
			<Place x={6} y={8} width={28}>
				<Title title="start" />
			</Place>
			<Place x={46} y={10} width={48}>
				<TileGrid>
					<StartTile title="People" count={3}>
						<MetroIcon name="people" />
					</StartTile>
					<StartTile title="Mail">
						<MetroIcon name="mail" />
					</StartTile>
					<StartTile size="wide" title="Calendar">
						15
					</StartTile>
					<StartTile title="Camera">
						<MetroIcon name="camera" />
					</StartTile>
					<StartTile title="Music">
						<MetroIcon name="play" />
					</StartTile>
				</TileGrid>
			</Place>
		</Screen>
	)
}

/** Cut paper, one narrow blade of sky, and a text to read. */
export function Reading(): SpaElement {
	return (
		<Screen>
			<ContourBackdrop
				form="bands"
				seed={23}
				scale={480}
				levels={12}
				strength={0.07}
			/>
			<SkyLight x={[0.66, 0.74]} lean={0.3} />
			<Place x={8} y={10} width={50}>
				<Title title="past the footbridge" />
			</Place>
			<Place x={8} y={52} width={44}>
				<Prose />
			</Place>
		</Screen>
	)
}

/** People without photos: each name is its own sign, always the same one. */
export function PeopleAsSigils(): SpaElement {
	return (
		<Screen>
			<SkyLight x={[0.5, 0.53]} />
			<Place x={6} y={8} width={42}>
				<Title title="people" />
			</Place>
			<Place x={6} y={30} width={38}>
				{MAIL.map(([name, said]) => (
					<ListRow
						key={name}
						primary={name}
						secondary={said}
						leading={<ContactAvatar fallback="sigil" name={name} />}
					/>
				))}
			</Place>
			<Place x={60} y={14} width={34}>
				<SigilMark name={MAIL[0][0]} width="min(24vw, 38vh)" />
			</Place>
			<Place x={60} y={62} width={34}>
				<Rows head={MAIL[0][0]} rows={[[MAIL[0][1], `9:12`]]} />
			</Place>
		</Screen>
	)
}

const SAILINGS = [
	[`7:30`, `westbound`],
	[`8:20`, `westbound`],
	[`9:05`, `eastbound`],
] as const

const SHEETS = [
	[`sheet 14`, `today · 4.2 MB`],
	[`lookout panorama`, `yesterday · 18 MB`],
	[`signage, draft C`, `Friday · 860 KB`],
	[`winter closures`, `2 Dec · 44 KB`],
	[`north approach`, `28 Nov · 1.1 MB`],
	[`gate log`, `21 Nov · 12 KB`],
] as const

/** Documents told apart by their signs, and the open one's in the corner. */
export function DocumentsAsSigils(): SpaElement {
	return (
		<Screen>
			<SkyLight depth="tile" x={[0.76, 0.94]} />
			<demo-corner style={{ right: `calc(6% + 20px)`, bottom: `20px` }}>
				<SigilMark look="ground" name={SHEETS[0][0]} width="64px" />
			</demo-corner>
			<Place x={6} y={8} width={60}>
				<Title title={SHEETS[0][0]} note="Contours, third proof" />
			</Place>
			<Place x={6} y={38} width={34}>
				{SHEETS.map(([name, about]) => (
					<ListRow
						key={name}
						primary={name}
						secondary={about}
						leading={<SigilMark name={name} />}
					/>
				))}
			</Place>
		</Screen>
	)
}

/** A few signs close together in a corner of the glass. */
export function SigilsInTheCorner(): SpaElement {
	return (
		<Screen>
			<SkyLight depth="tile" x={[0.62, 0.86]} />
			<demo-corner style={{ right: `calc(14% + 20px)`, bottom: `20px` }}>
				{SHEETS.slice(0, 3).map(([name]) => (
					<SigilMark key={name} look="ground" name={name} width="56px" />
				))}
			</demo-corner>
			<Place x={6} y={8} width={50}>
				<Title title="today" note="Tuesday 15 December" />
			</Place>
			<Place x={6} y={40} width={34}>
				<Rows head="next up" rows={AGENDA} />
			</Place>
		</Screen>
	)
}

/** The day's sign, large and centered, on a screen with nothing else on it. */
export function LockScreen(): SpaElement {
	return (
		<Screen>
			<SkyLight depth="tile" x={[0.52, 0.88]} />
			<Place x={6} y={58} width={42}>
				<Title title="4:31" note="Tuesday 15 December" />
			</Place>
			<demo-middle style={{ left: `70%`, top: `50%` }}>
				<SigilMark
					cells={27}
					look="ground"
					name="2026-12-15"
					width="min(31vw, 62vh)"
				/>
			</demo-middle>
		</Screen>
	)
}

/** Type on the glass itself: the whole window is held to where it reads. */
export function TypeOnTheSky(): SpaElement {
	return (
		<Screen>
			<SkyLight depth="type" x={[0.06, 0.66]} />
			<Place x={10} y={52} width={42}>
				<Title title="6:40" note="Westbound, pier 52" />
			</Place>
			<demo-corner style={{ right: `calc(34% + 24px)`, bottom: `24px` }}>
				<SigilMark look="ground" name="pier 52" width="64px" />
			</demo-corner>
			<Place x={71} y={40} width={25}>
				<Rows head="later today" rows={SAILINGS} />
			</Place>
		</Screen>
	)
}

/** Waiting: the sign fills in from the middle, rests, and goes. */
export function Arriving(): SpaElement {
	return (
		<Screen>
			<SkyLight depth="tile" x={[0.4, 0.6]} />
			<demo-middle style={{ left: `50%`, top: `46%` }}>
				<SigilMark
					arriving
					cells={21}
					label="Opening"
					look="ground"
					name="north approach"
					width="min(16vw, 32vh)"
				/>
			</demo-middle>
			<Place x={6} y={72} width={32}>
				<Title title="opening" note="The north approach" />
			</Place>
		</Screen>
	)
}

/** The sheet's sign on its question, in the color of the question itself. */
export function QuestionAboutASheet(): SpaElement {
	return (
		<Screen>
			<demo-question>
				<SkyLight depth="tile" x={[0, 0.22]} />
				<SigilMark look="ground" name={SHEETS[0][0]} width="72px" />
				<demo-answer>
					<h2>Delete sheet 14?</h2>
					<p>It goes from every device, and the contours with it.</p>
					<demo-row>
						<PushButton>delete</PushButton>
						<PushButton>keep</PushButton>
					</demo-row>
				</demo-answer>
			</demo-question>
			<Place x={6} y={8} width={50}>
				<Title title="inbox" />
			</Place>
		</Screen>
	)
}

/** The three finishes side by side on one window, at the size each is for. */
export function SealFinishes(): SpaElement {
	return (
		<Screen>
			<SkyLight depth="tile" x={[0.42, 1]} />
			<Place x={6} y={10} width={32}>
				<Title title="seals" note="Ground, polished and frosted" />
			</Place>
			{(
				[
					[`ground`, 20],
					[`polished`, 50],
					[`frosted`, 80],
				] as const
			).map(([look, top]) => (
				<demo-middle key={look} style={{ left: `71%`, top: `${top}%` }}>
					<demo-finishes>
						<SigilMark
							cells={21}
							look={look}
							name="cedar river"
							width="min(15vw, 25vh)"
						/>
						{SHEETS.slice(0, 2).map(([name]) => (
							<SigilMark key={name} look={look} name={name} width="64px" />
						))}
					</demo-finishes>
				</demo-middle>
			))}
		</Screen>
	)
}

/** A day in four parts: nine crosses where its rules would meet. */
export function DayInParts(): SpaElement {
	return (
		<Screen>
			<SkyLight x={[0.7, 0.94]} />
			<Place x={7} y={9} width={56}>
				<Title title="wednesday" note="16 December" />
			</Place>
			<demo-parts
				style={{ left: `7%`, top: `36%`, right: `37%`, bottom: `10%` }}
			>
				<CrossMarks columns={3} rows={3} />
				{AGENDA.map(([what, when]) => (
					<ListRow key={what} primary={what} secondary={when} />
				))}
			</demo-parts>
		</Screen>
	)
}

/** Two crosses at the ends of the opening between one thing and the next. */
export function BetweenSailings(): SpaElement {
	return (
		<Screen>
			<SkyLight x={[0.145, 0.855]} y={[0.435, 0.565]} />
			<demo-parts
				style={{ left: `8%`, top: `43.5%`, right: `8%`, bottom: `43.5%` }}
			>
				<CrossMarks columns={2} rows={1} size={36} />
			</demo-parts>
			<Place x={14.5} y={10} width={70}>
				<Title title="9:30" note="Westbound, pier 52" />
			</Place>
			<Place x={14.5} y={64} width={70}>
				<Title title="11:15" note="Eastbound, the landing" />
			</Place>
		</Screen>
	)
}

/** A field of small frosted crosses on the glass, with the sky moving behind. */
export function CrossesOnTheGlass(): SpaElement {
	return (
		<Screen>
			<SkyLight depth="tile" x={[0.53, 1]} />
			<demo-parts style={{ left: `53%`, top: `0`, right: `0`, bottom: `0` }}>
				<CrossMarks look="frosted" pitch={64} />
			</demo-parts>
			<Place x={6} y={40} width={42}>
				<Title title="cedar river" note="Field recording 03" />
			</Place>
		</Screen>
	)
}
