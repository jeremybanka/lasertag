import { ListRow } from "../src/ListRow.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import type { ChapterText } from "./chapters.ts"
import { FillPlate } from "./FillPlate.tsx"
import { NewsPlate } from "./NewsPlate.tsx"
import { PagePlate } from "./PagePlate.tsx"
import { RowSketch } from "./RowSketch.tsx"
import { WrongText } from "./WrongText.tsx"

const CALLS = [
	{ text: `16:28:04 tickets`, tail: `12 ms` },
	{ text: `16:28:03 posters`, tail: `9 ms` },
	{ text: `16:28:03 lifts`, tail: `14 ms` },
]

export const NEWS: ChapterText<`news`> = {
	opening: [
		`Some pages are never finished. Letters come in, trains run late, and machines report to each other all day.`,
		`The one thing that stays the same is that somebody is reading. The news waits for them, and not the other way round.`,
	],
	rules: {
		structure: {
			why: [
				`Most of a page is known before anything has been asked for: its name, its headings, its columns, its commands. Draw all of that at once.`,
				`Then draw the rest as well, with something standing in for it: a faint 0.0 or a dash for a figure, and faint bars, gently pulsing, where there will be words. What stands in is made up, but it is the same kind of thing as what is coming, so the page lays itself out as if it had everything. Nothing appears, and nothing moves. The real value takes the place that was held for it.`,
			],
			well: {
				see: `Every place is held already. Load it, and only the ink changes.`,
				draw: () => <FillPlate held />,
			},
			badly: {
				see: `Nothing holds a place for what is coming. Load it, and it comes from nowhere and pushes the button down.`,
				draw: () => <FillPlate held={false} />,
			},
			except: `What stands in must never pass for an answer. It is faint, it is not read aloud, and it cannot be pressed. If there is an older answer, that can stand in instead, and it is as faint.`,
			kept: `The fallback of useLoadable, in atom.io, is what stands in: made-up data of the right type, drawn like any other. Its loading says when to draw it faint, and LoadingText does, as faint type or as bars.`,
		},
		empty: {
			why: [
				`This should be rare. If the page is whole from the start, with something standing in each place until its value comes, what is left is the place that has its answer, and the answer is nothing.`,
				`There may be none yet, none that match, or none left to do. Or it could not be asked. These look the same and mean very different things, and one of them is good news. Say which it is, and what to do next if there is something.`,
			],
			well: {
				see: `The page is still a page. One line, where the letters would be, says why there are none.`,
				draw: () => (
					<>
						<TextBlock variant="title-3">letters from Kofi</TextBlock>
						<TextBlock variant="subtle">
							None match “winter”. There are 12 without it.
						</TextBlock>
						<ButtonLine>
							<PushButton>clear search</PushButton>
						</ButtonLine>
					</>
				),
			},
			badly: {
				see: `Did Kofi never write, or is it the search, or is it broken?`,
				draw: () => (
					<>
						<TextBlock variant="title-3">letters from Kofi</TextBlock>
						<TextBlock variant="subtle">No letters.</TextBlock>
					</>
				),
			},
		},
		arrives: {
			why: [
				`Reading is a place on the page. If the page moves, the reader has to find that place again, and if more keeps coming they never do.`,
			],
			well: {
				see: `Send a few. The list stays where it is, and the button counts them.`,
				draw: () => <NewsPlate moves={false} />,
			},
			badly: {
				see: `Send a few here, and try to read about Kofi while they come.`,
				draw: () => <NewsPlate moves />,
			},
			except: `Something may appear where nothing was, if everything else stays where it is. A row that is on the page may change its own words.`,
		},
		waiting: {
			why: [
				`If the page is going to hold something back, it has to say so. A number is enough. It tells people whether it is worth turning to, and they turn when they have finished the sentence.`,
			],
			well: {
				see: `Four have come. Press, and they are here.`,
				draw: () => (
					<>
						<ListRow primary="Ana Ferreira" secondary="The winter timetable" />
						<ButtonLine>
							<PushButton>4 waiting</PushButton>
						</ButtonLine>
					</>
				),
			},
			badly: {
				see: `Has anything come? The only way to know is to press, and then to press again later.`,
				draw: () => (
					<>
						<ListRow primary="Ana Ferreira" secondary="The winter timetable" />
						<ButtonLine>
							<PushButton>refresh</PushButton>
						</ButtonLine>
					</>
				),
			},
		},
		whole: {
			why: [
				`A list that slides under the eye has to be read while it moves, and nobody can say how far they have got. A page is a piece of work with an end. Everything on it is new, and nothing on it was on the last one.`,
			],
			well: {
				see: `Four trains, and then the next four.`,
				draw: () => <PagePlate whole />,
			},
			badly: {
				see: `One new train at a time. The other three have to be recognized as ones you have read.`,
				draw: () => <PagePlate whole={false} />,
			},
			except: `A list that somebody scrolls with their own finger is theirs to move.`,
		},
		quiet: {
			why: [
				`Among a thousand lines that went well, one that did not is hard to find, and a loud one is hard to look away from. Put what went wrong in a place of its own, where it can be looked at and left alone.`,
				`On most days something is wrong and it can wait. A page that shouts about it every day is not listened to on the day it cannot.`,
			],
			well: {
				see: `The error is under its own heading, with what failed and how often.`,
				draw: () => (
					<>
						<RowSketch rows={CALLS} />
						<TextBlock variant="title-3">errors</TextBlock>
						<RowSketch
							rows={[
								{ text: `Lifts, 3 times`, tail: `no answer`, wrong: true },
							]}
						/>
					</>
				),
			},
			badly: {
				see: `It is across the top, in capitals, and it will be there all afternoon.`,
				draw: () => (
					<>
						<WrongText fault="banner">LIFTS: NO ANSWER</WrongText>
						<RowSketch rows={CALLS} />
					</>
				),
			},
			except: `Something that somebody has to deal with now, and that nobody else will, may come as a toast.`,
		},
		unsaved: {
			why: [
				`The connection fails in tunnels, and at the worst times. What the person did is still on their screen and nowhere else. If the page goes back to the old value without a word, they will find out next week.`,
				`Keep what they did, say that it has not been saved, and go on trying.`,
			],
			well: {
				see: `The new time is there. So is the news that nobody else has it yet.`,
				draw: () => (
					<>
						<ListRow primary="Night mail" secondary="Now leaves at 23:25" />
						<TextBlock>Not saved yet: there is no connection.</TextBlock>
						<ButtonLine>
							<PushButton>try again</PushButton>
						</ButtonLine>
					</>
				),
			},
			badly: {
				see: `It was 23:25 a moment ago. It has gone back, and has not said so.`,
				draw: () => (
					<ListRow primary="Night mail" secondary="Leaves at 23:15" />
				),
			},
		},
	},
}
