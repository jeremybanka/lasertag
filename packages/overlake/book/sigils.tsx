// cspell:ignore Mensah Holm Lindqvist
import { ContactAvatar } from "../src/ContactAvatar.tsx"
import { SigilName } from "../src/desk/SigilName.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { SigilMark } from "../src/SigilMark.tsx"
import { sigilSeed } from "../src/sigils.ts"
import { TextBlock } from "../src/TextBlock.tsx"
import { FACES } from "../stories/pictures.ts"
import { SigilRename } from "../stories/SigilRename.tsx"
import { BookNote } from "./BookNote.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import type { ChapterText } from "./chapters.ts"
import { SigilGlass } from "./SigilGlass.tsx"
import { SigilKin } from "./SigilKin.tsx"
import { SigilLine } from "./SigilLine.tsx"
import { SigilParts } from "./SigilParts.tsx"
import { SigilRows } from "./SigilRows.tsx"
import { SigilTry } from "./SigilTry.tsx"
import { SigilWait } from "./SigilWait.tsx"

const WREN = `Wren Okafor`
const LETTERS = [
	{ text: `Ana Ferreira`, sigil: `Ana Ferreira`, tail: `09:40` },
	{ text: `Lin Wei`, sigil: `Lin Wei`, tail: `09:12` },
	{ text: `Ana Ferreira`, sigil: `Ana Ferreira`, tail: `08:55` },
	{ text: `Bartholomew Okafor`, sigil: `Bartholomew Okafor`, tail: `08:30` },
]
const KOFI = [
	{ text: `Lin Wei`, sigil: `Lin Wei`, tail: `09:12` },
	{ text: `Kofi Mensah`, sigil: `Kingfisher`, tail: `08:30` },
]
const ALONE = [
	{ sigil: `Ana Ferreira`, text: `The last changes` },
	{ sigil: `Lin Wei`, text: `A photo from the quay` },
	{ sigil: `Kofi Mensah`, text: `Extra trains on Friday` },
]

export const SIGILS: ChapterText<`sigils`> = {
	opening: [
		`A sigil is a small square drawn from a name. The same name always gives the same one, here and everywhere else, so people come to know it as they know a face, and find somebody down a long list without reading.`,
		`It stands for one person, or one document. It has no other meaning, and that is what to remember about it.`,
	],
	before: () => (
		<>
			<BookNote
				title="see one"
				text="Write a name, and this is its sigil. Change one letter and it is another. Capitals and extra spaces make no difference. Nothing is looked up or kept: the drawing is worked out from the letters."
			>
				<SigilTry />
			</BookNote>
			<BookNote title="what it is made of">
				<SigilParts />
			</BookNote>
		</>
	),
	after: () => (
		<BookNote title="what it is taken for">
			<SigilKin />
		</BookNote>
	),
	rules: {
		same: {
			why: [
				`A sigil is worth something only once it has been learned, and it is learned by being the same each time. If a bigger one were drawn with more in it, somebody who knew it from a list would not know it on a page.`,
				`People do not write a name the same way each time, so capitals do not count, and any number of spaces is one. John Smith and JOHN  SMITH are both drawn from “john smith”.`,
			],
			well: {
				see: `Three sizes of one drawing.`,
				draw: () => (
					<SigilLine>
						<SigilMark name={WREN} width="22px" />
						<SigilMark name={WREN} width="55px" />
						<SigilMark name={WREN} width="110px" />
					</SigilLine>
				),
			},
			badly: {
				see: `The bigger ones were drawn more finely. They look like three people.`,
				draw: () => (
					<SigilLine>
						<SigilMark name={WREN} width="22px" />
						<SigilMark seed={sigilSeed(WREN)} cells={17} width="55px" />
						<SigilMark seed={sigilSeed(WREN)} cells={31} width="110px" />
					</SigilLine>
				),
			},
			except: `Its color may change with the sky, the accent or the person. Its shape may not.`,
			kept: `SigilMark takes nothing but a width where there is a name. A test fails if a name is ever drawn another way.`,
		},
		who: {
			why: [
				`There are hundreds of people and documents, they look alike in a list, and the same few come up all day. That is when it helps to know one by sight.`,
				`There are seven days and four platforms. Their names are short, and everybody knows them already.`,
			],
			well: {
				see: `Two letters from Ana can be seen to be from one person before either is read.`,
				draw: () => <SigilRows rows={LETTERS} />,
			},
			badly: {
				see: `A day, a platform and a network. The words were enough, and now there are three things to learn.`,
				draw: () => (
					<SigilRows
						rows={[
							{ text: `Thursday`, sigil: `Thursday` },
							{ text: `Platform 4`, sigil: `Platform 4` },
							{ text: `Station wi-fi`, sigil: `Station wi-fi` },
						]}
					/>
				),
			},
		},
		icon: {
			why: [
				`An icon has to be understood by somebody who has never seen it. A sigil cannot be: there is nothing in it to understand. On a button it is a puzzle, and beside one it looks like a command.`,
			],
			well: {
				see: `The sigil says who. The words say what can be done.`,
				draw: () => (
					<>
						<SigilName name="Ana Ferreira" />
						<ButtonLine>
							<PushButton>answer</PushButton>
							<PushButton>throw out</PushButton>
						</ButtonLine>
					</>
				),
			},
			badly: {
				see: `One of these throws the letter out.`,
				draw: () => (
					<>
						<TextBlock>Ana Ferreira</TextBlock>
						<ButtonLine>
							<PushButton>
								<SigilMark name="answer" label="answer" width="22px" />
							</PushButton>
							<PushButton>
								<SigilMark name="throw out" label="throw out" width="22px" />
							</PushButton>
						</ButtonLine>
					</>
				),
			},
			except: `An application has an icon of its own, and it is not a sigil either. Overlake’s logo is the one exception. It starts as the sigil of its name, and wanders off a cell at a time.`,
		},
		alone: {
			why: [
				`Nobody knows a sigil the first time, and two names can share one, though it is rare. So where it matters who somebody is, the name is there to be read.`,
				`In a tight list a sigil can be enough, because it is only being used to find a row. The name is one press away, with the same sigil beside it, and that is where the sigil is learned.`,
			],
			well: {
				see: `The list has no room for names. The letter that is open has one, and shows whose sigil that was.`,
				draw: () => (
					<>
						<SigilRows rows={ALONE} />
						<TextBlock variant="title-2">the last changes</TextBlock>
						<SigilName name="Ana Ferreira" />
					</>
				),
			},
			badly: {
				see: `Who is on duty tonight? Nothing here will say.`,
				draw: () => (
					<>
						<TextBlock variant="title-2">on duty tonight</TextBlock>
						<SigilLine>
							{[`Lars Holm`, `Lin Wei`, `Kofi Mensah`].map((name) => (
								<SigilMark key={name} name={name} width="55px" />
							))}
						</SigilLine>
					</>
				),
			},
			except: `Someone who cannot see it is always told the name. Give a sigil that stands alone its label.`,
		},
		column: {
			why: [
				`People run an eye down a list looking for a shape. It has to be in the same place on every row, or they are reading again.`,
			],
			well: {
				see: `One column, one size, and the names still start on one line.`,
				draw: () => <SigilRows rows={LETTERS} />,
			},
			badly: {
				see: `Each is after its name, so each is somewhere else.`,
				draw: () => <SigilRows rows={LETTERS} trailing />,
			},
			except: `Dispatch has them at the far end of its rows, beside the date. That is a column too.`,
			kept: `SigilName puts one before a name, at 22 pixels.`,
		},
		glass: {
			why: [
				`A skylight is for the light that comes through it. A sigil in its corner says whose it is. A large one in the middle takes the whole skylight, and lies under any words there.`,
			],
			well: {
				see: `It is pressed into the glass, in the corner that the words do not use.`,
				draw: () => <SigilGlass />,
			},
			badly: {
				see: `The words have to be read through it.`,
				draw: () => <SigilGlass loud />,
			},
			except: `Large and centered is for a screen with nothing else on it, such as a lock screen.`,
			kept: `The ground look of SigilMark takes the glass one step darker, whatever the sky is doing. It gets softer as it gets bigger.`,
		},
		photograph: {
			why: [
				`Everybody knows a face more quickly than a pattern. Where there is a photograph, the sigil has nothing to add, and the two together look like two people.`,
			],
			well: {
				see: `Ana has a photograph. Lars has none, and has a sigil in its place.`,
				draw: () => (
					<SigilLine>
						<ContactAvatar
							name="Ana Ferreira"
							size="medium"
							image={FACES[`Ana Ferreira`]}
						/>
						<ContactAvatar name="Lars Holm" size="medium" />
					</SigilLine>
				),
			},
			badly: {
				see: `This is one person.`,
				draw: () => (
					<SigilLine>
						<ContactAvatar
							name="Ana Ferreira"
							size="medium"
							image={FACES[`Ana Ferreira`]}
						/>
						<ContactAvatar name="Ana Ferreira" size="medium" />
					</SigilLine>
				),
			},
			except: `On a tile whose picture is not of the person, their sigil is small and white in an upper corner. In a list of 22 pixels a row, everyone has a sigil, since a face is too small to know.`,
			kept: `ContactAvatar shows one or the other. Nobody is cut down to initials.`,
		},
		alias: {
			why: [
				`A sigil is a name, drawn. There is no number behind it and nothing to look up, so anybody can say what it is of. Sometimes another name is the better one to draw: a nickname, or whatever you have always called a friend. That is an alias, and anyone may choose one.`,
				`Nothing else changes. The name is still what is written, and read aloud.`,
			],
			well: {
				see: `Kofi’s alias is “Kingfisher”. The list and the letter both draw that.`,
				draw: () => (
					<>
						<SigilRows rows={KOFI} />
						<SigilName name="Kofi Mensah" alias="Kingfisher" />
					</>
				),
			},
			badly: {
				see: `The letter does not know the alias, so Kofi has two sigils.`,
				draw: () => (
					<>
						<SigilRows rows={KOFI} />
						<SigilName name="Kofi Mensah" />
					</>
				),
			},
			kept: `Whatever draws a sigil beside a name takes an alias: SigilName, ContactAvatar and the rows of a desk list.`,
		},
		renamed: {
			why: [
				`People marry, and correct a spelling, and take the name they should have had. If the sigil changed in the same moment, everyone who looks for it would lose them.`,
				`So the old name becomes the alias by itself. Where the name was changed, and nowhere else, a quiet line offers the new sigil. It can wait for as long as they like. It is no chore, so it is never yellow, never counted, and does not follow anyone about.`,
			],
			well: {
				see: `Try it. Save another name, and the sigil stays until you ask for the new one. Then it melts into it.`,
				draw: () => <SigilRename />,
			},
			badly: {
				see: `In June there is somebody new, and Ana is gone.`,
				draw: () => (
					<SigilRows
						rows={[
							{ text: `Ana Ferreira`, sigil: `Ana Ferreira`, tail: `May` },
							{ text: `Ana Lindqvist`, sigil: `Ana Lindqvist`, tail: `June` },
						]}
					/>
				),
			},
			except: `A new name that differs only in capitals or spaces has the same sigil, so nothing is kept and nothing offered.`,
			kept: `renamed keeps the old name, and SigilAlias makes the offer. To take the new sigil is to forget the old name.`,
		},
		waiting: {
			why: [
				`When one thing is on its way and has a sigil, that sigil can do the waiting. A drop of ink lands, runs out along the strokes and draws in, and then runs back. It says that something is coming, and which.`,
				`It moves once more when somebody gives it another name, and then it melts into the new sigil. What both have stays where it is, so they see that this one became that one.`,
				`Otherwise it is still. If several moved, nobody could tell what was being waited for.`,
			],
			well: {
				see: `Press open. The timetable’s own sigil flows in and out until it is here, and then comes to rest.`,
				draw: () => <SigilWait />,
			},
			badly: {
				see: `Press open. One person was asked for, and four are moving.`,
				draw: () => <SigilWait all />,
			},
			except: `Most waiting has no name. For that there are the loaders, which are made from a cross and never look like anybody.`,
			kept: `The arriving of SigilMark. Its melts is for a name that changes, and is left off in a list, where a row is only given somebody else. For someone who asked for less motion there is neither.`,
		},
	},
}
