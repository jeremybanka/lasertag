import { ContactAvatar } from "../src/ContactAvatar.tsx"
import { IconButton } from "../src/IconButton.tsx"
import { ListRow } from "../src/ListRow.tsx"
import { LiveTile } from "../src/LiveTile.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { SigilMark } from "../src/SigilMark.tsx"
import { StartTile } from "../src/StartTile.tsx"
import { DUSK, FACES } from "../stories/pictures.ts"
import { BookKin } from "./BookKin.tsx"
import { BookNote } from "./BookNote.tsx"
import { BookParts } from "./BookParts.tsx"
import type { ChapterText } from "./chapters.ts"
import { Swatch } from "./Swatch.tsx"
import { TileBack } from "./TileBack.tsx"
import { TileSample } from "./TileSample.tsx"
import { TileShelf } from "./TileShelf.tsx"
import { TileTry } from "./TileTry.tsx"
import { WrongTile } from "./WrongTile.tsx"

const ANA = `Ana Ferreira`
const LETTERS = [
	{ from: ANA, about: `The new timetable` },
	{ from: `Kofi Mensah`, about: `Proofs for sheet 14` },
	{ from: ANA, about: `Lunch on Friday?` },
	{ from: `Lin Wei`, about: `Keys to Studio B` },
]

export const TILES: ChapterText<`tiles`> = {
	opening: [
		`A tile is a door. It is a square skylight with a name in the corner and one thing on it, and it opens whatever it is named after.`,
		`It can also say a little of what is behind it: three letters, or a meeting at half past ten. Often that is all somebody wanted to know, and they need not go in.`,
	],
	before: () => (
		<>
			<BookNote
				title="make one"
				text="These are all the choices there are. It has no color to choose, since that is the sky’s."
			>
				<TileTry />
			</BookNote>
			<BookNote title="what it is made of">
				<BookParts
					parts={[
						{
							name: `a square of sky`,
							says: `173 units to a side, and 12 between one and the next. A wide one is two of them with the gap between, so that everything lines up.`,
							draw: () => <TileSample />,
						},
						{
							name: `a name`,
							says: `In the lower left, in small type. It is the name of the place that opens, and not a sentence about it.`,
							draw: () => <TileSample name="Trains" />,
						},
						{
							name: `one thing`,
							says: `An icon, a number, a sigil or a photograph. The first three stand on the sky. The last takes the whole tile, which is then no skylight.`,
							draw: () => (
								<TileSample name="Trains">
									<MetroIcon name="train" />
								</TileSample>
							),
						},
						{
							name: `a count`,
							says: `If anything there is new. It is a circle, or a pill when the number is long, and has a ground of its own to be read on.`,
							draw: () => (
								<TileSample name="Trains" count={3}>
									<MetroIcon name="train" />
								</TileSample>
							),
						},
					]}
				/>
			</BookNote>
		</>
	),
	after: () => (
		<BookNote title="what it is taken for">
			<BookKin
				kin={[
					{
						name: `a tile`,
						says: `opens a place. It stands with others on a start screen, and may say what is new there.`,
						draw: () => <Swatch of="sky" />,
					},
					{
						name: `a button`,
						says: `does something to what is on the page. It has an outline, and a verb on it.`,
						draw: () => <PushButton>add</PushButton>,
					},
					{
						name: `a round button`,
						says: `is a command as well, for a bar, where there is no room for its word.`,
						draw: () => <IconButton icon="add" label="add" />,
					},
					{
						name: `a card`,
						says: `is one record on a board, such as an issue. There are many, they are moved about, and they are paper.`,
						draw: () => <Swatch of="panel" />,
					},
					{
						name: `a portrait`,
						says: `says who somebody is, beside their name. It becomes a tile only when it is what opens their page.`,
						draw: () => <ContactAvatar name={ANA} image={FACES[ANA]} />,
					},
				]}
			/>
		</BookNote>
	),
	rules: {
		door: {
			why: [
				`People press a tile to go somewhere. They learn that on the first screen they see, and if one tile in ten does nothing they begin to doubt the rest.`,
			],
			well: {
				see: `Each has a place behind it.`,
				draw: () => (
					<TileShelf>
						<StartTile title="Post" count={3}>
							<MetroIcon name="mail" />
						</StartTile>
						<StartTile title="Trains">
							<MetroIcon name="train" />
						</StartTile>
					</TileShelf>
				),
			},
			badly: {
				see: `These are figures. They look as if they open, and nothing is there.`,
				draw: () => (
					<TileShelf>
						<StartTile title="Average wait">4</StartTile>
						<StartTile title="On time">96</StartTile>
					</TileShelf>
				),
			},
			except: `A figure can be on a tile if pressing it opens what the figure is about.`,
			kept: `StartTile and LiveTile are always buttons.`,
		},
		glass: {
			why: [
				`The accent says that something is on, or chosen. A screen of tiles in the accent would say it about everything, and leave nothing to say it with.`,
				`As skylights they also share the weather. A start screen looks different every day, and nobody had to draw it.`,
			],
			well: {
				see: `Two skylights with one sky behind them.`,
				draw: () => (
					<TileShelf>
						<StartTile title="Music">
							<MetroIcon name="play" />
						</StartTile>
						<StartTile title="Alarms">
							<MetroIcon name="clock" />
						</StartTile>
					</TileShelf>
				),
			},
			badly: {
				see: `Is the music playing, or is it always this color?`,
				draw: () => (
					<TileShelf>
						<WrongTile
							fault="accent"
							name="Music"
							mark={<MetroIcon name="play" />}
						/>
						<WrongTile
							fault="accent"
							name="Alarms"
							mark={<MetroIcon name="clock" />}
						/>
					</TileShelf>
				),
			},
			except: `Metro’s own tiles were the accent. With skylights turned off ours are one flat color, but it is the sky’s and not the reader’s.`,
			kept: `StartTile and LiveTile take no color.`,
		},
		sizes: {
			why: [
				`With two sizes that fit together there is only one grid, and it has no holes to fill. A third would have to be fitted in, on every screen, by somebody.`,
			],
			well: {
				see: `The wide one is as wide as the two over it.`,
				draw: () => (
					<TileShelf>
						<StartTile title="People">
							<MetroIcon name="people" />
						</StartTile>
						<StartTile title="Camera">
							<MetroIcon name="camera" />
						</StartTile>
						<StartTile size="wide" title="Trains">
							<MetroIcon name="train" />
						</StartTile>
					</TileShelf>
				),
			},
			badly: {
				see: `Each is the size of what is on it, so nothing lines up.`,
				draw: () => (
					<TileShelf columns={1}>
						<StartTile title="People">
							<MetroIcon name="people" />
						</StartTile>
						<WrongTile fault="odd" name="Camera" />
					</TileShelf>
				),
			},
			kept: `The size of a tile is medium or wide, and TileGrid sets the gaps.`,
		},
		wide: {
			why: [
				`A message needs a line long enough to read, and a landscape needs its sides. An icon needs neither. In a wide tile it is the same icon with more sky around it.`,
				`It is tempting to make the most important place the widest. What matters most should come first, where people look first.`,
			],
			well: {
				see: `The hills need the width.`,
				draw: () => (
					<TileShelf>
						<LiveTile size="wide" title="Pictures" image={DUSK} frozen />
					</TileShelf>
				),
			},
			badly: {
				see: `It is wide because somebody wanted it to be noticed.`,
				draw: () => (
					<TileShelf>
						<StartTile size="wide" title="Settings">
							<MetroIcon name="list" />
						</StartTile>
					</TileShelf>
				),
			},
		},
		one: {
			why: [
				`A tile is seen in passing, among a dozen others. One thing can be taken in without stopping. Several have to be read, and then it is a small page with a poor view of what it is about.`,
				`If you cannot choose, ask what somebody would open the door to find out.`,
			],
			well: {
				see: `The next train, and nothing else.`,
				draw: () => (
					<TileShelf>
						<StartTile title="Next train">12</StartTile>
					</TileShelf>
				),
			},
			badly: {
				see: `Everything about the trains. It would be quicker to open it.`,
				draw: () => (
					<TileShelf>
						<WrongTile
							fault="crowded"
							name="Trains"
							lines={[
								`16:12 Hill Road, platform 2`,
								`16:24 Harbor, platform 4`,
								`16:31 Hill Road, late`,
								`96 in 100 on time`,
								`Updated 16:09`,
							]}
						/>
					</TileShelf>
				),
			},
			except: `A live tile can have more to say, on its back, one thing at a time.`,
		},
		name: {
			why: [
				`Every tile has its name in the same place, so a screen of them can be read down its left edges. It is small because people soon know the tile by what is on it, and only look to be sure.`,
			],
			well: {
				see: `Two names in one place.`,
				draw: () => (
					<TileShelf>
						<StartTile title="Downloads">
							<MetroIcon name="download" />
						</StartTile>
						<StartTile title="Search">
							<MetroIcon name="search" />
						</StartTile>
					</TileShelf>
				),
			},
			badly: {
				see: `In the middle, where each starts depends on how long it is.`,
				draw: () => (
					<TileShelf>
						<WrongTile
							fault="centered"
							name="Downloads"
							mark={<MetroIcon name="download" />}
						/>
						<WrongTile
							fault="centered"
							name="Search"
							mark={<MetroIcon name="search" />}
						/>
					</TileShelf>
				),
			},
			except: `While a live tile slides its name over its picture, the name has the tile, and is as large as it can be.`,
			kept: `StartTile and LiveTile put it there. Over a picture it is white, with a hard shadow.`,
		},
		person: {
			why: [
				`A face is the quickest thing on the screen to know, so it gets all the room there is. Without one, a sigil is the next best, and is half the tile across.`,
			],
			well: {
				see: `Ana has a photograph. Kofi has a sigil.`,
				draw: () => (
					<TileShelf>
						<StartTile title="Ana" image={FACES[ANA]} sign={ANA} />
						<StartTile title="Kofi" sign="Kofi Mensah" />
					</TileShelf>
				),
			},
			badly: {
				see: `The face is small and cut to a circle, and Kofi is anyone with a K.`,
				draw: () => (
					<TileShelf>
						<WrongTile
							fault="round"
							name="Ana"
							mark={
								<ContactAvatar name={ANA} image={FACES[ANA]} size="medium" />
							}
						/>
						<WrongTile fault="round" name="Kofi" mark={`K`} />
					</TileShelf>
				),
			},
			except: `Over a photograph the sigil is small and white, in the upper left. It says who this is on any screen that shows only sigils.`,
			kept: `StartTile, when it is given an image, a sign, or both.`,
		},
		count: {
			why: [
				`People look for the count first, so it is always in one place. It is round because nothing else on the screen is, and stands out without a color of its own.`,
				`It comes and goes all day. If the rest of the tile made way for it, the tile would look like another one each time.`,
			],
			well: {
				see: `One sigil, with and without a count. It leaves out the cells that the circle would touch, and has not moved.`,
				draw: () => (
					<TileShelf>
						<StartTile title="Sana" sign="Sana Qureshi" />
						<StartTile title="Sana" sign="Sana Qureshi" count={2} />
					</TileShelf>
				),
			},
			badly: {
				see: `The count is one more square, and the sigil was pushed aside to make room for it.`,
				draw: () => (
					<TileShelf>
						<StartTile title="Sana" sign="Sana Qureshi" />
						<WrongTile
							fault="shifted"
							name="Sana"
							mark={
								<SigilMark name="Sana Qureshi" look="ground" width="66px" />
							}
							count={2}
						/>
					</TileShelf>
				),
			},
			kept: `StartTile shows no count when it is nothing.`,
		},
		live: {
			why: [
				`Something that turns over gets looked at. That is fair if it has news. If it only has something to say about itself, it has taken a moment of somebody’s day, and the next one that turns is ignored.`,
				`When two turn at once, nobody can look at both.`,
			],
			well: {
				see: `The back of a tile, held still. It says who, and what about.`,
				draw: () => (
					<TileShelf>
						<TileBack
							name="Messages"
							notification="2 new"
							message="Ana: are we still on for six?"
						/>
					</TileShelf>
				),
			},
			badly: {
				see: `It turned over to say this.`,
				draw: () => (
					<TileShelf>
						<TileBack
							name="Messages"
							notification="Hello!"
							message="Open Messages to see your messages."
						/>
					</TileShelf>
				),
			},
			kept: `Every LiveTile on a page shares one clock, which moves one of them at a time. One without a message never turns over.`,
		},
		few: {
			why: [
				`Tiles are found by where they are and what they look like. That works for about a dozen, seen every day. Things that come and go, or that there are hundreds of, have no place to be remembered by, and have to be read. A list is better for that.`,
				`A row also has room for what sets one thing apart from the next: a date, an amount, the first few words.`,
			],
			well: {
				see: `Four letters, in a list. Each row says who it is from, and what it is about.`,
				draw: () => (
					<>
						{LETTERS.map(({ from, about }) => (
							<ListRow key={about} primary={from} secondary={about} />
						))}
					</>
				),
			},
			badly: {
				see: `The same four letters, as tiles. Two are from Ana, and nothing says which of them is the timetable.`,
				draw: () => (
					<TileShelf>
						{LETTERS.map(({ from, about }) => (
							<StartTile key={about} title={from} sign={from} />
						))}
					</TileShelf>
				),
			},
			except: `The few people somebody writes to every day can be tiles, on their start screen, as well as rows in the list.`,
		},
	},
}
