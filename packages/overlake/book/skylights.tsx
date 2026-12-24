import { ContactAvatar } from "../src/ContactAvatar.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { SkyPicture } from "../src/SkyPicture.tsx"
import { DUSK } from "../stories/pictures.ts"
import { BookKin } from "./BookKin.tsx"
import { BookNote } from "./BookNote.tsx"
import { BookParts } from "./BookParts.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import type { ChapterText } from "./chapters.ts"
import { FourSkies } from "./FourSkies.tsx"
import { ScreenSketch } from "./ScreenSketch.tsx"
import { SkyPanes } from "./SkyPanes.tsx"
import { SkyPatch } from "./SkyPatch.tsx"
import { StillSky } from "./StillSky.tsx"
import { Swatch } from "./Swatch.tsx"

const STRIP = [{ x: [0.68, 0.88] }] as const
const TODAY = {
	title: `today`,
	note: `Design review at 10:30, in Studio B. Bring the type specimens.`,
}
const AGENDA = [
	`10:30 Design review`,
	`12:00 Lunch with Kofi`,
	`15:15 Proofs for sheet 14`,
]
const GATE = `The north gate stays closed until Thursday while the culvert is replaced. The south gate keeps its usual hours. Anyone surveying the east ridge this week should come in by the station road.`
const question = () => (
	<>
		<span>Throw this letter out?</span>
		<ButtonLine>
			<PushButton>throw out</PushButton>
			<PushButton>cancel</PushButton>
		</ButtonLine>
	</>
)

export const SKYLIGHTS: ChapterText<`skylights`> = {
	opening: [
		`A skylight is an opening onto the sky. Behind it is the weather where the reader is, at the hour that it is, and it moves: clouds go by, rain runs down the glass, the stars come out.`,
		`A part that stands in front of the page, such as a tile, a bar or a question, has a skylight for its ground. A page can also have one of its own, with nothing on it, which is there for the light.`,
	],
	before: () => (
		<>
			<BookNote
				title="see one"
				text="This is one screen at four times of a day. The page takes a little from each sky. The skylight has all of it. Every sky on this page holds still until you play it, and one plays at a time."
			>
				<FourSkies />
			</BookNote>
			<BookNote
				title="what it is made of"
				text="Under a clear sky at dusk, when it is plainest."
			>
				<StillSky example="skylights/parts">
					<SkyPatch palette="clear-dusk">
						<BookParts
							parts={[
								{
									name: `an opening`,
									says: `Straight sides, square corners, no frame and no shadow. It is a hole in the page, and the page has no thickness to show.`,
									draw: () => (
										<ScreenSketch shape="square" lights={[{ x: [0.3, 0.7] }]} />
									),
								},
								{
									name: `one sky`,
									says: `Far beyond the page, and the same for every skylight. A cloud that leaves one comes into the next.`,
									draw: () => <SkyPanes square panes={[{}, {}, {}, {}]} />,
								},
								{
									name: `held light`,
									says: `Four depths. The open sky is first. For a few large words, for a tile and for small text, its light is held back by as much as they need to be read.`,
									draw: () => (
										<SkyPanes
											square
											panes={[
												{ depth: `deep` },
												{ depth: `type` },
												{ depth: `tile` },
												{ depth: `quiet` },
											]}
										/>
									),
								},
								{
									name: `grain`,
									says: `It belongs to the glass, so it goes wherever the skylight goes, while the sky stays put. The lower two have been wiped clean of it.`,
									draw: () => (
										<SkyPanes
											square
											panes={[
												{ depth: `deep` },
												{ depth: `deep` },
												{ depth: `deep`, clean: true },
												{ depth: `deep`, clean: true },
											]}
										/>
									),
								},
							]}
						/>
					</SkyPatch>
				</StillSky>
			</BookNote>
		</>
	),
	after: () => (
		<BookNote title="what it is taken for">
			<StillSky>
				<BookKin
					kin={[
						{
							name: `a skylight`,
							says: `shows the weather, which is nobody’s work and changes by itself. It says which parts are in front, and nothing else.`,
							draw: () => <Swatch of="sky" />,
						},
						{
							name: `a picture`,
							says: `is of something, and somebody chose it. It has edges of its own, and no grain.`,
							draw: () => (
								<Swatch of="page">
									<SkyPicture src={DUSK} alt="" />
								</Swatch>
							),
						},
						{
							name: `the accent`,
							says: `says that something is on, or chosen. A skylight never says that, however bright its sky is.`,
							draw: () => <Swatch of="accent" />,
						},
						{
							name: `a panel`,
							says: `is the page itself, a shade apart. It sets a part of the page aside, and is not in front of it.`,
							draw: () => <Swatch of="panel" />,
						},
						{
							name: `a person`,
							says: `is a photograph or a sigil. A square of sky beside a name means that a tile was shrunk to fit there.`,
							draw: () => <ContactAvatar name="Lars Holm" />,
						},
					]}
				/>
			</StillSky>
		</BookNote>
	),
	rules: {
		forward: {
			why: [
				`The page is flat, so nothing on it can look nearer by casting a shadow. It looks nearer because it is made of something else. The page is paper, and whatever is in front of it is glass.`,
				`These are always skylights: tiles, the bar, pickers, questions, toasts, and a button while a pointer is on it.`,
			],
			well: {
				see: `The question is glass, along the edge, with the page still there behind it.`,
				sky: `plays`,
				draw: () => <ScreenSketch {...TODAY} over={question()} />,
			},
			badly: {
				see: `It is more paper, so it needs a shadow and round corners to be told from the page.`,
				draw: () => <ScreenSketch {...TODAY} over={question()} card />,
			},
			except: `The commands along the foot of a desk are bare type, with a hard line of the page’s color around each letter. The menu of a held row is bare type too, over a page that has gone dark.`,
			kept: `StartTile, LiveTile, AppBar, PickerPage, MessageBox, ToastBanner and PushButton each have one built in, a SkyWindow. A page’s own is a SkyLight.`,
		},
		page: {
			why: [
				`People read the page for hours, and it has to hold still for that. If all of it were sky, no part of it would be in front of any other.`,
			],
			well: {
				see: `The page is paper. The sky is beside it.`,
				sky: `plays`,
				draw: () => <ScreenSketch {...TODAY} lights={STRIP} words="left" />,
			},
			badly: {
				see: `It is all sky. What would a question over this look like?`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch {...TODAY} lights={[{ x: [0, 1] }]} depth="quiet" />
				),
			},
			except: `A lock screen is one large skylight with the time on it, since there is no page there to read.`,
		},
		one: {
			why: [
				`One opening is where the light comes in. With two, the page between them turns into bars across it, and neither is looked at.`,
			],
			well: {
				see: `One strip.`,
				sky: `plays`,
				draw: () => <ScreenSketch {...TODAY} lights={STRIP} words="left" />,
			},
			badly: {
				see: `Two. The words are on a post between them.`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch
						{...TODAY}
						lights={[{ x: [0.62, 0.74] }, { x: [0.82, 0.94] }]}
						words="left"
					/>
				),
			},
			except: `The skylights under tiles, bars and questions are not counted. This is for the page’s own.`,
		},
		room: {
			why: [
				`A page’s own skylight does no work. On a screen with space around what it says, it costs nothing and is good to have. Where rows and figures need the width, it is taking something from them.`,
				`So it is the first thing to go. On a narrow screen it gets shorter, and stops above the list. If that is not enough, leave it out.`,
			],
			well: {
				see: `It stops above the list, and the list has the whole width.`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch
						shape="tall"
						lights={[{ x: [0.62, 0.86], y: [0, 0.34] }]}
						words="foot"
						title="today"
						lines={AGENDA}
					/>
				),
			},
			badly: {
				see: `It kept its place, and every line was folded to make room.`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch
						shape="tall"
						lights={[{ x: [0.62, 0.86] }]}
						words="left"
						title="today"
						lines={AGENDA}
					/>
				),
			},
		},
		edges: {
			why: [
				`Cut from one edge to the one facing it, a skylight divides the page cleanly. Cut out of a corner, it looks like a piece that has been torn off.`,
			],
			well: {
				see: `From the top edge to the bottom one. It can lie down too, from left to right.`,
				sky: `plays`,
				draw: () => <ScreenSketch {...TODAY} lights={STRIP} words="left" />,
			},
			badly: {
				see: `It has the corner.`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch
						{...TODAY}
						lights={[{ x: [0.64, 1], y: [0, 0.56] }]}
						words="left"
					/>
				),
			},
			except: `Tiles stand on a grid, and bars along an edge. This is for the page’s own skylight.`,
		},
		plain: {
			why: [
				`The sky is the thing to look at. Steps, folds, panes and thick walls were all tried, and each of them made people look at the hole.`,
			],
			well: {
				see: `One strip. It may lean.`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch
						{...TODAY}
						lights={[{ x: [0.6, 0.76], lean: 0.36 }]}
						words="left"
					/>
				),
			},
			badly: {
				see: `A flight of steps.`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch
						{...TODAY}
						lights={[
							{ x: [0.62, 0.72], y: [0, 0.4] },
							{ x: [0.72, 0.82], y: [0, 0.66] },
							{ x: [0.82, 0.92], y: [0, 0.92] },
						]}
						words="left"
					/>
				),
			},
			kept: `SkyLight takes two sides, a top, a foot and a lean, and has no other shape.`,
		},
		bar: {
			why: [
				`A bar is a skylight as well. Where the page’s own runs into it, two pieces of sky with different light meet in a line, and the bar no longer looks as if it is in front.`,
			],
			well: {
				see: `It stops short, and there is page between the two.`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch
						lights={[{ x: [0.68, 0.88], y: [0, 0.6] }]}
						words="left"
						bar
						title="today"
						note="Design review at 10:30."
					/>
				),
			},
			badly: {
				see: `It goes in behind the bar.`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch
						lights={STRIP}
						words="left"
						bar
						title="today"
						note="Design review at 10:30."
					/>
				),
			},
		},
		words: {
			why: [
				`Nobody can say what will be behind them. A sentence that reads well over blue is lost when a bright cloud comes by.`,
				`Where there have to be words, the light is held back for them, and by how much depends on how small they are. A few large ones need little. A bar with small type needs the most.`,
			],
			well: {
				see: `A few large words, on glass that is held for them.`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch
						lights={[{ x: [0, 1] }]}
						depth="type"
						title="16:40"
						more="nothing until six"
					/>
				),
			},
			badly: {
				see: `Small words, on the open sky. They can be read for as long as it stays like this.`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch lights={[{ x: [0, 1] }]} depth="deep" note={GATE} />
				),
			},
			kept: `The depth of a skylight. Large words stand 4.5 to 1 from the brightest or darkest that the sky can be there, and small ones 7 to 1.`,
		},
		sky: {
			why: [
				`The skylights are many and the sky is one. That is what makes them openings in a page, and not a set of pictures laid out on it.`,
			],
			well: {
				see: `One sky, seen through three.`,
				sky: `plays`,
				draw: () => (
					<SkyPanes
						panes={[{ text: `Post` }, { text: `Trains` }, { text: `Music` }]}
					/>
				),
			},
			badly: {
				see: `Three skies. It cannot be dawn, noon and dusk at once.`,
				sky: `still`,
				draw: () => (
					<SkyPanes
						panes={[
							{ text: `Post`, palette: `clear-dawn` },
							{ text: `Trains`, palette: `clear-day` },
							{ text: `Music`, palette: `clear-dusk` },
						]}
					/>
				),
			},
			except: `This book, which has to show several skies on one page.`,
			kept: `All the skylights on a page copy from one drawing of the sky, each the part that is behind it.`,
		},
		clear: {
			why: [
				`The sky is very far away. Contours, trees or a pattern in the same opening would have to be nearer than it, or painted on the glass, and nobody can tell which.`,
			],
			well: {
				see: `The land is on the page, and the sky is clear.`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch {...TODAY} lights={STRIP} words="left" land="page" />
				),
			},
			badly: {
				see: `There are hills in the sky.`,
				sky: `plays`,
				draw: () => (
					<ScreenSketch {...TODAY} lights={STRIP} words="left" land="opening" />
				),
			},
			except: `A sigil is pressed into the glass itself, small and in a corner. So is a row of small crosses.`,
		},
	},
}
