import { TextBlock } from "../src/TextBlock.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import type { ChapterText } from "./chapters.ts"
import { PivotBox } from "./PivotBox.tsx"
import { WrongText } from "./WrongText.tsx"

/** The thinnest space there is, to set a word apart by hand. */
const HAIR = `\u200a`
const apart = (word: string): string => [...word].join(HAIR + HAIR)

export const TYPE: ChapterText<`type`> = {
	opening: [
		`Type does most of the drawing in overlake. There are no boxes to hold a page together, so size, weight and space have to.`,
		`The typeface is Segnavia. An application may bring its own, and these rules still hold, but the weights have to be found again.`,
	],
	rules: {
		hierarchy: {
			why: [
				`Size is understood before a word has been read. A line or a box has to be looked at, and then looked past, to reach what is in it.`,
				`Three sizes are usually enough for a page: what it is, what it says, and what can be left for later.`,
			],
			well: {
				see: `The platform is what people came for, and it can be read from across the hall.`,
				draw: () => (
					<>
						<TextBlock variant="title-1">platform 4</TextBlock>
						<TextBlock>Night mail to Quayside, 23:15</TextBlock>
						<TextBlock variant="subtle">Calls at every station</TextBlock>
					</>
				),
			},
			badly: {
				see: `Three lines of one size. The box and the underline say that something matters, and not what.`,
				draw: () => (
					<>
						<WrongText fault="boxed">platform 4</WrongText>
						<TextBlock>Night mail to Quayside, 23:15</TextBlock>
						<TextBlock>Calls at every station</TextBlock>
					</>
				),
			},
		},
		weight: {
			why: [
				`Make a letter four times as big, and its strokes are four times as thick. A page set that way is all black at the top. So big type is light and small type is regular, and the strokes come out about as thick everywhere.`,
				`Every size has the weight that does this, under the same name. Set both, or neither.`,
			],
			well: {
				see: `The title is far bigger than the text, and no blacker.`,
				draw: () => (
					<>
						<TextBlock variant="title-1">letters</TextBlock>
						<TextBlock>Four since this morning, and one is from Ana.</TextBlock>
					</>
				),
			},
			badly: {
				see: `The same size, in bold. It shouts one word, and that word is only the name of the page.`,
				draw: () => (
					<>
						<WrongText fault="heavy">letters</WrongText>
						<TextBlock>Four since this morning, and one is from Ana.</TextBlock>
					</>
				),
			},
			kept: `Each --font-size token has a --font-weight of the same name. A test holds the weights to Segnavia’s own measurements.`,
		},
		spacing: {
			why: [
				`Whoever drew the letters drew the space between them too, and that space is part of how a word is recognized. Segnavia also has capitals that fit together when several stand in a row, and in many browsers any spacing added by hand turns that off.`,
				`If a line is too wide, make it smaller, or make room.`,
			],
			well: {
				see: `Each word is one shape.`,
				draw: () => <TextBlock variant="title-2">DEPARTURES</TextBlock>,
			},
			badly: {
				see: `Ten letters that happen to be near each other.`,
				draw: () => (
					<TextBlock variant="title-2">{apart(`DEPARTURES`)}</TextBlock>
				),
			},
			kept: `A test reads every stylesheet, this book’s included, and fails if one sets the space between letters.`,
		},
		reader: {
			why: [
				`Someone who has asked their browser for bigger text has a reason, and has already had to ask once. overlake measures everything from that size, so the page grows as a whole and keeps its proportions.`,
			],
			well: {
				see: `The reader’s own size. The quieter line is smaller, but not by much.`,
				draw: () => (
					<>
						<TextBlock>Bicycles travel in the last carriage.</TextBlock>
						<TextBlock variant="small">Two to a train, after nine.</TextBlock>
					</>
				),
			},
			badly: {
				see: `Eleven pixels, whatever anybody has asked for.`,
				draw: () => (
					<>
						<WrongText fault="tiny">
							Bicycles travel in the last carriage.
						</WrongText>
						<WrongText fault="tiny">Two to a train, after nine.</WrongText>
					</>
				),
			},
			kept: `Every size is in reference pixels, --rpx, and twenty of them are the reader’s text size. The smallest there is for text is small.`,
		},
		cut: {
			why: [
				`A page that ends neatly at the edge of the screen looks finished. Half a word at the edge is an invitation, and it takes no room and needs no arrow.`,
			],
			well: {
				see: `There is more to the right, and a swipe or a press will bring it.`,
				draw: () => (
					<PivotBox
						title="Timetable"
						items={[`departures`, `arrivals`, `changes`]}
					/>
				),
			},
			badly: {
				see: `Everything fits, so nothing leads on. The headings are as small as what is under them.`,
				draw: () => (
					<>
						<ButtonLine>
							<TextBlock>departures</TextBlock>
							<TextBlock variant="subtle">arrivals</TextBlock>
							<TextBlock variant="subtle">changes</TextBlock>
						</ButtonLine>
						<TextBlock variant="subtle">departures, today</TextBlock>
					</>
				),
			},
			except: `This is for headings. A name or a sentence that somebody needs is never cut to make it.`,
			kept: `PivotView and PanoramaView let their headings run off the edge.`,
		},
	},
}
