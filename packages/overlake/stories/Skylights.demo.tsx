import type { Children, SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { ContactAvatar } from "../src/ContactAvatar.tsx"
import { ContourBackdrop } from "../src/ContourBackdrop.tsx"
import { reliefToward } from "../src/contours.ts"
import { CrossMarks } from "../src/CrossMarks.tsx"
import { ListRow } from "../src/ListRow.tsx"
import { MessageBox } from "../src/MessageBox.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { NoiseGrain } from "../src/NoiseGrain.tsx"
import { PivotView } from "../src/PivotView.tsx"
import { SigilMark } from "../src/SigilMark.tsx"
import type { SkyDepth } from "../src/sky-windows.ts"
import type { Span } from "../src/SkyLight.tsx"
import { SkyLight } from "../src/SkyLight.tsx"
import { SkyWindow } from "../src/SkyWindow.tsx"
import { StartTile } from "../src/StartTile.tsx"
import { pivotAtoms, pivotTo } from "../src/state/pivot.ts"
import { TileGrid } from "../src/TileGrid.tsx"
import { OverlakeLogo } from "./OverlakeLogo.tsx"
import { HUES } from "./pictures.ts"
import {
	mailAtom,
	sheetAnswerAtom,
	sheetQuestionAtom,
} from "./skylights-state.ts"

type Row = readonly [primary: string, secondary: string]

const AGENDA: readonly Row[] = [
	[`Standup`, `9:30 – 9:45`],
	[`Trail survey`, `10:00 – 12:30 · east ridge`],
	[`Lunch with Wren`, `12:45 · the boathouse`],
	[`Map proofs due`, `4:00`],
]

const TONIGHT: readonly Row[] = [
	[`Ferry home`, `6:40 · pier 52`],
	[`Dinner`, `7:30 · the boathouse`],
	[`Night walk`, `9:00 · the lookout`],
]

const TRAILS: readonly Row[] = [
	[`Cedar Falls`, `2.4 mi · easy`],
	[`East ridge`, `5.1 mi · a steady climb`],
	[`The lookout`, `7.8 mi · 1,240 ft up`],
]

type Letter = {
	from: string
	said: string
	title: string
	when: string
	body: readonly string[]
}

const LETTERS: readonly Letter[] = [
	{
		from: `Wren Okafor`,
		said: `Contours for sheet 14 are in`,
		title: `sheet 14`,
		when: `9:12`,
		body: [
			`The contours for sheet 14 came back from the survey this morning, and they are better than the last set. The east ridge finally reads as a ridge.`,
			`Two things to check before it goes to proof: the creek crosses the 400 line twice near the footbridge, and the lookout is still marked 20 feet low.`,
		],
	},
	{
		from: `Ridge Office`,
		said: `Gate closed until Thursday`,
		title: `the gate`,
		when: `8:40`,
		body: [
			`The north gate stays closed until Thursday while the culvert is replaced. The south gate keeps its usual hours.`,
			`Anyone surveying the east ridge this week should come in by the station road and sign the log at the desk.`,
		],
	},
	{
		from: `Pilar Anand`,
		said: `Re: the north approach`,
		title: `north approach`,
		when: `yesterday`,
		body: [
			`Agreed on the north approach. The old logging road is shorter, but it floods where it meets the creek, and nobody wants to explain that on a sign.`,
			`I will walk the upper route on Friday and send photographs of the two places where it is hard to follow.`,
		],
	},
	{
		from: `Tomas Lind`,
		said: `Three photos from the lookout`,
		title: `the lookout`,
		when: `yesterday`,
		body: [
			`Three from the lookout, taken just before the cloud came in. The second has the whole valley and would do for the panorama.`,
			`The railing in the first one is new this year, so the old picture on the notice board is out of date.`,
		],
	},
	{
		from: `Station Desk`,
		said: `Your parcel is at window 2`,
		title: `a parcel`,
		when: `Monday`,
		body: [
			`A parcel came for you on the morning train and is at window 2. It is a long tube, so probably the proofs.`,
			`The window shuts at six. After that it goes to the back office until the morning.`,
		],
	},
]

const FOLDERS: Record<string, readonly string[]> = {
	inbox: LETTERS.map((letter) => letter.from),
	flagged: [`Wren Okafor`, `Pilar Anand`],
	sent: [`Tomas Lind`],
}

const MAIL_PIVOT = `demoSkylightsMail`

function Screen(props: { children?: Children }): SpaElement {
	return (
		<demo-light>
			<NoiseGrain />
			{props.children}
		</demo-light>
	)
}

/** Where something is: across, down and how wide, in percents of the screen. */
type Spot = { x: number; y: number; width: number }

/**
 * Something on the screen. It has a second place for a narrow screen, the
 * whole width under where it was unless `narrow` says otherwise.
 */
function Place(props: {
	x: number
	y: number
	width: number
	narrow?: Spot
	scroll?: boolean
	children?: Children
}): SpaElement {
	const narrow = props.narrow ?? { x: 6, y: props.y, width: 88 }
	return (
		<demo-place
			data-scroll={props.scroll ? `` : undefined}
			style={{
				"--x": props.x,
				"--y": props.y,
				"--w": props.width,
				"--nx": narrow.x,
				"--ny": narrow.y,
				"--nw": narrow.width,
			}}
		>
			{props.children}
		</demo-place>
	)
}

type Opening = { x: Span; y?: Span; lean?: number }

/** The screen's one opening, with another shape for a narrow screen. */
function Light(
	props: Opening & { depth?: SkyDepth; narrow?: Opening },
): SpaElement {
	const { narrow, depth, ...wide } = props
	if (!narrow) return <SkyLight depth={depth} {...wide} />
	return (
		<>
			<demo-wide>
				<SkyLight depth={depth} {...wide} />
			</demo-wide>
			<demo-narrow>
				<SkyLight depth={depth} {...narrow} />
			</demo-narrow>
		</>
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

function Rows(props: { head: string; rows: readonly Row[] }): SpaElement {
	return (
		<demo-stack data-clear="">
			<h2>{props.head}</h2>
			{props.rows.map(([primary, secondary]) => (
				<ListRow key={primary} primary={primary} secondary={secondary} />
			))}
		</demo-stack>
	)
}

function Prose(props: { text: readonly string[] }): SpaElement {
	return (
		<demo-prose data-clear="">
			{props.text.map((paragraph) => (
				<p key={paragraph}>{paragraph}</p>
			))}
		</demo-prose>
	)
}

const TRAIL = [
	`The trail leaves the village behind the station, drops under the highway and then takes its time. For the first mile there is always the sound of the road, and after that there is only the creek.`,
	`Most people turn round at the footbridge. Past it the path narrows, the cedars give way to fir, and the land starts to climb in long, even steps that look gentle on the map.`,
]

const APPROACH = [
	`From the north the ridge comes up all at once. The road ends at a gravel lot with room for six cars, and the path starts behind the notice board, already steep.`,
	`It is the short way to the lookout and the hard one: two miles, most of them stairs cut for the old fire watch. In wet weather take the station road instead.`,
]

/** One strip of sky, top edge to bottom edge. */
export function Column(): SpaElement {
	return (
		<Screen>
			<Light x={[0.62, 0.82]} narrow={{ x: [0.78, 0.93] }} />
			<Place x={6} y={8} width={50} narrow={{ x: 6, y: 7, width: 68 }}>
				<Title title="today" note="Tuesday 15 December" />
			</Place>
			<Place x={6} y={40} width={44} narrow={{ x: 6, y: 38, width: 68 }}>
				<Rows head="next up" rows={AGENDA} />
			</Place>
		</Screen>
	)
}

/** The same strip lying down, left edge to right edge. */
export function Horizon(): SpaElement {
	return (
		<Screen>
			<Light x={[0, 1]} y={[0.32, 0.48]} />
			<Place x={6} y={7} width={80} narrow={{ x: 6, y: 6, width: 88 }}>
				<Title title="the north approach" />
			</Place>
			<Place x={6} y={58} width={60} narrow={{ x: 6, y: 54, width: 88 }} scroll>
				<Prose text={APPROACH} />
			</Place>
		</Screen>
	)
}

/**
 * A strip on the slant. One parallelogram, and nothing else beside it. On a
 * narrow screen it stops short of the list, which then has the whole width.
 */
export function Blade(): SpaElement {
	return (
		<Screen>
			<Light
				x={[0.42, 0.56]}
				lean={0.36}
				narrow={{ x: [0.6, 0.76], y: [0, 0.36], lean: 0.25 }}
			/>
			<Place x={6} y={10} width={44} narrow={{ x: 6, y: 7, width: 54 }}>
				<Title title="till nine" note="Then clearing from the west" />
			</Place>
			<Place x={70} y={46} width={26} narrow={{ x: 6, y: 46, width: 88 }}>
				<Rows head="tonight" rows={TONIGHT} />
			</Place>
		</Screen>
	)
}

/** Land that rises toward the far corner and is cropped there. */
export function LandFromTheEdge(): SpaElement {
	return (
		<Screen>
			<demo-wide>
				<ContourBackdrop
					seed={7}
					scale={300}
					levels={22}
					strength={0.24}
					relief={reliefToward(`corner`)}
				/>
			</demo-wide>
			{/* A narrow screen has smaller hills, so that as many still fit. */}
			<demo-narrow>
				<ContourBackdrop
					seed={7}
					scale={150}
					levels={22}
					strength={0.24}
					relief={reliefToward(`corner`, 0.3)}
				/>
			</demo-narrow>
			<Place x={8} y={14} width={50} narrow={{ x: 6, y: 8, width: 80 }}>
				<Title title="overlake" note="Stars until four" />
			</Place>
			<Place x={8} y={48} width={30} narrow={{ x: 6, y: 42, width: 64 }}>
				<Rows head="tonight" rows={TONIGHT} />
			</Place>
		</Screen>
	)
}

/** Move the pointer: the land rises under it, and still keeps off the words. */
export function RaiseAHill(): SpaElement {
	return (
		<Screen>
			<ContourBackdrop hill seed={12} scale={420} levels={22} strength={0.2} />
			<Place x={8} y={14} width={50} narrow={{ x: 6, y: 8, width: 88 }}>
				<Title title="explore" note="Three trails nearby" />
			</Place>
			<Place x={8} y={50} width={34} narrow={{ x: 6, y: 42, width: 88 }}>
				<Rows head="nearest first" rows={TRAILS} />
			</Place>
		</Screen>
	)
}

/**
 * A slit of sky on a busy screen, and land kept to its empty side. The
 * folders, the letters and the open one stand side by side where there is
 * room, and are a pivot where there is not, with no empty side for land.
 */
export function MailAtWork(): SpaElement {
	const getMail = useGetter(mailAtom)
	const setMail = useSetter(mailAtom)
	const setPane = useSetter(pivotAtoms, MAIL_PIVOT)
	const letter = (): Letter =>
		LETTERS.find((each) => each.from === getMail().open) ?? LETTERS[0]!
	const folders = (head?: string) => (): SpaElement => (
		<demo-stack data-clear="">
			{head ? <h2>{head}</h2> : null}
			{Object.entries(FOLDERS).map(([name, letters]) => (
				<demo-pick
					key={name}
					data-on={getMail().folder === name ? `` : undefined}
				>
					<ListRow
						primary={name}
						secondary={`${letters.length}`}
						onClick={() => {
							setMail({ folder: name, open: letters[0] ?? `` })
							setPane(pivotTo(1))
						}}
					/>
				</demo-pick>
			))}
		</demo-stack>
	)
	const letters = (head: boolean) => (): SpaElement => (
		<demo-stack data-clear="">
			{head ? <h2>{getMail().folder}</h2> : null}
			{LETTERS.filter((each) =>
				FOLDERS[getMail().folder]?.includes(each.from),
			).map((each) => (
				<demo-pick
					key={each.from}
					data-on={getMail().open === each.from ? `` : undefined}
				>
					<ListRow
						primary={each.from}
						secondary={each.said}
						onClick={() => {
							setMail((now) => ({ ...now, open: each.from }))
							setPane(pivotTo(2))
						}}
					/>
				</demo-pick>
			))}
		</demo-stack>
	)
	const reading = (): SpaElement => (
		<demo-stack>
			<h2>{`${letter().from}, ${letter().when}`}</h2>
			<p data-lead="">{letter().said}</p>
			<Prose text={letter().body} />
		</demo-stack>
	)
	return (
		<Screen>
			<demo-wide>
				<ContourBackdrop
					seed={13}
					scale={300}
					strength={0.12}
					relief={reliefToward(`right`, 0.5)}
				/>
				<SkyLight x={[0.18, 0.205]} />
				<Place x={3} y={10} width={13}>
					{folders(`mail`)()}
				</Place>
				<Place x={24} y={10} width={27}>
					{letters(true)()}
				</Place>
				<Place x={55} y={9} width={40}>
					<h1 data-clear="">{letter().title}</h1>
					<p data-clear="">{`${letter().from}, ${letter().when}`}</p>
				</Place>
				<Place x={55} y={42} width={34} scroll>
					<Prose text={letter().body} />
				</Place>
			</demo-wide>
			<demo-narrow>
				<SkyLight x={[0, 1]} y={[0.93, 0.95]} />
				<demo-place
					data-fill=""
					style={{ "--nx": 0, "--ny": 0, "--nw": 100, "--foot": 10 }}
				>
					<PivotView
						title="mail"
						name={MAIL_PIVOT}
						items={[
							{ header: `folders`, view: folders() },
							{ header: `letters`, view: letters(false) },
							{ header: `open`, view: reading },
						]}
					/>
				</demo-place>
			</demo-narrow>
		</Screen>
	)
}

/** Tiles on one side, each a window, and contours that stay put on the other. */
export function StartOnTheLand(): SpaElement {
	const tiles = (): SpaElement => (
		<>
			<StartTile title="People" count={3}>
				<MetroIcon name="people" />
			</StartTile>
			<StartTile title="Mail" count={5}>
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
			<StartTile size="wide" title="Alarms" count={2}>
				<MetroIcon name="clock" />
			</StartTile>
			<StartTile title="Search">
				<MetroIcon name="search" />
			</StartTile>
			<StartTile title="Favorites">
				<MetroIcon name="favorite" />
			</StartTile>
		</>
	)
	return (
		<Screen>
			<demo-wide>
				<ContourBackdrop
					seed={5}
					scale={380}
					strength={0.14}
					relief={reliefToward(`right`, 0.56)}
				/>
			</demo-wide>
			<Place x={6} y={8} width={28} narrow={{ x: 6, y: 5, width: 88 }}>
				<Title title="start" />
			</Place>
			<demo-wide>
				<demo-place
					data-tiles=""
					data-clear=""
					style={{ "--x": 6, "--y": 30, "--w": 50 }}
				>
					<TileGrid columns={4}>{tiles()}</TileGrid>
				</demo-place>
			</demo-wide>
			<demo-narrow>
				<demo-place
					data-scroll=""
					style={{ "--nx": 6, "--ny": 19, "--nw": 88 }}
				>
					<TileGrid>{tiles()}</TileGrid>
				</demo-place>
			</demo-narrow>
		</Screen>
	)
}

/** One narrow blade of sky, land to its right, and a text to read. */
export function Reading(): SpaElement {
	return (
		<Screen>
			<ContourBackdrop seed={23} relief={reliefToward(`corner`)} />
			<Light
				x={[0.62, 0.7]}
				lean={0.3}
				narrow={{ x: [0.76, 0.86], lean: 0.05 }}
			/>
			<Place x={8} y={10} width={50} narrow={{ x: 6, y: 7, width: 68 }}>
				<Title title="past the footbridge" />
			</Place>
			<Place x={8} y={52} width={44} narrow={{ x: 6, y: 38, width: 66 }} scroll>
				<Prose text={TRAIL} />
			</Place>
		</Screen>
	)
}

/**
 * People without photos: each name is its own sign, always the same one.
 * The signs stay small. The open person's is at the head of what they said.
 */
export function PeopleAsSigils(): SpaElement {
	const open = LETTERS[0]!
	return (
		<Screen>
			<Light x={[0.5, 0.53]} narrow={{ x: [0, 1], y: [0.2, 0.215] }} />
			<Place x={6} y={8} width={42} narrow={{ x: 6, y: 6, width: 88 }}>
				<Title title="people" />
			</Place>
			<Place x={6} y={30} width={40} narrow={{ x: 6, y: 25, width: 88 }}>
				{LETTERS.map(({ from, said }) => (
					<demo-pick key={from} data-on={from === open.from ? `` : undefined}>
						<ListRow
							primary={from}
							secondary={said}
							leading={<ContactAvatar name={from} hue={HUES[from]} />}
						/>
					</demo-pick>
				))}
			</Place>
			<Place x={60} y={30} width={34} narrow={{ x: 6, y: 72, width: 88 }}>
				<demo-open>
					<SigilMark
						name={open.from}
						hue={HUES[open.from]}
						label={open.from}
						width="55px"
					/>
					<demo-stack>
						<h2>{open.from}</h2>
						<p data-lead="">{open.said}</p>
						<small>{open.when}</small>
					</demo-stack>
				</demo-open>
			</Place>
		</Screen>
	)
}

const SAILINGS: readonly Row[] = [
	[`7:30`, `westbound`],
	[`8:20`, `westbound`],
	[`9:05`, `eastbound`],
]

const SHEETS: readonly Row[] = [
	[`sheet 14`, `today · 4.2 MB`],
	[`lookout panorama`, `yesterday · 18 MB`],
	[`signage, draft C`, `Friday · 860 KB`],
	[`winter closures`, `2 Dec · 44 KB`],
	[`north approach`, `28 Nov · 1.1 MB`],
	[`gate log`, `21 Nov · 12 KB`],
]

/** Signs standing close together in a corner of the glass. */
function Corner(props: {
	x: number
	y?: number
	narrow?: { x: number; y: number }
	children?: Children
}): SpaElement {
	const narrow = props.narrow ?? { x: props.x, y: props.y ?? 0 }
	return (
		<demo-corner
			style={{
				"--x": props.x,
				"--y": props.y ?? 0,
				"--nx": narrow.x,
				"--ny": narrow.y,
			}}
		>
			{props.children}
		</demo-corner>
	)
}

/** Something centered on a point of the screen. */
function Middle(props: {
	x: number
	y: number
	narrow?: { x: number; y: number }
	children?: Children
}): SpaElement {
	const narrow = props.narrow ?? props
	return (
		<demo-middle
			style={{
				"--x": props.x,
				"--y": props.y,
				"--nx": narrow.x,
				"--ny": narrow.y,
			}}
		>
			{props.children}
		</demo-middle>
	)
}

/** A part of the screen, by how far it stands in from each edge, in percents. */
type Inset = { x: number; y: number; r: number; b: number }

function Parts(
	props: Inset & { narrow?: Inset; children?: Children },
): SpaElement {
	const narrow = props.narrow ?? props
	return (
		<demo-parts
			style={{
				"--x": props.x,
				"--y": props.y,
				"--r": props.r,
				"--b": props.b,
				"--nx": narrow.x,
				"--ny": narrow.y,
				"--nr": narrow.r,
				"--nb": narrow.b,
			}}
		>
			{props.children}
		</demo-parts>
	)
}

/**
 * Documents told apart by their signs, and the open one's in the corner. On
 * a narrow screen the glass lies along the foot, so the names have the width.
 */
export function DocumentsAsSigils(): SpaElement {
	return (
		<Screen>
			<Light
				depth="tile"
				x={[0.76, 0.94]}
				narrow={{ x: [0, 1], y: [0.84, 0.96] }}
			/>
			<Corner x={6} narrow={{ x: 0, y: 4 }}>
				<SigilMark look="ground" name={SHEETS[0]![0]} width="66px" />
			</Corner>
			<Place x={6} y={8} width={60} narrow={{ x: 6, y: 6, width: 88 }}>
				<Title title={SHEETS[0]![0]} note="Contours, third proof" />
			</Place>
			<Place x={6} y={38} width={46} narrow={{ x: 6, y: 27, width: 88 }}>
				{SHEETS.map(([name, about]) => (
					<ListRow
						key={name}
						primary={name}
						secondary={about}
						leading={<SigilMark name={name} hue={HUES[name]} />}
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
			<Light
				depth="tile"
				x={[0.62, 0.86]}
				narrow={{ x: [0, 1], y: [0.82, 0.95] }}
			/>
			<Corner x={14} narrow={{ x: 0, y: 5 }}>
				{SHEETS.slice(0, 3).map(([name]) => (
					<SigilMark key={name} look="ground" name={name} width="55px" />
				))}
			</Corner>
			<Place x={6} y={8} width={50} narrow={{ x: 6, y: 7, width: 88 }}>
				<Title title="today" note="Tuesday 15 December" />
			</Place>
			<Place x={6} y={40} width={44} narrow={{ x: 6, y: 36, width: 88 }}>
				<Rows head="next up" rows={AGENDA} />
			</Place>
		</Screen>
	)
}

/** Its owner's sign, large and centered, on a screen with nothing else on it. */
export function LockScreen(): SpaElement {
	return (
		<Screen>
			<Light depth="tile" x={[0.52, 0.88]} />
			<Place x={6} y={58} width={42} narrow={{ x: 6, y: 58, width: 44 }}>
				<Title title="4:31" note="Tuesday 15 December" />
			</Place>
			<Middle x={70} y={50}>
				<SigilMark
					look="ground"
					name={LETTERS[3]!.from}
					width="min(31cqw, 62cqh)"
				/>
			</Middle>
		</Screen>
	)
}

/** Type on the glass itself: the whole window is held to where it reads. */
export function TypeOnTheSky(): SpaElement {
	return (
		<Screen>
			<Light depth="type" x={[0.06, 0.66]} />
			<Place x={10} y={52} width={42} narrow={{ x: 10, y: 52, width: 42 }}>
				<Title title="6:40" note="Westbound, pier 52" />
			</Place>
			{/* The ticket's sign: a sign is for a person or a document. */}
			<Corner x={34} narrow={{ x: 34, y: 0 }}>
				<SigilMark look="ground" name="ticket 0412" width="66px" />
			</Corner>
			<Place x={71} y={40} width={25} narrow={{ x: 71, y: 40, width: 25 }}>
				<Rows head="later today" rows={SAILINGS} />
			</Place>
		</Screen>
	)
}

/**
 * Waiting on one thing that has a sign, such as a sheet being opened: the
 * sign fills in from the middle, rests, and goes. Any other wait of unknown
 * length is still the five dots across the top.
 */
/** The overlake logo, cut into the glass, changing by a cell every second. */
export function LogoOnTheGlass(): SpaElement {
	return (
		<Screen>
			<Light
				depth="tile"
				x={[0.36, 0.64]}
				narrow={{ x: [0.12, 0.88], y: [0.12, 0.6] }}
			/>
			<Middle x={50} y={46} narrow={{ x: 50, y: 36 }}>
				<OverlakeLogo look="ground" width="clamp(154px, 20cqw, 40cqh)" />
			</Middle>
		</Screen>
	)
}

export function Arriving(): SpaElement {
	return (
		<Screen>
			<Light
				depth="tile"
				x={[0.4, 0.6]}
				narrow={{ x: [0.24, 0.76], y: [0.12, 0.6] }}
			/>
			<Middle x={50} y={46} narrow={{ x: 50, y: 36 }}>
				<SigilMark
					arriving
					label="Opening"
					look="ground"
					name="north approach"
					width="clamp(120px, 16cqw, 32cqh)"
				/>
			</Middle>
			<Place x={6} y={72} width={32} narrow={{ x: 6, y: 68, width: 88 }}>
				<Title title="opening" note="The north approach" />
			</Place>
		</Screen>
	)
}

/**
 * The sheet's sign in the corner of the question about it: the same sign, in
 * the same color, as the sheet has in its list.
 */
export function QuestionAboutASheet(): SpaElement {
	const isAsked = useGetter(sheetQuestionAtom)
	const setAsked = useSetter(sheetQuestionAtom)
	const getAnswer = useGetter(sheetAnswerAtom)
	const setAnswer = useSetter(sheetAnswerAtom)
	const answer = (said: string) => () => {
		setAnswer(said)
		setAsked(false)
	}
	return (
		<Screen>
			<Place x={6} y={8} width={50} narrow={{ x: 6, y: 30, width: 88 }}>
				<Title title="sheets" note={getAnswer()} />
			</Place>
			<Place x={6} y={40} width={46} narrow={{ x: 6, y: 52, width: 88 }}>
				{SHEETS.slice(0, 3).map(([name, about]) => (
					<ListRow
						key={name}
						primary={name}
						secondary={about}
						leading={<SigilMark name={name} hue={HUES[name]} />}
						onClick={() => {
							setAsked(true)
						}}
					/>
				))}
			</Place>
			<MessageBox
				open={isAsked()}
				title={SHEETS[0]![0]}
				caption="Delete this sheet?"
				message="It goes from every device, and the contours with it."
				actions={[
					{ label: `delete`, variant: `danger`, onClick: answer(`deleted`) },
					{ label: `keep`, onClick: answer(`kept`) },
				]}
				onDismiss={answer(`kept`)}
			>
				<demo-sign>
					<SigilMark
						name={SHEETS[0]![0]}
						hue={HUES[SHEETS[0]![0]]}
						width="44px"
					/>
				</demo-sign>
			</MessageBox>
		</Screen>
	)
}

const FINISHES = [
	[`ground`, 20, 31],
	[`polished`, 50, 56],
	[`frosted`, 80, 81],
] as const

/**
 * The three finishes on one window, each named beside it. Ground and
 * polished are shown larger and small; frosted is for small signs only.
 */
export function SealFinishes(): SpaElement {
	return (
		<Screen>
			<Light
				depth="tile"
				x={[0.42, 0.94]}
				narrow={{ x: [0.3, 0.95], y: [0.2, 0.96] }}
			/>
			<Place x={6} y={10} width={32} narrow={{ x: 6, y: 5, width: 88 }}>
				<Title title="seals" note="Three finishes" />
			</Place>
			{FINISHES.map(([look, top, low]) => (
				<>
					<demo-place
						key={`${look} name`}
						data-label=""
						style={{
							"--x": 26,
							"--y": top,
							"--w": 13,
							"--nx": 2,
							"--ny": low,
							"--nw": 25,
						}}
					>
						{look}
					</demo-place>
					<Middle key={look} x={68} y={top} narrow={{ x: 62.5, y: low }}>
						<demo-finishes>
							{look === `frosted` ? (
								<SigilMark look={look} name="gate log" width="55px" />
							) : (
								<SigilMark
									look={look}
									name="cedar river"
									width="clamp(88px, 11cqw, 20cqh)"
								/>
							)}
							{SHEETS.slice(0, 2).map(([name]) => (
								<SigilMark key={name} look={look} name={name} width="55px" />
							))}
						</demo-finishes>
					</Middle>
				</>
			))}
		</Screen>
	)
}

/**
 * A day in four parts, with crosses where its rules would meet: nine where
 * the parts stand two by two, and ten where they stand in one column.
 */
export function DayInParts(): SpaElement {
	return (
		<Screen>
			<Light x={[0.7, 0.94]} narrow={{ x: [0.82, 0.94] }} />
			<Place x={7} y={9} width={56} narrow={{ x: 6, y: 6, width: 72 }}>
				<Title title="wednesday" note="16 December" />
			</Place>
			<Parts x={7} y={36} r={34} b={10} narrow={{ x: 8, y: 32, r: 26, b: 7 }}>
				<demo-wide>
					<CrossMarks columns={3} rows={3} />
				</demo-wide>
				<demo-narrow>
					<CrossMarks columns={2} rows={5} size={20} />
				</demo-narrow>
				{AGENDA.map(([what, when]) => (
					<ListRow key={what} primary={what} secondary={when} />
				))}
			</Parts>
		</Screen>
	)
}

/** Two crosses at the ends of the opening between one thing and the next. */
export function BetweenSailings(): SpaElement {
	return (
		<Screen>
			<SkyLight x={[0.145, 0.855]} y={[0.435, 0.565]} />
			<Parts x={8} y={43.5} r={8} b={43.5}>
				<CrossMarks columns={2} rows={1} size={36} />
			</Parts>
			<Place x={14.5} y={10} width={70} narrow={{ x: 14.5, y: 10, width: 70 }}>
				<Title title="9:30" note="Westbound, pier 52" />
			</Place>
			<Place x={14.5} y={64} width={70} narrow={{ x: 14.5, y: 64, width: 70 }}>
				<Title title="11:15" note="Eastbound, the landing" />
			</Place>
		</Screen>
	)
}

/** A field of small crosses ground into the glass, with the sky moving behind. */
export function CrossesOnTheGlass(): SpaElement {
	return (
		<Screen>
			<Light depth="tile" x={[0.53, 0.94]} narrow={{ x: [0.5, 0.92] }} />
			<Parts x={53} y={0} r={6} b={0} narrow={{ x: 50, y: 0, r: 8, b: 0 }}>
				<CrossMarks look="ground" pitch={64} />
			</Parts>
			<Place x={6} y={40} width={42} narrow={{ x: 6, y: 40, width: 42 }}>
				<Title title="cedar river" note="Field recording 03" />
			</Place>
		</Screen>
	)
}

const PLACES = [
	[`People`, `people`],
	[`Messaging`, `mail`],
	[`Calendar`, `calendar`],
	[`Camera`, `camera`],
	[`Music`, `play`],
	[`Alarms`, `clock`],
	[`Weather`, `cloud`],
	[`Archive`, `archive`],
	[`Search`, `search`],
	[`Saved`, `favorite`],
] as const

/**
 * The same tiles under the same weather, moving on one side and still on the
 * other. Scroll them: on both, water and frost stay on their tile, and the sky
 * stays behind.
 */
export function MovingBesideStill(): SpaElement {
	return (
		<demo-beside>
			{([`moving`, `still`] as const).map((mode) => (
				<section key={mode} data-sky-windows={mode === `still` ? mode : ``}>
					<h1>{mode}</h1>
					<sky-place>
						<SkyWindow />
						<strong>12°</strong>
						<p>Clearing by evening. Wind from the southwest.</p>
					</sky-place>
					<TileGrid>
						{PLACES.map(([title, icon]) => (
							<StartTile key={title} title={title}>
								<MetroIcon name={icon} />
							</StartTile>
						))}
					</TileGrid>
				</section>
			))}
		</demo-beside>
	)
}
